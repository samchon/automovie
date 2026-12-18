import type {
  IAutoMovieMotionHumanPhasesDefault,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { standingWorkoutArms } from "../workout-planning/standing-workout/standingWorkoutArms";
import type { IStretchPose } from "./IStretchPose";

/**
 * The standing stretches (ACSM's Guidelines, 11th ed.) and yoga poses
 * (B. K. S. Iyengar, Light on Yoga, 1966) at the end of their range.
 */
export const STRETCH_POSES: Readonly<
  Record<
    IAutoMovieMotionHumanStretch.Kind,
    (props: IStretchPose.IProps) => IStretchPose
  >
> = {
  neckSide: (props) => ({
    shape: {
      pitch: 0,
      roll: 0,
      joints: {
        neck: [0, away(props), 0],
        head: [0, away(props), 0],
      },
    },
  }),
  overheadSide: (props) => ({
    shape: {
      pitch: 0,
      roll: 0,
      joints: {
        ...OVERHEAD_ARMS,
        spine: [0, away(props), 0],
        chest: [0, away(props), 0],
      },
    },
  }),
  crossBody: ({ side, other, depth }) => ({
    shape: {
      joints: {
        [`${side}UpperArm`]: [90, toward(depth, "minimum"), 0],
        [`${side}LowerArm`]: [0, 0, 0],
        [`${other}UpperArm`]: [45, 0, 0],
        [`${other}LowerArm`]: [90, 0, 0],
      },
    },
    own: [
      {
        effector: { type: "hand", side, point: "wrist" },
        on: {
          type: "proportional",
          of: { type: "link", link: "chest" },
          x: {
            from: { type: "link", link: `${other}UpperArm` },
            shares: { handBreadth: other === "left" ? 1 : -1 },
            factor: depth,
          },
          y: { from: { type: "link", link: `${other}UpperArm` } },
          z: {
            from: { type: "link", link: `${other}UpperArm` },
            shares: { chestDepth: 0.5, forearmRadius: 1 },
          },
        },
        role: "pose",
      },
      {
        effector: { type: "hand", side: other, surface: "palm" },
        on: { type: "site", site: side === "left" ? "elbowLeft" : "elbowRight" },
      },
    ],
  }),
  quadriceps: ({ side, depth }) => ({
    shape: {
      joints: {
        [`${side}UpperLeg`]: [toward(depth, "minimum"), 0, 0],
        // The least bend of the standing film pose (#4892); the hand on the
        // ankle asks for the rest.
        [`${side}LowerLeg`]: [130, 0, 0],
        [`${side}UpperArm`]: [-45, 0, 0],
        [`${side}LowerArm`]: [45, 0, 0],
      },
    },
    own: [
      {
        effector: { type: "hand", side, surface: "palm" },
        on: { type: "segment", link: `${side}LowerLeg`, share: 1, face: side },
      },
    ],
  }),
  tree: ({ side, other, depth }) => ({
    shape: {
      joints: {
        [`${side}UpperLeg`]: { flexion: 45, abduction: toward(depth, "maximum") },
        [`${side}LowerLeg`]: { flexion: 90 },
        [`${side}Foot`]: [0, 0, 0],
        ...standingWorkoutArms([20, 0, 0], 110),
      },
    },
    own: [
      {
        effector: { type: "foot", side, point: "sole" },
        on: { type: "segment", link: `${other}LowerLeg`, share: 0.5, face: side },
      },
      {
        effector: { type: "hand", side, surface: "palm" },
        on: { type: "site", site: other === "left" ? "palmLeft" : "palmRight" },
      },
      {
        effector: { type: "hand", side: other, surface: "palm" },
        on: {
          type: "proportional",
          of: { type: "site", site: "sternum" },
          y: { shares: { handBreadth: 1 } },
        },
        role: "pose",
      },
    ],
  }),
  calf: ({ side, other, depth }) => ({
    shape: {
      within: depth,
      joints: {
        ...standingWorkoutArms([0, 5, 0], 5),
        [`${side}LowerLeg`]: { flexion: 0 },
        [`${side}Foot`]: { flexion: toward(depth, "maximum") },
        [`${other}Foot`]: { flexion: 0 },
      },
    },
  }),
  warriorOne: (props) => ({
    shape: {
      yaw: 0,
      upright: "chest",
      within: props.depth,
      joints: { ...OVERHEAD_ARMS, ...lunge(props) },
    },
  }),
  warriorTwo: (props) => ({
    shape: {
      upright: "chest",
      within: props.depth,
      joints: {
        ...standingWorkoutArms([0, 90, 0], 0),
        ...lunge(props),
        [`${props.side}UpperLeg`]: { twist: toward(props.depth, "maximum") },
        spine: { twist: open(props) },
        chest: { twist: open(props) },
        // The head turns the other way, over the front hand.
        neck: { twist: away(props) },
        head: { twist: away(props) },
      },
    },
  }),
  triangle: (props) => {
    const { side, other, depth }: IStretchPose.IProps = props;
    return {
      shape: {
        within: depth,
        joints: {
          ...standingWorkoutArms([0, 90, 0], 0),
          [`${side}UpperLeg`]: {
            abduction: toward(depth, "maximum"),
            twist: toward(depth, "maximum"),
          },
          [`${side}LowerLeg`]: { flexion: 0 },
          [`${other}LowerLeg`]: { flexion: 0 },
          [`${other}Foot`]: { flexion: toward(depth, "maximum") },
          spine: { abduction: open(props), twist: open(props) },
          chest: { abduction: open(props), twist: open(props) },
          neck: { twist: open(props) },
          head: { twist: open(props) },
        },
      },
    };
  },
};

/** Both arms overhead, the palms facing in as they hang. */
const OVERHEAD_ARMS: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {
  leftUpperArm: [{ type: "default", key: "stretch.overheadShoulder" }, 0, 0],
  rightUpperArm: [{ type: "default", key: "stretch.overheadShoulder" }, 0, 0],
  leftLowerArm: [{ type: "default", key: "stretch.overheadElbow" }, 0, 0],
  rightLowerArm: [{ type: "default", key: "stretch.overheadElbow" }, 0, 0],
};

/** The front thigh level over an upright shank and the rear leg straight. */
function lunge({
  side,
  other,
}: IStretchPose.IProps): IAutoMovieMotionHumanPose.IBodyShape["joints"] {
  return {
    [`${side}LowerLeg`]: { flexion: 90 },
    [`${side}Foot`]: { flexion: 0 },
    [`${other}LowerLeg`]: { flexion: 0 },
  };
}

/** A bend of the spine toward the named side, or its turn to the other one. */
function open({
  side,
  depth,
}: IStretchPose.IProps): IAutoMovieMotionHumanPose.IRangeShare {
  return toward(depth, side === "right" ? "maximum" : "minimum");
}

/** A bend of the spine away from the named side, or its turn toward it. */
function away({
  side,
  depth,
}: IStretchPose.IProps): IAutoMovieMotionHumanPose.IRangeShare {
  return toward(depth, side === "right" ? "minimum" : "maximum");
}

/** The depth's share of a joint's own range toward one of its limits. */
function toward(
  depth: IAutoMovieMotionHumanPhasesDefault,
  limit: "maximum" | "minimum",
): IAutoMovieMotionHumanPose.IRangeShare {
  return { type: "jointRange", share: depth, toward: limit };
}
