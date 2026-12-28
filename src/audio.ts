/** Web Audio playback of the synthesized strings. */
import { STRING_FREQUENCIES_HZ, karplusStrong } from './synth';

/** 0 is the lowest (leftmost) string, 5 the highest. */
export type StringIndex = 0 | 1 | 2 | 3 | 4 | 5;

export interface PluckOptions {
  /** A quiet pluck, for one that hits no note. */
  readonly muted?: boolean;
}

export interface Audio {
  /** False when the browser gives no AudioContext; plucks are then silent. */
  readonly available: boolean;
  /** Sounds a string now, on the audio clock. */
  pluck(string: StringIndex, options?: PluckOptions): void;
}

const PLUCK_SECONDS = 1.5;
const GAIN = 0.7;
const MUTED_GAIN = 0.15;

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
    return { available: false, pluck: () => {} };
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

  return {
    available: true,
    pluck(string, { muted = false } = {}) {
      if (context.state === 'suspended') {
        // A refusal leaves the context suspended and the game silent.
        context.resume().catch(() => {});
      }
      const source = context.createBufferSource();
      source.buffer = bufferFor(string);
      const gain = context.createGain();
      gain.gain.value = muted ? MUTED_GAIN : GAIN;
      source.connect(gain);
      gain.connect(context.destination);
      source.start(context.currentTime);
    },
  };
}
