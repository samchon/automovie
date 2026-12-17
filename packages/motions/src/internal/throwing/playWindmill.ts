import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import type { IThrowDelivery } from "./playThrow";
import { armLengths } from "./releaseWrist";
import { THROW_CUTS } from "./THROW_CUTS";

type Instant =
  | "start"
  | "windup"
  | "front"
  | "apex"
  | "plant"
  | "drag"
  | "low"
  | "release"
  | "through"
  | "follow"
  | "end";

/**
 * Swing the throwing arm through one whole circle and release underhand.
 *
 * WBSC 2026–2029 Fast Pitch rule 4.3.3 describes the underhand release, the
 * continuous arm and the forward follow-through. The seconds and places stage
 * them.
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
        { name: "plant", length: 0.1, fixed: true },
        { name: "drag", length: 0.5, fixed: true },
        { name: "low", length: 0.5, fixed: true, event: false },
        { name: "release", length: 0.13, fixed: true },
        { name: "through", length: 0.45, fixed: true, event: false },
        { name: "follow", length: 0.58, fixed: true },
      ],
    },
    // The trunk opens toward the throwing arm and unwinds before the release.
    body: [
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
        const prop: string | undefined =
          delivery.prop ?? context.entry.holds[hand];
        return AutoMovieMotionHumanCustody.prepareLaunch({
          ...(prop === undefined ? {} : { prop }),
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
              AutoMovieMotionHumanHand.shape({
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
