/** Test helpers: stand-ins for the network and the decoder. Not part of the app. */
import { vi } from 'vitest';

export const SOUND_FILES = [
  'assets/audio/string-d4.ogg',
  'assets/audio/string-e4.ogg',
  'assets/audio/string-g4.ogg',
  'assets/audio/string-a4.ogg',
  'assets/audio/string-b4.ogg',
  'assets/audio/string-d5.ogg',
  'assets/audio/kung.ogg',
  'assets/audio/deok.ogg',
  'assets/audio/buk.ogg',
  'assets/audio/jing.ogg',
];

/** The repository path a requested URL stands for, without the server's slash and query. */
export const fileOf = (url: unknown) => String(url).replace(/^\/|\?.*$/g, '');

/** A response whose bytes are just the name of the file, so a decoded buffer tells which it is. */
export const soundResponse = (url: unknown, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  arrayBuffer: async () => fileOf(url),
});

/** Replaces the global fetch with one that serves every file. Undo with vi.unstubAllGlobals(). */
export function stubFetch(answer = async (url: unknown) => soundResponse(url)) {
  const fetch = vi.fn(answer);
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

/** For a fake AudioContext: the "buffer" of a file is its name. */
export const decodeFake = async (data: unknown) => ({ file: data as string });
