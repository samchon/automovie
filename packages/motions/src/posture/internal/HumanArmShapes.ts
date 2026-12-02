import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "./HUMAN_ARM_SURFACE_PROBE";
import { prepareHumanShapeFramingSphere } from "./humanShapeFramingSphere";
import type { IHumanRelativePlace } from "./IHumanRelativePlace";
import type { HumanArmSegment } from "./HumanArmSegment";
import type { HumanArmPart } from "./HumanArmPart";

/*
 * The shapes an arm placed by the trajectory's coordinates (`placeHumanArm`)
 * meets: the segment each of its probes lies on, the shapes any placement of
 * the arm may come within a reach of, the arm's own colliders placed as shapes
 * another arm is read against, and one shape's outward normal and signed
 * distance.
 */
export namespace HumanArmShapes {
  /*
   * The arm's segment a probe lies on.
   * Parameter at: The frame.
   * Parameter probe: The probe.
   * Returns: The segment: an axis sphere's by its place along the arm, a
   * collider probe's by its owner.
   */
  export function segment(
    at: IAutoMovieMotionHumanArmGeometry.IFrame,
    probe: number,
  ): HumanArmPart {
    if (probe >= HUMAN_ARM_SURFACE_PROBE) {
      const owner: HumanArmSegment =
        at.surface[probe - HUMAN_ARM_SURFACE_PROBE]!.owner;
      return owner === "upper"
        ? "upperArm"
        : owner === "lower"
          ? "lowerArm"
          : "hand";
    }
    return probe < 2 ? "upperArm" : probe < 6 ? "lowerArm" : "hand";
  }

  /*
   * The arm's own colliders placed where coordinates put it, as shapes another
   * arm is read against.
   * Parameter at: The frame.
   * Returns: The reader of the shapes, in the order of the frame's colliders,
   * at the arm placed.
   */
  export function prepareColliders(
    at: IAutoMovieMotionHumanArmGeometry.IFrame,
  ): (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ) => IAutoMovieMotionHumanArmGeometry.IShape[] {
    const placers: readonly IColliderPlacer[] = at.colliders.map(
      (
        c: IAutoMovieMotionHumanArmGeometry.IFrameCollider,
      ): IColliderPlacer => ({
        pose: prepareColliderPose(c),
        shapes: c.shapes.map(
          (
            shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
          ): Bounded => prepareBounded(c.bone, c.part, shape),
        ),
      }),
    );
    return (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    ): IAutoMovieMotionHumanArmGeometry.IShape[] => {
      const out: IAutoMovieMotionHumanArmGeometry.IShape[] = [];
      for (const placer of placers) {
        const pose: IAutoMovieMotionHumanColliders.IPlaced["pose"] =
          placer.pose(placed);
        for (const bounded of placer.shapes) out.push(bounded(pose));
      }
      return out;
    };
  }

  /*
   * Place the collider in its carrying segment's world frame.
   * Parameter collider: The collider in segment-local coordinates.
   * Returns: The reader of the collider's world pose at the arm placed.
   */
  export function prepareColliderPose(
    collider: IAutoMovieMotionHumanArmGeometry.IFrameCollider,
  ): (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ) => IAutoMovieMotionHumanColliders.IPlaced["pose"] {
    const { owner, pose }: IAutoMovieMotionHumanArmGeometry.IFrameCollider =
      collider;
    return (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    ): IAutoMovieMotionHumanColliders.IPlaced["pose"] => {
      const o: IAutoMovieVector3 =
        owner === "upper"
          ? placed.shoulder
          : owner === "lower"
            ? placed.elbow
            : placed.wrist;
      const w: IAutoMovieQuaternion =
        owner === "upper"
          ? placed.upper
          : owner === "lower"
            ? placed.lower
            : placed.hand;
      return {
        ...pose,
        position: AutoMovieEngineVector3.add(
          o,
          AutoMovieEngineQuaternion.rotateVector(w, pose.position),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(w, pose.rotation),
      };
    };
  }

  /*
   * A placed shape with its bounding sphere (`prepareHumanShapeFramingSphere`).
   * Parameter bone: The bone its segment rides on.
   * Parameter part: The audit's part, -1 for another body's.
   * Parameter shape: The shape.
   * Parameter hullBox: The static hull's extrema, when prepared by its frame.
   * Returns: The reader of the shape at the segment's world pose.
   */
  export function prepareBounded(
    bone: IAutoMovieMotionHumanArmGeometry.Segment,
    part: number,
    shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
    hullBox?: IAutoMovieMotionHumanArmGeometry.IShape["hullBox"],
  ): Bounded {
    // Its bounding sphere is the clearance reading's own
    // (`prepareHumanShapeFramingSphere`).
    const sphere: ReturnType<typeof prepareHumanShapeFramingSphere> =
      prepareHumanShapeFramingSphere(shape);
    return (
      pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
    ): IAutoMovieMotionHumanArmGeometry.IShape => ({
      bone,
      part,
      pose,
      shape,
      ...(hullBox === undefined ? {} : { hullBox }),
      ...sphere(pose),
    });
  }

  /*
   * A shape with its bounding sphere at its segment's world pose.
   */
  export type Bounded = (
    pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
  ) => IAutoMovieMotionHumanArmGeometry.IShape;

  /*
   * A collider of the arm as its placements read it.
   */
  interface IColliderPlacer {
    /*
     * Its world pose.
     */
    pose: ReturnType<typeof prepareColliderPose>;

    /*
     * Its shapes.
     */
    shapes: readonly Bounded[];
  }

  /*
   * The frame's shapes some placement of the arm can bring a probe or a
   * segment's bounding sphere within a reach of, whatever its coordinates, so
   * no reading of the arm reads another.
   *
   * The shoulder's point is the frame's own and every link is rigid, so a probe
   * riding a segment lies no farther from the shoulder than the links before
   * its segment's joint plus its own distance from that joint (the triangle
   * inequality along the chain), and a segment's bounding sphere no farther
   * than the links plus its centre's offset and its radius. With `far` the
   * greatest of those, each plus its probe's radius, a shape whose sphere
   * stands `far + reach` or more from the shoulder has a sphere gap of at least
   * `radius + reach` to every probe.
   * Parameter at: The frame.
   * Parameter reach: The greatest reach the screens are asked, metres, beyond a
   * probe's radius.
   * Returns: The reader of the shapes' indices, ascending, at the arm placed at
   * any coordinates in this frame, with its collider probes; only its rigid
   * distances are read.
   */
  export function prepareReachable(
    at: IAutoMovieMotionHumanArmGeometry.IFrame,
    reach: number,
  ): (placed: IAutoMovieMotionHumanArmGeometry.IPlaced) => number[] {
    // How far each segment's bounding sphere extends from the segment's joint.
    const { upper, lower, hand }: IAutoMovieMotionHumanArmGeometry.IFrame["bounds"] =
      at.bounds;
    const upperExtent: number =
      AutoMovieEngineVector3.length(upper.centre);
    const lowerExtent: number =
      AutoMovieEngineVector3.length(lower.centre);
    const handExtent: number = AutoMovieEngineVector3.length(hand.centre);
    return (placed: IAutoMovieMotionHumanArmGeometry.IPlaced): number[] => {
      // How far each segment's joint can stand from the shoulder.
      const toElbow: number = AutoMovieEngineVector3.distance(
        placed.elbow,
        placed.shoulder,
      );
      const toWrist: number =
        toElbow + AutoMovieEngineVector3.distance(placed.wrist, placed.elbow);
      let far: number = 0;
      placed.probes.forEach(
        ([p, r]: readonly [IAutoMovieVector3, number], probe: number): void => {
          const owner: HumanArmSegment =
            probe >= HUMAN_ARM_SURFACE_PROBE
              ? at.surface[probe - HUMAN_ARM_SURFACE_PROBE]!.owner
              : probe < 2
                ? "upper"
                : probe < 6
                  ? "lower"
                  : "hand";
          far = Math.max(
            far,
            owner === "upper"
              ? 0 + AutoMovieEngineVector3.distance(p, placed.shoulder) + r
              : owner === "lower"
                ? toElbow + AutoMovieEngineVector3.distance(p, placed.elbow) + r
                : toWrist + AutoMovieEngineVector3.distance(p, placed.wrist) + r,
          );
        },
      );
      far = Math.max(far, 0 + upperExtent + upper.radius);
      far = Math.max(far, toElbow + lowerExtent + lower.radius);
      far = Math.max(far, toWrist + handExtent + hand.radius);
      const out: number[] = [];
      at.shapes.forEach(
        (shape: IAutoMovieMotionHumanArmGeometry.IShape, i: number): void => {
          if (
            AutoMovieEngineVector3.distance(shape.centre, placed.shoulder) -
              shape.radius <
            far + reach + ROUNDING
          )
            out.push(i);
        },
      );
      return out;
    };
  }

  /*
   * One shape's outward normal at a point near it: the gradient of its distance
   * there (`physicalShapeNormal`).
   * Parameter at: The frame.
   * Parameter shape: The shape's index.
   * Returns: The reader of the unit normal at the point.
   */
  export function prepareNormal(
    at: IAutoMovieMotionHumanArmGeometry.IFrame,
    shape: number,
  ): (p: IAutoMovieVector3) => IAutoMovieVector3 {
    const s: IAutoMovieMotionHumanArmGeometry.IShape = at.shapes[shape]!;
    const normal: ReturnType<
      typeof AutoMovieEnginePhysics.physicalShapeNormalPrepare
    > = AutoMovieEnginePhysics.physicalShapeNormalPrepare(s.pose, s.shape);
    return (p: IAutoMovieVector3): IAutoMovieVector3 =>
      normal(
        p,
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(p, s.centre),
        ),
      );
  }

  /*
   * The outward normals of some of a frame's shapes (`prepareNormal`).
   * Parameter at: The frame.
   * Parameter among: The shapes' indices.
   * Returns: Each one's reader, at the shape's index.
   */
  export function prepareNormals(
    at: IAutoMovieMotionHumanArmGeometry.IFrame,
    among: readonly number[],
  ): readonly (ReturnType<typeof prepareNormal> | undefined)[] {
    const out: (ReturnType<typeof prepareNormal> | undefined)[] = [];
    for (const shape of among) out[shape] = prepareNormal(at, shape);
    return out;
  }

  /*
   * A segment's signed distance to one shape of a frame, metres, negative
   * inside; a point is a segment of one end twice.
   * Parameter at: The frame.
   * Parameter shape: The shape's index, with unchanged pose and shape geometry.
   * Returns: The reader of the distance at the segment's ends, world metres.
   */
  export function prepareGap(
    at: IAutoMovieMotionHumanArmGeometry.IFrame,
    shape: number,
  ): ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance
  > {
    const s: IAutoMovieMotionHumanArmGeometry.IShape = at.shapes[shape]!;
    return AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
      s.pose,
      s.shape,
    );
  }

  /*
   * Read the world support points of a fixed waypoint shape. The prepared
   * placement owns their lifetime; changing arm coordinates only moves the
   * opposing solid. Prepare when a certificate first reaches this shape.
   */
  export function prepareFixedSolid(
    frame: IAutoMovieMotionHumanArmGeometry.IFrame,
    index: number,
  ): AutoMovieEnginePhysicsGjkTypes.ISolid {
    const shape: IAutoMovieMotionHumanArmGeometry.IShape = frame.shapes[index]!;
    return AutoMovieEnginePhysics.physicalShapeGjkSolid(shape.pose, shape.shape);
  }

  /*
   * An arm's collider shapes at one placement (`colliders`) and their convex
   * solids, built at most once per placement and shared by every reader of
   * it: the forward pairs' links, the reverse corners, the other arm's
   * crossings and the sweeps' casts. A placement and its frame are immutable
   * prepared records, so each read returns what a fresh build would, in any
   * reading order.
   */
  export interface IPlacedColliders {
    /*
     * The shapes, in the frame's collider order.
     */
    shapes: readonly IAutoMovieMotionHumanArmGeometry.IShape[];
    /*
     * A shape's convex solid, built when first read.
     */
    solid: (index: number) => AutoMovieEnginePhysicsGjkTypes.ISolid;
  }

  /*
   * The arm's collider shapes and solids at a placement (`IPlacedColliders`).
   * Parameter frame: The frame.
   * Returns: The reader of the shapes and their solids at the arm placed in it.
   */
  export function preparePlacedColliders(
    frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  ): (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ) => IPlacedColliders {
    const colliders: ReturnType<typeof prepareColliders> =
      prepareColliders(frame);
    return (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    ): IPlacedColliders => {
      const shapes: IAutoMovieMotionHumanArmGeometry.IShape[] =
        colliders(placed);
      return {
        shapes,
        solid: (index: number): AutoMovieEnginePhysicsGjkTypes.ISolid =>
          AutoMovieEnginePhysics.physicalShapeGjkSolid(
            shapes[index]!.pose,
            shapes[index]!.shape,
          ),
      };
    };
  }

  /*
   * A point carried from one placement of a shape into another's world frame,
   * holding its coordinates relative to that shape. Both placements must
   * describe the same rigid collider.
   * Parameter now: The reference placement.
   * Parameter next: The placement the point is read against.
   * Returns: The reader, at the point at `next`, world metres, of the point at
   * `now`, world metres, and the rotation carrying a direction with it.
   */
  export function prepareRelative(
    now: IAutoMovieMotionHumanArmGeometry.IShape,
    next: IAutoMovieMotionHumanArmGeometry.IShape,
  ): (point: IAutoMovieVector3) => IHumanRelativePlace {
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      now.pose.rotation,
      AutoMovieEngineQuaternion.inverse(next.pose.rotation),
    );
    return (point: IAutoMovieVector3): IHumanRelativePlace => ({
      point: AutoMovieEngineVector3.add(
        now.pose.position,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(point, next.pose.position),
        ),
      ),
      turn,
    });
  }
}

/*
 * What `reachable` keeps a shape by beyond its bound, metres: a nanometre, far
 * above the rounding of distances of a metre in doubles (about 1e-16 m) and far
 * below any reach asked, so rounding never drops a shape a screen would
 * return.
 */
const ROUNDING: number = 1e-9;
