"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "next-auth";
import { SessionProvider, signOut, useSession } from "next-auth/react";
import { adminIdleTimeoutMs } from "@/lib/admin-session";
import { createAdminIdleTimer } from "@/lib/admin-idle-timer";

const activityKey = "ojomo.admin.lastActivity";
const pulseIntervalMs = 60_000;
const retryIntervalMs = 10_000;
type AdminSession = Session & {
  idleExpiresAt?: number;
  idleTimeoutMinutes?: number;
  verificationUnavailable?: boolean;
};

function IdleGuard({ children }: { children: React.ReactNode }) {
  const { data, status, update } = useSession();
  const session = data as AdminSession | null;
  const [expired, setExpired] = useState(false);
  const loggingOut = useRef(false);
  const updateRef = useRef(update);
  const lastPulse = useRef(0);
  const lastInteraction = useRef(0);
  const nextPulseAt = useRef(0);
  const inFlight = useRef(false);
  const scheduleNextPulse = useRef<(() => void) | undefined>(undefined);
  const deadline = session?.idleExpiresAt;
  const timeoutMs = adminIdleTimeoutMs(session?.idleTimeoutMinutes);
  const unavailable = session?.verificationUnavailable === true;
  const identity = session?.user as { id?: string; role?: string } | undefined;
  const valid = Boolean(identity?.id && identity.role && typeof deadline === "number");

  useEffect(() => { updateRef.current = update; }, [update]);

  const expire = useCallback((idle: boolean) => {
    if (loggingOut.current) return;
    loggingOut.current = true;
    setExpired(true);
    const loginUrl = idle ? `/admin/login?reason=idle&minutes=${timeoutMs / 60_000}` : "/admin/login";
    const fallback = window.setTimeout(() => window.location.replace(loginUrl), 5_000);
    void signOut({ redirect: false }).catch(() => undefined).finally(() => {
      window.clearTimeout(fallback);
      window.location.replace(loginUrl);
    });
  }, [timeoutMs]);

  useEffect(() => {
    if (status === "unauthenticated" || (status === "authenticated" && !valid && !unavailable)) {
      expire(session?.expires === new Date(0).toISOString());
    }
  }, [expire, session?.expires, status, unavailable, valid]);

  useEffect(() => {
    if (typeof deadline !== "number" || expired) return;
    const readSharedActivity = () => {
      try { return Number(window.localStorage.getItem(activityKey)); } catch { return NaN; }
    };
    const monitor = createAdminIdleTimer({ lastActivity: deadline - timeoutMs, timeoutMs, onExpire: () => expire(true), readSharedActivity });
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedulePulse = () => {
      if (stopped || loggingOut.current || inFlight.current || timer !== undefined) return;
      const hasPendingActivity = lastInteraction.current > lastPulse.current && Date.now() - lastInteraction.current < timeoutMs;
      if (!unavailable && !hasPendingActivity) return;
      timer = setTimeout(() => {
        timer = undefined;
        void pulse();
      }, Math.max(0, nextPulseAt.current - Date.now()));
    };
    const pulse = async () => {
      if (!monitor.check()) return;
      const interaction = lastInteraction.current;
      const hasActivity = interaction > lastPulse.current && Date.now() - interaction < timeoutMs;
      inFlight.current = true;
      try {
        const renewed = await updateRef.current({ activity: hasActivity }) as AdminSession | null | undefined;
        if (renewed && hasActivity) lastPulse.current = interaction;
        nextPulseAt.current = Date.now() + (renewed && !renewed.verificationUnavailable ? pulseIntervalMs : retryIntervalMs);
      } catch {
        nextPulseAt.current = Date.now() + retryIntervalMs;
      } finally {
        inFlight.current = false;
        scheduleNextPulse.current?.();
      }
    };
    const activity = (event: Event) => {
      if (!event.isTrusted || document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastInteraction.current < 1_000 || !monitor.activity()) return;
      lastInteraction.current = now;
      try { window.localStorage.setItem(activityKey, String(now)); } catch { /* Single-tab expiry still works. */ }
      schedulePulse();
    };
    const check = () => { monitor.check(); };
    const storage = (event: StorageEvent) => { if (event.key === activityKey) check(); };
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "input", "click"];
    events.forEach((name) => window.addEventListener(name, activity, { passive: true, capture: true }));
    window.addEventListener("focus", check);
    window.addEventListener("storage", storage);
    document.addEventListener("visibilitychange", check);
    scheduleNextPulse.current = schedulePulse;
    schedulePulse();
    return () => {
      scheduleNextPulse.current = undefined;
      stopped = true;
      monitor.stop();
      if (timer !== undefined) clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, activity, true));
      window.removeEventListener("focus", check);
      window.removeEventListener("storage", storage);
      document.removeEventListener("visibilitychange", check);
    };
  }, [deadline, expire, expired, timeoutMs, unavailable]);

  if (expired || (status !== "loading" && !valid && !unavailable)) return <main className="flex min-h-screen items-center justify-center bg-midnight text-platinum"><p role="status">Returning to sign in…</p></main>;
  if (!valid && !unavailable) return <main className="flex min-h-screen items-center justify-center bg-midnight text-platinum"><p role="status">Checking your session…</p></main>;
  return <>
    {unavailable && <main className="flex min-h-screen items-center justify-center bg-midnight text-platinum"><p role="status">Reconnecting to your admin session…</p></main>}
    <div hidden={unavailable}>{children}</div>
  </>;
}

export default function AdminSessionBoundary({ children }: { children: React.ReactNode }) {
  return <SessionProvider refetchInterval={0} refetchOnWindowFocus={false}><IdleGuard>{children}</IdleGuard></SessionProvider>;
}
