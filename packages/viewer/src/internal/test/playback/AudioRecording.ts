/**
 * Recording doubles for Web Audio: a device whose clock the test moves, which
 * keeps every source it starts.
 */
export namespace AudioRecording {
  /** Hold one mix or offline render until the test has changed playback. */
  export function hold(): { promise: Promise<void>; release: () => void } {
    let release!: () => void;
    const promise = new Promise<void>((resolve): void => {
      release = resolve;
    });
    return { promise, release };
  }

  /** One started source. */
  export interface ISource {
    onended?: (() => void) | null;
    buffer: AudioBuffer | null;
    loop: boolean;
    loopStart: number;
    loopEnd: number;
    rate: number;

    /** Context second, buffer offset and length given to `start`. */
    start: readonly (number | undefined)[] | null;
    stopped: number;
    disconnected: number;
  }

  /** One stereo panner node created on a device. */
  export interface IPanner {
    pan: number;
    disconnected: number;
  }

  /** A device, or an offline one that renders at once. */
  export class Context {
    /** The device's clock, seconds. */
    public currentTime: number = 0;

    /** Samples per second. */
    public sampleRate: number = 48_000;

    /** Seconds between the device's clock and the ear. */
    public outputLatency: number | undefined = 0;

    /** Every source created, in order. */
    public readonly sources: ISource[] = [];

    /** Every stereo panner created, in order. */
    public readonly panners: IPanner[] = [];

    /** Each gain's disconnect count, including naturally completed cues. */
    public readonly gains: { disconnected: number }[] = [];

    /** How many times the device was closed. */
    public closed: number = 0;

    /** Length in samples of an offline device. */
    public readonly length: number;

    /** The end of the graph. */
    public readonly destination: object = {};

    /** Offline arguments are channels, length and sample rate. */
    public constructor(_channels: number = 2, length: number = 0) {
      this.length = length;
    }

    /** Resolve at once. */
    public resume(): Promise<void> {
      return Promise.resolve();
    }

    /** Count one close. */
    public close(): Promise<void> {
      ++this.closed;
      return Promise.resolve();
    }

    /** Give a buffer as many seconds long as the data has bytes. */
    public decodeAudioData(data: ArrayBuffer): Promise<AudioBuffer> {
      return Promise.resolve(buffer(data.byteLength));
    }

    /** Create an in-memory PCM AudioBuffer with Float32Array channel planes. */
    public createBuffer(
      numberOfChannels: number,
      length: number,
      sampleRate: number,
    ): AudioBuffer {
      const planes: Float32Array[] = Array.from(
        { length: numberOfChannels },
        (): Float32Array => new Float32Array(length),
      );
      return {
        duration: length / sampleRate,
        length,
        sampleRate,
        numberOfChannels,
        getChannelData: (channel: number): Float32Array => planes[channel]!,
      } as unknown as AudioBuffer;
    }

    /** Give the pass as a buffer. */
    public startRendering(): Promise<AudioBuffer> {
      return Promise.resolve(buffer(this.length / this.sampleRate));
    }

    /** Create and keep a source. */
    public createBufferSource(): object {
      const source: ISource = {
        ...{ buffer: null, loop: false, loopStart: 0, loopEnd: 0, rate: 1 },
        ...{ start: null, stopped: 0, disconnected: 0 },
      };
      this.sources.push(source);
      return Object.assign(source, {
        playbackRate: {
          set value(value: number) {
            source.rate = value;
          },
        },
        connect: (target: object): object => target,
        disconnect: (): void => {
          ++source.disconnected;
        },
        start: (...args: (number | undefined)[]): void => {
          source.start = args;
        },
        stop: (): void => {
          ++source.stopped;
        },
      });
    }

    /** Record every gain between a source and its panner. */
    public createGain(): object {
      const gain = { disconnected: 0 };
      this.gains.push(gain);
      return {
        connect: (target: object): object => target,
        disconnect: (): void => { ++gain.disconnected; },
        gain: { value: 1 },
      };
    }

    /** Create and keep a stereo panner node. */
    public createStereoPanner(): object {
      const panner: IPanner = { pan: 0, disconnected: 0 };
      this.panners.push(panner);
      return {
        connect: (target: object): object => target,
        disconnect: (): void => {
          ++panner.disconnected;
        },
        pan: {
          get value(): number {
            return panner.pan;
          },
          set value(value: number) {
            panner.pan = value;
          },
        },
      };
    }

    /** This double as the type the code takes. */
    public get context(): AudioContext {
      return this as unknown as AudioContext;
    }
  }

  /** A buffer of a length in seconds. */
  export function buffer(
    duration: number,
    numberOfChannels: number = 2,
  ): AudioBuffer {
    return { duration, numberOfChannels } as unknown as AudioBuffer;
  }

}
