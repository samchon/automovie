import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import type { IMartialArm } from "./IMartialArm";
import type { IMartialBeat } from "./IMartialBeat";

/** One martial form on any body: its step, its beats and its pace. */
export interface IMartialForm {
  /** Where the stepping sole lands from the standing one. */
  readonly step: {
    /** Half shoulder widths out to its own side. */
    readonly out: number;

    /** Lengths of the performer's thigh ahead; behind when negative. */
    readonly ahead: number;

    /** Degrees the toes turn out; straight ahead when absent. */
    readonly toes?: number;
  };

  /** The stepping leg at the middle of its way, which clears the floor. */
  readonly raised: {
    readonly hip: IAutoMovieMotionHumanPose.IJointShape;
    readonly knee: number;
  };

  readonly hands: "fist" | "flat";
  readonly lead: IMartialArm;
  readonly rear: IMartialArm;
  readonly beats: readonly IMartialBeat[];

  readonly seconds: {
    /** The weight goes over the standing foot. */
    readonly shift: number;

    /** The foot leaves and lands, both out and back. */
    readonly step: number;

    /** The body comes to rest on both feet. */
    readonly settle: number;
  };
}
