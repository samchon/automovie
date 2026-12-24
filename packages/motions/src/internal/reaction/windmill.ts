import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { sided } from "../social-act/sided";

/**
 * Swing an arm round beside the shoulder, up in front and down behind.
 *
 * The hand is on the circle at `start`, goes round it to `end` and is at rest at `back`.
 */
export function windmill(
  props: windmill.IProps,
): IAutoMovieMotionHumanOperand<string> {
  const { side, circle, start, end, back } = props;
  const left: boolean = side === "left";
  return AutoMovieMotionHumanReach.arm<string>({
    side,
    back,
    stages: [{
      type: "trace",
      effector: { type: "hand", side, surface: "palm" },
      // The plane is that of the walk: +X down, +Z ahead and +Y to the performer's left.
      frame: {
        type: "proportional",
        of: { type: "site", site: sided("shoulder", side) },
        axes: "heading",
        x: { shares: { shoulderHalfWidth: left ? circle.out : -circle.out } },
        z: { shares: { forearm: circle.ahead } },
        facing: { y: { x: 1, y: 0, z: 0 }, z: { x: 0, y: 0, z: 1 } },
      },
      path: { type: "circle", radius: { shares: { forearm: circle.radius } }, start: circle.from, turns: circle.turns },
      start,
      end,
    }],
  });
}

/** Companion types of {@link windmill}. */
export namespace windmill {
  /** The way of a hand round its shoulder. */
  export interface ICircle {
    /** Shoulder half-widths from the shoulder out to the circle. */
    readonly out: number;

    /** Forearm lengths from the shoulder ahead to its middle. */
    readonly ahead: number;

    /**
     * Its radius in forearm lengths.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /** Where the hand joins it: degrees from straight down, positive ahead. */
    readonly from: number;

    /**
     * Times round, up in front and down behind.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly turns: number;
  }

  export interface IProps {
    readonly side: AutoMovieHumanSide;
    readonly circle: ICircle;
    readonly start: string;
    readonly end: string;
    readonly back: string;
  }
}
