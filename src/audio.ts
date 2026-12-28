/** Web Audio playback of the synthesized strings. */
import { STRING_FREQUENCIES_HZ, karplusStrong } from './synth';

/** 0 is the lowest (leftmost) string, 5 the highest. */
export type StringIndex = 0 | 1 | 2 | 3 | 4 | 5;

export interface PluckOptions {
  /** A quiet pluck that is cut short, for one that hits no note. */
  readonly muted?: boolean;
  /** Vibrato, for a long note. A muted pluck has none. */
  readonly vibrato?: boolean;
}

export interface Audio {
  /** False when the browser gives no AudioContext; plucks are then silent. */
  readonly available: boolean;
  /** Resumes a suspended context. Call it from a user gesture. */
  unlock(): void;
  /** Resumes the context for Play. Resolves to false, never rejects, when sound cannot start. */
  start(): Promise<boolean>;
  /** Sounds a string now, on the audio clock. */
  pluck(string: StringIndex, options?: PluckOptions): void;
  /** The audio clock in milliseconds, or null while it is not running. */
  clockMs(): number | null;
  /** How late sound is heard, as readLatencyMs reports it. */
  latencyMs(): number;
}

const PLUCK_SECONDS = 1.5;
const GAIN = 0.7;
const MUTED_GAIN = 0.15;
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
export function createAudio(): Audio {
  let context: AudioContext;
  try {
    context = new AudioContext();
  } catch {
    return {
      available: false,
      unlock: () => {},
      start: () => Promise.resolve(false),
      pluck: () => {},
      clockMs: () => null,
      latencyMs: () => 0,
    };
  }

  // Each string is synthesized once, on its first pluck.
  const buffers: AudioBuffer[] = [];

  function bufferFor(string: StringIndex): AudioBuffer {
    let buffer = buffers[string];
    if (!buffer) {
      const { sampleRate } = context;
      const samples = karplusStrong(STRING_FREQUENCIES_HZ[string], sampleRate, PLUCK_SECONDS);
      buffer = context.createBuffer(1, samples.length, sampleRate);
      buffer.getChannelData(0).set(samples);
      buffers[string] = buffer;
    }
    return buffer;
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

  return {
    available: true,
    unlock,
    start,
    clockMs: () => (context.state === 'running' ? context.currentTime * 1000 : null),
    latencyMs: () => readLatencyMs(context),
    pluck(string, { muted = false, vibrato = false } = {}) {
      unlock();
      const source = context.createBufferSource();
      source.buffer = bufferFor(string);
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
