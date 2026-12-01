"use client";

import React, { useEffect, useState, use, useCallback, Suspense, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useVault } from "@/lib/vault/vault-context";
import {
  getAllStoredSpaces,
  loadSpaceCredentials,
  isSpacePassphraseProtected,
  verifyPassphrase,
  setSpacePassphrase,
} from "@/lib/vault/indexeddb";
import { signCanonicalRequest } from "@/lib/crypto/keys";
import { decryptWithSpace, encryptForSpace } from "@/lib/crypto/encryption";
import type { EncryptedEnvelope, SpaceIdentity } from "@/lib/crypto/types";
import {
  playNotificationChime,
  showPushNotification,
  updateTabBadge,
} from "@/lib/notifications";
import { NotificationSettingsPopover } from "@/components/notifications/notification-settings-popover";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { LinkKitModal } from "@/components/signature/link-kit-modal";
import { AnswerCardModal } from "@/components/signature/answer-card-modal";
import { ProductTour } from "@/components/onboarding/product-tour";
import { TellzaLogo } from "@/components/tellza-logo";
import { DropsView } from "@/components/dashboard/drops-view";
import { SubRoomsView } from "@/components/dashboard/sub-rooms-view";
import {
  StudioView,
  ALL_PRESETS,
  PRESET_STYLES,
  PRESET_SWATCHES,
  type Preset,
} from "@/components/dashboard/studio-view";
import { AnalyticsView } from "@/components/dashboard/analytics-view";
import { SettingsView } from "@/components/dashboard/settings-view";
import {
  Inbox,
  Bell,
  Star,
  Archive,
  Trash2,
  Reply,
  Lock,
  Mail,
  MailOpen,
  Search,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Send,
  Sparkles,
  Share2,
  BarChart3,
  Settings,
  ArrowLeft,
  QrCode,
  Radio,
  DoorOpen,
  Layers,
  Palette,
  ChevronRight,
  ChevronLeft,
  MessageCircle,
  Check,
  X,
  Copy,
  Image as ImageIcon,
} from "lucide-react";

interface InboxMessageItem {
  id: string;
  envelope: EncryptedEnvelope;
  state: {
    isRead: boolean;
    isStarred: boolean;
    isArchived: boolean;
    readAt: string | null;
  };
  createdAt: string;
  drop?: {
    dropId: string;
    title: string;
    format: string;
    promptSnapshot: string | null;
  } | null;
  conversation?: {
    conversationId: string;
    senderPublicEncryptionKey: string;
    hasReply: boolean;
  } | null;
  decryptedText?: string;
  decryptionError?: string;
}

function InboxDashboardContent({
  params,
}: {
  params: Promise<{ spaceId: string }>;
}) {
  const resolvedParams = use(params);
  const spaceId = resolvedParams.spaceId;
  const router = useRouter();
  const searchParams = useSearchParams();

  const { status, spaces, activeSpace, unlockVault, switchSpace, lockVault, refreshVault } = useVault();

  const [loading, setLoading] = useState(true);
  const [messagesList, setMessagesList] = useState<InboxMessageItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Persistent active view in left sidebar: never reloads page
  const validTabs = ["inbox", "starred", "archived", "rooms", "drops", "studio", "analytics", "settings"] as const;
  type NavTab = (typeof validTabs)[number];

  const initialTab = searchParams.get("tab") as NavTab | null;
  const [activeNav, setActiveNav] = useState<NavTab>(
    initialTab && validTabs.includes(initialTab) ? initialTab : "inbox"
  );
  const [studioInitial, setStudioInitial] = useState<{ headline?: string; body?: string }>({
    headline: searchParams.get("headline") || undefined,
    body: searchParams.get("body") || undefined,
  });

  const switchTab = useCallback((tab: NavTab) => {
    setActiveNav(tab);
    if (tab === "inbox" || tab === "starred" || tab === "archived") {
      setSelectedMessageId(null);
    }
    const newUrl = new URL(window.location.href);
    if (tab === "inbox") {
      newUrl.searchParams.delete("tab");
    } else {
      newUrl.searchParams.set("tab", tab);
    }
    window.history.replaceState(null, "", newUrl.toString());
  }, []);

  const [subFilter, setSubFilter] = useState<"all" | "unread" | "starred">("all");
  const [dropFilter, setDropFilter] = useState<string | null>(searchParams.get("dropId"));
  const [userDrops, setUserDrops] = useState<Array<{ id: string; title: string; slug: string }>>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // View mode: Story Cards vs Classic List
  const [inboxDisplayMode, setInboxDisplayMode] = useState<"cards" | "list">("cards");
  const [cardIndex, setCardIndex] = useState(0);
  const [cardDirection, setCardDirection] = useState<1 | -1>(1);
  const [isReplyingOnCard, setIsReplyingOnCard] = useState(false);
  const [cardReplyText, setCardReplyText] = useState("");
  const [isSendingCardReply, setIsSendingCardReply] = useState(false);
  const [cardReplySuccess, setCardReplySuccess] = useState<string | null>(null);
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);
  const [isCopyingCard, setIsCopyingCard] = useState(false);

  // Toast feedback with optional Undo
  const [toastState, setToastState] = useState<{
    message: string;
    undoAction?: () => void;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, undoAction?: () => void) => {
    setToastState({ message, undoAction });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastState(null);
    }, 3500);
  }, []);

  // Quick Style Popover on Inbox Card (remembered in localStorage)
  const [showQuickStyle, setShowQuickStyle] = useState(false);
  const [quickPreset, setQuickPreset] = useState<"default" | Preset>("default");
  const [quickFormat, setQuickFormat] = useState<"square" | "story">("square");
  const [quickShowWatermark, setQuickShowWatermark] = useState(true);
  const [quickPhoto, setQuickPhoto] = useState<string | null>(null);
  const quickPhotoImgRef = useRef<HTMLImageElement | null>(null);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);
  const quickStyleRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(`tellza_inbox_quick_style_${spaceId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.preset === "default" || (parsed.preset && parsed.preset in PRESET_STYLES)) {
          setQuickPreset(parsed.preset);
        }
        if (parsed.format === "square" || parsed.format === "story") {
          setQuickFormat(parsed.format);
        }
        if (typeof parsed.showWatermark === "boolean") {
          setQuickShowWatermark(parsed.showWatermark);
        }
      }
    } catch {}
  }, [spaceId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(
        `tellza_inbox_quick_style_${spaceId}`,
        JSON.stringify({
          preset: quickPreset,
          format: quickFormat,
          showWatermark: quickShowWatermark,
        })
      );
    } catch {}
  }, [spaceId, quickPreset, quickFormat, quickShowWatermark]);

  const handleQuickPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setQuickPhoto(dataUrl);
      const img = new Image();
      img.onload = () => {
        quickPhotoImgRef.current = img;
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleClearQuickPhoto = () => {
    setQuickPhoto(null);
    quickPhotoImgRef.current = null;
    if (quickFileInputRef.current) {
      quickFileInputRef.current.value = "";
    }
  };

  const handleCopySimpleCard = async (msg: InboxMessageItem) => {
    if (isCopyingCard) return;
    setIsCopyingCard(true);
    try {
      const width = 1080;
      const height = quickFormat === "story" ? 1920 : 1080;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");

      const systemDark =
        typeof document !== "undefined" &&
        document.documentElement.classList.contains("dark");
      const activePresetCfg =
        quickPreset !== "default" ? PRESET_STYLES[quickPreset] : null;
      const hasPhoto = Boolean(quickPhoto && quickPhotoImgRef.current);

      const isDark = hasPhoto
        ? true
        : activePresetCfg
          ? activePresetCfg.isDark
          : systemDark;

      const cardBgColor = hasPhoto
        ? "rgba(10, 10, 15, 0.72)"
        : activePresetCfg
          ? activePresetCfg.canvasCardBg
          : isDark
            ? "#14151b"
            : "#ffffff";

      const cardBorderColor = hasPhoto
        ? "rgba(255, 255, 255, 0.2)"
        : activePresetCfg
          ? activePresetCfg.canvasCardBorder
          : isDark
            ? "rgba(255, 255, 255, 0.12)"
            : "rgba(0, 0, 0, 0.08)";

      const textColor = hasPhoto
        ? "#ffffff"
        : activePresetCfg
          ? activePresetCfg.canvasText
          : isDark
            ? "#fafafa"
            : "#09090b";

      const subColor = hasPhoto
        ? "#cbd5e1"
        : activePresetCfg
          ? activePresetCfg.canvasSubText
          : isDark
            ? "#a1a1aa"
            : "#71717a";

      // Background
      if (hasPhoto && quickPhotoImgRef.current) {
        const img = quickPhotoImgRef.current;
        const imgRatio = img.width / img.height;
        const canvasRatio = width / height;
        let sx = 0, sy = 0, sWidth = img.width, sHeight = img.height;
        if (imgRatio > canvasRatio) {
          sHeight = img.height;
          sWidth = img.height * canvasRatio;
          sx = (img.width - sWidth) / 2;
        } else {
          sWidth = img.width;
          sHeight = img.width / canvasRatio;
          sy = (img.height - sHeight) / 2;
        }
        ctx.save();
        ctx.filter = "blur(24px)";
        const bleed = 48;
        ctx.drawImage(img, sx, sy, sWidth, sHeight, -bleed, -bleed, width + bleed * 2, height + bleed * 2);
        ctx.restore();
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        ctx.fillRect(0, 0, width, height);
      } else if (activePresetCfg?.canvasGradient) {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, activePresetCfg.canvasGradient[0]);
        grad.addColorStop(0.5, activePresetCfg.canvasGradient[1]);
        grad.addColorStop(1, activePresetCfg.canvasGradient[2]);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.fillStyle = activePresetCfg ? activePresetCfg.canvasBg : isDark ? "#0b0c10" : "#f4f4f5";
        ctx.fillRect(0, 0, width, height);
      }

      // Card container
      const cardX = 90;
      const cardWidth = width - 180;
      const cardHeight = quickFormat === "story" ? 1140 : height - 320;
      const cardY = (height - cardHeight) / 2 - (quickShowWatermark ? 40 : 0);

      ctx.save();
      ctx.shadowColor = isDark ? "rgba(0, 0, 0, 0.5)" : "rgba(0, 0, 0, 0.08)";
      ctx.shadowBlur = 48;
      ctx.shadowOffsetY = 20;
      ctx.fillStyle = cardBgColor;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardWidth, cardHeight, 44);
      ctx.fill();
      ctx.strokeStyle = cardBorderColor;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Header: Logo + tellza + prompt title
      const headerX = cardX + 64;
      const headerY = cardY + 60;

      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          try {
            if (isDark) {
              const off = document.createElement("canvas");
              off.width = 88;
              off.height = 88;
              const octx = off.getContext("2d");
              if (octx) {
                octx.drawImage(img, 0, 0, 88, 88);
                octx.globalCompositeOperation = "source-in";
                octx.fillStyle = "#ffffff";
                octx.fillRect(0, 0, 88, 88);
                ctx.drawImage(off, headerX, headerY, 44, 44);
              }
            } else {
              ctx.drawImage(img, headerX, headerY, 44, 44);
            }
          } catch {}
          resolve();
        };
        img.onerror = () => resolve();
        img.src = "/logo.png";
      });

      const fontSans = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.font = `800 30px ${fontSans}`;
      ctx.fillStyle = isDark ? "#ffffff" : "#09090b";
      ctx.textAlign = "left";
      ctx.fillText("tellza", headerX + 56, headerY + 32);

      const tagLabel = msg.drop?.title || "Anonymous Ask";
      ctx.font = `600 22px ${fontSans}`;
      ctx.fillStyle = subColor;
      ctx.textAlign = "right";
      ctx.fillText(tagLabel, cardX + cardWidth - 64, headerY + 30);

      // Subtle divider
      ctx.strokeStyle = isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.06)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(headerX, headerY + 72);
      ctx.lineTo(cardX + cardWidth - 64, headerY + 72);
      ctx.stroke();

      // Centered Message Quote
      const text = `"${msg.decryptedText || msg.decryptionError || ""}"`;
      const maxTextWidth = cardWidth - 140;
      const fontSize = text.length > 160 ? 38 : text.length > 80 ? 46 : 56;
      const lineHeight = fontSize * 1.35;

      ctx.font = `700 ${fontSize}px ${fontSans}`;
      ctx.fillStyle = textColor;
      ctx.textAlign = "center";

      const words = text.split(/\s+/);
      const lines: string[] = [];
      let currentLine = "";
      for (const word of words) {
        const test = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(test).width > maxTextWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = test;
        }
      }
      if (currentLine) lines.push(currentLine);

      const maxLines = quickFormat === "story" ? 11 : 8;
      const visibleLines = lines.slice(0, maxLines);
      if (lines.length > maxLines) {
        visibleLines[maxLines - 1] = visibleLines[maxLines - 1].replace(/\s+\S*$/, "") + '..."';
      }

      const contentTop = headerY + 90;
      const contentBottom = cardY + cardHeight - 48;
      const blockHeight = visibleLines.length * lineHeight;
      let textY = contentTop + (contentBottom - contentTop - blockHeight) / 2 + fontSize * 0.85;

      for (const line of visibleLines) {
        ctx.fillText(line, width / 2, textY);
        textY += lineHeight;
      }

      // Bottom Handle Pill
      if (quickShowWatermark) {
        const handleText = currentIdentity?.handle ? `tellza.me/u/${currentIdentity.handle}` : "tellza.me";
        ctx.font = `700 26px ${fontSans}`;
        const pillWidth = Math.min(cardWidth, Math.max(320, ctx.measureText(handleText).width + 80));
        const pillHeight = 68;
        const pillX = (width - pillWidth) / 2;
        const pillY = cardY + cardHeight + 48;

        ctx.fillStyle = isDark ? "#ffffff" : "#09090b";
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillWidth, pillHeight, 34);
        ctx.fill();

        ctx.fillStyle = isDark ? "#09090b" : "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(handleText, width / 2, pillY + 43);
      }

      canvas.toBlob(async (blob) => {
        if (!blob) return;
        let copied = false;
        try {
          if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
            copied = true;
          }
        } catch {
          copied = false;
        }

        if (!copied) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `tellza-card-${Date.now()}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          showToast("Saved PNG (clipboard blocked)");
        } else {
          showToast("Card image copied!");
        }

        setCopiedCardId(msg.id);
        setTimeout(() => setCopiedCardId((prev) => (prev === msg.id ? null : prev)), 2000);
      }, "image/png");
    } catch (err) {
      console.error("Copy simple card error:", err);
    } finally {
      setIsCopyingCard(false);
    }
  };

  // Close Quick Style popover on outside click
  useEffect(() => {
    if (!showQuickStyle) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (quickStyleRef.current && !quickStyleRef.current.contains(e.target as Node)) {
        setShowQuickStyle(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showQuickStyle]);

  // Selected message for Reading Pane (desktop) / Detail View (mobile)
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);

  // Inline Reply state
  const [inlineReplyText, setInlineReplyText] = useState("");
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [replySuccessMessage, setReplySuccessMessage] = useState<string | null>(null);
  const [replyErrorMessage, setReplyErrorMessage] = useState<string | null>(null);

  // Link Kit & Answer Publishing Modals
  const [showLinkKit, setShowLinkKit] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [publishingMessage, setPublishingMessage] = useState<InboxMessageItem | null>(null);

  // Vault Unlock State (if device locked)
  const [unlockPass, setUnlockPass] = useState("");
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  // Pre-Lock Password Confirmation Modal
  const [showLockModal, setShowLockModal] = useState(false);
  const [isSpaceProtected, setIsSpaceProtected] = useState<boolean | null>(null);
  const [lockConfirmPass, setLockConfirmPass] = useState("");
  const [lockConfirmNewPass, setLockConfirmNewPass] = useState("");
  const [lockConfirmNewPassRepeat, setLockConfirmNewPassRepeat] = useState("");
  const [lockModalError, setLockModalError] = useState<string | null>(null);
  const [isProcessingLock, setIsProcessingLock] = useState(false);

  // Direct identity fallback from IndexedDB to eliminate navigation race conditions
  const [directIdentity, setDirectIdentity] = useState<SpaceIdentity | null>(null);
  const [isResolvingSpace, setIsResolvingSpace] = useState(true);

  // Find target space identity in local vault or direct resolution
  const currentIdentity =
    spaces.find((s) => s.spaceId === spaceId) ||
    (activeSpace?.spaceId === spaceId ? activeSpace : null) ||
    directIdentity;

  useEffect(() => {
    let isMounted = true;

    async function resolveTargetSpace() {
      // 1. If already available in vault context with private key, resolve immediately
      const inContext =
        spaces.find((s) => s.spaceId === spaceId) ||
        (activeSpace?.spaceId === spaceId ? activeSpace : null);

      if (inContext?.signing?.privateKey) {
        if (isMounted) setIsResolvingSpace(false);
        return;
      }

      // 2. Query IndexedDB directly for space credentials
      try {
        const storedSpaces = await getAllStoredSpaces();
        const stored = storedSpaces.find((s) => s.spaceId === spaceId);
        if (stored) {
          try {
            const creds = await loadSpaceCredentials(spaceId);
            if (creds && isMounted) {
              setDirectIdentity({
                spaceId: stored.spaceId,
                handle: stored.handle,
                displayName: stored.displayName,
                createdAt: stored.createdAt,
                theme: stored.theme,
                signing: {
                  publicKey: stored.publicSigningKey,
                  privateKey: creds.signingPrivateKey,
                },
                encryption: {
                  publicKey: stored.publicEncryptionKey,
                  privateKey: creds.encryptionPrivateKey,
                },
              });
            }
          } catch {
            // Space might be locked with passphrase
          }
        }
        await refreshVault().catch(() => {});
      } catch (err) {
        console.warn("Direct space resolution notice:", err);
      } finally {
        if (isMounted) setIsResolvingSpace(false);
      }
    }

    resolveTargetSpace();
    return () => {
      isMounted = false;
    };
  }, [spaceId, spaces, activeSpace, refreshVault]);

  useEffect(() => {
    if (currentIdentity && activeSpace?.spaceId !== spaceId) {
      switchSpace(spaceId);
    }
  }, [currentIdentity, activeSpace?.spaceId, spaceId, switchSpace]);

  // Product Tour trigger: after handle creation or manual replay
  useEffect(() => {
    if (typeof window === "undefined") return;
    const tourParam = searchParams.get("tour") === "true";
    const tourPending = localStorage.getItem(`tellza_tour_pending_${spaceId}`) === "true";
    const tourCompleted = localStorage.getItem(`tellza_tour_completed_${spaceId}`) === "true";

    if (tourParam || (tourPending && !tourCompleted)) {
      setShowTour(true);
    }
  }, [searchParams, spaceId]);

  const handleCloseTour = useCallback(() => {
    setShowTour(false);
    if (typeof window !== "undefined") {
      localStorage.setItem(`tellza_tour_completed_${spaceId}`, "true");
      localStorage.removeItem(`tellza_tour_pending_${spaceId}`);
    }
    const newUrl = new URL(window.location.href);
    if (newUrl.searchParams.has("tour")) {
      newUrl.searchParams.delete("tour");
      window.history.replaceState(null, "", newUrl.toString());
    }
  }, [spaceId]);

  // Real-time tracking refs & alert toast state
  const previousMessageIdsRef = useRef<Set<string>>(new Set());
  const isInitialLoadRef = useRef(true);
  const [newMessageAlert, setNewMessageAlert] = useState<{
    id: string;
    text: string;
  } | null>(null);

  const fetchAndDecryptInbox = useCallback(
    async (isSilent = false) => {
      if (!currentIdentity || !currentIdentity.signing.privateKey) {
        if (!isSilent) setLoading(false);
        return;
      }

      try {
        if (!isSilent) {
          setLoading(true);
          setError(null);
        }

        // 1. Request fresh challenge
        const chalRes = await fetch("/api/auth/challenge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ spaceId }),
        });

        if (!chalRes.ok) {
          throw new Error("Failed to receive authentication challenge from server");
        }
        const { nonce, timestamp } = await chalRes.json();

        // 2. Sign canonical authorization request
        const payload = {
          spaceId,
          action: "READ_INBOX" as const,
          nonce,
          timestamp,
        };
        const signature = signCanonicalRequest(currentIdentity.signing.privateKey, payload);

        // 3. Retrieve encrypted messages
        const inboxRes = await fetch("/api/inbox/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ spaceId, signature, payload }),
        });

        if (!inboxRes.ok) {
          const errData = await inboxRes.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to authenticate inbox access");
        }

        const { messages } = (await inboxRes.json()) as { messages: InboxMessageItem[] };

        // 4. Decrypt client-side using owner's private encryption key
        const decrypted = messages.map((msg) => {
          try {
            const text = decryptWithSpace(currentIdentity.encryption.privateKey, msg.envelope);
            return { ...msg, decryptedText: text };
          } catch {
            return {
              ...msg,
              decryptionError: "Failed to authenticate or decrypt this message payload.",
            };
          }
        });

        // 5. Detect new messages for real-time chime & push notifications
        if (!isInitialLoadRef.current) {
          const newArrivals = decrypted.filter(
            (m) => !previousMessageIdsRef.current.has(m.id)
          );
          if (newArrivals.length > 0) {
            // Play crystal chime sound
            playNotificationChime("chime");

            const latest = newArrivals[0];
            const snippet = latest.decryptedText
              ? latest.decryptedText.slice(0, 80)
              : "New anonymous message";

            // Trigger desktop push notification
            showPushNotification(
              "Tellza • New Anonymous Message",
              `"${snippet}"`,
              () => {
                setSelectedMessageId(latest.id);
                setCardIndex(0);
              }
            );

            // Trigger in-app toast
            setNewMessageAlert({
              id: latest.id,
              text: snippet,
            });
            setTimeout(() => setNewMessageAlert(null), 6000);
          }
        } else {
          isInitialLoadRef.current = false;
        }

        previousMessageIdsRef.current = new Set(decrypted.map((m) => m.id));
        setMessagesList(decrypted);

        // Extract unique sub-rooms / drops from messages and profile
        const dropMap = new Map<string, { id: string; title: string; slug: string }>();
        decrypted.forEach((m) => {
          if (m.drop?.dropId) {
            dropMap.set(m.drop.dropId, {
              id: m.drop.dropId,
              title: m.drop.title,
              slug: m.drop.format || "room",
            });
          }
        });
        if (currentIdentity?.handle) {
          fetch(`/api/u/${currentIdentity.handle}`)
            .then((r) => r.json())
            .then((pData) => {
              if (pData?.activeDrops && Array.isArray(pData.activeDrops)) {
                pData.activeDrops.forEach((d: { id: string; title: string; slug: string }) => {
                  dropMap.set(d.id, { id: d.id, title: d.title, slug: d.slug });
                });
                setUserDrops(Array.from(dropMap.values()));
              }
            })
            .catch(() => {});
        }
        setUserDrops(Array.from(dropMap.values()));

        // Auto-select first message on desktop if none selected
        if (decrypted.length > 0 && !selectedMessageId) {
          setSelectedMessageId(decrypted[0].id);
        }
      } catch (err: unknown) {
        if (!isSilent) {
          setError(err instanceof Error ? err.message : "Failed to load inbox");
        }
      } finally {
        if (!isSilent) {
          setLoading(false);
        }
      }
    },
    [currentIdentity, spaceId, selectedMessageId]
  );

  // Live real-time polling every 5 seconds
  useEffect(() => {
    if (status !== "unlocked" || !currentIdentity?.signing.privateKey) {
      if (status !== "loading") setLoading(false);
      return;
    }

    // Initial full fetch
    fetchAndDecryptInbox(false);

    // Periodic silent sync
    const interval = setInterval(() => {
      fetchAndDecryptInbox(true);
    }, 5000);

    return () => clearInterval(interval);
  }, [status, currentIdentity, fetchAndDecryptInbox]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUnlocking(true);
    setUnlockError(null);
    try {
      const ok = await unlockVault(unlockPass);
      if (!ok) {
        setUnlockError("Incorrect password. Please verify and try again.");
      } else {
        setUnlockPass("");
      }
    } catch (err: unknown) {
      setUnlockError(err instanceof Error ? err.message : "Failed to unlock");
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleInitiateLock = async () => {
    setLockModalError(null);
    setLockConfirmPass("");
    setLockConfirmNewPass("");
    setLockConfirmNewPassRepeat("");
    try {
      const isProtected = await isSpacePassphraseProtected(spaceId);
      setIsSpaceProtected(isProtected);
      setShowLockModal(true);
    } catch (err) {
      console.error(err);
      setShowLockModal(true);
    }
  };

  const handleConfirmLock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLockModalError(null);
    setIsProcessingLock(true);
    try {
      if (isSpaceProtected) {
        // Verify user knows their password before locking to prevent lockout
        const ok = await verifyPassphrase(spaceId, lockConfirmPass);
        if (!ok) {
          setLockModalError("Incorrect password! Lock aborted so you don't get locked out.");
          setIsProcessingLock(false);
          return;
        }
        setShowLockModal(false);
        lockVault();
      } else {
        // Space had no password: prompt them to set one now before locking
        if (!lockConfirmNewPass.trim()) {
          setLockModalError("Please enter a password to protect this space.");
          setIsProcessingLock(false);
          return;
        }
        if (lockConfirmNewPass.length < 4) {
          setLockModalError("Password must be at least 4 characters.");
          setIsProcessingLock(false);
          return;
        }
        if (lockConfirmNewPass !== lockConfirmNewPassRepeat) {
          setLockModalError("Passwords do not match.");
          setIsProcessingLock(false);
          return;
        }
        await setSpacePassphrase(spaceId, lockConfirmNewPass);
        await refreshVault(lockConfirmNewPass);
        setShowLockModal(false);
        lockVault();
      }
    } catch (err: unknown) {
      setLockModalError(err instanceof Error ? err.message : "Failed to lock space");
    } finally {
      setIsProcessingLock(false);
    }
  };

  const handleUpdateMessageState = async (
    messageId: string,
    action: "MARK_READ" | "MARK_UNREAD" | "STAR" | "UNSTAR" | "ARCHIVE" | "RESTORE" | "DELETE"
  ) => {
    if (!currentIdentity?.signing.privateKey) return;

    try {
      const chalRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });
      const { nonce, timestamp } = await chalRes.json();

      const payload = {
        spaceId,
        action,
        nonce,
        timestamp,
        details: { messageId },
      };
      const signature = signCanonicalRequest(currentIdentity.signing.privateKey, payload);

      await fetch("/api/inbox/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId, signature, payload }),
      });

      if (action === "DELETE") {
        setMessagesList((prev) => prev.filter((m) => m.id !== messageId));
        if (selectedMessageId === messageId) {
          const remaining = messagesList.filter((m) => m.id !== messageId);
          setSelectedMessageId(remaining.length > 0 ? remaining[0].id : null);
        }
      } else {
        setMessagesList((prev) =>
          prev.map((m) => {
            if (m.id !== messageId) return m;
            const updated = { ...m.state };
            if (action === "MARK_READ") updated.isRead = true;
            if (action === "MARK_UNREAD") updated.isRead = false;
            if (action === "STAR") updated.isStarred = true;
            if (action === "UNSTAR") updated.isStarred = false;
            if (action === "ARCHIVE") updated.isArchived = true;
            if (action === "RESTORE") updated.isArchived = false;
            return { ...m, state: updated };
          })
        );
      }
    } catch (err: unknown) {
      console.error("Action error:", err);
    }
  };

  const handleSendInlineReply = async (message: InboxMessageItem, customText?: string) => {
    const textToSend = (customText !== undefined ? customText : inlineReplyText).trim();
    if (
      !message.conversation ||
      !currentIdentity?.signing.privateKey ||
      !textToSend
    )
      return;

    setIsSendingReply(true);
    setReplySuccessMessage(null);
    setReplyErrorMessage(null);

    try {
      // 1. Encrypt reply for the sender's ephemeral public key
      const envelope = encryptForSpace(
        message.conversation.senderPublicEncryptionKey,
        textToSend,
        message.conversation.conversationId
      );

      // 2. Owner signs the ciphertext
      const ownerSignature = signCanonicalRequest(currentIdentity.signing.privateKey, {
        spaceId,
        action: "REPLY_SIGNED",
        nonce: envelope.ciphertext.slice(0, 16),
        timestamp: Date.now(),
      });

      // 3. Challenge verification & submit
      const chalRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });
      const chalData = await chalRes.json();
      if (!chalRes.ok) {
        throw new Error(chalData.error || "Failed to get security challenge");
      }
      const { nonce, timestamp } = chalData;

      const payload = {
        spaceId,
        action: "REPLY_MESSAGE" as const,
        nonce,
        timestamp,
        details: {
          conversationId: message.conversation.conversationId,
          envelope: {
            ephemeralPublicKey: envelope.ephemeralPublicKey,
            iv: envelope.iv,
            ciphertext: envelope.ciphertext,
            tag: envelope.tag,
          },
          ownerSignature,
        },
      };
      const signature = signCanonicalRequest(currentIdentity.signing.privateKey, payload);

      const res = await fetch("/api/inbox/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spaceId, signature, payload }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to deliver reply");
      }

      setReplySuccessMessage("Encrypted reply sent successfully to sender!");
      setInlineReplyText("");
      setTimeout(() => setReplySuccessMessage(null), 4000);
      setMessagesList((prev) =>
        prev.map((m) =>
          m.id === message.id && m.conversation
            ? { ...m, conversation: { ...m.conversation, hasReply: true } }
            : m
        )
      );
      fetchAndDecryptInbox();
    } catch (err: unknown) {
      console.error("Reply error:", err);
      setReplyErrorMessage(err instanceof Error ? err.message : "Failed to deliver reply");
      throw err;
    } finally {
      setIsSendingReply(false);
    }
  };

  // Filter messages based on Active Navigation + Sub-filter + Search
  const filteredMessages = messagesList.filter((m) => {
    if (dropFilter && m.drop?.dropId !== dropFilter) return false;

    if (activeNav === "inbox" && m.state.isArchived) return false;
    if (activeNav === "starred" && (!m.state.isStarred || m.state.isArchived)) return false;
    if (activeNav === "archived" && !m.state.isArchived) return false;

    // Sub-filters within Inbox
    if (activeNav === "inbox") {
      if (subFilter === "unread" && m.state.isRead) return false;
      if (subFilter === "starred" && !m.state.isStarred) return false;
    }

    if (searchQuery.trim() && m.decryptedText) {
      return m.decryptedText.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const selectedMessage = messagesList.find((m) => m.id === selectedMessageId) || null;
  const unreadCount = messagesList.filter((m) => !m.state.isRead && !m.state.isArchived).length;
  const starredCount = messagesList.filter((m) => m.state.isStarred && !m.state.isArchived).length;
  const archivedCount = messagesList.filter((m) => m.state.isArchived).length;

  // Dynamic browser tab title with unread badge count
  useEffect(() => {
    updateTabBadge(unreadCount, "Tellza • Inbox");
    return () => updateTabBadge(0, "Tellza — Say it. Stay unknown.");
  }, [unreadCount]);

  // Keyboard shortcuts for Inbox Card mode
  useEffect(() => {
    if (inboxDisplayMode !== "cards" || filteredMessages.length === 0 || showTour || showLinkKit || publishingMessage) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        if (e.key === "Escape") {
          setIsReplyingOnCard(false);
          setShowQuickStyle(false);
        }
        return;
      }

      const safeIdx = Math.min(cardIndex, filteredMessages.length - 1);
      const currentMsg = filteredMessages[safeIdx];
      if (!currentMsg) return;

      if (e.key === "Escape") {
        setShowQuickStyle(false);
        setIsReplyingOnCard(false);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (!currentMsg.state.isRead) handleUpdateMessageState(currentMsg.id, "MARK_READ");
        setCardDirection(1);
        setCardIndex(safeIdx + 1 < filteredMessages.length ? safeIdx + 1 : 0);
        setIsReplyingOnCard(false);
        setShowQuickStyle(false);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCardDirection(-1);
        setCardIndex(safeIdx > 0 ? safeIdx - 1 : filteredMessages.length - 1);
        setIsReplyingOnCard(false);
        setShowQuickStyle(false);
      } else if (e.key.toLowerCase() === "r" && currentMsg.conversation) {
        e.preventDefault();
        setIsReplyingOnCard((prev) => !prev);
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        const nextStar = !currentMsg.state.isStarred;
        handleUpdateMessageState(currentMsg.id, nextStar ? "STAR" : "UNSTAR");
        showToast(nextStar ? "Starred message" : "Removed star");
      } else if (e.key.toLowerCase() === "c") {
        e.preventDefault();
        handleCopySimpleCard(currentMsg);
      } else if (e.key.toLowerCase() === "e") {
        e.preventDefault();
        const isArch = currentMsg.state.isArchived;
        handleUpdateMessageState(currentMsg.id, isArch ? "RESTORE" : "ARCHIVE");
        showToast(isArch ? "Restored to Inbox" : "Archived message", () => {
          handleUpdateMessageState(currentMsg.id, isArch ? "ARCHIVE" : "RESTORE");
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inboxDisplayMode, filteredMessages, cardIndex, showTour, showLinkKit, publishingMessage, showToast]);

  // View state: Space Loading or attempting recovery
  if (status === "loading" || isResolvingSpace) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background text-foreground">
        <div className="w-9 h-9 rounded-full border-2 border-primary border-t-transparent animate-spin mb-4" />
        <p className="text-sm font-medium text-foreground tracking-tight">Accessing private space...</p>
        <p className="text-xs text-muted-foreground mt-1">Decrypting local credentials securely</p>
      </div>
    );
  }

  // View state: Space Locked on device
  if (status === "locked") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-sm text-center relative">
          <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 text-primary mx-auto flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground mb-1">
            Unlock Your Private Space
          </h2>
          <p className="text-xs text-muted-foreground mb-6">
            Your space is protected on this device. Enter your password to view your messages.
          </p>

          {unlockError && (
            <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-xs flex items-center justify-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>{unlockError}</span>
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-4">
            <input
              type="password"
              required
              placeholder="Enter password"
              value={unlockPass}
              onChange={(e) => setUnlockPass(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-input/40 border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <Button
              type="submit"
              disabled={isUnlocking}
              className="w-full h-11 text-sm font-medium rounded-xl cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isUnlocking ? "Unlocking..." : "Unlock Space"}
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <Link
              href="/"
              className="hover:text-foreground transition-colors hover:underline"
            >
              ← Back to Home
            </Link>
            <button
              type="button"
              onClick={() => {
                // Return to home or clean view
                router.push("/");
              }}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // View state: No identity on this machine
  if (!currentIdentity || !currentIdentity.signing.privateKey) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 text-center bg-background">
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-destructive/10 text-destructive mx-auto flex items-center justify-center mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-foreground mb-1">
            Private Space Not Found
          </h2>
          <p className="text-xs text-muted-foreground mb-6 leading-relaxed">
            Tellza does not track emails or passwords. Your private space lives safely on the device where
            you created it. If this is a new device, import your backup file.
          </p>
          <div className="space-y-2">
            <Link href="/" className="block">
              <Button className="w-full h-10 text-xs font-medium rounded-xl bg-primary text-primary-foreground">
                Restore Space from Backup
              </Button>
            </Link>
            <Link href="/" className="text-xs text-muted-foreground hover:underline block pt-2">
              Back to Tellza Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground relative">
      {/* Floating New Message Arrival Toast */}
      <AnimatePresence>
        {newMessageAlert && (
          <motion.div
            initial={{ opacity: 0, y: -30, scale: 0.88, filter: "blur(6px)" }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              filter: "blur(0px)",
              transition: {
                type: "spring",
                stiffness: 420,
                damping: 24,
                mass: 0.8,
              },
            }}
            exit={{
              opacity: 0,
              y: -20,
              scale: 0.92,
              filter: "blur(4px)",
              transition: { duration: 0.18, ease: "easeInOut" },
            }}
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setSelectedMessageId(newMessageAlert.id);
              setInboxDisplayMode("cards");
              setCardIndex(0);
              setNewMessageAlert(null);
            }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-primary text-primary-foreground pl-3.5 pr-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2.5 cursor-pointer text-xs font-semibold border border-primary-foreground/25 backdrop-blur-xl ring-4 ring-primary/20 select-none"
          >
            <span className="relative flex h-5 w-5 items-center justify-center shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-foreground/40 opacity-75" />
              <Bell className="w-4 h-4 text-primary-foreground relative z-10" />
            </span>
            <span className="truncate max-w-[240px] sm:max-w-sm">
              New message: &ldquo;{newMessageAlert.text}&rdquo;
            </span>
            <motion.span
              animate={{ x: [0, 2, 0] }}
              transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
              className="underline underline-offset-2 ml-0.5 font-bold shrink-0"
            >
              View
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3-COLUMN DESKTOP COMPOSITION */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden h-screen pb-14 md:pb-0">
        {/* Mobile Top Header Bar with Brand and Identity Pill */}
        <div className="md:hidden flex items-center justify-between px-3.5 py-2.5 border-b border-border/60 bg-card/60 backdrop-blur-md shrink-0 z-20">
          <Link href="/" className="flex items-center gap-2">
            <TellzaLogo size={28} showText textClassName="text-base font-bold tracking-tight" />
          </Link>
          <button
            data-tour="mobile-identity"
            type="button"
            onClick={() => setShowLinkKit(true)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/80 hover:bg-secondary border border-border/70 text-xs font-mono font-medium text-foreground transition-all cursor-pointer shadow-xs active:scale-95"
            title="Your Tellza Handle & Link Kit"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
            <span className="truncate max-w-[130px]">@{currentIdentity.handle}</span>
          </button>
        </div>

        {/* COLUMN 1: LEFT NAVIGATION SIDEBAR */}
        <motion.aside
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="w-64 border-r border-border/60 bg-card/50 flex flex-col justify-between p-4 shrink-0 hidden md:flex select-none"
        >
          <div className="space-y-6">
            {/* Tellza Brand Header */}
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5 group">
                <TellzaLogo size={42} showText textClassName="text-2xl font-bold tracking-tight transition-transform group-hover:scale-105" />
              </Link>
            </div>

            {/* Current Space Identity Pill */}
            <motion.div
              data-tour="identity"
              whileHover={{ scale: 1.01, borderColor: "var(--primary)" }}
              transition={{ duration: 0.2 }}
              className="p-3 rounded-xl bg-secondary/40 border border-border/60 space-y-1 cursor-default transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground truncate max-w-[150px]">
                  {currentIdentity.displayName}
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <p className="text-[11px] font-mono text-muted-foreground truncate">
                  tellza.me/u/{currentIdentity.handle}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/u/${currentIdentity.handle}`;
                    navigator.clipboard.writeText(url);
                    showToast("Public link copied!");
                  }}
                  title="Copy public link"
                  aria-label="Copy public link"
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors cursor-pointer shrink-0"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            </motion.div>

            {/* Navigation Links */}
            <nav className="space-y-1 text-xs font-medium">
              {[
                { id: "inbox" as const, label: "Inbox", icon: Inbox, count: unreadCount },
                { id: "starred" as const, label: "Starred", icon: Star, count: starredCount },
                { id: "archived" as const, label: "Archived", icon: Archive, count: archivedCount },
                { id: "rooms" as const, label: "Sub-Rooms", icon: DoorOpen },
                { id: "drops" as const, label: "Story Drops", icon: Radio },
                { id: "studio" as const, label: "Studio Cards", icon: Palette },
                { id: "analytics" as const, label: "Analytics", icon: BarChart3 },
                { id: "settings" as const, label: "Settings", icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    data-tour={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === "inbox") setDropFilter(null);
                      switchTab(item.id);
                    }}
                    className={`relative group w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                      isSelected
                        ? "text-primary font-semibold"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                    }`}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="receiverNavActivePill"
                        className="absolute inset-0 bg-primary/10 border border-primary/25 rounded-xl z-0"
                        transition={{ type: "spring", stiffness: 350, damping: 30 }}
                      />
                    )}

                    <div className="relative z-10 flex items-center gap-2.5">
                      <Icon
                        className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                          isSelected
                            ? "text-primary drop-shadow-[0_0_8px_rgba(37,99,235,0.35)]"
                            : item.id === "rooms"
                            ? "text-emerald-500"
                            : item.id === "drops"
                            ? "text-primary"
                            : item.id === "studio"
                            ? "text-accent"
                            : ""
                        }`}
                      />
                      <span>{item.label}</span>
                    </div>

                    {item.count !== undefined && item.count > 0 && (
                      <motion.span
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className={`relative z-10 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-foreground border border-border"
                        }`}
                      >
                        {item.count}
                      </motion.span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Sub-Rooms / Custom Drop Channels */}
            {userDrops.length > 0 && (
              <div className="pt-2 border-t border-border/40 space-y-1.5">
                <div className="flex items-center justify-between px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span>Sub-Rooms</span>
                  <button
                    onClick={() => switchTab("rooms")}
                    className="hover:text-foreground cursor-pointer text-primary transition-transform hover:scale-105 active:scale-95"
                  >
                    + New
                  </button>
                </div>
                <div className="space-y-0.5 max-h-36 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setDropFilter(null);
                      switchTab("inbox");
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs truncate transition-all cursor-pointer ${
                      dropFilter === null && activeNav === "inbox"
                        ? "bg-secondary text-foreground font-semibold shadow-2xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                    }`}
                  >
                    # All Rooms
                  </button>
                  {userDrops.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setDropFilter(d.id);
                        switchTab("inbox");
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs truncate transition-all cursor-pointer flex items-center justify-between ${
                        dropFilter === d.id && activeNav === "inbox"
                          ? "bg-secondary text-foreground font-semibold shadow-2xs"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                      }`}
                    >
                      <span className="truncate">/{d.slug}</span>
                      <span className="text-[10px] opacity-70 font-mono">
                        {messagesList.filter((m) => m.drop?.dropId === d.id).length}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Sidebar Utility Actions */}
          <div className="pt-4 border-t border-border/50 space-y-2">
            <motion.button
              data-tour="linkkit"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowLinkKit(true)}
              type="button"
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-secondary/50 text-foreground hover:bg-secondary text-xs font-medium transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-primary" />
                <span>Tellza Link Kit</span>
              </div>
              <Share2 className="w-3 h-3 text-muted-foreground" />
            </motion.button>

            <div className="flex items-center justify-between px-1 pt-1">
              <ThemeToggle />
              <button
                type="button"
                onClick={handleInitiateLock}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 cursor-pointer transition-colors hover:text-destructive font-medium"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock</span>
              </button>
            </div>
          </div>
        </motion.aside>

        {/* PERSISTENT CONTENT AREA: SWITCHES IN-PLACE WITHOUT PAGE RELOAD */}
        {activeNav === "inbox" || activeNav === "starred" || activeNav === "archived" ? (
          inboxDisplayMode === "cards" ? (
            <div className="flex-1 flex flex-col bg-background overflow-y-auto">
              {/* Header Bar */}
              <div className="p-3 sm:p-4 border-b border-border/60 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sticky top-0 bg-background/80 backdrop-blur-md z-10">
                <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none max-w-full">
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground capitalize shrink-0">
                    {activeNav} Cards
                  </h2>
                  <div className="flex items-center gap-1 text-[11px] shrink-0">
                    {(
                      [
                        { id: "all" as const, label: `All (${messagesList.filter((m) => !m.state.isArchived).length})` },
                        { id: "unread" as const, label: `Unread (${unreadCount})` },
                        { id: "starred" as const, label: `Starred (${starredCount})` },
                      ]
                    ).map((tab) => {
                      const active = subFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setSubFilter(tab.id);
                            setCardIndex(0);
                          }}
                          className={`relative px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                            active
                              ? "text-primary-foreground font-semibold"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="inboxCardFilterPill"
                              transition={{ type: "spring", stiffness: 450, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-primary -z-10"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <NotificationSettingsPopover unreadCount={unreadCount} />
                  {/* Mode switcher */}
                  <div className="flex items-center gap-0.5 bg-secondary/60 p-0.5 rounded-lg border border-border/60">
                    <button
                      type="button"
                      onClick={() => setInboxDisplayMode("cards")}
                      className="px-2.5 py-1 rounded text-xs font-semibold bg-background text-foreground shadow-xs cursor-pointer"
                    >
                      Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setInboxDisplayMode("list")}
                      className="px-2.5 py-1 rounded text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      List
                    </button>
                  </div>
                </div>
              </div>

              {/* Main Card Arena */}
              <div
                data-tour="inbox-arena"
                className="flex-1 flex flex-col items-center justify-center p-3 sm:p-6 md:p-8 max-w-xl w-full mx-auto"
              >
                {loading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-2">
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs text-muted-foreground">Loading your messages...</span>
                  </div>
                ) : filteredMessages.length === 0 ? (
                  <div className="text-center p-8 space-y-4 max-w-sm">
                    <div className="w-16 h-16 rounded-3xl bg-primary/10 border border-primary/20 text-primary mx-auto flex items-center justify-center">
                      <Sparkles className="w-8 h-8" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold text-foreground">You&apos;re all caught up!</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Share your Tellza link to receive anonymous questions and honest confessions.
                      </p>
                    </div>
                    <Button
                      data-tour="mobile-linkkit"
                      onClick={() => setShowLinkKit(true)}
                      className="rounded-full px-6 h-10 text-xs font-semibold gap-2 shadow-sm cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share Story Link</span>
                    </Button>
                  </div>
                ) : (
                  (() => {
                    const safeIndex = Math.min(cardIndex, filteredMessages.length - 1);
                    const current = filteredMessages[safeIndex];

                    return (
                      <div className="w-full space-y-4">
                        {/* Progress Indicator */}
                        <div className="flex items-center justify-between text-xs font-mono text-muted-foreground px-1">
                          <span>
                            Card {safeIndex + 1} of {filteredMessages.length}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {current.drop && (
                              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold border border-primary/20">
                                {current.drop.title}
                              </span>
                            )}
                            <span className="text-[10px]">
                              {new Date(current.createdAt).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                          </div>
                        </div>

                        {/* Swipeable Motion Card */}
                        {(() => {
                          const quickCfg =
                            quickPreset !== "default" ? PRESET_STYLES[quickPreset] : null;
                          const hasCustomBg = Boolean(quickPhoto || quickCfg);
                          const isCardDark = quickPhoto
                            ? true
                            : quickCfg
                              ? quickCfg.isDark
                              : false;
                          const cardTextClass = quickPhoto
                            ? "text-white"
                            : quickCfg
                              ? quickCfg.textColor
                              : "text-foreground";
                          const cardSubClass = quickPhoto
                            ? "text-white/80"
                            : quickCfg
                              ? quickCfg.subColor
                              : "text-muted-foreground";
                          const cardContainerClass = quickPhoto
                            ? "bg-zinc-950 border-white/20"
                            : quickCfg
                              ? `${quickCfg.bgClass} ${quickCfg.isDark ? "border-white/15" : "border-black/10"}`
                              : "bg-card border-border/80";
                          const adaptiveBtnClass = hasCustomBg
                            ? isCardDark
                              ? "border-white/20 bg-white/12 text-white hover:bg-white/20"
                              : "border-black/15 bg-black/[0.06] text-zinc-900 hover:bg-black/[0.12]"
                            : "border-border bg-background/80 text-foreground hover:bg-secondary/80";
                          const adaptivePrimaryBtnClass = hasCustomBg
                            ? isCardDark
                              ? "bg-white text-zinc-950 border border-white/30 hover:bg-zinc-100"
                              : "bg-zinc-900 text-white border border-zinc-900 hover:bg-zinc-800"
                            : "bg-white text-zinc-900 border border-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-800";

                          return (
                        <div className="relative w-full">
                          {filteredMessages.length > 1 && (
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 translate-y-2.5 scale-[0.96] rounded-2xl sm:rounded-3xl border border-border/50 bg-card/50 pointer-events-none"
                            />
                          )}
                          <AnimatePresence mode="popLayout" custom={cardDirection}>
                        <motion.div
                          key={current.id}
                          custom={cardDirection}
                          initial={{ opacity: 0, x: cardDirection * 48, scale: 0.97 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, x: cardDirection * -48, scale: 0.97 }}
                          transition={{ type: "spring", stiffness: 360, damping: 30 }}
                          onTouchStart={(e) => {
                            touchStartXRef.current = e.touches[0]?.clientX ?? null;
                          }}
                          onTouchEnd={(e) => {
                            const startX = touchStartXRef.current;
                            const endX = e.changedTouches[0]?.clientX;
                            touchStartXRef.current = null;
                            if (startX === null || endX === undefined) return;
                            const delta = endX - startX;
                            if (Math.abs(delta) < 55) return;
                            if (delta < 0) {
                              if (!current.state.isRead) handleUpdateMessageState(current.id, "MARK_READ");
                              setCardDirection(1);
                              setCardIndex(safeIndex + 1 < filteredMessages.length ? safeIndex + 1 : 0);
                            } else {
                              setCardDirection(-1);
                              setCardIndex(safeIndex > 0 ? safeIndex - 1 : filteredMessages.length - 1);
                            }
                            setIsReplyingOnCard(false);
                            setShowQuickStyle(false);
                          }}
                          className={`w-full rounded-2xl sm:rounded-3xl border p-5 sm:p-8 shadow-xl relative flex flex-col justify-between min-h-[260px] sm:min-h-[300px] transition-colors duration-200 ${cardContainerClass}`}
                        >
                          {/* Background layer for photo or ambient glow */}
                          <div className="absolute inset-0 rounded-2xl sm:rounded-3xl overflow-hidden pointer-events-none">
                            {quickPhoto ? (
                              <>
                                <img
                                  src={quickPhoto}
                                  alt="Card background"
                                  className="w-full h-full object-cover scale-110 blur-md"
                                />
                                <div className="absolute inset-0 bg-black/45" />
                              </>
                            ) : (
                              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl" />
                            )}
                          </div>

                          {/* Card Top Row */}
                          <div
                            className={`relative z-10 flex items-center justify-between pb-4 border-b ${
                              hasCustomBg ? "border-white/15" : "border-border/40"
                            }`}
                          >
                            <div className="flex items-center gap-2 flex-wrap">
                              <TellzaLogo size={28} />
                              <span className={`text-xs font-bold tracking-tight ${cardTextClass}`}>
                                Anonymous Ask
                              </span>
                              {!current.state.isRead && (
                                <span className="px-1.5 py-0.5 rounded-full bg-primary/15 text-primary text-[9px] font-bold uppercase tracking-wider border border-primary/25">
                                  New
                                </span>
                              )}
                              {current.conversation?.hasReply && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-medium border border-emerald-500/25 flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Replied
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-0.5">
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.85 }}
                                onClick={() => {
                                  const nextStar = !current.state.isStarred;
                                  handleUpdateMessageState(
                                    current.id,
                                    nextStar ? "STAR" : "UNSTAR"
                                  );
                                  showToast(nextStar ? "Starred message" : "Removed star");
                                }}
                                className={`p-2 rounded-full cursor-pointer transition-colors ${
                                  current.state.isStarred
                                    ? "text-amber-400 bg-amber-500/15"
                                    : `${cardSubClass} hover:bg-white/10`
                                }`}
                                title={current.state.isStarred ? "Starred (S)" : "Star message (S)"}
                                aria-label="Star message"
                              >
                                <motion.div
                                  animate={{
                                    scale: current.state.isStarred ? [1, 1.35, 1] : 1,
                                    rotate: current.state.isStarred ? [0, -12, 0] : 0,
                                  }}
                                  transition={{ duration: 0.3 }}
                                >
                                  <Star
                                    className={`w-4 h-4 ${
                                      current.state.isStarred ? "fill-current" : ""
                                    }`}
                                  />
                                </motion.div>
                              </motion.button>

                              <button
                                type="button"
                                onClick={() => {
                                  const isArch = current.state.isArchived;
                                  handleUpdateMessageState(
                                    current.id,
                                    isArch ? "RESTORE" : "ARCHIVE"
                                  );
                                  showToast(
                                    isArch ? "Restored to Inbox" : "Archived message",
                                    () =>
                                      handleUpdateMessageState(
                                        current.id,
                                        isArch ? "ARCHIVE" : "RESTORE"
                                      )
                                  );
                                }}
                                className={`p-2 rounded-full cursor-pointer transition-colors ${cardSubClass} hover:bg-white/10`}
                                title={current.state.isArchived ? "Restore to Inbox (E)" : "Archive (E)"}
                                aria-label="Archive message"
                              >
                                <Archive className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  handleUpdateMessageState(current.id, "DELETE");
                                  showToast("Message deleted");
                                }}
                                className={`p-2 rounded-full cursor-pointer transition-colors ${cardSubClass} hover:text-destructive hover:bg-destructive/10`}
                                title="Delete message"
                                aria-label="Delete message"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Message Content Body */}
                          <div className="relative z-10 py-6 sm:py-8 flex-1 flex items-center justify-center text-center">
                            <p
                              className={`text-lg sm:text-2xl font-bold tracking-tight leading-relaxed select-text ${cardTextClass}`}
                            >
                              &ldquo;{current.decryptedText || current.decryptionError}&rdquo;
                            </p>
                          </div>

                          {/* Quick Navigation and Story Bridge Controls */}
                          <div
                            ref={quickStyleRef}
                            className={`relative z-20 pt-4 border-t flex items-center justify-between gap-2 ${
                              hasCustomBg ? "border-white/15" : "border-border/40"
                            }`}
                          >
                            {/* Quick Style Floating Popover */}
                            <AnimatePresence>
                              {showQuickStyle && (
                                <motion.div
                                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute bottom-14 right-0 left-0 sm:left-auto sm:w-72 p-3.5 rounded-2xl bg-popover/95 backdrop-blur-xl border border-border shadow-2xl z-30 space-y-3 text-left"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                                      <Palette className="w-3.5 h-3.5 text-primary" />
                                      Quick Card Style
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setShowQuickStyle(false)}
                                      className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  {/* Theme Dots + Photo Upload */}
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setQuickPreset("default");
                                        handleClearQuickPhoto();
                                      }}
                                      title="Default Inbox Theme"
                                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[9px] font-bold cursor-pointer transition-transform ${
                                        quickPreset === "default" && !quickPhoto
                                          ? "border-primary scale-110 bg-secondary text-foreground"
                                          : "border-border bg-card text-muted-foreground hover:scale-105"
                                      }`}
                                    >
                                      Auto
                                    </button>
                                    {ALL_PRESETS.map((p) => (
                                      <button
                                        key={p}
                                        type="button"
                                        onClick={() => {
                                          setQuickPreset(p);
                                          handleClearQuickPhoto();
                                        }}
                                        title={PRESET_STYLES[p].name}
                                        className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                                          quickPreset === p && !quickPhoto
                                            ? "border-primary scale-110 ring-2 ring-primary/30"
                                            : "border-white/20 hover:scale-105"
                                        }`}
                                        style={{ background: PRESET_SWATCHES[p] }}
                                      />
                                    ))}
                                    <input
                                      ref={quickFileInputRef}
                                      type="file"
                                      accept="image/*"
                                      onChange={handleQuickPhotoUpload}
                                      className="hidden"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => quickFileInputRef.current?.click()}
                                      title="Upload background photo"
                                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform ${
                                        quickPhoto
                                          ? "border-primary scale-110 bg-primary/15 text-primary"
                                          : "border-border bg-secondary/70 text-muted-foreground hover:text-foreground hover:scale-105"
                                      }`}
                                    >
                                      <ImageIcon className="w-3 h-3" />
                                    </button>
                                    {quickPhoto && (
                                      <button
                                        type="button"
                                        onClick={handleClearQuickPhoto}
                                        title="Remove photo"
                                        className="w-5 h-5 rounded-full bg-destructive/15 text-destructive flex items-center justify-center hover:bg-destructive/25 cursor-pointer"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>

                                  {/* Format & Watermark Row */}
                                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/50">
                                    <div className="flex items-center gap-1 bg-secondary/60 p-0.5 rounded-lg">
                                      <button
                                        type="button"
                                        onClick={() => setQuickFormat("square")}
                                        className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                                          quickFormat === "square"
                                            ? "bg-card text-foreground shadow-2xs"
                                            : "text-muted-foreground hover:text-foreground"
                                        }`}
                                      >
                                        1:1
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setQuickFormat("story")}
                                        className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                                          quickFormat === "story"
                                            ? "bg-card text-foreground shadow-2xs"
                                            : "text-muted-foreground hover:text-foreground"
                                        }`}
                                      >
                                        9:16
                                      </button>
                                    </div>

                                    <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer select-none">
                                      <input
                                        type="checkbox"
                                        checked={quickShowWatermark}
                                        onChange={(e) => setQuickShowWatermark(e.target.checked)}
                                        className="w-3.5 h-3.5 rounded accent-primary cursor-pointer"
                                      />
                                      <span>Show link</span>
                                    </label>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <button
                              type="button"
                              onClick={() => {
                                setCardDirection(-1);
                                const nextIdx =
                                  safeIndex > 0 ? safeIndex - 1 : filteredMessages.length - 1;
                                setCardIndex(nextIdx);
                                setIsReplyingOnCard(false);
                                setShowQuickStyle(false);
                              }}
                              className={`p-2.5 rounded-full border backdrop-blur-xs cursor-pointer transition-colors active:scale-95 ${adaptiveBtnClass}`}
                              title="Previous Card"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>

                            <div className="flex items-center gap-1.5 sm:gap-2">
                              {/* Share to Story / Studio Button */}
                              <Button
                                onClick={() => {
                                  setStudioInitial({
                                    headline: current.drop?.title || "Anonymous Question",
                                    body: current.decryptedText || "",
                                  });
                                  switchTab("studio");
                                }}
                                className={`rounded-full px-3 sm:px-4 h-9 text-xs font-semibold gap-1.5 shadow-2xs cursor-pointer transition-colors ${adaptivePrimaryBtnClass}`}
                              >
                                <span>Share to Story</span>
                              </Button>

                              {/* Reply Privately Button */}
                              {current.conversation && (
                                <Button
                                  variant="outline"
                                  onClick={() => setIsReplyingOnCard(!isReplyingOnCard)}
                                  className={`rounded-full px-3 sm:px-3.5 h-9 text-xs font-semibold gap-1.5 backdrop-blur-xs cursor-pointer transition-colors ${adaptiveBtnClass}`}
                                >
                                  <Reply className="w-3.5 h-3.5" />
                                  <span>Reply</span>
                                </Button>
                              )}

                              {/* Quick Customize Popover Toggle */}
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => setShowQuickStyle((prev) => !prev)}
                                title="Quick customize card style"
                                aria-label="Quick customize card style"
                                className={`rounded-full w-9 h-9 shrink-0 backdrop-blur-xs cursor-pointer transition-colors ${
                                  showQuickStyle
                                    ? "border-primary/60 text-primary bg-primary/15"
                                    : adaptiveBtnClass
                                }`}
                              >
                                <Palette className="w-3.5 h-3.5" />
                              </Button>

                              {/* Instant Copy Simple Card Image Button */}
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                disabled={isCopyingCard}
                                onClick={() => handleCopySimpleCard(current)}
                                title={copiedCardId === current.id ? "Card image copied!" : "Copy simple card image"}
                                aria-label="Copy simple card image"
                                className={`rounded-full w-9 h-9 shrink-0 backdrop-blur-xs cursor-pointer transition-colors ${
                                  copiedCardId === current.id
                                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-500"
                                    : adaptiveBtnClass
                                }`}
                              >
                                {copiedCardId === current.id ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </Button>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                if (!current.state.isRead) {
                                  handleUpdateMessageState(current.id, "MARK_READ");
                                }
                                setCardDirection(1);
                                const nextIdx =
                                  safeIndex + 1 < filteredMessages.length ? safeIndex + 1 : 0;
                                setCardIndex(nextIdx);
                                setIsReplyingOnCard(false);
                                setShowQuickStyle(false);
                              }}
                              className={`p-2.5 rounded-full border backdrop-blur-xs cursor-pointer transition-colors active:scale-95 ${adaptiveBtnClass}`}
                              title="Next Card"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </motion.div>
                          </AnimatePresence>
                        </div>
                          );
                        })()}

                        {/* Inline Reply Drawer on Card */}
                        {isReplyingOnCard && current.conversation && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="p-4 rounded-2xl bg-card border border-border space-y-3 shadow-md"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-foreground flex items-center gap-1.5">
                                <Reply className="w-3.5 h-3.5 text-primary" />
                                Secret Reply to Sender
                              </span>
                              <span className="text-[10px] text-muted-foreground font-mono">
                                100% Private
                              </span>
                            </div>

                            <textarea
                              rows={3}
                              placeholder="Type your private answer..."
                              value={cardReplyText}
                              onChange={(e) => setCardReplyText(e.target.value)}
                              className="w-full p-3 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                            />

                            {cardReplySuccess && (
                              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs flex items-center gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>{cardReplySuccess}</span>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setStudioInitial({
                                    headline: current.decryptedText || "Anonymous Question",
                                    body: cardReplyText.trim() || undefined,
                                  });
                                  switchTab("studio");
                                }}
                                className="text-xs rounded-full h-8 px-3.5 font-medium gap-1.5 border-border bg-card hover:bg-secondary cursor-pointer transition-colors"
                              >
                                <span>Open in Studio</span>
                              </Button>

                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setIsReplyingOnCard(false)}
                                  className="text-xs rounded-full h-8 px-3 cursor-pointer"
                                >
                                  Cancel
                                </Button>
                                <Button
                                  size="sm"
                                  disabled={isSendingCardReply || !cardReplyText.trim()}
                                  onClick={async () => {
                                    try {
                                      setIsSendingCardReply(true);
                                      const text = cardReplyText.trim();
                                      await handleSendInlineReply(current, text);
                                      if (!current.state.isRead) {
                                        handleUpdateMessageState(current.id, "MARK_READ");
                                      }
                                      setCardReplySuccess("Reply sent secretly!");
                                      setCardReplyText("");
                                      setTimeout(() => {
                                        setCardReplySuccess(null);
                                        setIsReplyingOnCard(false);
                                        const nextIdx =
                                          safeIndex + 1 < filteredMessages.length
                                            ? safeIndex + 1
                                            : 0;
                                        setCardIndex(nextIdx);
                                      }, 1000);
                                    } catch (err) {
                                      console.error(err);
                                      setCardReplySuccess(null);
                                    } finally {
                                      setIsSendingCardReply(false);
                                    }
                                  }}
                                  className="text-xs rounded-full h-8 px-4 font-semibold gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                                >
                                  {isSendingCardReply ? "Sending..." : "Send Secret Reply"}
                                </Button>
                            </div>
                          </div>
                        </motion.div>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>
            </div>
          ) : (
            <>
              {/* COLUMN 2: MESSAGE LIST COLUMN */}
              <section
                className={`w-full md:w-80 lg:w-96 border-r border-border/60 flex flex-col bg-card/20 shrink-0 ${
                  selectedMessageId ? "hidden md:flex" : "flex"
                }`}
              >
                {/* List Header & Search */}
                <div className="p-3.5 border-b border-border/60 space-y-2.5">
                  {/* Row 1: Title, View Switcher, and Alerts Popover */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold tracking-tight text-foreground capitalize">
                        {activeNav}
                      </h2>
                      {/* View Mode Switcher */}
                      <div className="flex items-center gap-0.5 bg-secondary/60 p-0.5 rounded-lg border border-border/60">
                        <button
                          type="button"
                          onClick={() => setInboxDisplayMode("cards")}
                          className="px-2.5 py-1 rounded text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                        >
                          Cards
                        </button>
                        <button
                          type="button"
                          onClick={() => setInboxDisplayMode("list")}
                          className="px-2.5 py-1 rounded text-[11px] font-semibold bg-background text-foreground shadow-xs cursor-pointer transition-colors"
                        >
                          List
                        </button>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <NotificationSettingsPopover unreadCount={unreadCount} />
                    </div>
                  </div>

                  {/* Row 2: Quick Filter Segmented Controls */}
                  {activeNav === "inbox" && (
                    <div className="grid grid-cols-3 gap-1 bg-secondary/40 p-1 rounded-xl border border-border/50 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSubFilter("all")}
                        className={`py-1 text-center rounded-lg font-medium transition-all cursor-pointer ${
                          subFilter === "all"
                            ? "bg-background text-foreground shadow-xs font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        All ({messagesList.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubFilter("unread")}
                        className={`py-1 text-center rounded-lg font-medium transition-all cursor-pointer ${
                          subFilter === "unread"
                            ? "bg-background text-foreground shadow-xs font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Unread ({unreadCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubFilter("starred")}
                        className={`py-1 text-center rounded-lg font-medium transition-all cursor-pointer ${
                          subFilter === "starred"
                            ? "bg-background text-foreground shadow-xs font-semibold"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Starred ({starredCount})
                      </button>
                    </div>
                  )}

                  {/* Row 3: Search Bar */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search messages..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>

                  {/* Drop Active Filter Banner */}
                  {dropFilter && (
                    <div className="flex items-center justify-between p-2 rounded-xl bg-primary/10 border border-primary/20 text-xs">
                      <div className="flex items-center gap-1.5 truncate">
                        <Radio className="w-3.5 h-3.5 text-primary shrink-0 animate-pulse" />
                        <span className="font-semibold text-primary truncate">
                          Filtered by Drop
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDropFilter(null)}
                        className="p-1 hover:bg-primary/20 rounded-md text-primary"
                        title="Clear Drop filter"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Message Scroll Area */}
                <div className="flex-1 overflow-y-auto divide-y divide-border/20 py-1">
                  {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      <span className="text-[11px] font-mono text-muted-foreground">
                        Decrypting messages...
                      </span>
                    </div>
                  ) : filteredMessages.length === 0 ? (
                    <div className="py-16 text-center px-4 space-y-2">
                      <Inbox className="w-8 h-8 text-muted-foreground/60 mx-auto" />
                      <p className="text-xs font-semibold text-foreground">No messages found</p>
                      <p className="text-[11px] text-muted-foreground">
                        Share your link to receive anonymous messages.
                      </p>
                    </div>
                  ) : (
                    filteredMessages.map((msg) => (
                      <div
                        key={msg.id}
                        onClick={() => {
                          setSelectedMessageId(msg.id);
                          if (!msg.state.isRead) {
                            handleUpdateMessageState(msg.id, "MARK_READ");
                          }
                        }}
                        className={`mx-2 my-1 p-3 rounded-xl cursor-pointer transition-all text-left relative border ${
                          selectedMessageId === msg.id
                            ? "bg-primary/10 border-primary/30 shadow-xs"
                            : "border-transparent hover:bg-secondary/50 hover:border-border/40"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1 gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {!msg.state.isRead && (
                              <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                            )}
                            <span className={`text-xs truncate ${!msg.state.isRead ? "font-bold text-foreground" : "font-medium text-foreground/90"}`}>
                              {msg.decryptedText?.slice(0, 28) || "Anonymous Message"}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {msg.decryptedText || msg.decryptionError}
                        </p>

                        <div className="flex items-center justify-between pt-2 text-[10px] font-mono text-muted-foreground">
                          {msg.drop ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-semibold truncate max-w-[150px]">
                              <Radio className="w-2.5 h-2.5 shrink-0" />
                              <span>{msg.drop.title}</span>
                            </span>
                          ) : (
                            <span>{msg.conversation ? "Replies allowed" : "Single message"}</span>
                          )}
                          {msg.state.isStarred && <Star className="w-3 h-3 text-amber-500 fill-current" />}
                        </div>
                      </div>
                    ))
                  )}
                </div>
        </section>

        {/* COLUMN 3: READING PANE & INLINE REPLY (Page 8 Standard) */}
        <main
          className={`flex-1 flex flex-col bg-background overflow-y-auto ${
            !selectedMessageId ? "hidden md:flex" : "flex"
          }`}
        >
          {selectedMessage ? (
            <div className="flex-1 flex flex-col justify-between max-w-3xl w-full mx-auto p-3.5 sm:p-6 md:p-8 pb-20 md:pb-8">
              {/* Message Header & Action Toolbar */}
              <div className="space-y-4">
                {/* Mobile Back Button */}
                <div className="md:hidden flex items-center justify-between pb-2 border-b border-border/40">
                  <button
                    onClick={() => setSelectedMessageId(null)}
                    className="flex items-center gap-1 text-xs text-primary font-medium cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Messages</span>
                  </button>
                  <ThemeToggle />
                </div>

                {/* Toolbar */}
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-muted-foreground">
                      {new Date(selectedMessage.createdAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      title={selectedMessage.state.isStarred ? "Unstar" : "Star"}
                      onClick={() =>
                        handleUpdateMessageState(
                          selectedMessage.id,
                          selectedMessage.state.isStarred ? "UNSTAR" : "STAR"
                        )
                      }
                      className={`p-1.5 rounded-lg border border-border/60 hover:bg-secondary transition-colors cursor-pointer ${
                        selectedMessage.state.isStarred ? "text-amber-500" : "text-muted-foreground"
                      }`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>

                    <button
                      type="button"
                      title={selectedMessage.state.isArchived ? "Restore to active" : "Archive"}
                      onClick={() =>
                        handleUpdateMessageState(
                          selectedMessage.id,
                          selectedMessage.state.isArchived ? "RESTORE" : "ARCHIVE"
                        )
                      }
                      className="p-1.5 rounded-lg border border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                    >
                      <Archive className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      title="Delete message"
                      onClick={() => handleUpdateMessageState(selectedMessage.id, "DELETE")}
                      className="p-1.5 rounded-lg border border-border/60 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    {/* Publish Answer Card Trigger */}
                    <Button
                      onClick={() => setPublishingMessage(selectedMessage)}
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs font-medium rounded-lg border-border text-foreground hover:bg-secondary flex items-center gap-1.5 cursor-pointer ml-1"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      <span>Publish Card</span>
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setStudioInitial({
                          headline: selectedMessage.drop?.title || "Anonymous Message",
                          body: selectedMessage.decryptedText || "",
                        });
                        switchTab("studio");
                      }}
                      className="h-8 text-xs font-medium rounded-lg border-border text-foreground hover:bg-secondary flex items-center gap-1.5 cursor-pointer ml-1"
                    >
                      <Layers className="w-3.5 h-3.5 text-accent" />
                      <span>Studio</span>
                    </Button>
                  </div>
                </div>

                {/* Drop Context Banner */}
                {selectedMessage.drop && (
                  <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-xs flex items-center justify-between">
                    <div className="space-y-0.5 truncate">
                      <span className="text-[10px] font-mono uppercase font-bold text-primary block">
                        Response to Drop: {selectedMessage.drop.title}
                      </span>
                      {selectedMessage.drop.promptSnapshot && (
                        <span className="text-muted-foreground block text-[11px] truncate">
                          {selectedMessage.drop.promptSnapshot}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => switchTab("drops")}
                      className="text-primary hover:underline text-[11px] font-semibold flex items-center gap-1 shrink-0 ml-2 cursor-pointer"
                    >
                      <span>Drop Dashboard</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* Thoughtful Message Reveal Transition */}
                <motion.div
                  key={selectedMessage.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="py-4 space-y-4"
                >
                  <div className="text-base sm:text-lg font-sans text-foreground leading-relaxed whitespace-pre-wrap select-text">
                    {selectedMessage.decryptedText || (
                      <span className="text-destructive font-mono text-xs">
                        {selectedMessage.decryptionError}
                      </span>
                    )}
                  </div>
                </motion.div>
              </div>

              {/* Reading Pane Bottom: Inline Private Reply Box (Page 8) */}
              <div className="pt-6 border-t border-border/60 space-y-3 mt-8">
                {replySuccessMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{replySuccessMessage}</span>
                  </div>
                )}

                {replyErrorMessage && (
                  <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{replyErrorMessage}</span>
                  </div>
                )}

                {selectedMessage.conversation ? (
                  <div className="space-y-2.5 bg-card border border-border rounded-xl p-4 shadow-xs">
                    <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
                      <span className="flex items-center gap-1.5 text-foreground font-semibold">
                        <Reply className="w-3.5 h-3.5 text-primary" />
                        Write a private reply...
                      </span>
                      <span>Encrypted to sender</span>
                    </div>

                    <textarea
                      rows={3}
                      placeholder="Type a confidential reply to this anonymous sender..."
                      value={inlineReplyText}
                      onChange={(e) => setInlineReplyText(e.target.value)}
                      className="w-full p-3 rounded-lg bg-input/40 border border-border text-foreground text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none transition-all"
                    />

                    <div className="flex items-center justify-between pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setStudioInitial({
                            headline: selectedMessage.decryptedText || "Anonymous Question",
                            body: inlineReplyText.trim() || undefined,
                          });
                          switchTab("studio");
                        }}
                        className="h-8 text-xs font-medium rounded-lg border-border hover:bg-secondary flex items-center gap-1.5 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Open in Studio</span>
                      </Button>
                      <Button
                        onClick={() => handleSendInlineReply(selectedMessage)}
                        disabled={isSendingReply || !inlineReplyText.trim()}
                        className="h-8 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 cursor-pointer"
                      >
                        {isSendingReply ? (
                          "Encrypting..."
                        ) : (
                          <>
                            <Send className="w-3 h-3" />
                            <span>Send Reply</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/50 text-xs text-muted-foreground flex items-center justify-between">
                    <span>The sender opted out of private replies for this message.</span>
                    <span className="font-mono text-[10px]">One-way delivery</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
              <Inbox className="w-10 h-10 mb-3 opacity-40" />
              <p className="text-sm font-semibold text-foreground">Select a message to read</p>
              <p className="text-xs text-muted-foreground mt-1">
                Select a message from the list to view and reply.
              </p>
            </div>
          )}
        </main>
        </>
        )
      ) : (
        <motion.div
          key={activeNav}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="flex-1 flex flex-col min-w-0 overflow-hidden"
        >
          {activeNav === "rooms" ? (
            <SubRoomsView
              onFilterInboxRoom={(id) => {
                setDropFilter(id);
                switchTab("inbox");
              }}
              onOpenStudio={(headline, body) => {
                setStudioInitial({ headline, body });
                switchTab("studio");
              }}
            />
          ) : activeNav === "drops" ? (
            <DropsView
              onFilterInboxDrop={(id) => {
                setDropFilter(id);
                switchTab("inbox");
              }}
              onOpenStudio={(headline, body) => {
                setStudioInitial({ headline, body });
                switchTab("studio");
              }}
            />
          ) : activeNav === "studio" ? (
            <StudioView
              initialHeadline={studioInitial.headline}
              initialBody={studioInitial.body}
            />
          ) : activeNav === "analytics" ? (
            <AnalyticsView
              onNavigateTab={(tab) => switchTab(tab as NavTab)}
            />
          ) : activeNav === "settings" ? (
            <SettingsView />
          ) : null}
        </motion.div>
      )}
      </div>

      {/* Mobile Bottom Navigation Dock: Persistent, no reloads */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border/60 bg-card/95 backdrop-blur-md px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around overflow-x-auto scrollbar-none z-30 select-none">
        {[
          { id: "inbox" as const, label: "Inbox", icon: Inbox, count: unreadCount },
          { id: "rooms" as const, label: "Rooms", icon: DoorOpen },
          { id: "drops" as const, label: "Drops", icon: Radio },
          { id: "studio" as const, label: "Studio", icon: Palette },
          { id: "analytics" as const, label: "Analytics", icon: BarChart3 },
          { id: "settings" as const, label: "Settings", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const isSelected = activeNav === item.id;
          return (
            <button
              key={item.id}
              data-tour={`mobile-${item.id}`}
              type="button"
              onClick={() => switchTab(item.id)}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg transition-colors cursor-pointer ${
                isSelected
                  ? "text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" />
                {item.count !== undefined && item.count > 0 && (
                  <span className="absolute -top-1 -right-2 w-2 h-2 rounded-full bg-primary" />
                )}
              </div>
              <span className="text-[10px]">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Link Kit Modal */}
      {currentIdentity && (
        <LinkKitModal
          handle={currentIdentity.handle}
          displayName={currentIdentity.displayName}
          isOpen={showLinkKit}
          onClose={() => setShowLinkKit(false)}
        />
      )}

      {/* Answer Card Creator Modal */}
      {publishingMessage && currentIdentity && (
        <AnswerCardModal
          spaceId={currentIdentity.spaceId}
          signingPrivateKey={currentIdentity.signing.privateKey}
          initialQuestion={publishingMessage.decryptedText || ""}
          isOpen={!!publishingMessage}
          onClose={() => setPublishingMessage(null)}
        />
      )}

      {/* Pre-Lock Confirmation & Setup Password Modal */}
      <AnimatePresence>
        {showLockModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-card border border-border/80 rounded-2xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-border/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground">
                      {isSpaceProtected ? "Confirm Password to Lock" : "Set a Password to Lock"}
                    </h3>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      Device-Level Protection
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLockModal(false)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                {isSpaceProtected
                  ? "Before locking, please enter your password to confirm you know it so you never get locked out of your space."
                  : "This space does not have a device password yet. Set a password now so you can lock and protect your space on this device."}
              </p>

              {lockModalError && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{lockModalError}</span>
                </div>
              )}

              <form onSubmit={handleConfirmLock} className="space-y-3.5">
                {isSpaceProtected ? (
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1.5">
                      Enter Your Device Password
                    </label>
                    <input
                      type="password"
                      autoFocus
                      required
                      placeholder="Enter password to verify"
                      value={lockConfirmPass}
                      onChange={(e) => setLockConfirmPass(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        Choose Lock Password
                      </label>
                      <input
                        type="password"
                        autoFocus
                        required
                        placeholder="New password (min 4 characters)"
                        value={lockConfirmNewPass}
                        onChange={(e) => setLockConfirmNewPass(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="Re-enter password"
                        value={lockConfirmNewPassRepeat}
                        onChange={(e) => setLockConfirmNewPassRepeat(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-input/40 border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowLockModal(false)}
                    className="rounded-xl text-xs h-9 px-3.5 cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isProcessingLock}
                    className="rounded-xl text-xs font-semibold h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-xs gap-1.5"
                  >
                    {isProcessingLock ? (
                      <span>Verifying...</span>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>{isSpaceProtected ? "Verify & Lock Space" : "Set Password & Lock"}</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Onboarding Product Tour */}
      {currentIdentity && (
        <ProductTour
          isOpen={showTour}
          onOpen={() => setShowTour(true)}
          onClose={handleCloseTour}
          spaceId={currentIdentity.spaceId}
          handle={currentIdentity.handle}
          displayName={currentIdentity.displayName}
          onNavigateTab={(tab) => switchTab(tab as NavTab)}
        />
      )}

      {/* Lightweight Toast Notification with Undo */}
      <AnimatePresence>
        {toastState && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-2xl border border-white/10 dark:border-black/10 flex items-center gap-3 text-xs font-medium"
          >
            <span>{toastState.message}</span>
            {toastState.undoAction && (
              <button
                type="button"
                onClick={() => {
                  toastState.undoAction?.();
                  setToastState(null);
                }}
                className="font-bold text-primary hover:underline cursor-pointer"
              >
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function InboxDashboardPage(props: {
  params: Promise<{ spaceId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <InboxDashboardContent {...props} />
    </Suspense>
  );
}
