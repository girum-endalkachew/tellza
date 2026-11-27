"use client";

import React, { useState, useEffect } from "react";
import {
  Bell,
  BellOff,
  Volume2,
  VolumeX,
  Play,
  Check,
  ShieldCheck,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getNotificationPreferences,
  setNotificationPreferences,
  playNotificationChime,
  isPushSupported,
  requestPushPermission,
  type NotificationPreferences,
} from "@/lib/notifications";
import { motion, AnimatePresence } from "framer-motion";

interface NotificationSettingsPopoverProps {
  unreadCount?: number;
}

export function NotificationSettingsPopover({ unreadCount = 0 }: NotificationSettingsPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    soundEnabled: true,
    pushEnabled: true,
    volume: 0.8,
  });
  const [pushStatus, setPushStatus] = useState<NotificationPermission | "unsupported">("default");
  const [isPlayingTest, setIsPlayingTest] = useState(false);

  useEffect(() => {
    setPrefs(getNotificationPreferences());
    if (!isPushSupported()) {
      setPushStatus("unsupported");
    } else {
      setPushStatus(Notification.permission);
    }
  }, []);

  const handleToggleSound = () => {
    const updated = setNotificationPreferences({ soundEnabled: !prefs.soundEnabled });
    setPrefs(updated);
    if (updated.soundEnabled) {
      playNotificationChime("pop");
    }
  };

  const handleTogglePush = async () => {
    if (pushStatus !== "granted") {
      const perm = await requestPushPermission();
      setPushStatus(perm);
      if (perm === "granted") {
        const updated = setNotificationPreferences({ pushEnabled: true });
        setPrefs(updated);
      }
    } else {
      const updated = setNotificationPreferences({ pushEnabled: !prefs.pushEnabled });
      setPrefs(updated);
    }
  };

  const handleTestChime = () => {
    setIsPlayingTest(true);
    playNotificationChime("chime", prefs.volume);
    setTimeout(() => setIsPlayingTest(false), 800);
  };

  const isFullyMuted = !prefs.soundEnabled && (!prefs.pushEnabled || pushStatus !== "granted");

  return (
    <div className="relative">
      {/* Trigger Bell Button */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`h-8 w-8 sm:w-auto sm:px-2.5 rounded-full border-border/80 bg-card/80 hover:bg-card text-foreground shadow-2xs flex items-center gap-1.5 cursor-pointer text-xs font-medium transition-colors relative ${
          isOpen ? "ring-2 ring-primary/30 border-primary/50" : ""
        }`}
        title="Real-time Notification Settings"
      >
        {isFullyMuted ? (
          <BellOff className="w-3.5 h-3.5 text-muted-foreground" />
        ) : (
          <Bell className="w-3.5 h-3.5 text-foreground" />
        )}
        <span className="hidden sm:inline">Alerts</span>

        {/* Live Active Dot or Unread Badge */}
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-primary-foreground font-mono text-[9px] font-bold flex items-center justify-center shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : !isFullyMuted ? (
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute top-1 right-1 sm:static sm:top-auto sm:right-auto animate-pulse" />
        ) : null}
      </Button>

      {/* Popover Card */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop for click outside */}
            <div
              className="fixed inset-0 z-40 bg-transparent"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-10 z-50 w-72 sm:w-80 rounded-2xl bg-card/95 border border-border shadow-2xl p-4 backdrop-blur-md space-y-3.5 text-foreground"
            >
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <div className="flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-primary" />
                  <span className="text-xs font-bold tracking-tight">Real-Time Alerts</span>
                </div>
                <div className="flex items-center gap-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <Radio className="w-2.5 h-2.5 animate-pulse" />
                  <span>Live Sync</span>
                </div>
              </div>

              {/* Sound Chime Control */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {prefs.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-primary" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-muted-foreground" />
                    )}
                    <div>
                      <div className="text-xs font-semibold">Sound Chime</div>
                      <div className="text-[10px] text-muted-foreground">
                        Plays warm crystal chime on message arrival
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className={`w-9 h-5 rounded-full transition-colors cursor-pointer relative p-0.5 ${
                      prefs.soundEnabled ? "bg-primary" : "bg-muted"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                        prefs.soundEnabled ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Test Sound Button */}
                <div className="flex items-center justify-between pl-6 pt-0.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={handleTestChime}
                    disabled={isPlayingTest}
                    className="h-6 px-2 text-[10px] rounded-lg gap-1 font-medium cursor-pointer"
                  >
                    <Play className={`w-2.5 h-2.5 ${isPlayingTest ? "animate-spin" : ""}`} />
                    <span>{isPlayingTest ? "Playing..." : "Preview Chime"}</span>
                  </Button>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    Apple/Satin Crystal Tone
                  </span>
                </div>
              </div>

              {/* Push / Web Notifications */}
              <div className="border-t border-border/50 pt-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold">Desktop Notifications</div>
                    <div className="text-[10px] text-muted-foreground">
                      Alerts when Tellza is minimized or in background
                    </div>
                  </div>
                  {pushStatus === "granted" ? (
                    <button
                      type="button"
                      onClick={handleTogglePush}
                      className={`w-9 h-5 rounded-full transition-colors cursor-pointer relative p-0.5 ${
                        prefs.pushEnabled ? "bg-primary" : "bg-muted"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                          prefs.pushEnabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  ) : pushStatus === "denied" ? (
                    <span className="text-[10px] text-destructive font-mono font-medium">Blocked</span>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleTogglePush}
                      className="h-6 px-2 text-[10px] rounded-lg cursor-pointer bg-primary text-primary-foreground font-semibold"
                    >
                      Enable
                    </Button>
                  )}
                </div>

                {pushStatus === "granted" && prefs.pushEnabled && (
                  <div className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 pl-1">
                    <Check className="w-3 h-3" />
                    <span>Desktop alerts are active</span>
                  </div>
                )}
                {pushStatus === "denied" && (
                  <p className="text-[10px] text-muted-foreground pl-1">
                    Notifications are disabled in browser permissions.
                  </p>
                )}
              </div>

              {/* Footer Note */}
              <div className="border-t border-border/50 pt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-primary" />
                  <span>Zero-knowledge client notifications</span>
                </span>
                <span className="font-mono">Every 5s</span>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
