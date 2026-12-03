import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import {
  prepareAlignHumanHandSurface,
} from "../../posture/internal/prepareAlignHumanHandSurface";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * The geometry of sitting and rising with two crutches held in one hand : the
 * crutches' grip and tip, a crutch's frame tilted with its tip on the floor, a
 * carried crutch's lifted path, a hand's grip socket, and a crutch's offset in
 * the grip frame of the hand that holds it.
 *
 * A crutch stands on its tip, its shaft along its own `+Y`; the grip lies
 * `length` above the tip.
 */
export namespace crutchSitPath {
  /*
   * A crutch's grip and tip in its own frame.
   */
  export interface ICrutch {
    /*
     * The grip, in the crutch's frame, metres.
     */
    grip: IAutoMovieVector3;

    /*
     * The tip, in the crutch's frame, metres.
     */
    tip: IAutoMovieVector3;

    /*
     * The grip's distance from the tip, metres.
     */
    length: number;
  }

  /*
   * Read a crutch's grip and tip.
   * Parameter subject: The crutch's subject, for the refusal.
   * Parameter affordances: Its contacts.
   * Returns: The crutch.
   * When it declares no grip or no tip.
   */
  export function crutch(
    subject: string,
    affordances: readonly IAutoMovieAffordance[],
  ): ICrutch {
    function find(id: string): IAutoMovieAffordance | undefined {
      return affordances.find(
        (a: IAutoMovieAffordance): boolean => a.id === id,
      );
    }
    const grip: IAutoMovieAffordance | undefined = find("grip");
    const tip: IAutoMovieAffordance | undefined = find("tip");
    if (grip === undefined || tip === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "crutch",
        value: subject,
        reason: "a crutch declares a grip and a tip",
        fix: "stage crutches with grip and tip contacts",
      });
    return {
      grip: grip.frame.translation,
      tip: tip.frame.translation,
      length: AutoMovieEngineVector3.distance(
        grip.frame.translation,
        tip.frame.translation,
      ),
    };
  }

  /*
   * A crutch's frame with its tip on a point and its shaft toward another, its
   * handgrip turned toward a heading: the frame of a crutch tilting as its tip
   * slides along the floor.
   * Parameter c: The crutch.
   * Parameter forward: The level heading the handgrip's axis turns to, world.
   * Returns: The reader of the crutch's world frame, from the tip, world
   * metres, and a point the shaft points to from the tip, world metres.
   */
  export function prepareSlid(
    c: ICrutch,
    forward: IAutoMovieVector3,
  ): (
    tip: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ) => IAutoMovieRigidTransform {
    const align: ReturnType<typeof prepareAlignHumanHandSurface> =
      prepareAlignHumanHandSurface({
        normal: UP,
        forward: { x: 0, y: 0, z: 1 },
      });
    return (
      tip: IAutoMovieVector3,
      toward: IAutoMovieVector3,
    ): IAutoMovieRigidTransform => {
      const rotation: IAutoMovieQuaternion = align({
        normal: AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(toward, tip),
        ),
        forward,
      });
      return {
        position: AutoMovieEngineVector3.subtract(
          tip,
          AutoMovieEngineQuaternion.rotateVector(rotation, c.tip),
        ),
        rotation,
      };
    };
  }

  /*
   * Slide the whole crutch away from a wrist's folded reach limit. The floor
   * plane gives the shortest horizontal displacement with the grip's height
   * unchanged. Keep one contact-disc radius of clearance outside the shell. The
   * integral of the minimum-jerk share eases into that displacement so its
   * first and second derivatives join both ends of the correction band.
   * Parameter outward: The level unit direction when the wrist is below the
   * shoulder.
   * Parameter minimum: The smallest shoulder-to-wrist distance within elbow ROM,
   * metres.
   * Parameter disc: The unchanged radius of the authored contact disc, metres.
   * Returns: The reader of the rigid frame with its tip still on the floor,
   * from the crutch frame on its planted tip, the arm's root in world metres
   * and the point that holds the crutch in this frame, world metres.
   */
  export function prepareOutsideFold(
    outward: IAutoMovieVector3,
    minimum: number,
    disc: number,
  ): (
    frame: IAutoMovieRigidTransform,
    shoulder: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
  ) => IAutoMovieRigidTransform {
    const limit: number = minimum + disc;
    const slack: number = -disc;
    const width: number = 2 * disc;
    return (
      frame: IAutoMovieRigidTransform,
      shoulder: IAutoMovieVector3,
      wrist: IAutoMovieVector3,
    ): IAutoMovieRigidTransform => {
      const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        wrist,
        shoulder,
      );
      const level: IAutoMovieVector3 = { x: reach.x, y: 0, z: reach.z };
      const horizontal: number = AutoMovieEngineVector3.length(level);
      const distance: number = Math.hypot(horizontal, reach.y);
      const missing: number = limit - distance;
      if (missing <= slack) return frame;
      let growth: number = missing;
      if (missing < disc) {
        const u: number = (missing + disc) / width;
        growth = width * u ** 4 * (2.5 - 3 * u + u * u);
      }
      const radius: number = distance + growth;
      const spread: number =
      Math.sqrt(Math.max(0, radius * radius - reach.y * reach.y)) - horizontal;
      const direction: IAutoMovieVector3 =
      horizontal === 0
        ? outward
        : AutoMovieEngineVector3.scale(level, 1 / horizontal);
      return {
        position: AutoMovieEngineVector3.addScaled(
          frame.position,
          direction,
          spread,
        ),
        rotation: frame.rotation,
      };
    };
  }

  /*
   * A carried crutch's frame between two frames: on a minimum-jerk share, its
   * tip lifted `LIFT` at the middle of the move.
   * Parameter from: The frame it leaves.
   * Parameter to: The frame it reaches.
   * Returns: The reader of the world frame, from the ratio of the move, 0 to
   * 1.
   */
  export function prepareCarried(
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
  ): (ratio: number) => IAutoMovieRigidTransform {
    const position: (ratio: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(from.position, to.position);
    const rotation: (ratio: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (ratio: number): IAutoMovieRigidTransform => {
      const s: number = Math.min(1, Math.max(0, ratio));
      const blend: number = share(s);
      return {
        position: AutoMovieEngineVector3.add(
          position(blend),
          AutoMovieEngineVector3.scale(
            UP,
            LIFT * share(2 * Math.min(s, 1 - s)),
          ),
        ),
        rotation: rotation(blend),
      };
    };
  }

  /*
   * A hand's grip socket on a pose, world metres.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: The reader of the grip socket's world point, from a pose.
   */
  export function prepareSocket(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (pose: IAutoMoviePose) => IAutoMovieVector3 {
    const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      HumanHand.frameBones(body, side, "grip"),
    );
    const grip: ReturnType<typeof HumanHand.prepareFrame> =
      HumanHand.prepareFrame(body, side, "grip");
    return (pose: IAutoMoviePose): IAutoMovieVector3 =>
      grip(read(pose)).point;
  }

  /*
   * A crutch in the grip frame of the hand that closes on its handgrip: the
   * grip socket on the handgrip, the hand turned as it holds a front-to-back
   * bar at its side, the fingers down and the palm in (the suitcase grasp the
   * crutch walk's hands take), with the crutch on its world frame.
   * Parameter side: The hand.
   * Parameter c: The crutch.
   * Parameter frame: The crutch's world frame as the hand closes on it.
   * Parameter yaw: The heading the hand faces, degrees.
   * Parameter prop: The crutch's subject.
   * Parameter affordances: Its contacts.
   * Returns: The crutch in the hand's grip frame.
   */
  export function grasped(
    side: AutoMovieHumanSide,
    c: ICrutch,
    frame: IAutoMovieRigidTransform,
    yaw: number,
    prop: string,
    affordances: readonly IAutoMovieAffordance[],
  ): IAutoMovieMotionHumanHeld.IHeld {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      HumanHand.prepareFacing(side, { fingers: "down", palm: "in" })(yaw),
    );
    return {
      prop,
      side,
      frame: {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, c.grip),
            -1,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
        ),
      },
      affordances,
    };
  }

  /*
   * A prop's offset in the grip frame of a hand, from a pose and the prop's
   * world frame: the offset it keeps once the hand takes it there.
   * Parameter body: The body.
   * Parameter pose: The pose.
   * Parameter side: The hand.
   * Parameter prop: The prop's subject.
   * Parameter frame: The prop's world frame.
   * Parameter affordances: The prop's contacts.
   * Returns: The prop in the hand's grip frame.
   */
  export function held(
    body: IAutoMovieMotionHumanBody,
    pose: IAutoMoviePose,
    side: AutoMovieHumanSide,
    prop: string,
    frame: IAutoMovieRigidTransform,
    affordances: readonly IAutoMovieAffordance[],
  ): IAutoMovieMotionHumanHeld.IHeld {
    const bones: IAutoMovieResolvedBones = preparePoseBones(
      body,
      HumanHand.frameBones(body, side, "grip"),
    )(pose);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      bones[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!.worldRotation,
    );
    return {
      prop,
      side,
      frame: {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(
            frame.position,
            HumanHand.prepareFrame(body, side, "grip")(bones).point,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
        ),
      },
      affordances,
    };
  }
}

/*
 * World up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * How high a carried crutch's tip lifts as it is moved, metres (provisional, as
 * the crutch walk's).
 */
const LIFT: number = 0.04;
