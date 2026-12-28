// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAudio, readLatencyMs } from './audio';
import { SOUND_FILES, decodeFake, fileOf, soundResponse, stubFetch } from './fake-sounds';
import { STRING_FILE_FREQUENCIES_HZ } from './sounds';
import { STRING_FREQUENCIES_HZ, karplusStrong } from './synth';

// The real synth, watched: playback must not ask it for anything.
vi.mock('./synth', { spy: true });

/** Just enough of an AudioContext to record what loading and a pluck do. */
function stubAudioContext({ state = 'running' as AudioContextState } = {}) {
  const starts: { when: number; gain: number; file: string; rate: number }[] = [];
  const gains: StubGain[] = [];
  const sources: StubSource[] = [];
  const oscillators: StubOscillator[] = [];
  const resume = vi.fn(() => Promise.resolve());
  const decode = vi.fn(decodeFake);
  const fetch = stubFetch();
  const destination = {};

  class StubContext {
    currentTime = 12.5;
    state = state;
    destination = destination;
    resume = resume;
    decodeAudioData = decode;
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
    buffer: null | { file: string } = null;
    playbackRate = { value: 1 };
    onended: null | (() => void) = null;
    stop = vi.fn();
    start(when: number) {
      // Only a source wired through its gain to the output can be heard.
      const gain = this.output as StubGain;
      expect(gain.output).toBe(destination);
      starts.push({ when, gain: gain.gain.value, file: this.buffer!.file, rate: this.playbackRate.value });
    }
  }

  class StubOscillator extends StubNode {
    frequency = { value: 440 };
    start = vi.fn();
    stop = vi.fn();
  }

  vi.stubGlobal('AudioContext', StubContext);
  return { starts, resume, decode, fetch, gains, sources, oscillators };
}

/** The sound output with every file loaded. */
async function loadedAudio(options?: Parameters<typeof createAudio>[0]) {
  const audio = createAudio(options);
  expect(await audio.loadAssets()).toBe(true);
  return audio;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('loadAssets', () => {
  it('fetches and decodes each of the ten .ogg files once, and no .wav, without resuming', async () => {
    const { fetch, decode, resume } = stubAudioContext({ state: 'suspended' });
    const audio = createAudio();

    expect(await audio.loadAssets()).toBe(true);
    expect(await audio.loadAssets()).toBe(true);

    expect(fetch.mock.calls.map(([url]) => fileOf(url)).sort()).toEqual([...SOUND_FILES].sort());
    expect(decode.mock.calls.map(([data]) => data).sort()).toEqual([...SOUND_FILES].sort());
    expect(resume).not.toHaveBeenCalled();
  });

  it('is false without an AudioContext', async () => {
    vi.stubGlobal('AudioContext', undefined);
    expect(await createAudio().loadAssets()).toBe(false);
  });

  const failures = {
    'an HTTP 404': (fetch: ReturnType<typeof stubFetch>) =>
      fetch.mockImplementation(async (url) => soundResponse(url, fileOf(url) === SOUND_FILES[2] ? 404 : 200)),
    'a rejected fetch': (fetch: ReturnType<typeof stubFetch>) =>
      fetch.mockImplementation(async (url) => {
        if (fileOf(url) === SOUND_FILES[2]) throw new TypeError('network');
        return soundResponse(url);
      }),
    'a rejected decode': (_: unknown, decode: ReturnType<typeof stubAudioContext>['decode']) =>
      decode.mockImplementation(async (data) => {
        if (data === SOUND_FILES[2]) throw new Error('not audio');
        return decodeFake(data);
      }),
  };

  it.each(Object.keys(failures) as (keyof typeof failures)[])(
    'is false after %s, having tried all ten files once, and that string stays silent',
    async (failure) => {
      const { fetch, decode, starts } = stubAudioContext();
      failures[failure](fetch, decode);
      const audio = createAudio();

      expect(await audio.loadAssets()).toBe(false);
      expect(await audio.loadAssets()).toBe(false);
      expect(fetch.mock.calls.map(([url]) => fileOf(url)).sort()).toEqual([...SOUND_FILES].sort());

      expect(() => audio.pluck(2, { vibrato: true })).not.toThrow();
      expect(starts).toEqual([]);
      expect(karplusStrong).not.toHaveBeenCalled();
      // The others did load.
      audio.pluck(3);
      expect(starts.map((start) => start.file)).toEqual([SOUND_FILES[3]]);
    },
  );
});

describe('pluck before a string has loaded', () => {
  it('is silent, synthesizes nothing and is not played once loading completes', async () => {
    const { starts, sources, fetch, resume } = stubAudioContext({ state: 'suspended' });
    let arrive = () => {};
    const gate = new Promise<void>((done) => (arrive = done));
    fetch.mockImplementation(async (url) => (await gate, soundResponse(url)));
    const audio = createAudio();
    const loading = audio.loadAssets();

    expect(() => audio.pluck(2)).not.toThrow();
    // The gesture still unlocks sound.
    expect(resume).toHaveBeenCalledOnce();
    arrive();
    expect(await loading).toBe(true);

    expect(sources).toEqual([]);
    expect(starts).toEqual([]);
    expect(karplusStrong).not.toHaveBeenCalled();
  });
});

describe('playback rate', () => {
  it('is 1 for files recorded at their target pitch', async () => {
    const { starts } = stubAudioContext();
    const audio = await loadedAudio();
    for (const string of [0, 1, 2, 3, 4, 5] as const) audio.pluck(string);
    expect(STRING_FILE_FREQUENCIES_HZ).toEqual(STRING_FREQUENCIES_HZ);
    expect(starts.map((start) => start.rate)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(starts.map((start) => start.file)).toEqual(SOUND_FILES.slice(0, 6));
  });

  it('is the target frequency divided by the file frequency, with vibrato around it', async () => {
    const { starts, gains } = stubAudioContext();
    const audio = await loadedAudio({ stringFileHz: [293.66, 329.63, 400, 440, 493.88, 587.33] });
    audio.pluck(2, { vibrato: true });
    expect(starts[0]!.rate).toBe(392 / 400);
    expect(gains[1]!.gain.value).toBeCloseTo((0.006 * 392) / 400, 10);
  });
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

describe('scheduleDrums', () => {
  const file = (sound: string) => `assets/audio/${sound}.ogg`;
  const gain = 0.7 / 10 ** (9 / 20);

  it('starts the decoded file of each sound at its time, 9 dB below the strings', async () => {
    const { starts, sources } = stubAudioContext();
    const audio = await loadedAudio();
    audio.scheduleDrums(
      [
        { timeMs: 0, instrument: 'janggu', stroke: 'deong' },
        { timeMs: 300, instrument: 'janggu', stroke: 'kung' },
        { timeMs: 600, instrument: 'janggu', stroke: 'deok' },
        { timeMs: 900, instrument: 'buk' },
        { timeMs: 1200, instrument: 'jing' },
      ],
      20,
    );

    expect(starts.map(({ when, file }) => [when, file])).toEqual([
      [20, file('kung')],
      [20, file('deok')],
      [20.3, file('kung')],
      [20.6, file('deok')],
      [20.9, file('buk')],
      [21.2, file('jing')],
    ]);
    expect(sources).toHaveLength(6);
    for (const start of starts) expect(start.gain).toBeCloseTo(gain, 10);

    audio.pluck(2);
    expect(starts.at(-1)!.gain).toBe(0.7);
  });

  it('stops every source that has not ended, once, and disconnects one that ends', async () => {
    const { sources, gains } = stubAudioContext();
    const cancel = (await loadedAudio()).scheduleDrums(
      [
        { timeMs: 0, instrument: 'buk' },
        { timeMs: 300, instrument: 'jing' },
      ],
      20,
    );
    sources[0]!.onended!();
    expect(sources[0]!.disconnect).toHaveBeenCalledOnce();
    expect(gains[0]!.disconnect).toHaveBeenCalledOnce();

    cancel();
    cancel();
    expect(sources[0]!.stop).not.toHaveBeenCalled();
    expect(sources[1]!.stop.mock.calls).toEqual([[]]);
  });

  it('makes no source while the audio clock is not running', async () => {
    const { sources } = stubAudioContext({ state: 'suspended' });
    const audio = await loadedAudio();
    expect(() => audio.scheduleDrums([{ timeMs: 0, instrument: 'buk' }], 0)()).not.toThrow();
    expect(sources).toEqual([]);
  });

  it('does nothing, without throwing, when there is no AudioContext', () => {
    vi.stubGlobal('AudioContext', undefined);
    expect(() => createAudio().scheduleDrums([{ timeMs: 0, instrument: 'buk' }], 0)()).not.toThrow();
  });

  it.each(['kung', 'deok', 'buk', 'jing'])('loadAssets is false when %s.ogg cannot be fetched or decoded', async (sound) => {
    const { fetch, decode } = stubAudioContext();
    fetch.mockImplementation(async (url) => soundResponse(url, fileOf(url) === file(sound) ? 404 : 200));
    expect(await createAudio().loadAssets()).toBe(false);

    stubFetch();
    decode.mockImplementation(async (data) => {
      if (data === file(sound)) throw new Error('not audio');
      return decodeFake(data);
    });
    expect(await createAudio().loadAssets()).toBe(false);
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
  it('starts one source with the recorded string at the current time, synthesizing nothing', async () => {
    const { starts, sources } = stubAudioContext();
    const audio = await loadedAudio();
    audio.pluck(2);
    expect(audio.available).toBe(true);
    expect(sources).toHaveLength(1);
    expect(starts).toEqual([{ when: 12.5, gain: 0.7, file: 'assets/audio/string-g4.ogg', rate: 1 }]);
    expect(karplusStrong).not.toHaveBeenCalled();
  });

  it('plays a muted pluck below 0.3 times the normal gain', async () => {
    const { starts } = stubAudioContext();
    const audio = await loadedAudio();
    audio.pluck(2);
    audio.pluck(2, { muted: true });
    expect(starts).toHaveLength(2);
    expect(starts[1].gain).toBeGreaterThan(0);
    expect(starts[1].gain).toBeLessThan(0.3 * starts[0].gain);
  });

  it('fades a muted pluck out and stops it after 0.25 s', async () => {
    const { gains, sources } = stubAudioContext();
    (await loadedAudio()).pluck(2, { muted: true });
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
    expect(stopAt - 12.5).toBe(0.25);
  });

  it('lets a normal pluck ring at its full gain and length', async () => {
    const { gains, sources, starts } = stubAudioContext();
    (await loadedAudio()).pluck(2);
    expect(starts[0]!.gain).toBe(0.7);
    expect(gains[0]!.gain.setValueAtTime).not.toHaveBeenCalled();
    expect(gains[0]!.gain.exponentialRampToValueAtTime).not.toHaveBeenCalled();
    expect(sources[0]!.stop).not.toHaveBeenCalled();
  });

  it.each([1, 2])('adds vibrato to the playback rate after a moment (base rate %s)', async (playbackRate) => {
    const { gains, sources, oscillators } = stubAudioContext();
    const stringFileHz = STRING_FREQUENCIES_HZ.map((hz) => hz / playbackRate);
    (await loadedAudio({ stringFileHz })).pluck(2, { vibrato: true });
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
    async (options) => {
      const { gains, oscillators } = stubAudioContext();
      (await loadedAudio()).pluck(2, options);
      expect(oscillators).toEqual([]);
      expect(gains).toHaveLength(1);
    },
  );

  it.each([{}, { muted: true }, { vibrato: true }])(
    'stops and disconnects its nodes when the source finishes (%o)',
    async (options) => {
      const { gains, sources, oscillators } = stubAudioContext();
      (await loadedAudio()).pluck(2, options);
      const nodes = [...sources, ...gains, ...oscillators];
      for (const node of nodes) expect(node.disconnect).not.toHaveBeenCalled();
      for (const modulator of oscillators) expect(modulator.stop).not.toHaveBeenCalled();

      sources[0]!.onended!();

      for (const node of nodes) expect(node.disconnect).toHaveBeenCalledOnce();
      for (const modulator of oscillators) expect(modulator.stop).toHaveBeenCalledOnce();
    },
  );

  it('decodes nothing again when a string is plucked', async () => {
    const { decode, fetch } = stubAudioContext();
    const audio = await loadedAudio();
    audio.pluck(2);
    audio.pluck(2);
    audio.pluck(3);
    expect(decode).toHaveBeenCalledTimes(10);
    expect(fetch).toHaveBeenCalledTimes(10);
  });

  it('resumes a suspended context, as on the first user gesture', async () => {
    const { resume, starts } = stubAudioContext({ state: 'suspended' });
    const audio = await loadedAudio();
    expect(resume).not.toHaveBeenCalled();
    audio.pluck(0);
    expect(resume).toHaveBeenCalledTimes(1);
    expect(starts).toHaveLength(1);
  });
});
