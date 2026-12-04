import type { AutoMovieHumanSide } from "@automovie/interface";

import {
  prepareHumanSampledTracks,
} from "../posture-curves/sampling/prepareHumanSampledTracks";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import type { IWalkLocomoteSwingsSwing } from "../../compose/locomotion/IWalkLocomoteSwingsSwing";
import { WALK_LOCOMOTE_LOWERING_TOLERANCE } from "./WALK_LOCOMOTE_LOWERING_TOLERANCE";
import { walkLocomoteLoweringMarks } from "./walkLocomoteLoweringMarks";
import { walkLocomoteLoweringPitchTolerance } from "./walkLocomoteLoweringPitchTolerance";

/*
 * Prepare a lowering's knot trajectory, every toe-off, heel strike and stance
 * rocker's hand-over a knot it passes: the stances' pitches turn fastest
 * between those hand-overs, and the lowering the legs ask follows them.
 * Parameter end: The take's last second.
 * Parameter swings: Every swing of the plan.
 * Parameter rockers: Each foot's rocker hand-overs, seconds
 * (`walkStepFoot.rockers`); none when absent.
 * Each foot's pitch is split where its own pivot changes: a pitch carried
 * past the heel rocker's end would turn the foot about its ball and sink the
 * heel. Each track keeps its own tolerance and uses the same exact ground at
 * shared contact seconds.
 */
export function prepareWalkLocomoteLowering(
  end: number,
  swings: readonly IWalkLocomoteSwingsSwing[],
  rockers: IRockers | undefined,
  foot: number,
  exact: (t: number) => ILowered,
): {
  root: (t: number) => number[];
  pitches: (t: number) => Record<AutoMovieHumanSide, number>;
} {
  const base = { start: 0, end, step: HUMAN_ARM_TRAJECTORY_STEP };
  const marks: readonly number[] = walkLocomoteLoweringMarks(swings);
  const [root, left, right] = prepareHumanSampledTracks<ILowered>(
    [
      {
        ...base,
        marks: [...marks, ...(rockers?.left ?? []), ...(rockers?.right ?? [])],
        tolerance: { kind: "absolute", absolute: WALK_LOCOMOTE_LOWERING_TOLERANCE },
        value: ({ lowering }) => [lowering],
      },
      ...(["left", "right"] as const).map((side) => ({
        ...base,
        marks,
        breaks: [
          ...walkLocomoteLoweringMarks(swings.filter((s) => s.side === side)),
          ...(rockers?.[side] ?? []),
        ],
        tolerance: {
          kind: "absolute" as const,
          absolute: walkLocomoteLoweringPitchTolerance(foot),
        },
        value: ({ pitch }: ILowered) => [pitch(side)],
      })),
    ],
    exact,
  );
  return {
    root: root!,
    pitches: (t) => ({ left: left!(t)[0]!, right: right!(t)[0]! }),
  };
}

/*
 * Each foot's rocker hand-overs, seconds (`walkStepFoot.rockers`).
 */
type IRockers = Readonly<Record<AutoMovieHumanSide, readonly number[]>>;

interface ILowered {
  lowering: number;
  pitch(side: AutoMovieHumanSide): number;
}
