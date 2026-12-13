/** One trial or scene take. A shared take is timed once for all its motions. */
export interface IProfileCase {
  id: string;
  motions: string[];
  actionCount?: number;
  missing?: string;
  gap?: "planned-scene" | "unstaged-law" | "fixture";
}

/** Worker clock marker sent before a stage that may block or be refused. */
export interface IProfileStage {
  stage: "preparation" | "recording" | "assembly";
  enteredMs: number;
}

/** Milliseconds from the take observer. A refusal may precede the observer. */
export interface IProfileTiming {
  preparationMs: number;
  samplingMs: number;
  packingMs: number;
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
  stoppedIn?: IProfileStage["stage"];
  stageElapsedMs?: number;
}

/** Stable positions expose missing and duplicate results across CI shards. */
export interface IProfileRow extends IProfileCase, IProfileResult {
  index: number;
  total: number;
  revision: string;
}
