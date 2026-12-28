// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cents, measureFundamental } from './test-helpers/pitch';
import { parseWav } from './test-helpers/wav';

const MASTERS = [
  ['d4', 293.66],
  ['e4', 329.63],
  ['g4', 392],
  ['a4', 440],
  ['b4', 493.88],
  ['d5', 587.33],
] as const;

/** The nail noise and the wooden body thump of a pluck are over by then. */
const ATTACK_SECONDS = 0.25;

const readMaster = (name: string) =>
  parseWav(readFileSync(resolve(process.cwd(), `assets/audio/string-${name}.wav`)));

/** A canonical 16-bit PCM WAV file; every channel gets its own samples. */
function wavBytes(sampleRate: number, ...channels: Float32Array[]): Uint8Array {
  const frameBytes = 2 * channels.length;
  const dataBytes = channels[0].length * frameBytes;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(channels.length, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * frameBytes, 28);
  buffer.writeUInt16LE(frameBytes, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);
  channels.forEach((samples, channel) =>
    samples.forEach((value, i) =>
      buffer.writeInt16LE(Math.round(value * 32767), 44 + i * frameBytes + 2 * channel),
    ),
  );
  return buffer;
}

const sine = (frequency: number, sampleRate: number) =>
  Float32Array.from({ length: sampleRate }, (_, i) =>
    Math.sin((2 * Math.PI * frequency * i) / sampleRate),
  );

describe.each(MASTERS)('string-%s.wav', (name, frequency) => {
  it(`is within 5 cents of ${frequency} Hz`, () => {
    const { samples, sampleRate } = readMaster(name);
    const afterAttack = samples.subarray(Math.round(ATTACK_SECONDS * sampleRate));
    const measured = measureFundamental(afterAttack, sampleRate);
    expect(Math.abs(cents(measured, frequency))).toBeLessThanOrEqual(5);
  });

  it('lasts 3 s', () => {
    expect(Math.abs(readMaster(name).durationSeconds - 3)).toBeLessThanOrEqual(0.05);
  });
});

describe('parseWav', () => {
  it.each([
    ['an empty buffer', Buffer.alloc(0)],
    ['an Ogg file', Buffer.from('OggS\0\x02 and then some more bytes')],
    ['a RIFF file that is not WAVE', Buffer.from('RIFF\x04\0\0\0AVI ')],
  ])('rejects %s', (_, bytes) => {
    expect(() => parseWav(bytes)).toThrow('not a WAV file');
  });

  it.each([44100, 48000])('reads a 440 Hz sine back within 1 cent at %i Hz', (sampleRate) => {
    const wav = parseWav(wavBytes(sampleRate, sine(440, sampleRate)));
    expect(wav).toMatchObject({ sampleRate, channels: 1, durationSeconds: 1 });
    const measured = measureFundamental(wav.samples, wav.sampleRate);
    expect(Math.abs(cents(measured, 440))).toBeLessThan(1);
  });

  it('mixes two channels to their mean', () => {
    const left = Float32Array.of(0.5, -0.5, 0.25);
    const right = Float32Array.of(0, -0.5, -0.25);
    const wav = parseWav(wavBytes(8000, left, right));
    expect(wav.channels).toBe(2);
    expect(wav.durationSeconds).toBe(3 / 8000);
    [0.25, -0.5, 0].forEach((value, i) => expect(wav.samples[i]).toBeCloseTo(value, 3));
  });
});
