import type { IPlaygroundRefusal } from "@automovie/gallery";
import type { IAutoMovieMotionError, IAutoMoviePreparationHost } from "@automovie/interface";

/** One trial or scene take. A shared take is timed once for all its motions. */
export interface IProfileCase {
  id: string;
  motions: string[];
  /** Present only for a take with a serializable scene and a packed track. */
  compositionDigest?: string;
  /** Frames per second on the film clock for executable cases. */
  fps?: number;
  actionCount?: number;
  missing?: string;
  gap?: "planned-scene" | "unstaged-law" | "fixture";
  /** A take of a scene the scene checks play, judged after its timing. */
  played?: true;
}

/** Monotonic clock marker sent before a stage that may block or be refused. */
export interface IProfileStage {
  stage: "preparation" | "recording" | "assembly";
  enteredMs: number;
}

/** One timed placement of an action in the schedule. */
export interface IProfilePlacement {
  performer: string;
  act: string;
  /** Includes all nested placements. */
  elapsedMs: number;
  /** Time outside nested placements. */
  exclusiveMs: number;
}

/** Inclusive outer intervals count nested work only once. */
export interface IProfilePlacements {
  count: number;
  elapsedMs: number;
  /** Separate phase spans. Exclusive time excludes all nested phase spans. */
  phases?: Partial<Record<IAutoMoviePreparationHost.Phase, {
    count: number;
    elapsedMs: number;
    exclusiveMs: number;
  }>>;
  /** Longest outer placement by elapsed time. */
  longest?: IProfilePlacement;
  /** Longest placement at any depth by exclusive time. */
  longestExclusive?: IProfilePlacement;
}

/** The last reported preparation boundary. */
export interface IProfileBoundary {
  placement: string;
  phase?: IAutoMoviePreparationHost.Phase;
  finished?: true;
}

/** A start, parent resumption or final phase exit, and its completed prefix. */
export interface IProfileCheckpoint extends IProfileBoundary {
  observedMs: number;
  completed: IProfilePlacements;
}

/** Age of the last reported boundary at interruption. */
export interface IProfileObservation extends IProfileBoundary {
  ageMs: number;
}

/** Authored placement independent of how many nested solves occurred before it. */
export interface IProfileOccurrence {
  performer: string;
  act: string;
  anchor?: string;
  /** @minimum 1 */
  instance?: number;
}

/** Direct child calls are charged to the parent's inclusive time only. */
export interface IProfileWorkCount {
  operation: string;
  consumer: string;
  stage: IProfileStage["stage"];
  firstPath: string;
  occurrence?: IProfileOccurrence;
  phase: "setup" | "trial" | "placement" | "settlement" | "sampling";
  /**
   * One-based placement pass and tempo attempt when known.
   *
   * @minimum 1
   */
  pass?: number;
  /** @minimum 1 */
  attempt?: number;
  /** @minimum 0 */
  calls: number;
  /** @minimum 0 */
  unclassified: number;
  /**
   * Unclassified requests that exceeded the case's retained key budget.
   *
   * @minimum 0
   */
  overflow: number;
  /** @minimum 0 */
  unique: number;
  /** @minimum 0 */
  candidates: number;
  /** @minimum 0 */
  hits: number;
  /** @minimum 0 */
  verifies?: number;
  /** @minimum 0 */
  bypasses: number;
  /**
   * Requests where observing eligibility would invoke a live reader.
   *
   * @minimum 0
   */
  unknownEligibility: number;
  /** @minimum 0 */
  invalidations: number;
  /** @minimum 0 */
  throws: number;
  /** @minimum 0 */
  inclusiveMs: number;
  /** @minimum 0 */
  exclusiveMs: number;
}

/** Completed counts at the last checkpoint. Active calls have no final time yet. */
export interface IProfileWorkCheckpoint {
  workCheckpoint: IProfileWorkCount[];
  unobserved?: string[];
  noticed?: Record<string, string | number>;
}

/** Milliseconds from the take observer. A refusal may precede the observer. */
export interface IProfileTiming {
  preparationMs: number;
  samplingMs: number;
  /** Null for a direct motion law sampled without building a gallery track. */
  packingMs: number | null;
  frames: number;
  durationSeconds: number;
  msPerFrame: number;
  preparationToFilm: number | null;
}

/** Observed action outcomes for one profiled case, never inferred from scene status. */
export interface IProfileActionOutcomes {
  /** @minimum 0 */
  admitted: number;
  /** @minimum 0 */
  undecided: number;
  /** @minimum 0 */
  infeasible: number;
  /** @minimum 0 */
  blocked: number;
}

/** The case clock starts after initialization and before computation. */
export interface IProfileResult {
  status: "measured" | "slow" | "refused" | "error" | "timeout" | "missing";
  elapsedMs: number;
  timing: IProfileTiming | null;
  reason?: string;
  /** The first located refusal. Keep all diagnostics in reason. */
  refusal?: Pick<IPlaygroundRefusal | IAutoMovieMotionError, "kind" | "act" | "performer" | "instance" | "axis" | "feasible" | "fix">;
  stoppedIn?: IProfileStage["stage"];
  stageElapsedMs?: number;
  placements?: IProfilePlacements;
  lastObserved?: IProfileObservation;
  /** First observed error for a refusal or interruption, never a recovered failure. */
  firstFinding?: IProfileWorkCheckpoint["noticed"];
  work?: IProfileWorkCount[];
  /** Compiler execution observer events. */
  workCoverage?: "compiler-observe";
  partialWork?: boolean;
  unobserved?: string[];
  /** Observed action-level outcomes across the case's performances. */
  actionOutcomes?: IProfileActionOutcomes;
  /** SHA-256 of the film take's baked bytes, equal with and without diagnostics. */
  digest?: string;
  check?: IProfileCheck;
}

/**
 * The scene checks' judgement of a played take. The timed preparation records
 * the scene rate after the timing ends, so judging never repeats a preparation
 * and never enters the take's timing.
 */
export interface IProfileCheck {
  /** Frames a second of the judged recording. */
  fps: number;
  /**
   * Readings registered for the take. Zero admits it without judging its motion.
   *
   * @minimum 0
   */
  readers: number;
  /**
   * `passed`: admitted and every reading held. `unread`: admitted with no
   * reading, so unverified. `failed`: admission or a reading failed, or the
   * scene rate was refused. `timeout`: the case deadline stopped the check.
   */
  verdict: "passed" | "unread" | "failed" | "timeout";
  failure?: string;
  /**
   * Scene-rate frames found on the film clock and compared there.
   *
   * @minimum 0
   */
  compared: number;
  /**
   * Scene-rate frames whose placements or surfaces differ from the film
   * frame at the same second, or that fall off the film clock.
   *
   * @minimum 0
   */
  mismatches: number;
  firstMismatch?: { channel: string; frame: number; seconds: number };
  /**
   * Phase spans and action placements started while the scene rate was
   * recorded. A prepared performance samples without preparing again.
   *
   * @minimum 0
   */
  reprepared: number;
  /**
   * Recording, comparison and judging, outside the timed take.
   *
   * @minimum 0
   */
  elapsedMs: number;
}

/** A completed timing, sent before its played take is judged. */
export interface IProfileTimed {
  timed: IProfileResult;
  /** The rate the check records. */
  fps: number;
  /** @minimum 0 */
  readers: number;
}

/** Diagnostics collected while reading shard JSONL files for aggregation. */
export interface IProfileShardDiagnostics {
  /** Total shard files discovered (or 1 for stdin). */
  files: number;
  /** Shard filenames that contained zero valid profile rows. */
  emptyFiles: string[];
  /** Malformed JSONL lines with source filename and one-based line number. */
  parseErrors: string[];
}

/** Stable positions expose missing and duplicate results across CI shards. */
export interface IProfileRow extends IProfileCase, IProfileResult {
  index: number;
  total: number;
  revision: string;
}
