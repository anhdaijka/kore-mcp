import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ALL_PET_STATES,
  usePetStore,
  wirePetKernelListeners,
  type PetFsmState,
} from "./usePetStore";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { useWindowManagerStore } from "../../kernel/useWindowManagerStore";

const STATE_META: Record<PetFsmState, { body: string; accent: string; label: string }> = {
  idle: { body: "#38BDF8", accent: "#0A84FF", label: "Idle" },
  observing: { body: "#60A5FA", accent: "#2563EB", label: "Observing" },
  listening: { body: "#34D399", accent: "#059669", label: "Listening" },
  thinking: { body: "#818CF8", accent: "#4F46E5", label: "Thinking..." },
  tool_calling: { body: "#0A84FF", accent: "#0284C7", label: "Tool Call" },
  awaiting_approval: { body: "#FBBF24", accent: "#D97706", label: "Approval" },
  celebrating: { body: "#4ADE80", accent: "#16A34A", label: "Yay!" },
  alert: { body: "#F87171", accent: "#DC2626", label: "Alert!" },
};

function PixelMascotSvg({ state }: { state: PetFsmState }) {
  const meta = STATE_META[state];
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`pixelated drop-shadow-md pet-anim-${state}`}
      aria-hidden="true"
    >
      {/* Antenna */}
      <rect x="7" y="1" width="2" height="2" fill={state === "awaiting_approval" || state === "alert" ? meta.accent : "#E2E8F0"} />
      <rect x="7" y="0" width="2" height="1" fill={meta.accent} />

      {/* Head / Body shell */}
      <rect x="3" y="3" width="10" height="9" fill="#0F172A" />
      <rect x="2" y="4" width="12" height="7" fill="#0F172A" />
      <rect x="3" y="4" width="10" height="7" fill={meta.body} />
      <rect x="4" y="3" width="8" height="1" fill={meta.body} />

      {/* Top specular pixels */}
      <rect x="4" y="4" width="4" height="1" fill="rgba(255,255,255,0.45)" />

      {/* Visor screen */}
      <rect x="4" y="6" width="8" height="4" fill="#0B1120" />

      {/* Eyes per FSM state */}
      {state === "celebrating" ? (
        <>
          <rect x="5" y="7" width="1" height="1" fill="#4ADE80" />
          <rect x="6" y="8" width="1" height="1" fill="#4ADE80" />
          <rect x="9" y="8" width="1" height="1" fill="#4ADE80" />
          <rect x="10" y="7" width="1" height="1" fill="#4ADE80" />
        </>
      ) : state === "thinking" ? (
        <>
          <rect x="5" y="7" width="2" height="2" fill="#A5B4FC" />
          <rect x="9" y="7" width="2" height="1" fill="#A5B4FC" />
          <rect x="12" y="2" width="1" height="1" fill="#E0E7FF" />
          <rect x="14" y="1" width="1" height="1" fill="#E0E7FF" />
        </>
      ) : state === "observing" ? (
        <>
          <rect x="6" y="7" width="1" height="2" fill="#FFFFFF" />
          <rect x="10" y="7" width="1" height="2" fill="#FFFFFF" />
        </>
      ) : state === "alert" ? (
        <>
          <rect x="5" y="7" width="2" height="2" fill="#FCA5A5" />
          <rect x="9" y="7" width="2" height="2" fill="#FCA5A5" />
          <rect x="13" y="2" width="1" height="3" fill="#EF4444" />
          <rect x="13" y="6" width="1" height="1" fill="#EF4444" />
        </>
      ) : state === "awaiting_approval" ? (
        <>
          <rect x="5" y="7" width="2" height="2" fill="#FDE68A" />
          <rect x="9" y="7" width="2" height="2" fill="#FDE68A" />
          <rect x="13" y="1" width="2" height="3" fill="#F59E0B" />
          <rect x="13" y="5" width="2" height="1" fill="#FDE68A" />
        </>
      ) : state === "listening" ? (
        <>
          <rect x="5" y="7" width="2" height="2" fill="#6EE7B7" />
          <rect x="9" y="7" width="2" height="2" fill="#6EE7B7" />
          <rect x="1" y="6" width="1" height="3" fill="#34D399" />
          <rect x="14" y="5" width="1" height="5" fill="#34D399" />
        </>
      ) : state === "tool_calling" ? (
        <>
          <rect x="5" y="7" width="2" height="1" fill="#38BDF8" />
          <rect x="9" y="7" width="2" height="1" fill="#38BDF8" />
          <rect x="6" y="9" width="4" height="1" fill="#7DD3FC" />
        </>
      ) : (
        <>
          <rect x="5" y="7" width="2" height="2" fill="#E0F2FE" />
          <rect x="9" y="7" width="2" height="2" fill="#E0F2FE" />
        </>
      )}

      {/* Tiny feet */}
      <rect x="4" y="12" width="2" height="2" fill="#0F172A" />
      <rect x="10" y="12" width="2" height="2" fill="#0F172A" />
      <rect x="4" y="12" width="2" height="1" fill={meta.accent} />
      <rect x="10" y="12" width="2" height="1" fill={meta.accent} />

      {/* Celebrating confetti sparkles */}
      {state === "celebrating" && (
        <>
          <rect x="1" y="2" width="1" height="1" fill="#FBBF24" />
          <rect x="14" y="2" width="1" height="1" fill="#38BDF8" />
          <rect x="2" y="11" width="1" height="1" fill="#F472B6" />
          <rect x="13" y="10" width="1" height="1" fill="#4ADE80" />
        </>
      )}
    </svg>
  );
}

export function PixelPet() {
  const {
    fsmState,
    mode,
    position,
    speechBubble,
    activeToolBadge,
    muted,
    hidden,
    toggleChat,
    setFsmState,
    setMode,
    setPosition,
    toggleMuted,
    setHidden,
  } = usePetStore();
  const openApp = useWindowManagerStore((s) => s.openApp);
  const pendingCount = useApprovalsStore(
    (s) => s.actions.filter((a) => a.status === "awaiting_approval").length,
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const dragStart = useRef<{ mx: number; my: number; px: number; py: number; moved: boolean } | null>(null);

  useEffect(() => {
    wirePetKernelListeners();
  }, []);

  if (hidden) return null;

  const containerStyle =
    mode === "docked"
      ? { right: 24, bottom: 20 }
      : { left: position.x, top: position.y };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if (mode === "free") {
      dragStart.current = {
        mx: e.clientX,
        my: e.clientY,
        px: position.x,
        py: position.y,
        moved: false,
      };
      const onMove = (ev: MouseEvent) => {
        if (!dragStart.current) return;
        const dx = ev.clientX - dragStart.current.mx;
        const dy = ev.clientY - dragStart.current.my;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragStart.current.moved = true;
        setPosition({
          x: Math.max(8, Math.min(window.innerWidth - 68, dragStart.current.px + dx)),
          y: Math.max(36, Math.min(window.innerHeight - 68, dragStart.current.py + dy)),
        });
      };
      const onUp = () => {
        const moved = dragStart.current?.moved;
        dragStart.current = null;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        if (!moved) toggleChat();
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    } else {
      toggleChat();
    }
  };

  return (
    <div
      className="fixed z-45 flex flex-col items-end select-none"
      style={containerStyle}
    >
      {/* Speech Bubble Pill */}
      <AnimatePresence>
        {!muted && speechBubble && (
          <motion.button
            key="pet-bubble"
            type="button"
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.92 }}
            transition={{ type: "spring", bounce: 0.15, duration: 0.24 }}
            onClick={() => {
              if (fsmState === "awaiting_approval") openApp("system-approvals");
              else toggleChat();
            }}
            className="kore-glass-popover mb-1.5 max-w-[210px] truncate rounded-xl px-2.5 py-1 text-[11px] font-medium cursor-pointer origin-bottom-right"
            style={{ color: "var(--kore-text-primary)" }}
          >
            {speechBubble}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Active Tool Badge */}
      <AnimatePresence>
        {activeToolBadge && (
          <motion.span
            key="pet-tool-badge"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="kore-mono mb-1 rounded-md px-1.5 py-0.5 text-[9px] font-medium"
            style={{
              background: "var(--kore-accent-soft)",
              color: "var(--kore-accent)",
              border: "1px solid var(--kore-border)",
            }}
          >
            {activeToolBadge}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Pet Hit Target */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", bounce: 0, duration: 0.2 }}
        onMouseDown={handleMouseDown}
        onMouseEnter={() => {
          if (fsmState === "idle") setFsmState("observing", null, null);
        }}
        onMouseLeave={() => {
          if (fsmState === "observing") setFsmState("idle", null, null);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenuOpen((v) => !v);
        }}
        title={`Kore Pet — ${STATE_META[fsmState].label} (Click to chat, right-click for menu)`}
        className="relative flex h-14 w-14 items-center justify-center rounded-2xl cursor-pointer focus:outline-none"
        style={{
          background: "var(--kore-dock-bg)",
          border: "1px solid var(--kore-border-strong)",
          backdropFilter: "blur(18px)",
        }}
      >
        <PixelMascotSvg state={fsmState} />
        {pendingCount > 0 && (
          <span
            className="kore-tabular absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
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
            initial={{ opacity: 0, scale: 0.94, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 4 }}
            transition={{ type: "spring", bounce: 0, duration: 0.18 }}
            className="kore-glass-popover absolute bottom-16 right-0 w-48 rounded-xl p-1.5 text-[12px] origin-bottom-right"
            onMouseLeave={() => setMenuOpen(false)}
          >
          <button
            type="button"
            onClick={() => {
              toggleChat();
              setMenuOpen(false);
            }}
            className="w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 cursor-pointer"
          >
            Open Command Sheet (⌘J)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode(mode === "docked" ? "free" : "docked");
              setMenuOpen(false);
            }}
            className="w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 cursor-pointer"
          >
            Mode: {mode === "docked" ? "Switch to Free-Roam" : "Dock to Corner"}
          </button>
          <button
            type="button"
            onClick={() => {
              toggleMuted();
              setMenuOpen(false);
            }}
            className="w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 cursor-pointer"
          >
            {muted ? "Unmute Bubbles" : "Mute Bubbles"}
          </button>
          <button
            type="button"
            onClick={() => {
              const idx = ALL_PET_STATES.indexOf(fsmState);
              const next = ALL_PET_STATES[(idx + 1) % ALL_PET_STATES.length];
              setFsmState(next, `State: ${STATE_META[next].label}`, next === "tool_calling" ? "demo__tool" : null);
              setMenuOpen(false);
            }}
            className="w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 cursor-pointer"
          >
            Demo Next FSM State ({ALL_PET_STATES.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setHidden(true);
              setMenuOpen(false);
            }}
            className="w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 cursor-pointer"
            style={{ color: "var(--kore-text-muted)" }}
          >
            Hide Pet (Restore in Settings)
          </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
