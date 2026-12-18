import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import type { IThrowDelivery } from "./IThrowDelivery";
import { armLengths } from "./armLengths";
import { THROW_CUTS } from "./THROW_CUTS";

type Instant =
  | "start"
  | "windup"
  | "front"
  | "apex"
  | "plant"
  | "low"
  | "release"
  | "through"
  | "follow"
  | "end";

/**
 * The stride of 83 fast-pitch softball pitchers, mean of youth and college:
 * stature shares between the feet and the stride knee's flexion in degrees
 * (Downs Talmage et al. 2021, https://doi.org/10.1177/23259671211052022).
 */
const STRIDE = {
  plant: { length: 0.89, knee: 23 },
  release: { length: 0.71, knee: 26 },
  follow: { length: 0.56, knee: 9 },
} as const;

/**
 * Stride forward while the throwing arm swings through one whole circle, and
 * release underhand.
 *
 * WBSC 2026–2029 Fast Pitch rule 4.3.3 describes the underhand release, the
 * continuous arm, the forward follow-through and the drag of the pivot foot.
 * The stride foot lands 0.117 s before the release (mean of 53 pitchers; Werner
 * et al. 2005, https://doi.org/10.1177/0363546504269253). The other seconds and
 * the arm's places stage the pitch (provisional, missing: the seconds of an
 * underhand windmill from the start of the windup to the top of its back swing,
 * and of the follow-through after release; Werner et al. 2006 and Woo and Brown
 * 1997 measure only the last 0.4 to 0.55 s before release).
 */
export function playWindmill(
  context: IAutoMovieMotionHumanActionContext,
  delivery: Omit<IThrowDelivery, "style">,
): ReturnType<typeof performLayered> {
  const { side, implement, attitude }: typeof delivery = delivery;
  function byHand(
    act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return typeof side === "string" ? act(side) : actBySide(side, act);
  }
  return performLayered<Instant>(context, {
    decisive: "release",
    interrupts: THROW_CUTS,
    timing: {
      phases: [
        { name: "windup", length: 0.67, fixed: true, event: false },
        { name: "front", length: 0.67, fixed: true, event: false },
        { name: "apex", length: 0.67, fixed: true },
        // Together the 0.117 s from foot contact to release.
        { name: "plant", length: 0.064, fixed: true },
        { name: "low", length: 0.053, fixed: true, event: false },
        { name: "release", length: 0.13, fixed: true },
        { name: "through", length: 0.45, fixed: true, event: false },
        { name: "follow", length: 0.58, fixed: true },
      ],
    },
    body: [
      byHand((hand) => {
        const stride: AutoMovieHumanSide =
          AutoMovieMotionHumanDominance.other(hand);
        const drag: IAutoMovieMotionHumanBase.IFootfall<Instant> = {
          side: hand,
          leave: "plant",
          time: "release",
          kept: true,
          slide: true,
          target: ahead(hand, STRIDE.plant.length - STRIDE.release.length),
        };
        return AutoMovieMotionHumanBase.footwork<Instant>({
          start: "start",
          end: "end",
          steps: [
            {
              side: stride,
              leave: "apex",
              time: "plant",
              kept: true,
              target: {
                ...ahead(stride, 0),
                z: { from: ball(hand), shares: { stature: STRIDE.plant.length } },
              },
            },
            drag,
            {
              ...drag,
              leave: "release",
              time: "follow",
              target: ahead(hand, STRIDE.plant.length - STRIDE.follow.length),
            },
          ],
          sink: (["plant", "release", "follow"] as const).map((time) => ({
            time,
            depth: { type: "knee", degrees: STRIDE[time].knee },
          })),
        });
      }),
      // The trunk opens toward the throwing arm and unwinds before the release.
      byHand((hand) =>
        AutoMovieMotionHumanTrunk.turn({
          by: { type: "yaw", degrees: hand === "left" ? 20 : -20 },
          start: "apex",
          end: "release",
          rise: { start: "apex", end: "plant" },
          fall: { start: "plant", end: "release" },
          righting: true,
        })),
    ],
    limbs: [
      byHand((hand) =>
        AutoMovieMotionHumanReach.arm<Instant>({
          side: hand,
          start: "start",
          back: "end",
          recourse: [],
          stages: CIRCLE.map(([start, place]) => ({
            type: "goal",
            start,
            touch: true,
            goal: {
              effector: { type: "hand", side: hand, surface: "wrist" },
              target: wristPlace(hand, place),
              track: "live",
              tolerance: { rotation: { type: "angle", degrees: 180 } },
            },
          })),
        })),
      // The free arm opens so the hip clears its hand.
      byHand((hand) =>
        AutoMovieMotionHumanPose.add({
          start: "start",
          end: "end",
          rise: { start: "start", end: "apex" },
          fall: { start: "follow", end: "end" },
          angles: {
            [hand === "left" ? "rightUpperArm" : "leftUpperArm"]: [0, 12, 0],
          },
        })),
    ],
    effects: [
      byHand((hand) => {
        return AutoMovieMotionHumanCustody.prepareLaunch({
          ...(delivery.prop === undefined
            ? { holding: true as const }
            : { prop: delivery.prop }),
          ...(implement === undefined ? {} : { from: implement }),
          ...(attitude === undefined ? {} : { attitude }),
          sides: [hand],
          time: "release",
          aim: {
            type: "angle",
            target: delivery.target,
            elevation: delivery.angle ?? 2,
            tolerance: 0,
          },
        });
      }),
      ...(implement === undefined
        ? [
            byHand((hand) =>
              AutoMovieMotionHumanHand.shape<Instant>({
                side: hand,
                shape: "flat",
                start: "release",
              })),
          ]
        : []),
    ],
  });
}

/**
 * The wrist's places round the circle from the shoulder, arm lengths, with +X
 * out to the throwing side. The outward places clear the trunk on the way down
 * and back.
 */
const CIRCLE: readonly (readonly [
  Instant,
  Readonly<Record<"x" | "y" | "z", number>> & { readonly hip?: true },
])[] = [
  ["front", { x: 0.3, y: 0.05, z: 0.62 }],
  ["apex", { x: 0.35, y: 0.77, z: 0.02 }],
  ["plant", { x: 0.42, y: 0.2, z: -0.58 }],
  ["low", { x: 0.44, y: -0.62, z: -0.33 }],
  // Its height is measured from the hip.
  ["through", { x: 0.25, y: -0.035, z: 0.2, hip: true }],
  ["follow", { x: 0.4, y: -0.44, z: 0.56 }],
];

/** The ball of a foot where the performer stands. */
function ball(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
  return { type: "site", site: side === "left" ? "ballLeft" : "ballRight" };
}

/** A foot's place a share of stature ahead of where it stands. */
function ahead(
  side: AutoMovieHumanSide,
  stature: number,
): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional",
    of: ball(side),
    axes: "heading",
    z: { shares: { stature } },
  };
}

/** Place the wrist beside the shoulder along the chest's heading. */
function wristPlace(
  side: AutoMovieHumanSide,
  place: (typeof CIRCLE)[number][1],
): IAutoMovieMotionFrameTarget {
  function from(
    link: "UpperArm" | "UpperLeg",
    share: number,
  ): IAutoMovieMotionFrameTargetProportional.IDistance {
    return {
      from: { type: "link", link: `${side}${link}` },
      ...armLengths(share),
    };
  }
  return {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    x: from("UpperArm", side === "left" ? place.x : -place.x),
    y: from(place.hip ? "UpperLeg" : "UpperArm", place.y),
    z: from("UpperArm", place.z),
  };
}
