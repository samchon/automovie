import type {
  AutoMovieHumanSide,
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
 */
export function longStance(
  props: longStance.IProps,
): Pick<supportedPlay.IProps, "phases" | "base" | "decisive"> {
  const { side, strideThighs, liftMetres, turnOutDegrees, holdSeconds, pace, posture } = props;
  const stays: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
  /** Where a sole stands as the pose begins, and from there along the facing. */
  const station = (foot: AutoMovieHumanSide, thighs?: number): IAutoMovieMotionFrameTargetProportional => {
    const sole: IAutoMovieMotionFrameTargetSite = { type: "site", site: sided("sole", foot) };
    return {
      type: "proportional", of: { type: "root" }, axes: "heading", x: { from: sole }, y: { from: sole },
      z: { from: sole, ...(thighs === undefined ? {} : { shares: { thigh: thighs } }) },
    };
  };
  const heel = { effector: { type: "foot", side: stays, point: "heel" }, kind: "pivot" } as const;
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
        { effector: { type: "foot", side }, target: station(side, strideThighs), lift: liftMetres, start: "stepped", end: "stepBack" },
        { effector: { type: "foot", side }, target: station(side), lift: liftMetres, start: "closed" },
        ...(turnOutDegrees === undefined ? [standing] : [
          { ...standing, end: "stepped" },
          { ...heel, start: "stepped", end: "posed" },
          {
            ...standing, target: station(stays), heading: stays === "left" ? turnOutDegrees : -turnOutDegrees,
            start: "posed", end: "posedLeave",
          },
          { ...heel, start: "posedLeave", end: "stepBack" },
          { ...standing, target: station(stays), start: "stepBack" },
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
