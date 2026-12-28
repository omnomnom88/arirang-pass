// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { setUpStrings } from './strings';

describe('strings', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  function setUp() {
    const box = document.body.appendChild(document.createElement('div'));
    const onPluck = vi.fn();
    onTestFinished(setUpStrings(box, onPluck));
    return { strings: [...box.querySelectorAll('button')], onPluck };
  }

  const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = document.body) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  };
  const pointerDown = (target: Element, button = 0) =>
    target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button }));
  const classes = (s: Element) => [s.classList.contains('on'), s.classList.contains('swing')];
  const swinging = () => document.querySelectorAll('.swing').length;

  it.each(['s', 'S'])('swings the first string for 450 ms when %s is pressed', (key) => {
    const { strings, onPluck } = setUp();
    press(key);
    expect(classes(strings[0]!)).toEqual([true, true]);
    expect(swinging()).toBe(1);
    expect(onPluck).toHaveBeenCalledExactlyOnceWith(0);

    vi.advanceTimersByTime(449);
    expect(classes(strings[0]!)).toEqual([true, true]);
    vi.advanceTimersByTime(1);
    expect(classes(strings[0]!)).toEqual([false, false]);
  });

  it('plucks each string with its own key', () => {
    const { onPluck } = setUp();
    for (const key of 'sdfjkl') press(key);
    expect(onPluck.mock.calls.flat()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('swings a string for 450 ms on pointerdown', () => {
    const { strings } = setUp();
    pointerDown(strings[3]!.querySelector('.line')!);
    expect(classes(strings[3]!)).toEqual([true, true]);
    vi.advanceTimersByTime(450);
    expect(classes(strings[3]!)).toEqual([false, false]);
  });

  it('starts the 450 ms again when plucked again', () => {
    const { strings } = setUp();
    press('d');
    vi.advanceTimersByTime(300);
    press('d');
    vi.advanceTimersByTime(300);
    expect(classes(strings[1]!)).toEqual([true, true]);
    vi.advanceTimersByTime(150);
    expect(classes(strings[1]!)).toEqual([false, false]);
  });

  it('ignores held keys, other keys, shortcuts and right clicks', () => {
    const { strings, onPluck } = setUp();
    press('s', { repeat: true });
    press('x');
    press('s', { ctrlKey: true });
    press('l', { metaKey: true });
    pointerDown(strings[0]!, 2);
    expect(swinging()).toBe(0);
    expect(onPluck).not.toHaveBeenCalled();
  });

  it('plucks a focused string once with Enter or Space, not again while held', () => {
    const { strings, onPluck } = setUp();
    strings[2]!.click(); // what the browser sends for Enter and Space
    expect(onPluck).toHaveBeenCalledExactlyOnceWith(2);
    expect(press('Enter', { repeat: true }, strings[2]!).defaultPrevented).toBe(true);
  });

  it('does not pluck twice for one mouse press and its click', () => {
    const { strings, onPluck } = setUp();
    pointerDown(strings[0]!);
    strings[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(onPluck).toHaveBeenCalledOnce();
  });
});
