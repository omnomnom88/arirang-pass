// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { setUpInstrument } from './instrument';
import { stringForKey } from './strings';
import { karplusStrong } from './synth';

// The real synth, watched: the tests read which pitches it was asked for.
vi.mock('./synth', { spy: true });

/** Just enough of a suspended AudioContext to count resumes and started sounds. */
function stubAudioContext(resumeResult: () => Promise<void> = () => Promise.resolve()) {
  const resume = vi.fn(resumeResult);
  const start = vi.fn();
  const created = vi.fn();

  vi.stubGlobal(
    'AudioContext',
    class {
      state = 'suspended';
      sampleRate = 8000;
      currentTime = 0;
      destination = {};
      resume = resume;
      constructor() {
        created();
      }
      createBuffer(_channels: number, length: number) {
        const data = new Float32Array(length);
        return { getChannelData: () => data };
      }
      createGain() {
        return { gain: { value: 1 }, connect: () => {} };
      }
      createBufferSource() {
        return { buffer: null, connect: () => {}, start };
      }
    },
  );
  return { resume, start, created };
}

describe('instrument', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    document.body.innerHTML = '';
  });

  function setUp() {
    const box = document.body.appendChild(document.createElement('div'));
    onTestFinished(setUpInstrument(box));
    return [...box.querySelectorAll('button')];
  }

  const press = (key: string, init: KeyboardEventInit = {}) =>
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init }));

  // jsdom has no PointerEvent: a MouseEvent with a pointerType stands in for it.
  const pointer = (type: 'pointerdown' | 'pointerup', target: Element, pointerType: 'mouse' | 'touch') => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    target.dispatchEvent(event);
  };

  const pitches = () => vi.mocked(karplusStrong).mock.calls.map(([frequency]) => frequency);

  it('creates no AudioContext before the first pluck', () => {
    const { created } = stubAudioContext();
    setUp();
    expect(created).not.toHaveBeenCalled();
    press('s');
    press('d');
    expect(created).toHaveBeenCalledOnce();
  });

  it('sounds and swings strings 1..6 for the keys S D F J K L', () => {
    const { start } = stubAudioContext();
    const strings = setUp();

    ['s', 'd', 'f', 'j', 'k', 'l'].forEach((key, i) => {
      press(key);
      expect(strings[i]!.classList.contains('swing')).toBe(true);
      expect(start).toHaveBeenCalledTimes(i + 1);
    });
    // D4 E4 G4 A4 B4 D5
    expect(pitches()).toEqual([293.66, 329.63, 392, 440, 493.88, 587.33]);
  });

  it.each(['mouse', 'touch'] as const)('plucks string 3 once and resumes once on a %s pointerdown', (type) => {
    const { resume, start } = stubAudioContext();
    const strings = setUp();
    pointer('pointerdown', strings[2]!.querySelector('.line')!, type);
    expect(start).toHaveBeenCalledOnce();
    expect(pitches()).toEqual([392]);
    expect(resume).toHaveBeenCalledOnce();
  });

  it('resumes again when a finger lifts, but not for a mouse', () => {
    const { resume, start } = stubAudioContext();
    const strings = setUp();
    pointer('pointerdown', strings[2]!, 'mouse');
    pointer('pointerup', strings[2]!, 'mouse');
    expect(resume).toHaveBeenCalledOnce();

    pointer('pointerup', strings[2]!, 'touch');
    expect(resume).toHaveBeenCalledTimes(2);
    expect(start).toHaveBeenCalledOnce();
  });

  it('plucks once for a key held through 5 repeats', () => {
    const { start } = stubAudioContext();
    setUp();
    press('s');
    for (let i = 0; i < 5; i++) press('s', { repeat: true });
    expect(start).toHaveBeenCalledOnce();
  });

  it('still swings the string, with no uncaught error, when resume rejects', async () => {
    const { resume } = stubAudioContext(() => Promise.reject(new Error('not allowed')));
    const strings = setUp();
    const errors = vi.fn();
    window.addEventListener('error', errors);
    process.on('unhandledRejection', errors);
    onTestFinished(() => {
      window.removeEventListener('error', errors);
      process.off('unhandledRejection', errors);
    });

    press('s');
    vi.useRealTimers();
    await new Promise((done) => setTimeout(done)); // lets a rejection surface

    expect(resume).toHaveBeenCalledOnce();
    expect(errors).not.toHaveBeenCalled();
    expect(strings[0]!.classList.contains('swing')).toBe(true);
  });

  it('maps A to no string and plucks nothing', () => {
    const { start, created } = stubAudioContext();
    setUp();
    expect(stringForKey('A')).toBeNull();
    press('A');
    expect(start).not.toHaveBeenCalled();
    expect(created).not.toHaveBeenCalled();
  });
});
