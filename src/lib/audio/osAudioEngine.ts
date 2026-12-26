import { create } from "zustand";

export type AudioSourceKind = "soundscape" | "local_file" | "stream_url";
export type RepeatMode = "off" | "all" | "one";
export type SoundscapeChannel =
  | "rain"
  | "brownNoise"
  | "lofiChords"
  | "binauralAlpha"
  | "vinylCrackle";

export type SoundscapeMix = Record<SoundscapeChannel, number>;

export interface OsAudioTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  kind: AudioSourceKind;
  accentColor: string;
  durationSec: number; // 0 for continuous live soundscape / stream
  url?: string;
  mixPreset?: SoundscapeMix;
}

export const SOUNDSCAPE_CHANNELS: readonly {
  id: SoundscapeChannel;
  label: string;
  subtitle: string;
  color: string;
}[] = [
  {
    id: "rain",
    label: "Warm Rain",
    subtitle: "Filtered pink-rain ambience",
    color: "#38BDF8",
  },
  {
    id: "brownNoise",
    label: "Deep Brown Noise",
    subtitle: "Low-pass masking for deep work",
    color: "#818CF8",
  },
  {
    id: "lofiChords",
    label: "Lo-Fi Rhodes Pad",
    subtitle: "Detuned warm Maj7 harmonic drone",
    color: "#EC4899",
  },
  {
    id: "binauralAlpha",
    label: "40Hz Gamma / Alpha",
    subtitle: "Subtle 200Hz / 210Hz focus carrier",
    color: "#10B981",
  },
  {
    id: "vinylCrackle",
    label: "Vinyl Texture",
    subtitle: "Gentle analog warmth & dust",
    color: "#F59E0B",
  },
] as const;

export const BUILTIN_TRACKS: readonly OsAudioTrack[] = [
  {
    id: "sc-sapphire-lofi",
    title: "Sapphire Lo-Fi Study",
    artist: "Kore Audio Engine",
    album: "Focus Soundscapes",
    kind: "soundscape",
    accentColor: "#0A84FF",
    durationSec: 0,
    mixPreset: {
      rain: 32,
      brownNoise: 18,
      lofiChords: 55,
      binauralAlpha: 12,
      vinylCrackle: 24,
    },
  },
  {
    id: "sc-tokyo-rain",
    title: "Rain on Tokyo Glass",
    artist: "Kore Audio Engine",
    album: "Focus Soundscapes",
    kind: "soundscape",
    accentColor: "#38BDF8",
    durationSec: 0,
    mixPreset: {
      rain: 74,
      brownNoise: 30,
      lofiChords: 18,
      binauralAlpha: 0,
      vinylCrackle: 15,
    },
  },
  {
    id: "sc-deep-brown",
    title: "Deep Brown Focus",
    artist: "Kore Audio Engine",
    album: "Focus Soundscapes",
    kind: "soundscape",
    accentColor: "#6366F1",
    durationSec: 0,
    mixPreset: {
      rain: 14,
      brownNoise: 72,
      lofiChords: 0,
      binauralAlpha: 22,
      vinylCrackle: 0,
    },
  },
  {
    id: "sc-alpha-flow",
    title: "40Hz Alpha Flow",
    artist: "Kore Audio Engine",
    album: "Focus Soundscapes",
    kind: "soundscape",
    accentColor: "#10B981",
    durationSec: 0,
    mixPreset: {
      rain: 20,
      brownNoise: 25,
      lofiChords: 38,
      binauralAlpha: 56,
      vinylCrackle: 8,
    },
  },
] as const;

interface SynthGraph {
  ctx: AudioContext;
  masterGain: GainNode;
  analyser: AnalyserNode;
  channelGains: Record<SoundscapeChannel, GainNode>;
  started: boolean;
}

class OsAudioRuntime {
  private graph: SynthGraph | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private objectUrls: string[] = [];
  private activeKind: AudioSourceKind = "soundscape";
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;

  private ensureHtmlAudio(): HTMLAudioElement | null {
    if (typeof window === "undefined" || typeof Audio === "undefined") {
      return null;
    }
    if (!this.htmlAudio) {
      const el = new Audio();
      el.crossOrigin = "anonymous";
      el.preload = "metadata";
      el.addEventListener("timeupdate", () => {
        useOsAudioStore.setState({
          currentTimeSec: el.currentTime || 0,
          durationSec: Number.isFinite(el.duration) ? el.duration : 0,
        });
      });
      el.addEventListener("loadedmetadata", () => {
        if (Number.isFinite(el.duration)) {
          useOsAudioStore.setState({ durationSec: el.duration });
        }
      });
      el.addEventListener("ended", () => {
        const state = useOsAudioStore.getState();
        if (state.repeat === "one") {
          el.currentTime = 0;
          void el.play().catch(() => {});
        } else {
          state.nextTrack();
        }
      });
      el.addEventListener("error", () => {
        useOsAudioStore.setState({
          isPlaying: false,
          error: "Could not decode or stream this audio source in browser preview.",
        });
      });
      this.htmlAudio = el;
    }
    return this.htmlAudio;
  }

  private ensureSynthGraph(): SynthGraph | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (this.graph) return this.graph;

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.7;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;

      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      const sampleRate = ctx.sampleRate;
      const noiseLen = sampleRate * 3;

      // 1. Rain (band-passed pink-ish noise)
      const rainBuf = ctx.createBuffer(1, noiseLen, sampleRate);
      const rainData = rainBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < noiseLen; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.963 * b1 + w * 0.2965164;
        b2 = 0.57 * b2 + w * 1.0526913;
        rainData[i] = (b0 + b1 + b2 + w * 0.1848) * 0.08;
      }
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = rainBuf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = "bandpass";
      rainFilter.frequency.value = 1150;
      rainFilter.Q.value = 0.55;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterGain);
      rainSrc.start();

      // 2. Deep Brown Noise (low-pass integrated random walk)
      const brownBuf = ctx.createBuffer(1, noiseLen, sampleRate);
      const brownData = brownBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < noiseLen; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        brownData[i] = lastOut * 2.2;
      }
      const brownSrc = ctx.createBufferSource();
      brownSrc.buffer = brownBuf;
      brownSrc.loop = true;
      const brownFilter = ctx.createBiquadFilter();
      brownFilter.type = "lowpass";
      brownFilter.frequency.value = 260;
      const brownGain = ctx.createGain();
      brownGain.gain.value = 0;
      brownSrc.connect(brownFilter);
      brownFilter.connect(brownGain);
      brownGain.connect(masterGain);
      brownSrc.start();

      // 3. Lo-Fi Maj7 Warm Rhodes Pad (C3, E3, G3, B3 softly filtered)
      const chordFilter = ctx.createBiquadFilter();
      chordFilter.type = "lowpass";
      chordFilter.frequency.value = 520;
      const chordGain = ctx.createGain();
      chordGain.gain.value = 0;
      chordFilter.connect(chordGain);
      chordGain.connect(masterGain);

      const chordFreqs = [130.81, 164.81, 196.0, 246.94];
      chordFreqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.value = freq;
        osc.detune.value = (idx - 1.5) * 4;
        const voiceGain = ctx.createGain();
        voiceGain.gain.value = 0.055;
        osc.connect(voiceGain);
        voiceGain.connect(chordFilter);
        osc.start();
      });

      // 4. Binaural Alpha / Focus Carrier (200Hz + 210Hz gentle shimmer)
      const alphaGain = ctx.createGain();
      alphaGain.gain.value = 0;
      alphaGain.connect(masterGain);

      [200, 210].forEach((freq) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = 0.04;
        osc.connect(g);
        g.connect(alphaGain);
        osc.start();
      });

      // 5. Vinyl Crackle (sparse high-passed micro-impulses)
      const vinylBuf = ctx.createBuffer(1, noiseLen, sampleRate);
      const vinylData = vinylBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        const r = Math.random();
        vinylData[i] = r > 0.9982 ? (Math.random() * 2 - 1) * 0.45 : (Math.random() * 2 - 1) * 0.004;
      }
      const vinylSrc = ctx.createBufferSource();
      vinylSrc.buffer = vinylBuf;
      vinylSrc.loop = true;
      const vinylFilter = ctx.createBiquadFilter();
      vinylFilter.type = "highpass";
      vinylFilter.frequency.value = 2400;
      const vinylGain = ctx.createGain();
      vinylGain.gain.value = 0;
      vinylSrc.connect(vinylFilter);
      vinylFilter.connect(vinylGain);
      vinylGain.connect(masterGain);
      vinylSrc.start();

      this.graph = {
        ctx,
        masterGain,
        analyser,
        channelGains: {
          rain: rainGain,
          brownNoise: brownGain,
          lofiChords: chordGain,
          binauralAlpha: alphaGain,
          vinylCrackle: vinylGain,
        },
        started: true,
      };
      this.freqBuffer = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      return this.graph;
    } catch {
      return null;
    }
  }

  public syncAudio(state: OsAudioState): void {
    const track = state.tracks.find((t) => t.id === state.currentTrackId) ?? state.tracks[0];
    if (!track) return;
    this.activeKind = track.kind;
    const effectiveVolume = state.muted ? 0 : Math.max(0, Math.min(1, state.volume / 100));

    if (track.kind === "soundscape") {
      // Pause HTML5 audio if switching from file/stream
      if (this.htmlAudio && !this.htmlAudio.paused) {
        this.htmlAudio.pause();
      }

      if (!state.isPlaying) {
        if (this.graph && this.graph.ctx.state === "running") {
          void this.graph.ctx.suspend().catch(() => {});
        }
        return;
      }

      const g = this.ensureSynthGraph();
      if (!g) return;
      if (g.ctx.state === "suspended") {
        void g.ctx.resume().catch(() => {});
      }
      const now = g.ctx.currentTime;
      g.masterGain.gain.setTargetAtTime(effectiveVolume, now, 0.06);
      (Object.keys(g.channelGains) as SoundscapeChannel[]).forEach((ch) => {
        const level = Math.max(0, Math.min(1, (state.mix[ch] ?? 0) / 100));
        g.channelGains[ch].gain.setTargetAtTime(level, now, 0.08);
      });
    } else {
      // Suspend procedural synth when playing local file or stream URL
      if (this.graph && this.graph.ctx.state === "running") {
        void this.graph.ctx.suspend().catch(() => {});
      }
      const el = this.ensureHtmlAudio();
      if (!el || !track.url) return;
      el.volume = effectiveVolume;
      if (el.src !== track.url) {
        el.src = track.url;
      }
      if (state.isPlaying) {
        void el.play().catch(() => {
          useOsAudioStore.setState({
            isPlaying: false,
            error: "Playback blocked until user interacts with audio controls.",
          });
        });
      } else {
        el.pause();
      }
    }
  }

  public seek(sec: number): void {
    if (this.htmlAudio && this.activeKind !== "soundscape") {
      this.htmlAudio.currentTime = Math.max(0, sec);
    }
  }

  public registerObjectUrl(url: string): void {
    this.objectUrls.push(url);
  }

  public getSpectrumLevels(barCount: number, isPlaying: boolean): number[] {
    if (!isPlaying) {
      return Array.from({ length: barCount }, () => 0.06);
    }

    if (this.activeKind === "soundscape" && this.graph && this.freqBuffer) {
      this.graph.analyser.getByteFrequencyData(this.freqBuffer);
      const out: number[] = [];
      const bins = this.freqBuffer.length;
      for (let i = 0; i < barCount; i++) {
        const idx = Math.min(bins - 1, Math.floor((i / barCount) * bins));
        const norm = this.freqBuffer[idx] / 255;
        out.push(Math.max(0.08, Math.min(1, norm * 1.15)));
      }
      return out;
    }

    // Smooth animated fallback bars for HTML5 streams / environments without WebAudio analyser
    const t = Date.now() / 240;
    return Array.from({ length: barCount }, (_, i) => {
      const wave =
        Math.sin(t + i * 0.55) * 0.28 +
        Math.cos(t * 0.7 - i * 0.35) * 0.22 +
        0.48;
      return Math.max(0.1, Math.min(0.96, wave));
    });
  }
}

export const osAudioRuntime = new OsAudioRuntime();

export interface OsAudioState {
  tracks: OsAudioTrack[];
  currentTrackId: string;
  isPlaying: boolean;
  volume: number; // 0..100
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  currentTimeSec: number;
  durationSec: number;
  mix: SoundscapeMix;
  error: string | null;

  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  selectTrack: (trackId: string, autoPlay?: boolean) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (sec: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setChannelGain: (channel: SoundscapeChannel, value: number) => void;
  addLocalFiles: (files: FileList | File[]) => number;
  addStreamUrl: (title: string, url: string, artist?: string) => boolean;
  removeTrack: (trackId: string) => void;
  stopAll: () => void;
}

const DEFAULT_MIX: SoundscapeMix = {
  rain: 32,
  brownNoise: 18,
  lofiChords: 55,
  binauralAlpha: 12,
  vinylCrackle: 24,
};

export const useOsAudioStore = create<OsAudioState>()((set, get) => ({
  tracks: [...BUILTIN_TRACKS],
  currentTrackId: BUILTIN_TRACKS[0].id,
  isPlaying: false,
  volume: 72,
  muted: false,
  shuffle: false,
  repeat: "all",
  currentTimeSec: 0,
  durationSec: 0,
  mix: { ...DEFAULT_MIX },
  error: null,

  play: () => {
    set({ isPlaying: true, error: null });
    osAudioRuntime.syncAudio(get());
  },

  pause: () => {
    set({ isPlaying: false });
    osAudioRuntime.syncAudio(get());
  },

  togglePlay: () => {
    const next = !get().isPlaying;
    set({ isPlaying: next, error: null });
    osAudioRuntime.syncAudio(get());
  },

  selectTrack: (trackId, autoPlay = true) => {
    const target = get().tracks.find((t) => t.id === trackId);
    if (!target) return;
    set({
      currentTrackId: trackId,
      isPlaying: autoPlay,
      currentTimeSec: 0,
      durationSec: target.durationSec,
      mix: target.mixPreset ? { ...target.mixPreset } : get().mix,
      error: null,
    });
    osAudioRuntime.syncAudio(get());
  },

  nextTrack: () => {
    const { tracks, currentTrackId, shuffle } = get();
    if (tracks.length === 0) return;
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    let nextIdx = (idx + 1) % tracks.length;
    if (shuffle && tracks.length > 1) {
      nextIdx = (idx + 1 + Math.floor(Math.random() * (tracks.length - 1))) % tracks.length;
    }
    get().selectTrack(tracks[nextIdx].id, true);
  },

  prevTrack: () => {
    const { tracks, currentTrackId } = get();
    if (tracks.length === 0) return;
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    get().selectTrack(tracks[prevIdx].id, true);
  },

  seek: (sec) => {
    osAudioRuntime.seek(sec);
    set({ currentTimeSec: Math.max(0, sec) });
  },

  setVolume: (vol) => {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    set({ volume: clamped, muted: clamped === 0 ? true : false });
    osAudioRuntime.syncAudio(get());
  },

  toggleMute: () => {
    set((s) => ({ muted: !s.muted }));
    osAudioRuntime.syncAudio(get());
  },

  toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),

  cycleRepeat: () =>
    set((s) => ({
      repeat: s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off",
    })),

  setChannelGain: (channel, value) => {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    const state = get();
    const current = state.tracks.find((t) => t.id === state.currentTrackId);
    // Automatically focus a soundscape track if tweaking procedural faders
    const nextTrackId =
      current?.kind === "soundscape" ? state.currentTrackId : BUILTIN_TRACKS[0].id;
    set({
      currentTrackId: nextTrackId,
      mix: { ...state.mix, [channel]: clamped },
    });
    osAudioRuntime.syncAudio(get());
  },

  addLocalFiles: (files) => {
    const list = Array.from(files);
    if (list.length === 0) return 0;
    const added: OsAudioTrack[] = [];
    for (const file of list) {
      if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") continue;
      const objectUrl = URL.createObjectURL(file);
      osAudioRuntime.registerObjectUrl(objectUrl);
      const cleanName = file.name.replace(/\.[^.]+$/, "");
      added.push({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanName,
        artist: "Local Audio File",
        album: file.type || "Uploaded Audio",
        kind: "local_file",
        accentColor: "#EC4899",
        durationSec: 0,
        url: objectUrl,
      });
    }
    if (added.length === 0) return 0;
    set((s) => ({ tracks: [...s.tracks, ...added], error: null }));
    get().selectTrack(added[0].id, true);
    return added.length;
  },

  addStreamUrl: (title, url, artist = "Direct Audio Stream") => {
    const trimmedUrl = url.trim();
    const trimmedTitle = title.trim();
    if (!trimmedUrl || !/^https?:\/\//i.test(trimmedUrl)) {
      set({ error: "Enter a valid http:// or https:// audio stream URL." });
      return false;
    }
    const track: OsAudioTrack = {
      id: `stream-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmedTitle || "Custom Stream",
      artist: artist.trim() || "Audio Stream",
      album: "Live Stream",
      kind: "stream_url",
      accentColor: "#F59E0B",
      durationSec: 0,
      url: trimmedUrl,
    };
    set((s) => ({ tracks: [...s.tracks, track], error: null }));
    get().selectTrack(track.id, true);
    return true;
  },

  removeTrack: (trackId) => {
    const target = get().tracks.find((t) => t.id === trackId);
    if (!target || target.kind === "soundscape") return;
    const remaining = get().tracks.filter((t) => t.id !== trackId);
    const wasCurrent = get().currentTrackId === trackId;
    set({
      tracks: remaining,
      currentTrackId: wasCurrent ? BUILTIN_TRACKS[0].id : get().currentTrackId,
      isPlaying: wasCurrent ? false : get().isPlaying,
    });
    osAudioRuntime.syncAudio(get());
  },

  stopAll: () => {
    set({ isPlaying: false, currentTimeSec: 0 });
    osAudioRuntime.syncAudio(get());
  },
}));
