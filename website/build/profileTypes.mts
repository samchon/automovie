import type { IPlaygroundRefusal } from "@automovie/gallery";
import type { IAutoMovieMotionError } from "@automovie/interface";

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

/** Worker clock marker sent before a stage that may block or be refused. */
export interface IProfileStage {
  stage: "preparation" | "recording" | "assembly";
  enteredMs: number;
}

/** One timed placement of an action in the schedule. */
export interface IProfilePlacement {
  performer: string;
  act: string;
  elapsedMs: number;
}

/** Inclusive outer intervals count nested work only once. */
export interface IProfilePlacements {
  count: number;
  elapsedMs: number;
  longest?: IProfilePlacement;
}

/** Sampled action start. The worker may have advanced since this message. */
export interface IProfileCheckpoint {
  placement: string;
  observedMs: number;
  completed: IProfilePlacements;
}

/** Age of the last sampled placement at interruption. */
export interface IProfileObservation {
  placement: string;
  ageMs: number;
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

/** The case clock starts after worker initialization and before computation. */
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
}

/** Stable positions expose missing and duplicate results across CI shards. */
export interface IProfileRow extends IProfileCase, IProfileResult {
  index: number;
  total: number;
  revision: string;
}
