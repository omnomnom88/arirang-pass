// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');

describe('title page', () => {
  beforeEach(() => {
    const page = new DOMParser().parseFromString(html, 'text/html');
    document.body.innerHTML = page.body.innerHTML;
    // jsdom has no canvas drawing.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  /** Starts the page; its listeners and timers are removed when the test finishes. */
  async function startPage() {
    const { teardown } = await import('./main');
    onTestFinished(teardown);
  }

  const title = () => document.querySelector('h1')?.textContent;

  const playButtons = () =>
    [...document.querySelectorAll('button')].filter((b) => b.textContent?.trim() === 'Play');

  it('shows the title, one Play button and one canvas', () => {
    expect(title()).toBe('아리랑 · Arirang');
    expect(playButtons()).toHaveLength(1);
    expect(document.querySelectorAll('canvas')).toHaveLength(1);
  });

  it('shows six labelled strings with bridges, in order, once loaded', async () => {
    await startPage();
    const strings = [...document.querySelectorAll('#strings button')];
    expect(strings.map((s) => s.querySelector('.key')?.textContent)).toEqual(['S', 'D', 'F', 'J', 'K', 'L']);
    expect(strings.every((s) => s.querySelectorAll('.bridge').length === 1)).toBe(true);
    expect(playButtons()).toHaveLength(1);
    expect(document.querySelectorAll('button')).toHaveLength(7);
  });

  it('has no pause control on the start screen, and Escape does nothing there', async () => {
    await startPage();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.querySelector('.pause')).toBeNull();
    expect(document.body.dataset.state).toBeUndefined();
  });

  it('says that sound is loading', () => {
    expect(document.body.textContent).toContain('Loading sounds…');
  });

  it('keeps the title and logs no error when Play is clicked', async () => {
    const error = vi.spyOn(console, 'error');
    await startPage();
    playButtons()[0]!.click();
    expect(error).not.toHaveBeenCalled();
    expect(title()).toBe('아리랑 · Arirang');
  });
});
