/**
 * The recorded sound files. Imported so that Vite serves them and ships them with the build (each
 * is over its 4 kB inlining limit, so stays a file of its own). The .wav masters are never loaded.
 */
import type { DrumSound } from './drums';
import buk from '../assets/audio/buk.ogg?url';
import deok from '../assets/audio/deok.ogg?url';
import jing from '../assets/audio/jing.ogg?url';
import kung from '../assets/audio/kung.ogg?url';
import stringA4 from '../assets/audio/string-a4.ogg?url';
import stringB4 from '../assets/audio/string-b4.ogg?url';
import stringD4 from '../assets/audio/string-d4.ogg?url';
import stringD5 from '../assets/audio/string-d5.ogg?url';
import stringE4 from '../assets/audio/string-e4.ogg?url';
import stringG4 from '../assets/audio/string-g4.ogg?url';

/** The six string files, lowest first. */
export const STRING_SOUND_URLS: readonly string[] = [stringD4, stringE4, stringG4, stringA4, stringB4, stringD5];

/**
 * The pitch each string file is recorded at, lowest first. A string is played at its target
 * frequency divided by this, so a file that turns out to be off pitch is corrected here.
 */
export const STRING_FILE_FREQUENCIES_HZ: readonly number[] = [293.66, 329.63, 392, 440, 493.88, 587.33];

/** The drum files, by the sound each holds. */
export const DRUM_SOUND_URLS: Readonly<Record<DrumSound, string>> = { kung, deok, buk, jing };
