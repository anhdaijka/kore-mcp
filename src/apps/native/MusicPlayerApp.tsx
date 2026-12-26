import { useEffect, useRef, useState } from "react";
import {
  Disc3,
  FolderUp,
  Headphones,
  Link2,
  ListMusic,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  BUILTIN_TRACKS,
  osAudioRuntime,
  SOUNDSCAPE_CHANNELS,
  useOsAudioStore,
  type AudioSourceKind,
} from "../../lib/audio/osAudioEngine";
import { useEffectiveReducedMotion } from "../../kernel/useThemeStore";

type MusicTab = "soundscapes" | "library";

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function sourceBadgeLabel(kind: AudioSourceKind): string {
  if (kind === "soundscape") return "Web Audio Synth";
  if (kind === "local_file") return "Local File";
  return "Stream URL";
}

export function MusicPlayerApp() {
  const [tab, setTab] = useState<MusicTab>("soundscapes");
  const [streamTitle, setStreamTitle] = useState("");
  const [streamUrl, setStreamUrl] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useEffectiveReducedMotion();

  const {
    tracks,
    currentTrackId,
    isPlaying,
    volume,
    muted,
    shuffle,
    repeat,
    currentTimeSec,
    durationSec,
    mix,
    error,
    togglePlay,
    selectTrack,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    setChannelGain,
    addLocalFiles,
    addStreamUrl,
    removeTrack,
  } = useOsAudioStore();

  const activeTrack =
    tracks.find((t) => t.id === currentTrackId) ?? BUILTIN_TRACKS[0];

  // Live 30fps spectrum visualizer canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    const barCount = 24;

    const draw = (now: number) => {
      if (isPlaying && !reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
      if (now - lastDraw < 33 && isPlaying) return;
      lastDraw = now;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const levels = osAudioRuntime.getSpectrumLevels(barCount, isPlaying);
      const gap = 3;
      const barW = (w - gap * (barCount - 1)) / barCount;

      levels.forEach((lvl, i) => {
        const barH = Math.max(4, Math.round(lvl * (h - 6)));
        const x = i * (barW + gap);
        const y = h - barH;
        ctx.fillStyle = activeTrack.accentColor;
        ctx.globalAlpha = isPlaying ? 0.55 + lvl * 0.45 : 0.25;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 3);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    };

    draw(performance.now());
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, activeTrack.accentColor, reducedMotion]);

  const handleAddStream = (e: React.FormEvent) => {
    e.preventDefault();
    if (addStreamUrl(streamTitle, streamUrl)) {
      setStreamTitle("");
      setStreamUrl("");
    }
  };

  const handleDropFiles = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files?.length) {
      addLocalFiles(e.dataTransfer.files);
    }
  };

  const customTracks = tracks.filter((t) => t.kind !== "soundscape");

  return (
    <div
      className="flex h-full flex-col"
      style={{ color: "var(--kore-text-primary)" }}
    >
      {/* Now Playing Hero Banner */}
      <div
        className="shrink-0 p-4"
        style={{
          background: `linear-gradient(135deg, color-mix(in srgb, ${activeTrack.accentColor} 18%, transparent), var(--kore-surface-1))`,
          borderBottom: "1px solid var(--kore-border)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
              style={{
                background: `linear-gradient(145deg, ${activeTrack.accentColor}, color-mix(in srgb, ${activeTrack.accentColor} 58%, #000))`,
              }}
            >
              <Disc3
                size={26}
                className={isPlaying && !reducedMotion ? "animate-spin" : ""}
                style={{ animationDuration: "6s" }}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[15px] font-semibold">
                  {activeTrack.title}
                </h2>
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium"
                  style={{
                    background: "var(--kore-surface-2)",
                    color: "var(--kore-text-secondary)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  {sourceBadgeLabel(activeTrack.kind)}
                </span>
              </div>
              <p
                className="truncate text-[12px]"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                {activeTrack.artist} · {activeTrack.album}
              </p>
              <div className="mt-1 flex items-center gap-1.5 text-[10px]" style={{ color: "var(--kore-text-muted)" }}>
                <Headphones size={11} />
                <span>
                  {isPlaying
                    ? "Playing in OS background — stays active across windows"
                    : "Paused — audio continues even if you minimize or close this window"}
                </span>
              </div>
            </div>
          </div>

          {/* Live Frequency Visualizer */}
          <canvas
            ref={canvasRef}
            width={180}
            height={42}
            aria-hidden="true"
            className="hidden sm:block rounded-lg"
            style={{
              background: "var(--kore-surface-1)",
              border: "1px solid var(--kore-border)",
              padding: "4px 6px",
            }}
          />
        </div>

        {/* Transport Controls & Timeline */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              title="Shuffle"
              className="kore-hover-surface rounded-lg p-1.5 cursor-pointer"
              style={{
                color: shuffle ? "var(--kore-accent)" : "var(--kore-text-muted)",
              }}
            >
              <Shuffle size={14} />
            </button>
            <button
              type="button"
              onClick={prevTrack}
              aria-label="Previous track"
              title="Previous"
              className="kore-hover-surface rounded-lg p-1.5 cursor-pointer"
              style={{ color: "var(--kore-text-primary)" }}
            >
              <SkipBack size={15} />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause audio" : "Play audio"}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white shadow cursor-pointer active:scale-95 transition-transform"
              style={{ background: activeTrack.accentColor }}
            >
              {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={nextTrack}
              aria-label="Next track"
              title="Next"
              className="kore-hover-surface rounded-lg p-1.5 cursor-pointer"
              style={{ color: "var(--kore-text-primary)" }}
            >
              <SkipForward size={15} />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              title={`Repeat: ${repeat}`}
              className="kore-hover-surface rounded-lg p-1.5 cursor-pointer"
              style={{
                color: repeat !== "off" ? "var(--kore-accent)" : "var(--kore-text-muted)",
              }}
            >
              {repeat === "one" ? <Repeat1 size={14} /> : <Repeat size={14} />}
            </button>
          </div>

          {/* Timeline (Scrubbable for files, continuous indicator for synth soundscapes) */}
          <div className="flex flex-1 items-center gap-2 min-w-[160px]">
            {activeTrack.kind === "soundscape" ? (
              <div
                className="flex w-full items-center justify-between rounded-full px-3 py-1 text-[11px]"
                style={{
                  background: "var(--kore-surface-1)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-secondary)",
                }}
              >
                <span className="flex items-center gap-1.5">
                  <Radio size={12} style={{ color: activeTrack.accentColor }} />
                  Continuous Generative Soundscape
                </span>
                <span className="kore-tabular text-[10px] font-semibold">
                  {isPlaying ? "LIVE" : "READY"}
                </span>
              </div>
            ) : (
              <>
                <span
                  className="kore-tabular text-[10px]"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  {formatDuration(currentTimeSec)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, durationSec)}
                  value={Math.min(currentTimeSec, Math.max(1, durationSec))}
                  onChange={(e) => seek(Number(e.target.value))}
                  aria-label="Seek timeline"
                  className="flex-1 accent-[var(--kore-accent)] cursor-pointer"
                />
                <span
                  className="kore-tabular text-[10px]"
                  style={{ color: "var(--kore-text-muted)" }}
                >
                  {durationSec > 0 ? formatDuration(durationSec) : "LIVE"}
                </span>
              </>
            )}
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute" : "Mute"}
              className="kore-hover-surface rounded-lg p-1.5 cursor-pointer"
              style={{ color: "var(--kore-text-secondary)" }}
            >
              {muted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Master volume"
              className="w-20 accent-[var(--kore-accent)] cursor-pointer"
            />
            <span
              className="kore-tabular w-7 text-right text-[10px]"
              style={{ color: "var(--kore-text-muted)" }}
            >
              {muted ? "0%" : `${volume}%`}
            </span>
          </div>
        </div>

        {error && (
          <div
            className="mt-2.5 rounded-lg px-2.5 py-1.5 text-[11px]"
            style={{
              background: "var(--kore-danger-soft)",
              color: "var(--kore-danger)",
            }}
          >
            {error}
          </div>
        )}
      </div>

      {/* Segmented Control Bar */}
      <div
        className="flex shrink-0 items-center justify-between px-4 py-2"
        style={{ borderBottom: "1px solid var(--kore-border)" }}
      >
        <div
          className="inline-flex rounded-lg p-0.5 text-[12px]"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <button
            type="button"
            onClick={() => setTab("soundscapes")}
            className="flex items-center gap-1.5 rounded-md px-3 py-1 font-medium cursor-pointer transition-colors"
            style={{
              background: tab === "soundscapes" ? "var(--kore-accent)" : "transparent",
              color: tab === "soundscapes" ? "#fff" : "var(--kore-text-secondary)",
            }}
          >
            <Sliders size={12} />
            Soundscapes & Mixer
          </button>
          <button
            type="button"
            onClick={() => setTab("library")}
            className="flex items-center gap-1.5 rounded-md px-3 py-1 font-medium cursor-pointer transition-colors"
            style={{
              background: tab === "library" ? "var(--kore-accent)" : "transparent",
              color: tab === "library" ? "#fff" : "var(--kore-text-secondary)",
            }}
          >
            <ListMusic size={12} />
            Library & Local Files ({customTracks.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
          style={{
            background: "var(--kore-accent-soft)",
            color: "var(--kore-accent)",
          }}
        >
          <FolderUp size={12} />
          Import MP3 / WAV
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              addLocalFiles(e.target.files);
              setTab("library");
              e.target.value = "";
            }
          }}
        />
      </div>

      {/* Main Content */}
      <div className="kore-scroll flex-1 overflow-auto p-4">
        {tab === "soundscapes" ? (
          <div className="space-y-4">
            {/* Curated Focus Presets */}
            <div>
              <div
                className="mb-2 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--kore-text-muted)" }}
              >
                Focus Soundscape Presets
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {BUILTIN_TRACKS.map((preset) => {
                  const active = preset.id === activeTrack.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        if (active) {
                          togglePlay();
                        } else {
                          selectTrack(preset.id, true);
                        }
                      }}
                      className="kore-hover-surface flex items-center justify-between rounded-xl p-3 text-left cursor-pointer transition-colors"
                      style={{
                        background: active
                          ? "var(--kore-accent-soft)"
                          : "var(--kore-surface-1)",
                        border: active
                          ? "1px solid var(--kore-accent)"
                          : "1px solid var(--kore-border)",
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold truncate">
                          {preset.title}
                        </div>
                        <div
                          className="text-[11px]"
                          style={{ color: "var(--kore-text-secondary)" }}
                        >
                          Procedural Web Audio · Zero-latency
                        </div>
                      </div>
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ background: preset.accentColor }}
                      >
                        {active && isPlaying ? (
                          <Pause size={13} />
                        ) : (
                          <Play size={13} className="ml-0.5" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5-Channel Procedural Mixer */}
            <div
              className="rounded-xl p-4"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <div className="text-[13px] font-semibold">
                    Live Procedural Ambient Mixer
                  </div>
                  <div
                    className="text-[11px]"
                    style={{ color: "var(--kore-text-secondary)" }}
                  >
                    Blend noise filters, Rhodes Maj7 chords, and binaural focus tones in real time.
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {SOUNDSCAPE_CHANNELS.map((ch) => {
                  const val = mix[ch.id] ?? 0;
                  return (
                    <div key={ch.id} className="flex items-center gap-3">
                      <div className="w-40 shrink-0">
                        <div className="text-[12px] font-medium">{ch.label}</div>
                        <div
                          className="text-[10px]"
                          style={{ color: "var(--kore-text-muted)" }}
                        >
                          {ch.subtitle}
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={val}
                        onChange={(e) => setChannelGain(ch.id, Number(e.target.value))}
                        aria-label={`${ch.label} level`}
                        className="flex-1 cursor-pointer"
                        style={{ accentColor: ch.color }}
                      />
                      <span
                        className="kore-tabular w-9 text-right text-[11px] font-medium"
                        style={{ color: "var(--kore-text-secondary)" }}
                      >
                        {val}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Drag & Drop Local Files */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDropFiles}
              className="flex flex-col items-center justify-center rounded-xl p-5 text-center transition-colors"
              style={{
                background: isDragOver
                  ? "var(--kore-accent-soft)"
                  : "var(--kore-surface-1)",
                border: isDragOver
                  ? "1px dashed var(--kore-accent)"
                  : "1px dashed var(--kore-border-strong)",
              }}
            >
              <FolderUp
                size={22}
                style={{ color: "var(--kore-accent)" }}
                className="mb-1.5"
              />
              <div className="text-[13px] font-medium">
                Drop local MP3, WAV, FLAC, M4A, or OGG files here
              </div>
              <p
                className="mt-0.5 text-[11px]"
                style={{ color: "var(--kore-text-secondary)" }}
              >
                Played locally in your browser via Object URL — never uploaded to any server.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2.5 rounded-lg px-3 py-1.5 text-[11px] font-medium text-white cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                Browse Audio Files
              </button>
            </div>

            {/* Add Direct Stream URL */}
            <form
              onSubmit={handleAddStream}
              className="flex flex-wrap items-center gap-2 rounded-xl p-3"
              style={{
                background: "var(--kore-surface-1)",
                border: "1px solid var(--kore-border)",
              }}
            >
              <Link2 size={14} style={{ color: "var(--kore-text-muted)" }} />
              <input
                value={streamTitle}
                onChange={(e) => setStreamTitle(e.target.value)}
                placeholder="Station / Track title"
                className="w-36 rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <input
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="https://example.com/stream.mp3"
                className="flex-1 min-w-[180px] rounded-lg px-2.5 py-1.5 text-[12px] outline-none"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                }}
              />
              <button
                type="submit"
                className="rounded-lg px-3 py-1.5 text-[12px] font-medium text-white cursor-pointer"
                style={{ background: "var(--kore-accent)" }}
              >
                Add Stream
              </button>
            </form>

            {/* Track Queue List */}
            <div className="space-y-1.5">
              <div
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--kore-text-muted)" }}
              >
                All Tracks ({tracks.length})
              </div>
              {tracks.map((track) => {
                const isCurrent = track.id === activeTrack.id;
                return (
                  <div
                    key={track.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                    style={{
                      background: isCurrent
                        ? "var(--kore-accent-soft)"
                        : "var(--kore-surface-1)",
                      border: isCurrent
                        ? "1px solid var(--kore-accent)"
                        : "1px solid var(--kore-border)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        isCurrent ? togglePlay() : selectTrack(track.id, true)
                      }
                      className="flex flex-1 items-center gap-2.5 min-w-0 text-left cursor-pointer"
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ background: track.accentColor }}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause size={12} />
                        ) : (
                          <Play size={12} className="ml-0.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-medium">
                          {track.title}
                        </div>
                        <div
                          className="truncate text-[10px]"
                          style={{ color: "var(--kore-text-secondary)" }}
                        >
                          {track.artist} · {sourceBadgeLabel(track.kind)}
                        </div>
                      </div>
                    </button>

                    {track.kind !== "soundscape" && (
                      <button
                        type="button"
                        onClick={() => removeTrack(track.id)}
                        aria-label={`Remove ${track.title}`}
                        className="kore-hover-surface rounded-lg p-1.5 cursor-pointer"
                        style={{ color: "var(--kore-text-muted)" }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
