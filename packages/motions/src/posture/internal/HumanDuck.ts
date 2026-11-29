import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanTrunkPose } from "../../compose/internal/HumanTrunkPose";
import { HumanTrunk } from "../../everyday/internal/HumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmTrajectoryTerms } from "./HumanArmTrajectoryTerms";
import { HumanColliderPlacement } from "./HumanColliderPlacement";

/*
 * Passing the head under an edge: the least bow of the spine, the neck and the
 * head, then the least drop of the hips into the knees, that keeps the head's
 * colliders a margin below the edge's plane.
 *
 * The edge is a frame whose +Y points down out of its underside; its plane
 * passes through the origin square to +Y, and the head's crown is the highest
 * point of the head's colliders along -Y (the up of the edge), read by each
 * placed shape's span. A bow flexes
 * each joint of `BOW` by one share of the flexion its range leaves, so the
 * crown falls as the share grows, and the least share that clears is found by
 * bisection to the share at which the crown moves the contact tolerance. Where
 * the full bow does not clear, the hips drop by what remains, in closed form,
 * since a drop lowers the crown one for one: the drop the crouch
 * (`HumanTrunkPose.prepareCrouch`) then makes with the feet planted. A drop
 * past the deepest crouch the legs allow with the heels flat (the shank tilted
 * by the crouching ankle's dorsiflexion and the thigh to the hip's flexion
 * range, `HumanTrunkPose.kneeAngles`) is refused.
 */
export namespace HumanDuck {
  /* The joints a duck bows, lumbar to the head. */
  export const BOW: readonly AutoMovieHumanoidBone[] = [
    "spine",
    "chest",
    "upperChest",
    "neck",
    "head",
  ];

  /* The contact tolerance a crown is placed to, metres. */
  export const CONTACT: number = HumanArmTrajectoryTerms.TOLERANCE / 1000;

  /*
   * A posture with the bowing joints flexed by a share of the flexion their
   * ranges leave (the default humanoid ranges).
   */
  export function bowed(
    posture: IAutoMovieMotionHumanPosture,
    share: number,
  ): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const bone of BOW) {
      const [flexion, abduction, twist] = joints[bone] ?? [0, 0, 0];
      const constraint: IAutoMovieJointConstraint | null =
        AutoMovieEngineKinematics.getConstraint(bone, null);
      const most: number = constraint?.flexion?.max ?? flexion;
      joints[bone] = [
        flexion + share * Math.max(0, most - flexion),
        abduction,
        twist,
      ];
    }
    return { ...posture, joints };
  }

  /* How far the head's crown lies below an edge's plane, metres. */
  export function clearance(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    edge: IAutoMovieMotionHumanDuck.IEdge,
  ): number {
    const up: IAutoMovieVector3 = above(edge);
    const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      HumanTrunk.resolve(body, posture, posture.joints, undefined, HEAD);
    let crown: number = -Infinity;
    for (const part of HumanColliderPlacement.preparePlaced(body, HEAD)(bones))
      for (const shape of part.shapes)
        crown = Math.max(
          crown,
          AutoMovieEnginePhysics.physicalShapeSpan(part.pose, shape, up)[1],
        );
    return AutoMovieEngineVector3.dot(edge.position, up) - crown;
  }

  /*
   * The duck one posture needs under an edge (see the namespace).
   * Throws: `reach` on `edge` where the full bow and the deepest crouch leave
   * the crown above the margin, `feasible` the edge heights that pass.
   */
  export function depth(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanDuck.IDepth,
  ): IAutoMovieMotionHumanDuck.IDuck {
    function clear(share: number): number {
      return clearance(body, bowed(props.posture, share), props.edge);
    }
    const upright: number = clear(0);
    if (upright >= props.margin) return { share: 0, drop: 0 };
    const full: number = clear(1);
    if (full >= props.margin) {
      // The share at which the crown moves the contact tolerance.
      const resolution: number = CONTACT / Math.max(full - upright, CONTACT);
      const share: number = AutoMovieEngineMath.bracketedBisection(
        (s: number): boolean => clear(s) < props.margin,
        0,
        1,
        resolution,
      );
      return { share, drop: 0 };
    }
    const drop: number = props.margin - full;
    const deepest: number = deepestDrop(body);
    if (drop > deepest) {
      // The edge's height along its up; it passes once raised by the excess.
      const height: number = AutoMovieEngineVector3.dot(
        props.edge.position,
        above(props.edge),
      );
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "edge",
        value: height,
        feasible: {
          kind: "range",
          minimum: height + drop - deepest,
          maximum: Infinity,
          unit: "m",
        },
        reason: `the head stays ${((drop - deepest) * 1000).toFixed(0)} mm too high under the edge with the spine, the neck and the head bowed fully and the hips at the deepest crouch the legs allow`,
        fix: "raise the edge to the feasible height, or pass beside it",
      });
    }
    return { share: 1, drop };
  }

  /*
   * A posture ducked by a solved duck: bowed by its share, then, with a
   * drop, crouched by it with the feet planted where the posture puts them.
   */
  export function ducked(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    duck: IAutoMovieMotionHumanDuck.IDuck,
  ): IAutoMovieMotionHumanPosture {
    const bow: IAutoMovieMotionHumanPosture = bowed(posture, duck.share);
    if (duck.drop === 0) return bow;
    return HumanTrunkPose.prepareCrouch(
      { body, standing: bow, depth: duck.drop, pitch: 0 },
      null,
    )(bow, 1);
  }

  /*
   * The deepest drop of the hips the legs allow with the heels flat: from
   * the straight leg's height to the shank tilted by the crouching ankle's
   * dorsiflexion and the thigh tilted to the hip's flexion range.
   */
  export function deepestDrop(body: IAutoMovieMotionHumanBody): number {
    const ankle: number = Math.min(
      HumanTrunkPose.CROUCH_ANKLE,
      flexion("leftFoot"),
    );
    const hip: number = flexion("leftUpperLeg");
    const radians: number = Math.PI / 180;
    return (
      body.measure.shank * (1 - Math.cos(ankle * radians)) +
      body.measure.thigh * (1 - Math.cos(hip * radians))
    );
  }
}

/* The bones whose colliders form the head. */
const HEAD: ReadonlySet<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>(
  ["head"],
);

/* The direction up out of an edge's underside: its frame's -Y. */
function above(edge: IAutoMovieMotionHumanDuck.IEdge): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(edge.rotation, { x: 0, y: -1, z: 0 }),
  );
}

function flexion(bone: AutoMovieHumanoidBone): number {
  return (
    AutoMovieEngineKinematics.getConstraint(bone, null)?.flexion?.max ?? 0
  );
}
