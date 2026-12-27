/** Where the samples of one channel stand among those of a signal. */
export interface IWaveChannel {
  /** The signal, which may hold several channels in turn. */
  samples: Float32Array;

  /** Index of the first sample of the channel. */
  first: number;

  /** From one sample of the channel to its next. */
  step: number;
}
