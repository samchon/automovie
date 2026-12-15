/**
 * Result of locating an already-prepared real F1 skin archive on disk without
 * triggering cold F1 construction.
 */
export interface IWarmF1SkinArchiveResolution {
  /** Prepared skin archive format version (`AutoMovieHumanPreparedSkin.version`). */
  readonly version: number;

  /** Canonical pre-realization spec digest (`sha256:<64 hex>`). */
  readonly identity: string;

  /** Absolute path to the existing warm archive file on disk, or null if absent. */
  readonly archivePath: string | null;

  /** Which warm lookup source satisfied the resolution. */
  readonly source:
    | "env-file"
    | "env-cache-dir"
    | "human-cache"
    | "repo-cache"
    | "absent";

  /** Ordered candidate paths inspected on disk. */
  readonly searchedPaths: readonly string[];
}
