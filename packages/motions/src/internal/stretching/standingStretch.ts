import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesDefault,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import type { ILayeredAction } from "../layered-action/ILayeredAction";
import type { performLayered } from "../layered-action/performLayered";
import { performSided } from "../layered-action/performSided";
import { footPlaces } from "../workout-planning/standing-exercise/footPlaces";
import { standingWorkoutArms } from "../workout-planning/standing-workout/standingWorkoutArms";
import type { IStretchPose } from "./IStretchPose";
import { STRETCH_POSES } from "./STRETCH_POSES";

/**
 * Enter a standing stretch or yoga pose, hold it and release it, on the named
 * side, else the dominant hand's for a stretch on both feet and the dominant
 * foot's for one that moves a leg.
 */
export function standingStretch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
): ReturnType<typeof performLayered> {
  const { kind, side, hold, manner }: typeof context.params = context.params;
  const depth: IAutoMovieMotionHumanPhasesDefault = {
    type: "default",
    key: context.params.depth === "mild" ? "stretch.mild" : "stretch.moderate",
  };
  const held: Omit<IAutoMovieMotionHumanPhases.IPhase<string>, "name"> = {
    length: hold ?? { type: "default", key: "stretch.hold" },
    still: true,
  };
  const pose = (on: AutoMovieHumanSide): IStretchPose =>
    STRETCH_POSES[kind]({ side: on, other: AutoMovieMotionHumanDominance.other(on), depth });
  switch (kind) {
    case "neckSide":
    case "crossBody":
    case "overheadSide":
      return performSided(context, side ?? { type: "dominant", limb: "hand" }, planted);
    case "quadriceps":
    case "tree":
      return performSided(context, side ?? { type: "dominant", limb: "foot" }, oneLeg);
    case "calf":
    case "triangle":
    case "warriorOne":
    case "warriorTwo":
    default:
      return performSided(context, side ?? { type: "dominant", limb: "foot" }, split);
  }

  /** Hold the pose on both feet where they stand. */
  function planted(on: AutoMovieHumanSide): ILayeredAction<string> {
    return {
      timing: {
        phases: [
          { name: "enter", length: entry() },
          { name: "reachEnd", ...held },
          { name: "release", length: entry() },
        ],
        manner,
      },
      body: [
        support(
          pose(on),
          [...footPlaces("left", []), ...footPlaces("right", [])],
          [...reached(pose(on)), { time: "end", posture: "entered", stop: true }],
        ),
      ],
      interrupts: ANYTIME,
    };
  }

  /** Shift over the other foot, lift this one into the pose and return it. */
  function oneLeg(on: AutoMovieHumanSide): ILayeredAction<string> {
    return {
      timing: {
        phases: [
          { name: "enter", length: entry(1 / 3) },
          { name: "lift", length: entry(2 / 3) },
          { name: "reachEnd", ...held },
          { name: "release", length: entry(2 / 3) },
          { name: "returned", length: entry(1 / 3) },
          { name: "settled", length: SETTLE, still: true },
        ],
        manner,
      },
      body: [
        support(
          pose(on),
          [
            ...footPlaces(AutoMovieMotionHumanDominance.other(on), []),
            ...footPlaces(on, [{ leave: "lift", time: "returned" }]),
          ],
          [
            { time: "lift", posture: "entered", stop: true },
            ...reached(pose(on)),
            { time: "returned", posture: "entered", stop: true },
            { time: "settled", posture: "entered", stop: true },
          ],
        ),
      ],
      limbs:
        kind === "quadriceps"
          ? [
              AutoMovieMotionHumanHand.close<string>({
                side: on,
                target: { type: "site", site: on === "left" ? "calfLeft" : "calfRight" },
                start: "reachEnd",
                end: "release",
              }),
            ]
          : [],
      interrupts: SETTLED,
    };
  }

  /** Step one foot straight back, take the pose over both and step up again. */
  function split(on: AutoMovieHumanSide): ILayeredAction<string> {
    const stood: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch: 0,
      roll: 0,
      joints: standingWorkoutArms([0, 5, 0], 5),
    };
    const astride: IAutoMovieMotionHumanPose.IBodyShape = {
      upright: "chest",
      within: depth,
      joints: {
        ...stood.joints,
        leftLowerLeg: { flexion: 0 },
        rightLowerLeg: { flexion: 0 },
      },
    };
    const moving: AutoMovieHumanSide =
      kind === "calf" ? on : AutoMovieMotionHumanDominance.other(on);
    return {
      timing: {
        phases: [
          { name: "enter", length: entry(1 / 3) },
          { name: "lift", length: entry(2 / 3) },
          { name: "landed", length: entry(2 / 3) },
          { name: "reachEnd", ...held },
          { name: "release", length: entry(2 / 3) },
          { name: "gathered", length: entry(2 / 3) },
          { name: "returned", length: entry(1 / 3) },
          { name: "settled", length: SETTLE, still: true },
        ],
        manner,
      },
      body: [
        support(
          pose(on),
          [
            ...footPlaces(AutoMovieMotionHumanDominance.other(moving), []),
            ...footPlaces(moving, [{ leave: "lift", time: "returned" }]),
            {
              effector: { type: "foot", side: moving, point: "sole" },
              target: {
                type: "proportional",
                of: {
                  type: "site",
                  site: moving === "left" ? "soleLeft" : "soleRight",
                },
                axes: "heading",
                // A foot turned out with its hip carries the rear leg's lean on
                // both axes of its ankle.
                yaw:
                  kind === "calf"
                    ? undefined
                    : {
                        type: "jointTwist",
                        joint: `${moving}UpperLeg`,
                        share: depth,
                      },
              },
              strideFor: "reachEnd",
              start: "landed",
              end: "gathered",
            },
          ],
          [
            { time: "lift", posture: stood, stop: true },
            { time: "landed", posture: astride, stop: true },
            ...reached(pose(on)),
            { time: "gathered", posture: astride, stop: true },
            { time: "returned", posture: stood, stop: true },
            { time: "settled", posture: stood, stop: true },
          ],
        ),
      ],
      interrupts: SETTLED,
    };
  }

  /** The pose held from the end of the reach to the release. */
  function reached(at: IStretchPose): IAutoMovieMotionHumanBase.ISupportKey<string>[] {
    return ["reachEnd", "release"].map((time) => ({
      time,
      posture: at.shape,
      stop: true,
    }));
  }

  /** Pass through the postures over the feet, the own-body contacts held. */
  function support(
    at: IStretchPose,
    contacts: readonly IAutoMovieMotionHumanBase.ISupportContact<string>[],
    keys: readonly IAutoMovieMotionHumanBase.ISupportKey<string>[],
  ): IAutoMovieMotionHumanOperand<string> {
    return AutoMovieMotionHumanBase.support<string>({
      contacts,
      selfContacts: at.own?.map((contact) => ({
        ...contact,
        start: "reachEnd",
        end: "release",
      })),
      keys,
      balance: "static",
      ends: "standing",
    });
  }
}

/** A part of the seconds a stretch takes to reach or leave its end of range. */
function entry(share?: number): IAutoMovieMotionHumanPhasesDefault {
  return { type: "default", key: "stretch.enter", share };
}

/** Seconds the act stands on both feet after the foot returns (provisional). */
const SETTLE: number = 0.3;

/** A stretch on both feet yields at any time. */
const ANYTIME: ReturnType<typeof defineHumanCuts> = defineHumanCuts({
  rows: [{ target: "any", window: "anytime", blend: "smooth" }],
});

/** A stretch that lifts a foot yields once it stands on both again. */
const SETTLED: ReturnType<typeof defineHumanCuts> = defineHumanCuts({
  rows: [
    { target: "any", window: { start: "settled", end: 1 }, blend: "smooth" },
  ],
});
