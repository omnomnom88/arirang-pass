// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAudio, readLatencyMs } from './audio';
import { karplusStrong } from './synth';

/** Just enough of an AudioContext to record what a pluck does. */
function stubAudioContext({ state = 'running' as AudioContextState, playbackRate = 1 } = {}) {
  const starts: { when: number; gain: number; samples: Float32Array }[] = [];
  const gains: StubGain[] = [];
  const sources: StubSource[] = [];
  const oscillators: StubOscillator[] = [];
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
      const gain = new StubGain();
      gains.push(gain);
      return gain;
    }
    createBufferSource() {
      const source = new StubSource();
      sources.push(source);
      return source;
    }
    createOscillator() {
      const oscillator = new StubOscillator();
      oscillators.push(oscillator);
      return oscillator;
    }
  }

  class StubNode {
    output: unknown;
    connect(node: unknown) {
      this.output = node;
    }
    disconnect = vi.fn();
  }

  class StubGain extends StubNode {
    gain = { value: 1, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() };
  }

  class StubSource extends StubNode {
    buffer: null | { getChannelData(): Float32Array } = null;
    playbackRate = { value: playbackRate };
    onended: null | (() => void) = null;
    stop = vi.fn();
    start(when: number) {
      // Only a source wired through its gain to the output can be heard.
      const gain = this.output as StubGain;
      expect(gain.output).toBe(destination);
      starts.push({ when, gain: gain.gain.value, samples: this.buffer!.getChannelData() });
    }
  }

  class StubOscillator extends StubNode {
    frequency = { value: 440 };
    start = vi.fn();
    stop = vi.fn();
  }

  vi.stubGlobal('AudioContext', StubContext);
  return { starts, resume, createBuffer, gains, sources, oscillators };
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
    expect(audio.pluck(0, { vibrato: true })).toBeUndefined();
    expect(audio.available).toBe(false);
  });

  it('is unavailable when the browser has no AudioContext', () => {
    vi.stubGlobal('AudioContext', undefined);
    const audio = createAudio();
    expect(() => audio.pluck(0)).not.toThrow();
    expect(audio.pluck(0, { vibrato: true })).toBeUndefined();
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

  it('fades a muted pluck out and stops it within 0.3 s', () => {
    const { gains, sources } = stubAudioContext();
    createAudio().pluck(2, { muted: true });
    const { gain } = gains[0]!;
    expect(gain.value).toBe(0.15);
    expect(gain.setValueAtTime.mock.calls).toEqual([[0.15, 12.5]]);
    expect(gain.exponentialRampToValueAtTime).toHaveBeenCalledOnce();
    const [target, end] = gain.exponentialRampToValueAtTime.mock.calls[0]!;
    expect(target).toBeGreaterThan(0);
    expect(target).toBeLessThanOrEqual(0.001);
    expect(sources[0]!.stop).toHaveBeenCalledOnce();
    const stopAt: number = sources[0]!.stop.mock.calls[0]![0];
    expect(end).toBeGreaterThan(12.5);
    expect(end).toBeLessThanOrEqual(stopAt);
    expect(stopAt - 12.5).toBeLessThanOrEqual(0.3);
  });

  it('lets a normal pluck ring at its full gain and length', () => {
    const { gains, sources, starts } = stubAudioContext();
    createAudio().pluck(2);
    expect(starts[0]!.gain).toBe(0.7);
    expect(starts[0]!.samples).toHaveLength(1.5 * 44100);
    expect(gains[0]!.gain.setValueAtTime).not.toHaveBeenCalled();
    expect(gains[0]!.gain.exponentialRampToValueAtTime).not.toHaveBeenCalled();
    expect(sources[0]!.stop).not.toHaveBeenCalled();
  });

  it.each([1, 2])('adds vibrato to the playback rate after a moment (base rate %s)', (playbackRate) => {
    const { gains, sources, oscillators } = stubAudioContext({ playbackRate });
    createAudio().pluck(2, { vibrato: true });
    expect(oscillators).toHaveLength(1);
    const [modulator] = oscillators;
    expect(modulator!.frequency.value).toBe(4.7);
    expect(modulator!.start.mock.calls).toEqual([[12.75]]);
    const depth = gains[1]!;
    expect(modulator!.output).toBe(depth);
    expect(depth.output).toBe(sources[0]!.playbackRate);
    expect(depth.gain.value).toBeCloseTo(0.006 * playbackRate);
  });

  it.each([undefined, {}, { vibrato: false }, { muted: true }, { muted: true, vibrato: true }])(
    'makes no modulator with %o',
    (options) => {
      const { gains, oscillators } = stubAudioContext();
      createAudio().pluck(2, options);
      expect(oscillators).toEqual([]);
      expect(gains).toHaveLength(1);
    },
  );

  it.each([{}, { muted: true }, { vibrato: true }])(
    'stops and disconnects its nodes when the source finishes (%o)',
    (options) => {
      const { gains, sources, oscillators } = stubAudioContext();
      createAudio().pluck(2, options);
      const nodes = [...sources, ...gains, ...oscillators];
      for (const node of nodes) expect(node.disconnect).not.toHaveBeenCalled();
      for (const modulator of oscillators) expect(modulator.stop).not.toHaveBeenCalled();

      sources[0]!.onended!();

      for (const node of nodes) expect(node.disconnect).toHaveBeenCalledOnce();
      for (const modulator of oscillators) expect(modulator.stop).toHaveBeenCalledOnce();
    },
  );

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
