// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { createAudio } from './audio';
import { SOUND_FILES, decodeFake, stubFetch } from './fake-sounds';
import { setUpInstrument } from './instrument';
import { stringForKey } from './strings';

/** Just enough of a suspended AudioContext to count resumes and see the started sounds. */
function stubAudioContext(resumeResult: () => Promise<void> = () => Promise.resolve()) {
  const resume = vi.fn(resumeResult);
  const start = vi.fn<(file: string) => void>();
  const created = vi.fn();
  stubFetch();

  vi.stubGlobal(
    'AudioContext',
    class {
      state = 'suspended';
      currentTime = 0;
      destination = {};
      resume = resume;
      decodeAudioData = decodeFake;
      constructor() {
        created();
      }
      createGain() {
        return { gain: { value: 1 }, connect: () => {} };
      }
      createBufferSource() {
        const source = {
          buffer: null as null | { file: string },
          playbackRate: { value: 1 },
          connect: () => {},
          start: () => start(source.buffer!.file),
        };
        return source;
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

  /** The strings, with the sounds loaded by the time they can be plucked. */
  async function setUp() {
    const box = document.body.appendChild(document.createElement('div'));
    let audio: ReturnType<typeof createAudio> | undefined;
    onTestFinished(setUpInstrument(box, () => (audio ??= createAudio())));
    return [...box.querySelectorAll('button')];
  }

  /** As setUp, with one output made and loaded on the page, as main.ts does. */
  async function setUpLoaded() {
    const audio = createAudio();
    await audio.loadAssets();
    const box = document.body.appendChild(document.createElement('div'));
    onTestFinished(setUpInstrument(box, () => audio));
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

  const played = (start: ReturnType<typeof stubAudioContext>['start']) => start.mock.calls.map(([file]) => file);

  it('creates no AudioContext before the first pluck', async () => {
    const { created } = stubAudioContext();
    await setUp();
    expect(created).not.toHaveBeenCalled();
    press('s');
    press('d');
    expect(created).toHaveBeenCalledOnce();
  });

  it('sounds and swings strings 1..6 for the keys S D F J K L', async () => {
    const { start } = stubAudioContext();
    const strings = await setUpLoaded();

    ['s', 'd', 'f', 'j', 'k', 'l'].forEach((key, i) => {
      press(key);
      expect(strings[i]!.classList.contains('swing')).toBe(true);
      expect(start).toHaveBeenCalledTimes(i + 1);
    });
    // D4 E4 G4 A4 B4 D5
    expect(played(start)).toEqual(SOUND_FILES.slice(0, 6));
  });

  it.each(['mouse', 'touch'] as const)('plucks string 3 once and resumes once on a %s pointerdown', async (type) => {
    const { resume, start } = stubAudioContext();
    const strings = await setUpLoaded();
    pointer('pointerdown', strings[2]!.querySelector('.line')!, type);
    expect(start).toHaveBeenCalledOnce();
    expect(played(start)).toEqual(['assets/audio/string-g4.ogg']);
    expect(resume).toHaveBeenCalledOnce();
  });

  it('resumes again when a finger lifts, but not for a mouse', async () => {
    const { resume, start } = stubAudioContext();
    const strings = await setUpLoaded();
    pointer('pointerdown', strings[2]!, 'mouse');
    pointer('pointerup', strings[2]!, 'mouse');
    expect(resume).toHaveBeenCalledOnce();

    pointer('pointerup', strings[2]!, 'touch');
    expect(resume).toHaveBeenCalledTimes(2);
    expect(start).toHaveBeenCalledOnce();
  });

  it('plucks once for a key held through 5 repeats', async () => {
    const { start } = stubAudioContext();
    await setUpLoaded();
    press('s');
    for (let i = 0; i < 5; i++) press('s', { repeat: true });
    expect(start).toHaveBeenCalledOnce();
  });

  it('still swings the string, with no uncaught error, when resume rejects', async () => {
    const { resume } = stubAudioContext(() => Promise.reject(new Error('not allowed')));
    const strings = await setUp();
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

  it('maps A to no string and plucks nothing', async () => {
    const { start, created } = stubAudioContext();
    await setUp();
    expect(stringForKey('A')).toBeNull();
    press('A');
    expect(start).not.toHaveBeenCalled();
    expect(created).not.toHaveBeenCalled();
  });
});
