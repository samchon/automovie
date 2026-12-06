import type {
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureStorage,
} from "@automovie/interface";

/**
 * An opened capture folder: where it writes, what it compares against, and the
 * names it has claimed and written.
 *
 * {@link openCaptureFolder} opens one; {@link claimCaptureFolder},
 * {@link writeCaptureFolder}, {@link removeCaptureFolderFile},
 * {@link readCaptureFolderFile} and {@link closeCaptureFolder} act on it in
 * that order of ownership.
 */
export interface ICaptureFolder {
  /** Where files are read and written. */
  readonly storage: IAutoMovieCaptureStorage;

  /** Path of the folder, the root or a round beneath it, without a trailing `/`. */
  readonly directory: string;

  /** Round the folder keeps, or null for the root. */
  readonly round: string | null;

  /** Round compared against, or null. */
  readonly compare: string | null;

  /** The compared round's admitted observations, or null without a comparison. */
  readonly earlier: IAutoMovieCaptureRecord.IComparison | null;

  /** Path of the compared round's folder, or null without a comparison. */
  readonly reference: string | null;

  /** Names claimed so far, in the order claimed. */
  readonly claimed: Set<string>;

  /** Names written so far, in the order written. */
  readonly written: Set<string>;

  /**
   * The previous capture's files a resumed folder kept, until the first claim
   * deletes those it does not name; null once claimed or when not resumed.
   * The previous record owns them meanwhile, so an interruption before that
   * claim leaves no foreign entry.
   */
  kept: readonly string[] | null;
}
