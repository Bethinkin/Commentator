export interface PcmFrame {
  pcm: ArrayBuffer; // little-endian Int16, mono, 16 kHz
  frames: number;
  rms: number;
}

export type FrameListener = (frame: PcmFrame) => void;

export class BrowserRecorder {
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private worklet: AudioWorkletNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private listener: FrameListener | null = null;

  async start(listener: FrameListener): Promise<void> {
    if (this.stream) return;
    this.listener = listener;

    // Browsers ignore sampleRate hints in many cases; we resample in the worklet.
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });

    // Safari only exposes window.webkitAudioContext on older versions.
    const Ctor: typeof AudioContext =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    this.context = new Ctor();
    if (this.context.state === "suspended") {
      await this.context.resume();
    }

    await this.context.audioWorklet.addModule("/pcm-processor.js");

    this.source = this.context.createMediaStreamSource(this.stream);
    this.worklet = new AudioWorkletNode(this.context, "pcm-processor", {
      numberOfInputs: 1,
      numberOfOutputs: 0,
      channelCount: 1,
      processorOptions: {
        targetSampleRate: 16000,
        frameMs: 100,
      },
    });

    this.worklet.port.onmessage = (event: MessageEvent<PcmFrame>) => {
      this.listener?.(event.data);
    };

    this.source.connect(this.worklet);
  }

  async stop(): Promise<void> {
    this.worklet?.disconnect();
    this.source?.disconnect();
    this.worklet = null;
    this.source = null;

    if (this.context) {
      await this.context.close();
      this.context = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
    }
    this.listener = null;
  }

  get isRunning(): boolean {
    return this.stream !== null;
  }
}

export const recorder = new BrowserRecorder();
