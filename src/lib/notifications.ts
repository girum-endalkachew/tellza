/**
 * Tellza Real-Time Notification & Audio Chime System
 * Zero-dependency Web Audio API sound synthesis and browser Web Notifications.
 */

export interface NotificationPreferences {
  soundEnabled: boolean;
  pushEnabled: boolean;
  volume: number; // 0 to 1
}

const PREF_KEY = "tellza_notification_prefs_v1";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Retrieve user notification preferences from localStorage.
 */
export function getNotificationPreferences(): NotificationPreferences {
  if (typeof window === "undefined" || !window.localStorage) {
    return { soundEnabled: true, pushEnabled: true, volume: 0.8 };
  }
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {}
  return { soundEnabled: true, pushEnabled: true, volume: 0.8 };
}

/**
 * Save user notification preferences to localStorage.
 */
export function setNotificationPreferences(prefs: Partial<NotificationPreferences>): NotificationPreferences {
  const current = getNotificationPreferences();
  const updated = { ...current, ...prefs };
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(updated));
    } catch {}
  }
  return updated;
}

/**
 * Synthesizes a luxury crystal chime notification using Web Audio API.
 * Frequencies:
 * - "chime": Warm D5 (587.3 Hz) to A5 (880 Hz) harmonic bell
 * - "pop": Subtle soft marimba pop (659.25 Hz)
 */
export function playNotificationChime(tone: "chime" | "pop" = "chime", customVolume?: number) {
  const prefs = getNotificationPreferences();
  if (!prefs.soundEnabled && customVolume === undefined) return;

  const vol = customVolume !== undefined ? customVolume : prefs.volume;
  if (vol <= 0) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(vol * 0.35, now);
    masterGain.connect(ctx.destination);

    if (tone === "chime") {
      // Harmonic 1: 587.33 Hz (D5) - soft warm base
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(587.33, now);

      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.7, now + 0.02);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc1.connect(gain1);
      gain1.connect(masterGain);
      osc1.start(now);
      osc1.stop(now + 0.45);

      // Harmonic 2: 880 Hz (A5) - crystal bell top
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(880, now + 0.08);

      gain2.gain.setValueAtTime(0, now);
      gain2.gain.setValueAtTime(0, now + 0.08);
      gain2.gain.linearRampToValueAtTime(0.85, now + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      osc2.connect(gain2);
      gain2.connect(masterGain);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.65);

      // Shimmer 3: 1318.51 Hz (E6) - gentle sparkle
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = "sine";
      osc3.frequency.setValueAtTime(1318.51, now + 0.15);

      gain3.gain.setValueAtTime(0, now);
      gain3.gain.setValueAtTime(0, now + 0.15);
      gain3.gain.linearRampToValueAtTime(0.4, now + 0.17);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

      osc3.connect(gain3);
      gain3.connect(masterGain);
      osc3.start(now + 0.15);
      osc3.stop(now + 0.7);
    } else {
      // Pop tone for small actions
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(659.25, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);

      gain.gain.setValueAtTime(0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  } catch (err) {
    console.warn("Audio chime could not play:", err);
  }
}

/**
 * Check if the browser supports Desktop Web Notifications.
 */
export function isPushSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

/**
 * Request notification permission from the user.
 */
export async function requestPushPermission(): Promise<NotificationPermission> {
  if (!isPushSupported()) return "denied";
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return "denied";
  }
}

/**
 * Trigger a browser desktop notification when a new message arrives.
 */
export function showPushNotification(title: string, body: string, onClick?: () => void) {
  if (!isPushSupported()) return null;
  if (Notification.permission !== "granted") return null;

  const prefs = getNotificationPreferences();
  if (!prefs.pushEnabled) return null;

  try {
    const notification = new Notification(title, {
      body,
      icon: "/icon.png",
      badge: "/icon.png",
      tag: "tellza-new-message",
    });

    if (onClick) {
      notification.onclick = () => {
        window.focus();
        onClick();
        notification.close();
      };
    }

    // Auto-close after 6 seconds
    setTimeout(() => {
      try {
        notification.close();
      } catch {}
    }, 6000);

    return notification;
  } catch (err) {
    console.warn("Could not display push notification:", err);
    return null;
  }
}

/**
 * Dynamically updates document title with unread badge count.
 * E.g. "(3) Tellza • Inbox" or restores default "Tellza — Say it. Stay unknown."
 */
export function updateTabBadge(unreadCount: number, baseTitle = "Tellza • Inbox") {
  if (typeof document === "undefined") return;
  if (unreadCount > 0) {
    document.title = `(${unreadCount}) ${baseTitle}`;
  } else {
    document.title = baseTitle;
  }
}
