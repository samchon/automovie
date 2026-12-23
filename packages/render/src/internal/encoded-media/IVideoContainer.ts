/** What one container holds. */
export interface IVideoContainer {
  /** Picture codecs by FFprobe's names, or null for any. */
  video: readonly string[] | null;

  /** Sound codecs by FFprobe's names, or null for any. */
  audio: readonly string[] | null;

  /** Whether its tracks count time in ticks of a stated rate. */
  ticks: boolean;
}
