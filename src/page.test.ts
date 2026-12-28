// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

  const title = () => document.querySelector('h1')?.textContent;

  it('shows the title, one Play button and one canvas', () => {
    expect(title()).toBe('아리랑 · Arirang');
    const buttons = [...document.querySelectorAll('button')];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Play']);
    expect(document.querySelectorAll('canvas')).toHaveLength(1);
  });

  it('keeps the title and logs no error when Play is clicked', async () => {
    const error = vi.spyOn(console, 'error');
    await import('./main');
    document.querySelector('button')!.click();
    expect(error).not.toHaveBeenCalled();
    expect(title()).toBe('아리랑 · Arirang');
  });
});
