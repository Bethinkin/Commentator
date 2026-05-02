// AudioWorklet that downsamples mono Float32 audio to 16 kHz Int16 PCM
// and posts ~100 ms frames to the main thread. The browser feeds 128-sample
// blocks at the AudioContext's native sample rate (typically 48 000 Hz).

class PcmProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const o = (options && options.processorOptions) || {};
    this.targetSampleRate = o.targetSampleRate || 16000;
    this.frameMs = o.frameMs || 100;
    this.targetFrameSamples = Math.round(
      (this.targetSampleRate * this.frameMs) / 1000
    );
    this.ratio = sampleRate / this.targetSampleRate;
    this.buffer = new Float32Array(this.targetFrameSamples);
    this.bufferIndex = 0;
    this.sourceCarry = 0; // fractional source position carried between blocks
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const channel = input[0];
    if (!channel) return true;

    // Linear-interpolation downsample. Cheap and good enough for STT, which
    // is band-limited well below 8 kHz anyway.
    let srcPos = this.sourceCarry;
    while (srcPos < channel.length - 1) {
      const i = Math.floor(srcPos);
      const frac = srcPos - i;
      const sample = channel[i] * (1 - frac) + channel[i + 1] * frac;
      this.buffer[this.bufferIndex++] = sample;

      if (this.bufferIndex >= this.targetFrameSamples) {
        this.flushFrame();
      }
      srcPos += this.ratio;
    }
    this.sourceCarry = srcPos - channel.length;
    return true;
  }

  flushFrame() {
    const float = this.buffer.subarray(0, this.bufferIndex);
    const int16 = new Int16Array(float.length);
    let sumSquares = 0;
    for (let i = 0; i < float.length; i++) {
      const clamped = Math.max(-1, Math.min(1, float[i]));
      int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
      sumSquares += clamped * clamped;
    }
    const rms = float.length > 0 ? Math.sqrt(sumSquares / float.length) : 0;

    // Transferable: avoid copying the 3.2 KB frame across the thread boundary.
    this.port.postMessage(
      { pcm: int16.buffer, frames: int16.length, rms },
      [int16.buffer]
    );
    this.bufferIndex = 0;
  }
}

registerProcessor("pcm-processor", PcmProcessor);
