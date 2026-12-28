export interface Wav {
  sampleRate: number;
  channels: number;
  durationSeconds: number;
  /** The channels mixed to one, scaled to -1..1. */
  samples: Float32Array;
}

/**
 * Reads a 16-bit PCM WAV file, mono or stereo. The masters are stereo, some
 * with different channels, so stereo is mixed down to the mean of both.
 */
export function parseWav(bytes: Uint8Array): Wav {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (bytes.length < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') {
    throw new Error('not a WAV file: no RIFF/WAVE header');
  }

  let format: { channels: number; sampleRate: number } | undefined;
  let at = 12;
  while (at + 8 <= bytes.length) {
    const id = tag(at);
    const size = view.getUint32(at + 4, true);
    const body = at + 8;
    if (body + size > bytes.length) throw new Error(`truncated WAV chunk '${id}'`);

    if (id === 'fmt ') {
      const encoding = view.getUint16(body, true);
      const channels = view.getUint16(body + 2, true);
      const bits = view.getUint16(body + 14, true);
      if (encoding !== 1 || bits !== 16) throw new Error('only 16-bit PCM WAV is supported');
      if (channels !== 1 && channels !== 2) throw new Error(`${channels} channels are not supported`);
      format = { channels, sampleRate: view.getUint32(body + 4, true) };
    } else if (id === 'data') {
      if (!format) throw new Error("WAV 'data' chunk comes before 'fmt '");
      const { channels, sampleRate } = format;
      const frameBytes = 2 * channels;
      const samples = new Float32Array(Math.floor(size / frameBytes));
      for (let i = 0; i < samples.length; i++) {
        let sum = 0;
        for (let channel = 0; channel < channels; channel++) {
          sum += view.getInt16(body + i * frameBytes + 2 * channel, true);
        }
        samples[i] = sum / channels / 32768;
      }
      return { sampleRate, channels, durationSeconds: samples.length / sampleRate, samples };
    }
    at = body + size + (size % 2); // chunks are padded to an even length
  }
  throw new Error("WAV file has no 'data' chunk");
}
