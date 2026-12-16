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
  bypasses: number;
  /**
   * Requests where observing the owner's bypass predicate would invoke a live reader.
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

/** Checkout-only diagnostics. The default profile injects neither observer. */
export type ProfileMode = "work" | "explain" | "both";

/** A bounded prefix of ordered human schedule decisions, without live objects. */
export interface IProfileExplanation {
  /** @minimum 0 */
  roots: number;
  events: Record<string, number | string | readonly number[]>[];
  /** @minimum 0 */
  omitted: number;
  /**
   * Existing sinks are never replaced.
   *
   * @minimum 0
   */
  occupied: number;
}

/** Completed counts at the last checkpoint. Active calls have no final time yet. */
export interface IProfileWorkCheckpoint {
  workCheckpoint: IProfileWorkCount[];
  mode?: ProfileMode;
  explanation?: IProfileExplanation;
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
  explanation?: IProfileExplanation;
  work?: IProfileWorkCount[];
  /** Direct module-local calls bypass import wrappers, even in a resolved module. */
  workCoverage?: "wrapped-imports-only";
  partialWork?: boolean;
  unobserved?: string[];
}

/** Stable positions expose missing and duplicate results across CI shards. */
export interface IProfileRow extends IProfileCase, IProfileResult {
  index: number;
  total: number;
  revision: string;
}
