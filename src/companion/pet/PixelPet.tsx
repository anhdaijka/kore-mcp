import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ALL_PET_STATES,
  usePetStore,
  wirePetKernelListeners,
  type EyeOffset,
  type PetFsmState,
} from "./usePetStore";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";
import {
  TOOL_PROFILES,
  useCompanionChatStore,
} from "../chat/useCompanionChatStore";

const STATE_META: Record<
  PetFsmState,
  { body: string; bodyShade: string; accent: string; eye: string; label: string }
> = {
  idle: {
    body: "#38BDF8",
    bodyShade: "#0284C7",
    accent: "#0A84FF",
    eye: "#E0F2FE",
    label: "Idle",
  },
  observing: {
    body: "#60A5FA",
    bodyShade: "#2563EB",
    accent: "#0A84FF",
    eye: "#FFFFFF",
    label: "Observing",
  },
  listening: {
    body: "#34D399",
    bodyShade: "#059669",
    accent: "#10B981",
    eye: "#A7F3D0",
    label: "Listening",
  },
  thinking: {
    body: "#818CF8",
    bodyShade: "#4F46E5",
    accent: "#6366F1",
    eye: "#C7D2FE",
    label: "Thinking",
  },
  tool_calling: {
    body: "#38BDF8",
    bodyShade: "#0369A1",
    accent: "#0A84FF",
    eye: "#7DD3FC",
    label: "Tool Calling",
  },
  awaiting_approval: {
    body: "#FBBF24",
    bodyShade: "#D97706",
    accent: "#F59E0B",
    eye: "#FEF3C7",
    label: "Awaiting Approval",
  },
  celebrating: {
    body: "#4ADE80",
    bodyShade: "#16A34A",
    accent: "#22C55E",
    eye: "#DCFCE7",
    label: "Celebrating",
  },
  alert: {
    body: "#F87171",
    bodyShade: "#DC2626",
    accent: "#EF4444",
    eye: "#FEE2E2",
    label: "Alert",
  },
};

const INACTIVITY_SLEEP_MS = 90_000;

interface PixelMascotSvgProps {
  state: PetFsmState;
  isSleeping: boolean;
  isBlinking: boolean;
  eyeOffset: EyeOffset;
  size?: number;
}

export function PixelMascotSvg({
  state,
  isSleeping,
  isBlinking,
  eyeOffset,
  size = 44,
}: PixelMascotSvgProps) {
  const meta = STATE_META[state];
  const ex = state === "observing" || state === "idle" ? eyeOffset.x : 0;
  const ey = state === "observing" ? eyeOffset.y : 0;
  const sleepActive = state === "idle" && isSleeping;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className={`pixelated drop-shadow-md ${sleepActive ? "" : `pet-anim-${state}`}`}
      aria-hidden="true"
    >
      {/* Antenna stem & glowing bulb */}
      <rect x="11" y="1" width="2" height="2" fill={meta.accent} />
      <rect x="11" y="1" width="1" height="1" fill="rgba(255,255,255,0.65)" />
      <rect x="11" y="3" width="2" height="2" fill="#0F172A" />

      {/* Outer silhouette (24x24 crisp pixel shell) */}
      <rect x="6" y="5" width="12" height="1" fill="#0F172A" />
      <rect x="5" y="6" width="14" height="12" fill="#0F172A" />
      <rect x="4" y="8" width="16" height="8" fill="#0F172A" />

      {/* Side ear nubs */}
      <rect x="3" y="10" width="1" height="4" fill="#0F172A" />
      <rect x="20" y="10" width="1" height="4" fill="#0F172A" />
      <rect x="4" y="11" width="1" height="2" fill={meta.accent} />
      <rect x="19" y="11" width="1" height="2" fill={meta.accent} />

      {/* Main chassis body fill */}
      <rect x="6" y="6" width="12" height="11" fill={meta.body} />
      <rect x="5" y="8" width="14" height="8" fill={meta.body} />

      {/* Bottom body shading & top specular pixels */}
      <rect x="6" y="16" width="12" height="1" fill={meta.bodyShade} />
      <rect x="6" y="6" width="5" height="1" fill="rgba(255,255,255,0.48)" />
      <rect x="6" y="7" width="2" height="1" fill="rgba(255,255,255,0.28)" />

      {/* Dark OLED Visor Screen */}
      <rect x="6" y="9" width="12" height="6" fill="#0B1120" />
      <rect x="7" y="9" width="10" height="1" fill="#172554" />

      {/* Cute pixel blush cheeks */}
      <rect x="6" y="14" width="1" height="1" fill="rgba(244,114,182,0.55)" />
      <rect x="17" y="14" width="1" height="1" fill="rgba(244,114,182,0.55)" />

      {/* Visor Eyes per FSM State */}
      {sleepActive ? (
        <>
          {/* Closed sleepy eyes */}
          <rect x="8" y="12" width="3" height="1" fill="#94A3B8" />
          <rect x="13" y="12" width="3" height="1" fill="#94A3B8" />
          {/* Floating pixel zZz */}
          <rect x="17" y="2" width="3" height="1" fill="#93C5FD" />
          <rect x="18" y="3" width="1" height="1" fill="#93C5FD" />
          <rect x="17" y="4" width="3" height="1" fill="#93C5FD" />
          <rect x="21" y="0" width="2" height="1" fill="#BAE6FD" />
          <rect x="21" y="1" width="2" height="1" fill="#BAE6FD" />
        </>
      ) : state === "celebrating" ? (
        <>
          {/* Happy ^ ^ pixel eyes */}
          <rect x="8" y="12" width="1" height="1" fill={meta.eye} />
          <rect x="9" y="11" width="1" height="1" fill={meta.eye} />
          <rect x="10" y="12" width="1" height="1" fill={meta.eye} />
          <rect x="13" y="12" width="1" height="1" fill={meta.eye} />
          <rect x="14" y="11" width="1" height="1" fill={meta.eye} />
          <rect x="15" y="12" width="1" height="1" fill={meta.eye} />
          <rect x="11" y="13" width="2" height="1" fill="#4ADE80" />
          {/* Confetti sparkles */}
          <rect x="2" y="2" width="2" height="2" fill="#FBBF24" />
          <rect x="20" y="2" width="2" height="2" fill="#38BDF8" />
          <rect x="1" y="16" width="2" height="2" fill="#F472B6" />
          <rect x="21" y="15" width="2" height="2" fill="#4ADE80" />
        </>
      ) : state === "thinking" ? (
        <>
          {/* Focused asymmetrical thinking eyes */}
          <rect x="8" y="11" width="2" height="2" fill={meta.eye} />
          <rect x="14" y="11" width="3" height="1" fill={meta.eye} />
          {/* Thought bubble pixels top-right */}
          <rect x="18" y="4" width="1" height="1" fill="#C7D2FE" />
          <rect x="20" y="2" width="2" height="2" fill="#E0E7FF" />
          <rect x="22" y="0" width="1" height="1" fill="#818CF8" />
        </>
      ) : state === "tool_calling" ? (
        <>
          {/* Active visor scan eyes + tiny typing paws */}
          <rect x="8" y="11" width="3" height="1" fill={meta.eye} />
          <rect x="13" y="11" width="3" height="1" fill={meta.eye} />
          <rect x="9" y="13" width="6" height="1" fill="#38BDF8" />
          {/* Tiny pixel spark / wrench on right */}
          <rect x="20" y="5" width="3" height="1" fill="#38BDF8" />
          <rect x="21" y="4" width="1" height="3" fill="#BAE6FD" />
        </>
      ) : state === "awaiting_approval" ? (
        <>
          {/* Wide attentive eyes */}
          <rect x="8" y="10" width="2" height="3" fill={meta.eye} />
          <rect x="14" y="10" width="2" height="3" fill={meta.eye} />
          <rect x="9" y="10" width="1" height="1" fill="#FFFFFF" />
          <rect x="15" y="10" width="1" height="1" fill="#FFFFFF" />
          {/* Amber exclamation badge pixels */}
          <rect x="19" y="1" width="3" height="5" fill="#F59E0B" />
          <rect x="20" y="2" width="1" height="2" fill="#0F172A" />
          <rect x="20" y="5" width="1" height="1" fill="#0F172A" />
        </>
      ) : state === "listening" ? (
        <>
          {/* Bright attentive listening eyes */}
          <rect x="8" y="11" width="2" height="2" fill={meta.eye} />
          <rect x="14" y="11" width="2" height="2" fill={meta.eye} />
          {/* Pixel soundwaves on both sides */}
          <rect x="1" y="9" width="1" height="6" fill="#34D399" />
          <rect x="22" y="9" width="1" height="6" fill="#34D399" />
          <rect x="0" y="11" width="1" height="2" fill="#6EE7B7" />
          <rect x="23" y="11" width="1" height="2" fill="#6EE7B7" />
        </>
      ) : state === "alert" ? (
        <>
          {/* Alert X / sharp eyes */}
          <rect x="8" y="10" width="2" height="3" fill={meta.eye} />
          <rect x="14" y="10" width="2" height="3" fill={meta.eye} />
          <rect x="10" y="13" width="4" height="1" fill="#FCA5A5" />
          {/* Red alert beacon */}
          <rect x="19" y="1" width="3" height="6" fill="#EF4444" />
          <rect x="20" y="2" width="1" height="2" fill="#FFFFFF" />
          <rect x="20" y="5" width="1" height="1" fill="#FFFFFF" />
        </>
      ) : isBlinking ? (
        <>
          <rect x="8" y="12" width="3" height="1" fill={meta.eye} />
          <rect x="13" y="12" width="3" height="1" fill={meta.eye} />
        </>
      ) : (
        <>
          {/* Tracking eyes (idle & observing) */}
          <rect x={8 + ex} y={11 + ey} width="2" height="2" fill={meta.eye} />
          <rect x={14 + ex} y={11 + ey} width="2" height="2" fill={meta.eye} />
          <rect x={8 + ex} y={11 + ey} width="1" height="1" fill="#FFFFFF" />
          <rect x={14 + ex} y={11 + ey} width="1" height="1" fill="#FFFFFF" />
        </>
      )}

      {/* Tiny pixel feet */}
      <rect x="7" y="18" width="3" height="3" fill="#0F172A" />
      <rect x="14" y="18" width="3" height="3" fill="#0F172A" />
      <rect x="8" y="19" width="2" height="1" fill={meta.accent} />
      <rect x="14" y="19" width="2" height="1" fill={meta.accent} />
    </svg>
  );
}

interface PixelPetProps {
  placement?: "dock-perch" | "floating";
}

export function PixelPet({ placement = "floating" }: PixelPetProps) {
  const {
    fsmState,
    isSleeping,
    eyeOffset,
    mode,
    position,
    speechBubble,
    activeToolBadge,
    muted,
    hidden,
    toggleChat,
    setChatOpen,
    setFsmState,
    setSleeping,
    setEyeOffset,
    touchActivity,
    setMode,
    setPosition,
    toggleMuted,
    setHidden,
  } = usePetStore();

  const openApp = useWindowManagerStore((s) => s.openApp);
  const focusedWindowId = useWindowManagerStore(
    (s) => s.windows.find((w) => w.isFocused && w.state !== "minimized")?.windowId ?? null,
  );
  const pendingCount = useApprovalsStore(
    (s) => s.actions.filter((a) => a.status === "awaiting_approval").length,
  );
  const { toolProfile, cycleToolProfile, resetSession } = useCompanionChatStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const petButtonRef = useRef<HTMLButtonElement>(null);

  const isPrimaryInstance =
    (placement === "dock-perch" && mode === "docked" && !hidden) ||
    (placement === "floating" && mode === "free" && !hidden);

  useEffect(() => {
    wirePetKernelListeners();
  }, []);

  // Occasional natural blink in idle
  useEffect(() => {
    if (!isPrimaryInstance) return;
    const interval = window.setInterval(() => {
      if (usePetStore.getState().fsmState === "idle" && !usePetStore.getState().isSleeping) {
        setIsBlinking(true);
        window.setTimeout(() => setIsBlinking(false), 150);
      }
    }, 4600);
    return () => window.clearInterval(interval);
  }, [isPrimaryInstance]);

  // Sleep (zZz) after inactivity while idle
  useEffect(() => {
    if (!isPrimaryInstance) return;
    const checkSleep = window.setInterval(() => {
      const s = usePetStore.getState();
      if (
        s.fsmState === "idle" &&
        !s.isSleeping &&
        Date.now() - s.lastActivityAt >= INACTIVITY_SLEEP_MS
      ) {
        setSleeping(true);
      }
    }, 10_000);
    return () => window.clearInterval(checkSleep);
  }, [isPrimaryInstance, setSleeping]);

  // Brief observing glance when user focuses a different OS Window
  useEffect(() => {
    if (!isPrimaryInstance || !focusedWindowId) return;
    const s = usePetStore.getState();
    if (s.fsmState === "idle") {
      setFsmState("observing", null, null);
      const timer = window.setTimeout(() => {
        if (usePetStore.getState().fsmState === "observing") {
          setFsmState("idle", null, null);
        }
      }, 900);
      return () => window.clearTimeout(timer);
    }
  }, [focusedWindowId, isPrimaryInstance, setFsmState]);

  // Cursor eye-tracking (throttled via requestAnimationFrame)
  useEffect(() => {
    if (!isPrimaryInstance) return;
    let rafId = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const rect = petButtonRef.current?.getBoundingClientRect();
        if (!rect) return;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const nextX: -1 | 0 | 1 = dx < -48 ? -1 : dx > 48 ? 1 : 0;
        const nextY: -1 | 0 | 1 = dy < -48 ? -1 : dy > 48 ? 1 : 0;
        const current = usePetStore.getState().eyeOffset;
        if (current.x !== nextX || current.y !== nextY) {
          setEyeOffset({ x: nextX, y: nextY });
        }
      });
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [isPrimaryInstance, setEyeOffset]);

  // Coordinate rendering between Dock perch and Floating free-roam canvas
  if (placement === "floating") {
    if (hidden || mode === "docked") return null;
  }

  if (placement === "dock-perch" && (hidden || mode === "free")) {
    return (
      <button
        type="button"
        onClick={() => {
          if (hidden) {
            setHidden(false);
            setMode("docked");
          } else {
            toggleChat();
          }
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          setHidden(false);
          setMode("docked");
        }}
        title={
          hidden
            ? "Restore Kore Pet to Dock Perch"
            : "Pet is roaming free — click for Chat, right-click to dock back"
        }
        aria-label={hidden ? "Restore Kore Pet" : "Open Pet Command Sheet"}
        className="flex h-10 w-10 items-center justify-center rounded-[11px] cursor-pointer transition-colors"
        style={{
          background: "var(--kore-surface-1)",
          border: "1px dashed var(--kore-border-strong)",
          color: "var(--kore-text-muted)",
        }}
      >
        <span className="opacity-55 scale-75">
          <PixelMascotSvg
            state="idle"
            isSleeping={false}
            isBlinking={false}
            eyeOffset={{ x: 0, y: 0 }}
            size={32}
          />
        </span>
      </button>
    );
  }

  const isDocked = placement === "dock-perch";

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    touchActivity();
    if (!isDocked && mode === "free") {
      const wrapperEl = wrapperRef.current;
      if (!wrapperEl) return;

      const startX = e.clientX;
      const startY = e.clientY;
      const baseX = position.x;
      const baseY = position.y;
      let moved = false;
      let rafId = 0;
      let finalX = baseX;
      let finalY = baseY;

      const flushTransform = () => {
        rafId = 0;
        wrapperEl.style.transform = `translate3d(${finalX - baseX}px, ${finalY - baseY}px, 0)`;
      };

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
          moved = true;
          wrapperEl.style.willChange = "transform";
          document.documentElement.setAttribute("data-os-dragging", "true");
        }
        if (!moved) return;
        finalX = Math.max(8, Math.min(window.innerWidth - 68, baseX + dx));
        finalY = Math.max(36, Math.min(window.innerHeight - 68, baseY + dy));
        if (!rafId) {
          rafId = window.requestAnimationFrame(flushTransform);
        }
      };

      const onUp = () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        wrapperEl.style.transform = "";
        wrapperEl.style.willChange = "";
        document.documentElement.removeAttribute("data-os-dragging");
        if (moved) {
          setPosition({ x: finalX, y: finalY });
        } else {
          toggleChat();
        }
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    } else {
      toggleChat();
    }
  };

  const activeProfileLabel =
    TOOL_PROFILES.find((p) => p.id === toolProfile)?.label ?? toolProfile;

  return (
    <div
      ref={wrapperRef}
      className={
        isDocked
          ? "relative flex flex-col items-end select-none"
          : "fixed z-45 flex flex-col items-end select-none touch-none"
      }
      style={isDocked ? undefined : { left: position.x, top: position.y }}
    >
      {/* Active Tool Pill (shown in BOTH docked and free-roam modes during tool_calling) */}
      <AnimatePresence>
        {activeToolBadge && (
          <motion.span
            key="pet-tool-badge"
            initial={{ opacity: 0, y: 4, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.92 }}
            transition={{ duration: 0.16 }}
            className={`kore-mono whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-semibold shadow-sm ${
              isDocked ? "absolute bottom-12 right-0" : "mb-1"
            }`}
            style={{
              background:
                fsmState === "awaiting_approval"
                  ? "var(--kore-warning-soft)"
                  : "var(--kore-popover-bg)",
              color:
                fsmState === "awaiting_approval"
                  ? "var(--kore-warning)"
                  : "var(--kore-accent)",
              border:
                fsmState === "awaiting_approval"
                  ? "1px solid var(--kore-warning)"
                  : "1px solid var(--kore-border-strong)",
              backdropFilter: "blur(20px)",
            }}
          >
            {activeToolBadge}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Brief Apple-Glass Speech Bubble */}
      <AnimatePresence>
        {!muted && speechBubble && (
          <motion.button
            key="pet-bubble"
            type="button"
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.92 }}
            transition={{ type: "spring", bounce: 0.15, duration: 0.22 }}
            onClick={() => {
              if (fsmState === "awaiting_approval") {
                setChatOpen(true);
              } else {
                toggleChat();
              }
            }}
            className={`kore-glass-popover max-w-[230px] truncate rounded-xl px-2.5 py-1 text-[11px] font-medium cursor-pointer origin-bottom-right ${
              isDocked
                ? activeToolBadge
                  ? "absolute bottom-20 right-0"
                  : "absolute bottom-12 right-0"
                : "mb-1.5"
            }`}
            style={{ color: "var(--kore-text-primary)" }}
          >
            {speechBubble}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Pet Hit Target */}
      <motion.button
        ref={petButtonRef}
        type="button"
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", bounce: 0, duration: 0.18 }}
        onPointerDown={handlePointerDown}
        onMouseEnter={() => {
          touchActivity();
          if (fsmState === "idle") setFsmState("observing", null, null);
        }}
        onMouseLeave={() => {
          if (fsmState === "observing") setFsmState("idle", null, null);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          touchActivity();
          setMenuOpen((v) => !v);
        }}
        title={`Kore Pet — ${
          isSleeping && fsmState === "idle" ? "Sleeping (zZz)" : STATE_META[fsmState].label
        } (Click for Chat, right-click for menu)`}
        aria-label={`Kore AI Companion — ${STATE_META[fsmState].label}`}
        className={`relative flex items-center justify-center cursor-pointer focus-visible:outline-none ${
          isDocked ? "h-10 w-10 rounded-[11px]" : "h-14 w-14 rounded-2xl"
        }`}
        style={{
          background: isDocked ? "var(--kore-surface-2)" : "var(--kore-dock-bg)",
          border:
            fsmState === "awaiting_approval"
              ? "1px solid var(--kore-warning)"
              : fsmState === "alert"
                ? "1px solid var(--kore-danger)"
                : "1px solid var(--kore-border-strong)",
          backdropFilter: isDocked ? undefined : "blur(18px)",
        }}
      >
        <PixelMascotSvg
          state={fsmState}
          isSleeping={isSleeping}
          isBlinking={isBlinking}
          eyeOffset={eyeOffset}
          size={isDocked ? 36 : 48}
        />
        {pendingCount > 0 && (
          <span
            className="kore-tabular absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white shadow"
            style={{ background: "var(--kore-warning)" }}
          >
            {pendingCount}
          </span>
        )}
      </motion.button>

      {/* Right-click Context Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="pet-context-menu"
            role="menu"
            initial={{ opacity: 0, scale: 0.94, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 4 }}
            transition={{ type: "spring", bounce: 0, duration: 0.18 }}
            className="kore-glass-popover absolute bottom-14 right-0 z-50 w-56 rounded-xl p-1.5 text-[12px] origin-bottom-right"
            onMouseLeave={() => setMenuOpen(false)}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                toggleChat();
                setMenuOpen(false);
              }}
              className="kore-hover-surface w-full rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
            >
              Open Command Sheet (⌘J)
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setChatOpen(false);
                openApp("system-companion");
                setMenuOpen(false);
              }}
              className="kore-hover-surface w-full rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
            >
              Open as OS Window
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                resetSession();
                setFsmState("idle", "Fresh session ready.", null);
                setMenuOpen(false);
              }}
              className="kore-hover-surface w-full rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
            >
              New Session
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const next = cycleToolProfile();
                const label =
                  TOOL_PROFILES.find((p) => p.id === next)?.label ?? next;
                setFsmState("observing", `Profile: ${label}`, null);
                setMenuOpen(false);
              }}
              className="kore-hover-surface flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
            >
              <span>Tool Profile</span>
              <span className="text-[10px]" style={{ color: "var(--kore-accent)" }}>
                {activeProfileLabel}
              </span>
            </button>

            <div
              className="my-1 h-px"
              style={{ background: "var(--kore-border)" }}
            />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMode(mode === "docked" ? "free" : "docked");
                setMenuOpen(false);
              }}
              className="kore-hover-surface w-full rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
            >
              {mode === "docked" ? "Switch to Free-Roam" : "Perch in Dock"}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                toggleMuted();
                setMenuOpen(false);
              }}
              className="kore-hover-surface w-full rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
            >
              {muted ? "Unmute Bubbles" : "Mute Bubbles"}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (fsmState === "idle" && !isSleeping) {
                  setSleeping(true);
                } else {
                  const idx = ALL_PET_STATES.indexOf(fsmState);
                  const next = ALL_PET_STATES[(idx + 1) % ALL_PET_STATES.length];
                  setFsmState(
                    next,
                    `State: ${STATE_META[next].label}`,
                    next === "tool_calling" ? "fin_lite__propose_tx" : null,
                  );
                }
                setMenuOpen(false);
              }}
              className="kore-hover-surface w-full rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
            >
              Demo Next FSM State ({ALL_PET_STATES.length} + zZz)
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setHidden(true);
                setMenuOpen(false);
              }}
              className="kore-hover-surface w-full rounded-lg px-2.5 py-1.5 text-left cursor-pointer"
              style={{ color: "var(--kore-text-muted)" }}
            >
              Hide Pet (Restore in Dock)
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
