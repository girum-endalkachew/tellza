import { decryptWithSpace } from "./crypto/encryption";
import type { EncryptedEnvelope } from "./crypto/types";

export interface SentMessageItem {
  id: string; // unique ID or conversationId
  recipientHandle: string; // e.g. "tsion"
  recipientName: string; // e.g. "Tsion"
  recipientSpaceId?: string;
  text: string; // plaintext message sent by the user
  sentAt: number; // timestamp ms
  dropId?: string | null;
  dropTitle?: string | null;
  requestReply: boolean;
  conversationId?: string | null;
  returnCredential?: string | null;
  senderEncryptionPrivateKey?: string | null;
  status: "sent" | "waiting" | "replied";
  replyText?: string | null;
  replyAt?: string | null;
}

const STORAGE_KEY = "tellza_sent_messages_v1";
const EVENT_NAME = "tellza_sent_messages_updated";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function dispatchUpdateEvent() {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

/**
 * Migrate legacy single-thread storage (tellza_thread_[handle]) into the unified sent messages list.
 */
function migrateLegacyThreads(existing: SentMessageItem[], filterHandle?: string): SentMessageItem[] {
  if (!isBrowser()) return existing;

  const updated = [...existing];
  let changed = false;

  try {
    const keys = Object.keys(localStorage);
    for (const key of keys) {
      if (key.startsWith("tellza_thread_")) {
        const handle = key.replace("tellza_thread_", "").toLowerCase();
        if (filterHandle && handle !== filterHandle.toLowerCase()) continue;

        const raw = localStorage.getItem(key);
        if (!raw) continue;

        try {
          const thread = JSON.parse(raw);
          if (thread && thread.questionText) {
            const exists = updated.some(
              (m) =>
                (thread.conversationId && m.conversationId === thread.conversationId) ||
                (m.recipientHandle.toLowerCase() === handle && m.text === thread.questionText)
            );

            if (!exists) {
              updated.push({
                id: thread.conversationId || `legacy_${handle}_${thread.sentAt || Date.now()}`,
                recipientHandle: handle,
                recipientName: handle.charAt(0).toUpperCase() + handle.slice(1),
                text: thread.questionText,
                sentAt: thread.sentAt || Date.now(),
                requestReply: Boolean(thread.conversationId),
                conversationId: thread.conversationId || null,
                returnCredential: thread.returnCredential || null,
                senderEncryptionPrivateKey: thread.senderEncryptionPrivateKey || null,
                status: thread.status === "replied" ? "replied" : "waiting",
                replyText: thread.replyText || null,
                replyAt: thread.replyAt || null,
              });
              changed = true;
            }
          }
        } catch {
          // ignore malformed legacy item
        }
      }
    }
  } catch {
    // localStorage access may fail in private mode
  }

  if (changed) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  }

  return updated;
}

/**
 * Retrieve all sent messages from local storage, optionally filtered by recipient handle.
 */
export function getSentMessages(filterHandle?: string): SentMessageItem[] {
  if (!isBrowser()) return [];

  let items: SentMessageItem[] = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      items = JSON.parse(raw) as SentMessageItem[];
    }
  } catch {
    items = [];
  }

  items = migrateLegacyThreads(items, filterHandle);

  // Sort newest first
  items.sort((a, b) => b.sentAt - a.sentAt);

  if (filterHandle) {
    const clean = filterHandle.trim().toLowerCase().replace(/^@/, "");
    return items.filter((item) => item.recipientHandle.toLowerCase() === clean);
  }

  return items;
}

/**
 * Save a newly sent message to local storage.
 */
export function addSentMessage(
  item: Omit<SentMessageItem, "id"> & { id?: string }
): SentMessageItem {
  if (!isBrowser()) {
    return { ...item, id: item.id || `msg_${Date.now()}` };
  }

  const existing = getSentMessages();
  const newItem: SentMessageItem = {
    ...item,
    id: item.id || item.conversationId || `sent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    recipientHandle: item.recipientHandle.toLowerCase().replace(/^@/, ""),
  };

  const updated = [newItem, ...existing.filter((m) => m.id !== newItem.id)];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    // Also save legacy reply item if conversation exists
    if (newItem.conversationId && newItem.returnCredential) {
      localStorage.setItem(
        `tellza_reply_${newItem.conversationId}`,
        JSON.stringify({
          conversationId: newItem.conversationId,
          returnCredential: newItem.returnCredential,
          senderEncryptionPrivateKey: newItem.senderEncryptionPrivateKey,
          createdAt: newItem.sentAt,
        })
      );
    }
  } catch (err) {
    console.error("Failed to save sent message to localStorage:", err);
  }

  dispatchUpdateEvent();
  return newItem;
}

/**
 * Update a specific sent message in local storage.
 */
export function updateSentMessage(id: string, updates: Partial<SentMessageItem>): void {
  if (!isBrowser()) return;

  const existing = getSentMessages();
  let changed = false;

  const updated = existing.map((msg) => {
    if (msg.id === id) {
      changed = true;
      return { ...msg, ...updates };
    }
    return msg;
  });

  if (changed) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    dispatchUpdateEvent();
  }
}

/**
 * Delete a specific sent message from local storage.
 */
export function deleteSentMessage(id: string): void {
  if (!isBrowser()) return;

  const existing = getSentMessages();
  const updated = existing.filter((msg) => msg.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {}

  dispatchUpdateEvent();
}

/**
 * Clear all sent messages (or only for a specific recipient handle).
 */
export function clearSentMessages(filterHandle?: string): void {
  if (!isBrowser()) return;

  if (filterHandle) {
    const clean = filterHandle.trim().toLowerCase().replace(/^@/, "");
    const existing = getSentMessages();
    const updated = existing.filter((msg) => msg.recipientHandle.toLowerCase() !== clean);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      localStorage.removeItem(`tellza_thread_${clean}`);
    } catch {}
  } else {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }

  dispatchUpdateEvent();
}

/**
 * Poll the backend to check if the space owner has replied to this message.
 * If replied, decrypts the reply with the sender's ephemeral private key and persists it.
 */
export async function checkMessageReply(item: SentMessageItem): Promise<SentMessageItem> {
  if (
    !item.conversationId ||
    !item.returnCredential ||
    !item.senderEncryptionPrivateKey ||
    item.status === "replied"
  ) {
    return item;
  }

  try {
    const res = await fetch(`/api/reply/${item.conversationId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnCredential: item.returnCredential }),
    });

    if (!res.ok) return item;

    const data = await res.json();
    if (data.status === "replied" && data.envelope) {
      const envelopeToDecrypt: EncryptedEnvelope = {
        version: data.envelope.version || 1,
        ephemeralPublicKey: data.envelope.ephemeralPublicKey,
        iv: data.envelope.iv,
        ciphertext: data.envelope.ciphertext,
        tag: data.envelope.tag,
        context: data.envelope.context || item.conversationId || "",
      };

      let decrypted: string | null = null;
      try {
        decrypted = decryptWithSpace(
          item.senderEncryptionPrivateKey,
          envelopeToDecrypt
        );
      } catch {
        // Fallback: try with empty context in case envelope was generated with context = ""
        try {
          decrypted = decryptWithSpace(
            item.senderEncryptionPrivateKey,
            { ...envelopeToDecrypt, context: "" }
          );
        } catch (decryptErr) {
          console.error("Failed to decrypt reply with both contexts:", decryptErr);
          return item;
        }
      }

      if (!decrypted) return item;

      const updatedItem: SentMessageItem = {
        ...item,
        status: "replied",
        replyText: decrypted,
        replyAt: data.repliedAt || new Date().toISOString(),
      };

      updateSentMessage(item.id, {
        status: "replied",
        replyText: decrypted,
        replyAt: data.repliedAt || new Date().toISOString(),
      });

      return updatedItem;
    }
  } catch (err) {
    console.error("Failed to check message reply:", err);
  }

  return item;
}

/**
 * Poll all pending sent messages (optionally for a handle) in parallel.
 * Returns the complete list of sent messages after updates.
 */
export async function checkAllPendingReplies(filterHandle?: string): Promise<SentMessageItem[]> {
  const allMessages = getSentMessages();
  const cleanFilter = filterHandle ? filterHandle.trim().toLowerCase().replace(/^@/, "") : null;

  const pending = allMessages.filter(
    (m) =>
      m.status === "waiting" &&
      m.conversationId &&
      m.returnCredential &&
      m.senderEncryptionPrivateKey &&
      (!cleanFilter || m.recipientHandle.toLowerCase() === cleanFilter)
  );

  if (pending.length > 0) {
    await Promise.allSettled(pending.map((item) => checkMessageReply(item)));
  }

  return getSentMessages();
}

/**
 * Custom event listener hook helper.
 */
export function onSentMessagesUpdated(callback: () => void): () => void {
  if (!isBrowser()) return () => {};
  window.addEventListener(EVENT_NAME, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT_NAME, callback);
    window.removeEventListener("storage", callback);
  };
}
