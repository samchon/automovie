import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { sided } from "../social-act/sided";
import type { supportedPlay } from "./supportedPlay";

/**
 * A pose over a long stance: one foot steps away along the facing, the pose is
 * reached over both feet and held, and the foot steps back to where it stood.
 *
 * @param props The stepping foot, the stance, the shape and the times.
 * @returns The clock and the support. The foot leaves at `stepping`, is down at
 *   `stepped`, the pose stands from `posed` to `posedLeave`, and the foot leaves
 *   again at `stepBack` and is back at `closed`.
 * @todo Waits for a foot that turns on the floor to a stated heading by contacts of the
 *   compiler's own choice. Then the staying foot is stated by its two headings, and the rows
 *   that turn it about its heel go.
 */
export function longStance(
  props: longStance.IProps,
): Pick<supportedPlay.IProps, "phases" | "base" | "decisive"> {
  const { side, strideThighs, liftMetres, turnOutDegrees, holdSeconds, pace, posture } = props;
  const stays: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
  /** Where a point of a foot stands as the pose begins, under the facing. */
  const station = (
    foot: AutoMovieHumanSide,
    point: "sole" | "heel",
  ): IAutoMovieMotionFrameTargetProportional => {
    const from: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      site: sided(point, foot),
    };
    return {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { from },
      y: { from },
      z: { from },
    };
  };
  const entered = station(side, "sole");
  /** The staying foot with its toes turned out about its own heel. */
  const turnedOut = (degrees: number): IAutoMovieMotionFrameTarget => {
    const from = station(stays, "heel");
    return {
      type: "turn",
      of: station(stays, "sole"),
      from,
      to: { ...from, y: { ...from.y, metres: 1 } },
      degrees: stays === "left" ? degrees : -degrees,
    };
  };
  const heel = {
    effector: { type: "foot", side: stays, point: "heel" },
  } as const;
  const standing = { effector: { type: "foot", side: stays } } as const;
  return {
    decisive: "posed",
    phases: [
      { name: "stepping", length: pace.step }, { name: "stepped", length: pace.sink },
      { name: "posed", length: holdSeconds, still: true }, { name: "posedLeave", length: pace.rise },
      { name: "stepBack", length: pace.step }, { name: "closed", length: 0 },
    ],
    base: AutoMovieMotionHumanBase.support<string>({
      contacts: [
        { effector: { type: "foot", side }, end: "stepping" },
        {
          effector: { type: "foot", side }, lift: liftMetres, start: "stepped", end: "stepBack",
          target: { ...entered, z: { ...entered.z, shares: { thigh: strideThighs } } },
        },
        { effector: { type: "foot", side }, target: entered, lift: liftMetres, start: "closed" },
        ...(turnOutDegrees === undefined ? [standing] : [
          { ...standing, end: "stepped" },
          { ...heel, kind: "pivot" as const, start: "stepped", end: "posed" },
          // The whole sole bears again once the foot has turned about its heel.
          { ...standing, target: turnedOut(turnOutDegrees), start: "posed", end: "posedLeave" },
          { ...heel, kind: "pivot" as const, start: "posedLeave", end: "stepBack" },
          { ...standing, target: station(stays, "sole"), start: "stepBack" },
        ]),
      ],
      keys: [
        { time: "posed", posture, stop: true }, { time: "posedLeave", posture, stop: true },
        { time: "closed", posture: "entered", stop: true },
      ],
      ends: "standing",
    }),
  };
}

/** Companion types of {@link longStance}. */
export namespace longStance {
  /** The length and the times of a long stance. */
  export interface IStance {
    /** Metres the stepping foot clears the floor. */
    readonly liftMetres: number;

    /**
     * Seconds the pose stands.
     *
     * @exclusiveMinimum 0
     */
    readonly holdSeconds: number;

    /** Seconds of a step, into the pose and out of it. Each is longer than 0. */
    readonly pace: Readonly<Record<"step" | "sink" | "rise", number>>;
  }

  export interface IProps extends IStance {
    /** The foot that steps. */
    readonly side: AutoMovieHumanSide;

    /** Thigh lengths it steps along the facing; negative behind. */
    readonly strideThighs: number;

    /** Degrees the toes of the staying foot turn out on their heel; the foot stays as it is when absent. */
    readonly turnOutDegrees?: number;

    /** The shape of the pose. */
    readonly posture: IAutoMovieMotionHumanPose.IBodyShape;
  }
}
