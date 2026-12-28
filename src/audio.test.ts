// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAudio, readLatencyMs } from './audio';
import { karplusStrong } from './synth';

/** Just enough of an AudioContext to record what a pluck does. */
function stubAudioContext({ state = 'running' as AudioContextState } = {}) {
  const starts: { when: number; gain: number; samples: Float32Array }[] = [];
  const resume = vi.fn(() => Promise.resolve());
  const createBuffer = vi.fn((_channels: number, length: number) => {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  });
  const destination = {};

  class StubContext {
    currentTime = 12.5;
    sampleRate = 44100;
    state = state;
    destination = destination;
    resume = resume;
    createBuffer = createBuffer;
    createGain() {
      return {
        gain: { value: 1 },
        output: undefined as unknown,
        connect(node: unknown) {
          this.output = node;
        },
      };
    }
    createBufferSource() {
      let gain: ReturnType<StubContext['createGain']>;
      return {
        buffer: null as null | { getChannelData(): Float32Array },
        connect(node: typeof gain) {
          gain = node;
        },
        start(when: number) {
          // Only a source wired through its gain to the output can be heard.
          expect(gain.output).toBe(destination);
          starts.push({ when, gain: gain.gain.value, samples: this.buffer!.getChannelData() });
        },
      };
    }
  }

  vi.stubGlobal('AudioContext', StubContext);
  return { starts, resume, createBuffer };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('readLatencyMs', () => {
  const unusable = [undefined, 0, -0.01, NaN, Infinity, -Infinity];

  it('prefers the output latency, in milliseconds', () => {
    expect(readLatencyMs({ outputLatency: 0.05, baseLatency: 0.01 })).toBe(50);
  });

  it.each(unusable)('falls back to the base latency when the output latency is %s', (value) => {
    expect(readLatencyMs({ outputLatency: value, baseLatency: 0.01 })).toBe(10);
  });

  it.each(unusable)('is 0 when both latencies are %s', (value) => {
    expect(readLatencyMs({ outputLatency: value, baseLatency: value })).toBe(0);
  });

  it('handles absent properties', () => {
    expect(readLatencyMs({})).toBe(0);
    expect(readLatencyMs({ baseLatency: 0.02 })).toBe(20);
    expect(readLatencyMs({ outputLatency: 0.02 })).toBe(20);
  });
});

describe('createAudio without audio', () => {
  it('is unavailable and plucks silently when the AudioContext throws', () => {
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('blocked');
        }
      },
    );
    const audio = createAudio();
    expect(() => audio.pluck(0)).not.toThrow();
    expect(audio.available).toBe(false);
  });

  it('is unavailable when the browser has no AudioContext', () => {
    vi.stubGlobal('AudioContext', undefined);
    const audio = createAudio();
    expect(() => audio.pluck(0)).not.toThrow();
    expect(audio.available).toBe(false);
  });
});

describe('the audio clock', () => {
  it('reads the context time in milliseconds while the context runs', () => {
    stubAudioContext();
    expect(createAudio().clockMs()).toBe(12_500);
  });

  it('reports no clock for a suspended context, or without one', () => {
    stubAudioContext({ state: 'suspended' });
    expect(createAudio().clockMs()).toBeNull();
    vi.stubGlobal('AudioContext', undefined);
    expect(createAudio().clockMs()).toBeNull();
  });
});

describe('pluck', () => {
  it('starts one source with the string sound at the current time', () => {
    const { starts } = stubAudioContext();
    const audio = createAudio();
    audio.pluck(2);
    expect(audio.available).toBe(true);
    expect(starts).toHaveLength(1);
    expect(starts[0].when).toBe(12.5);
    expect(starts[0].samples).toEqual(karplusStrong(392, 44100, 1.5));
  });

  it('plays a muted pluck below 0.3 times the normal gain', () => {
    const { starts } = stubAudioContext();
    const audio = createAudio();
    audio.pluck(2);
    audio.pluck(2, { muted: true });
    expect(starts).toHaveLength(2);
    expect(starts[1].gain).toBeGreaterThan(0);
    expect(starts[1].gain).toBeLessThan(0.3 * starts[0].gain);
  });

  it('synthesizes each string only once', () => {
    const { createBuffer } = stubAudioContext();
    const audio = createAudio();
    audio.pluck(2);
    audio.pluck(2);
    audio.pluck(3);
    expect(createBuffer).toHaveBeenCalledTimes(2);
  });

  it('resumes a suspended context, as on the first user gesture', () => {
    const { resume, starts } = stubAudioContext({ state: 'suspended' });
    createAudio().pluck(0);
    expect(resume).toHaveBeenCalledTimes(1);
    expect(starts).toHaveLength(1);
  });
});
