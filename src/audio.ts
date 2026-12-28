/** Web Audio loading of the sound files and playback of the recorded strings and drums. */
import type { DrumSound } from './drums';
import { DRUM_SOUND_URLS, STRING_FILE_FREQUENCIES_HZ, STRING_SOUND_URLS } from './sounds';
import { STRING_FREQUENCIES_HZ } from './synth';

/** 0 is the lowest (leftmost) string, 5 the highest. */
export type StringIndex = 0 | 1 | 2 | 3 | 4 | 5;

export interface PluckOptions {
  /** A quiet pluck that is cut short, for one that hits no note. */
  readonly muted?: boolean;
  /** Vibrato, for a long note. A muted pluck has none. */
  readonly vibrato?: boolean;
}

export interface ScheduledDrum {
  readonly sound: DrumSound;
  /** When it sounds, on the audio clock (as clockMs reads it). */
  readonly atMs: number;
}

export interface Audio {
  /** False when the browser gives no AudioContext; plucks are then silent. */
  readonly available: boolean;
  /**
   * Fetches and decodes every sound file, without resuming the context. Resolves, never rejects,
   * to whether all of them loaded. Each file is tried once: later calls get the same answer.
   */
  loadAssets(): Promise<boolean>;
  /** Resumes a suspended context. Call it from a user gesture. */
  unlock(): void;
  /** Resumes the context for Play. Resolves to false, never rejects, when sound cannot start. */
  start(): Promise<boolean>;
  /** Sounds a string now, on the audio clock; silent if its file has not loaded. */
  pluck(string: StringIndex, options?: PluckOptions): void;
  /**
   * Sets drum sounds to play at their times. Nothing is scheduled while the clock is not running,
   * and a sound whose file has not loaded is left out.
   */
  scheduleDrums(drums: readonly ScheduledDrum[]): void;
  /** Stops every scheduled drum, sounding or still to come. */
  cancelDrums(): void;
  /** The audio clock in milliseconds, or null while it is not running. */
  clockMs(): number | null;
  /** How late sound is heard, as readLatencyMs reports it. */
  latencyMs(): number;
}

const GAIN = 0.7;
const MUTED_GAIN = 0.15;
/** The strings stay 9 dB louder than the drums. */
const DRUM_GAIN = GAIN / 10 ** (9 / 20);
/** A muted pluck fades to MUTED_END_GAIN (an exponential ramp cannot reach 0) and stops. */
const MUTED_SECONDS = 0.25;
const MUTED_END_GAIN = 0.001;
const VIBRATO_HZ = 4.7;
const VIBRATO_DELAY_SECONDS = 0.25;
/** The swing of the playback rate, as a part of it: about 10 cents. */
const VIBRATO_DEPTH = 0.006;
/** A browser may leave resume() pending; the game does not wait for it longer than this. */
export const START_TIMEOUT_MS = 1000;

/**
 * The delay to subtract from a press when judging it: the context's output
 * latency, else its base latency, else 0 (neither is reported everywhere).
 */
export function readLatencyMs(context: {
  readonly outputLatency?: number;
  readonly baseLatency?: number;
}): number {
  for (const seconds of [context.outputLatency, context.baseLatency]) {
    if (seconds !== undefined && Number.isFinite(seconds) && seconds > 0) return seconds * 1000;
  }
  return 0;
}

/**
 * Creates the game's sound output. It never throws: without audio the game
 * plays silently. Browsers keep a new context suspended until a user gesture,
 * so each pluck resumes it.
 */
export function createAudio({ stringFileHz = STRING_FILE_FREQUENCIES_HZ } = {}): Audio {
  let context: AudioContext;
  try {
    context = new AudioContext();
  } catch {
    return {
      available: false,
      loadAssets: () => Promise.resolve(false),
      unlock: () => {},
      start: () => Promise.resolve(false),
      pluck: () => {},
      scheduleDrums: () => {},
      cancelDrums: () => {},
      clockMs: () => null,
      latencyMs: () => 0,
    };
  }

  // Filled string by string, as the files are decoded.
  const buffers: AudioBuffer[] = [];
  const drumBuffers: Partial<Record<DrumSound, AudioBuffer>> = {};
  /** The drum sources that have not ended, each with what takes it off the output. */
  const drumSources = new Map<AudioBufferSourceNode, () => void>();
  let loading: Promise<boolean> | undefined;

  /** One file, decoded; null when it cannot be fetched or decoded. */
  async function loadSound(url: string): Promise<AudioBuffer | null> {
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      return await context.decodeAudioData(await response.arrayBuffer());
    } catch {
      return null;
    }
  }

  async function loadAll(): Promise<boolean> {
    const strings = STRING_SOUND_URLS.map(async (url, string) => {
      const buffer = await loadSound(url);
      if (buffer) buffers[string] = buffer;
      return buffer;
    });
    const drums = (Object.keys(DRUM_SOUND_URLS) as DrumSound[]).map(async (sound) => {
      const buffer = await loadSound(DRUM_SOUND_URLS[sound]);
      if (buffer) drumBuffers[sound] = buffer;
      return buffer;
    });
    const sounds = await Promise.all([...strings, ...drums]);
    return sounds.every((buffer) => buffer !== null);
  }

  function unlock(): void {
    if (context.state === 'suspended') {
      // A refusal leaves the context suspended and the game silent.
      context.resume().catch(() => {});
    }
  }

  async function start(): Promise<boolean> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const gaveUp = new Promise<boolean>((done) => {
      timer = setTimeout(done, START_TIMEOUT_MS, false);
    });
    try {
      return await Promise.race([context.resume().then(() => true), gaveUp]);
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  const clockMs = () => (context.state === 'running' ? context.currentTime * 1000 : null);

  function scheduleDrums(drums: readonly ScheduledDrum[]): void {
    // A stopped context would hold the sounds and let them all out when it resumes.
    if (clockMs() === null) return;
    for (const { sound, atMs } of drums) {
      const buffer = drumBuffers[sound];
      if (!buffer) continue;
      const source = context.createBufferSource();
      source.buffer = buffer;
      const gain = context.createGain();
      gain.gain.value = DRUM_GAIN;
      source.connect(gain);
      gain.connect(context.destination);
      const release = () => {
        drumSources.delete(source);
        source.disconnect();
        gain.disconnect();
      };
      drumSources.set(source, release);
      source.onended = release;
      source.start(atMs / 1000);
    }
  }

  function cancelDrums(): void {
    for (const [source, release] of drumSources) {
      source.stop();
      release();
    }
  }

  return {
    available: true,
    loadAssets: () => (loading ??= loadAll()),
    unlock,
    start,
    scheduleDrums,
    cancelDrums,
    clockMs,
    latencyMs: () => readLatencyMs(context),
    pluck(string, { muted = false, vibrato = false } = {}) {
      unlock();
      const buffer = buffers[string];
      // Not loaded: nothing is made in its place, or kept for later.
      if (!buffer) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = STRING_FREQUENCIES_HZ[string] / stringFileHz[string]!;
      const gain = context.createGain();
      gain.gain.value = muted ? MUTED_GAIN : GAIN;
      source.connect(gain);
      gain.connect(context.destination);
      const now = context.currentTime;
      source.start(now);
      if (muted) {
        gain.gain.setValueAtTime(MUTED_GAIN, now);
        gain.gain.exponentialRampToValueAtTime(MUTED_END_GAIN, now + MUTED_SECONDS);
        source.stop(now + MUTED_SECONDS);
      }

      let modulator: OscillatorNode | undefined;
      let depth: GainNode | undefined;
      if (vibrato && !muted) {
        modulator = context.createOscillator();
        modulator.frequency.value = VIBRATO_HZ;
        depth = context.createGain();
        depth.gain.value = VIBRATO_DEPTH * source.playbackRate.value;
        modulator.connect(depth);
        depth.connect(source.playbackRate);
        modulator.start(now + VIBRATO_DELAY_SECONDS);
      }

      source.onended = () => {
        modulator?.stop();
        modulator?.disconnect();
        depth?.disconnect();
        source.disconnect();
        gain.disconnect();
      };
    },
  };
}
