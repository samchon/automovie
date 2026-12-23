/**
 * Recording doubles for Web Audio: a device whose clock the test moves, which
 * keeps every source it starts.
 */
export namespace AudioRecording {
  /** One started source. */
  export interface ISource {
    buffer: AudioBuffer | null;
    loop: boolean;
    loopStart: number;
    loopEnd: number;
    rate: number;

    /** Context second, buffer offset and length given to `start`. */
    start: readonly (number | undefined)[] | null;
    stopped: number;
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

    /** Give the pass as a buffer. */
    public startRendering(): Promise<AudioBuffer> {
      return Promise.resolve(buffer(this.length / this.sampleRate));
    }

    /** Create and keep a source. */
    public createBufferSource(): object {
      const source: ISource = {
        ...{ buffer: null, loop: false, loopStart: 0, loopEnd: 0, rate: 1 },
        ...{ start: null, stopped: 0 },
      };
      this.sources.push(source);
      return Object.assign(source, {
        playbackRate: {
          set value(value: number) {
            source.rate = value;
          },
        },
        connect: (target: object): object => target,
        disconnect: (): void => {},
        start: (...args: (number | undefined)[]): void => {
          source.start = args;
        },
        stop: (): void => {
          ++source.stopped;
        },
      });
    }

    /** Create a node that keeps nothing. */
    public createGain(): object {
      return { ...node(), gain: { value: 1 } };
    }

    /** Create a node that keeps nothing. */
    public createStereoPanner(): object {
      return { ...node(), pan: { value: 0 } };
    }

    /** This double as the type the code takes. */
    public get context(): AudioContext {
      return this as unknown as AudioContext;
    }
  }

  /** A buffer of a length in seconds. */
  export function buffer(duration: number): AudioBuffer {
    return { duration } as unknown as AudioBuffer;
  }

  function node(): object {
    return {
      connect: (target: object): object => target,
      disconnect: (): void => {},
    };
  }
}
