import { useEffect, useState } from "react";
import {
  Calendar,
  Mail,
  Music,
  Pause,
  Play,
  Receipt,
  RotateCcw,
  ShieldAlert,
  SkipBack,
  SkipForward,
  Timer,
} from "lucide-react";
import { commsFocusAdapter, type GmailDigestItem } from "../../lib/connectors/commsFocus";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { useApprovalsStore } from "../../kernel/useApprovalsStore";
import { wrapUntrustedContent } from "../../lib/ai/chatClient";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

const PRESET_MINUTES = [25, 50, 90] as const;

export function TimeCommsFocusApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("google_cal"));
  const proposeAction = useApprovalsStore((s) => s.proposeAction);
  const { data: snapshot, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    commsFocusAdapter,
    "google_cal",
  );

  // Focus Timer State
  const [presetMin, setPresetMin] = useState<number>(50);
  const [secondsLeft, setSecondsLeft] = useState<number>(50 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Spotify Mini-Controller State
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [isPlayingMusic, setIsPlayingMusic] = useState<boolean>(false);
  const [emailFilter, setEmailFilter] = useState<"all" | "priority" | "receipt">("all");
  const [queuedEmailId, setQueuedEmailId] = useState<string | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const selectPreset = (mins: number) => {
    setPresetMin(mins);
    setSecondsLeft(mins * 60);
    setTimerRunning(false);
  };

  const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60,
  ).padStart(2, "0")}`;

  const tracks = snapshot?.tracks ?? [];
  const currentTrack = tracks[trackIndex % Math.max(1, tracks.length)];

  const emails = (snapshot?.emails ?? []).filter(
    (e) => emailFilter === "all" || e.category === emailFilter,
  );

  const handleExtractReceipt = (email: GmailDigestItem) => {
    proposeAction({
      toolName: "actual__propose_tx",
      targetAppId: "sat-time-comms-focus",
      sourceChannel: "satellite",
      humanSummary: `Log Gmail receipt "${email.subject}" (${email.extractedAmount ?? "?"} ${email.currency ?? "USD"})`,
      payload: {
        sourceEmail: email.from,
        subject: email.subject,
        amount: email.extractedAmount ? `-${email.extractedAmount}` : "-0.00",
        currency: email.currency ?? "USD",
        untrustedSourceSnippet: wrapUntrustedContent("gmail_receipt", email.untrustedSnippet),
      },
      diffPreview: {
        before: { receiptLogged: false },
        after: {
          receiptLogged: true,
          amount: email.extractedAmount ? `-${email.extractedAmount}` : "-0.00",
          currency: email.currency ?? "USD",
        },
      },
    });
    setQueuedEmailId(email.id);
    window.setTimeout(() => setQueuedEmailId(null), 2600);
  };

  return (
    <SatelliteWindowShell
      icon="clock"
      accentColor="#0EA5E9"
      title="Time, Comms & Focus"
      subtitle="Google Calendar agenda · Gmail untrusted digest · Deep Work timer & Spotify"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "https://calendar.google.com"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="p-4 space-y-4">
        {/* Top Row: Deep Work Timer + Spotify Mini-Controller */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Deep Work Focus Timer */}
          <div
            className="rounded-xl p-4 flex flex-col justify-between gap-3"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                <Timer size={14} style={{ color: "#38BDF8" }} />
                <span>Deep Work Focus Timer</span>
              </div>
              <div className="flex items-center gap-1">
                {PRESET_MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => selectPreset(m)}
                    className="kore-tabular rounded-md px-2 py-0.5 text-[10px] font-medium cursor-pointer"
                    style={{
                      background:
                        presetMin === m ? "var(--kore-accent)" : "var(--kore-surface-3)",
                      color: presetMin === m ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="kore-tabular text-[32px] font-semibold tracking-tight leading-none">
                {formattedTime}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white cursor-pointer hover:opacity-90"
                  style={{ background: "var(--kore-accent)" }}
                >
                  {timerRunning ? <Pause size={12} /> : <Play size={12} />}
                  <span>{timerRunning ? "Pause" : "Start Focus"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset(presetMin)}
                  className="rounded-lg p-1.5 cursor-pointer hover:bg-white/10"
                  style={{
                    background: "var(--kore-surface-3)",
                    color: "var(--kore-text-secondary)",
                  }}
                  aria-label="Reset focus timer"
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </div>
          </div>

          {/* Spotify Focus Mini-Controller */}
          <div
            className="rounded-xl p-4 flex flex-col justify-between gap-3"
            style={{
              background: "var(--kore-surface-2)",
              border: "1px solid var(--kore-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                <Music size={14} style={{ color: "#30D158" }} />
                <span>Spotify Focus Deck</span>
              </div>
              <span className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                {currentTrack?.playlist ?? "Focus Rotation"}
              </span>
            </div>

            {currentTrack && (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold truncate">{currentTrack.title}</div>
                  <div className="text-[11px] truncate" style={{ color: "var(--kore-text-secondary)" }}>
                    {currentTrack.artist} · {currentTrack.bpmLabel}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setTrackIndex((i) => (i - 1 + tracks.length) % Math.max(1, tracks.length))
                    }
                    className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                    style={{ background: "var(--kore-surface-3)" }}
                    aria-label="Previous track"
                  >
                    <SkipBack size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlayingMusic((p) => !p)}
                    className="rounded-full p-2 text-white cursor-pointer hover:opacity-90"
                    style={{ background: "#1DB954" }}
                    aria-label={isPlayingMusic ? "Pause music" : "Play music"}
                  >
                    {isPlayingMusic ? <Pause size={13} /> : <Play size={13} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrackIndex((i) => (i + 1) % Math.max(1, tracks.length))}
                    className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
                    style={{ background: "var(--kore-surface-3)" }}
                    aria-label="Next track"
                  >
                    <SkipForward size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Google Calendar Agenda + Untrusted Gmail Digest */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Daily Agenda */}
          <section className="lg:col-span-5 space-y-2">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold">
              <Calendar size={13} style={{ color: "#38BDF8" }} />
              <span>Today’s Agenda (Dec 26)</span>
            </div>
            <div className="space-y-2">
              {snapshot?.agenda.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl p-3 space-y-1"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="kore-tabular text-[11px] font-semibold"
                      style={{ color: "var(--kore-accent)" }}
                    >
                      {ev.start} – {ev.end}
                    </span>
                    <span
                      className="rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                      style={{
                        background:
                          ev.kind === "Deep Work"
                            ? "rgba(14, 165, 233, 0.16)"
                            : ev.kind === "Meeting"
                              ? "rgba(255, 159, 10, 0.16)"
                              : "rgba(48, 209, 88, 0.14)",
                        color:
                          ev.kind === "Deep Work"
                            ? "#38BDF8"
                            : ev.kind === "Meeting"
                              ? "var(--kore-warning)"
                              : "var(--kore-success)",
                      }}
                    >
                      {ev.kind}
                    </span>
                  </div>
                  <div className="text-[12px] font-medium">{ev.title}</div>
                  <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                    {ev.locationOrLink}
                    {ev.attendees > 1 ? ` · ${ev.attendees} attendees` : ""}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Gmail Priority & Receipt Digest */}
          <section className="lg:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                <Mail size={13} style={{ color: "#F43F5E" }} />
                <span>Gmail Priority & Receipt Digest</span>
              </div>
              <div className="flex items-center gap-1">
                {(["all", "priority", "receipt"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setEmailFilter(f)}
                    className="rounded-md px-2 py-0.5 text-[10px] font-medium capitalize cursor-pointer"
                    style={{
                      background:
                        emailFilter === f ? "var(--kore-accent)" : "var(--kore-surface-2)",
                      color: emailFilter === f ? "#FFFFFF" : "var(--kore-text-secondary)",
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 text-[10px]"
              style={{
                background: "rgba(255, 159, 10, 0.12)",
                color: "var(--kore-warning)",
              }}
            >
              <ShieldAlert size={12} className="shrink-0" />
              <span>
                Untrusted external preview: email bodies are sandboxed with{" "}
                <code>&lt;untrusted_content&gt;</code> before entering AI context.
              </span>
            </div>

            <div className="space-y-2">
              {emails.map((email) => (
                <article
                  key={email.id}
                  className="rounded-xl p-3 space-y-1.5"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold truncate">{email.subject}</div>
                      <div className="text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                        {email.from} · {email.receivedAt}
                      </div>
                    </div>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase shrink-0"
                      style={{
                        background:
                          email.category === "receipt"
                            ? "rgba(48, 209, 88, 0.14)"
                            : "rgba(255, 69, 58, 0.14)",
                        color:
                          email.category === "receipt"
                            ? "var(--kore-success)"
                            : "var(--kore-danger)",
                      }}
                    >
                      {email.category}
                    </span>
                  </div>

                  <p
                    className="rounded-lg px-2.5 py-1.5 text-[11px]"
                    style={{
                      background: "var(--kore-surface-1)",
                      color: "var(--kore-text-secondary)",
                    }}
                  >
                    {email.untrustedSnippet}
                  </p>

                  {email.category === "receipt" && (
                    <div className="flex items-center justify-between pt-0.5">
                      <span
                        className="kore-tabular text-[11px] font-medium"
                        style={{ color: "var(--kore-success)" }}
                      >
                        Detected: ${email.extractedAmount} {email.currency}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleExtractReceipt(email)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-medium text-white cursor-pointer hover:opacity-90"
                        style={{ background: "var(--kore-accent)" }}
                      >
                        <Receipt size={11} />
                        <span>
                          {queuedEmailId === email.id
                            ? "Queued in Approvals"
                            : "Extract Receipt → Approval"}
                        </span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </SatelliteWindowShell>
  );
}
