import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "../../internal/arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import { prepareRelativeHumanArmShape } from "../../internal/arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IHumanRelativePlace } from "./IHumanRelativePlace";

/*
 * An arm's trajectory from a read waypoint to the next, as the swept readings take
 * it: the arm placed at every frame on the way, each place carried into a
 * shape's frame at the waypoint read so the shape's own motion is taken out
 * (continuous collision detection against a moving obstacle), and the bounds a
 * screen reads before any exact query.
 */
export namespace HumanArmTrajectoryHalfStep {
  /*
   * The arm at one frame of an interval.
   */
  export interface IStep {
    /*
     * The frame's waypoint.
     */
    at: number;

    /*
     * The arm placed there, its collider probes where they are placed.
     */
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced;
  }

  /*
   * The arm at the next read waypoint and on the way to it.
   */
  export interface INear {
    /*
     * The next read waypoint.
     */
    at: number;

    /*
     * The arm placed there, with its collider probes.
     */
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced;

    /*
     * The arm at every frame from the waypoint read to the next, in that order,
     * the waypoint read left out and the next last.
     */
    path: readonly IStep[];
  }

  /*
   * How far each probe and each shape travels on the way to the next read
   * waypoint, in world, at most: a probe's farthest place from its place at the
   * waypoint read, and a shape's centre's step plus its bounding radius times
   * the chord of its turn, which bounds how far any point of it moves. A pair's
   * carried trajectory strays from the probe's place no farther than the two
   * summed.
   */
  export interface ITravel {
    /*
     * Each probe's farthest place on the way, metres; zero without one.
     */
    probes: Float64Array;

    /*
     * Each shape's farthest point's step on the way, metres.
     */
    shapes: Float64Array;
  }

  /*
   * A probe's world place in an arm placed at a frame: its placed place where
   * the collider probes are placed, carried by its segment otherwise.
   * Parameter frame: The frame.
   * Returns: The reader of the place, world metres, at the arm placed there and
   * the probe.
   */
  export function preparePoint(
    frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  ): (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    probe: number,
  ) => IAutoMovieVector3 {
    const { surface }: IAutoMovieMotionHumanArmGeometry.IFrame = frame;
    return (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      probe: number,
    ): IAutoMovieVector3 => {
      const known: readonly [IAutoMovieVector3, number] | undefined =
        placed.probes[probe];
      if (known !== undefined) return known[0];
      const { point, owner }: IAutoMovieMotionHumanArmGeometry.IFrameProbe =
        surface[probe - HUMAN_ARM_SURFACE_PROBE]!;
      return AutoMovieEngineVector3.add(
        owner === "upper"
          ? placed.shoulder
          : owner === "lower"
            ? placed.elbow
            : placed.wrist,
        AutoMovieEngineQuaternion.rotateVector(
          owner === "upper"
            ? placed.upper
            : owner === "lower"
              ? placed.lower
              : placed.hand,
          point,
        ),
      );
    };
  }

  /*
   * The travel bounds of a waypoint's probes and shapes on the way to the next
   * read waypoint (`ITravel`).
   * Parameter c: The context.
   * Parameter a: The arm.
   * Parameter k: The waypoint.
   * Parameter path: The waypoints of the frames on the way to the next read
   * waypoint, in order, each after `k` (`INear.path`, whose steps the reader
   * pairs with them by position: its two callers, `prepareLinks`' own, hand it
   * the list they build `INear.path` of).
   * Returns: The reader of the bounds at the arm placed at `k` and on the way to
   * the next read waypoint.
   */
  export function prepareTravel(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    k: number,
    path: readonly number[],
  ): (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    near: INear,
  ) => ITravel {
    const frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[] =
      c.frames[a]!;
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[k]!;

    // The probes' places at each frame on the way, and how far each shape gets
    // on it, which no iterate moves.
    const points: ReturnType<typeof preparePoint>[] = path.map(
      (g: number): ReturnType<typeof preparePoint> => preparePoint(frames[g]!),
    );
    const shapes: Float64Array = new Float64Array(frame.shapes.length);
    for (const g of path) {
      const on: IAutoMovieMotionHumanArmGeometry.IFrame = frames[g]!;
      frame.shapes.forEach(
        (now: IAutoMovieMotionHumanArmGeometry.IShape, s: number): void => {
          const then: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
            on.shapes[s];
          // A shape that is not the same segment there is read as still,
          // as `prepareCarry` carries it.
          const moved: number =
            then === undefined ||
            then.bone !== now.bone ||
            then.part !== now.part
              ? 0
              : AutoMovieEngineVector3.distance(now.centre, then.centre) +
                now.radius *
                  2 *
                  Math.sin(
                    AutoMovieEngineQuaternion.angle(now.pose.rotation, then.pose.rotation) / 2,
                  );
          shapes[s] = Math.max(shapes[s]!, moved);
        },
      );
    }
    return (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      near: INear,
    ): ITravel => ({
      probes: Float64Array.from(
        placed.probes,
        ([from]: readonly [IAutoMovieVector3, number], i: number): number =>
          near.path.reduce(
            (most: number, on: IStep, s: number): number =>
              Math.max(
                most,
                AutoMovieEngineVector3.distance(from, points[s]!(on.placed, i)),
              ),
            0,
          ),
      ),
      shapes,
    });
  }

  /*
   * The least signed distance from a segment to a shape its bounding sphere
   * allows: the segment's distance to the sphere's centre, in closed form at
   * the segment's point nearest it, less the radius. The shape lies in the
   * sphere, so every point's distance to it is at least its distance to the
   * centre less the radius, and the segment's, the least over its points, at
   * least this.
   * Parameter shape: The shape.
   * Returns: The reader of the distance at the segment's two ends, world metres;
   * negative where the segment enters the sphere.
   */
  export function prepareSphere(
    shape: IAutoMovieMotionHumanArmGeometry.IShape,
  ): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number {
    const { centre, radius }: IAutoMovieMotionHumanArmGeometry.IShape = shape;
    return (a: IAutoMovieVector3, b: IAutoMovieVector3): number => {
      const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
      const length: number = AutoMovieEngineVector3.dot(span, span);
      const u: number =
        length > 0
          ? Math.min(
              1,
              Math.max(
                0,
                AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(centre, a), span) / length,
              ),
            )
          : 0;
      return (
        AutoMovieEngineVector3.distance(centre, AutoMovieEngineVector3.add(a, AutoMovieEngineVector3.scale(span, u))) -
        radius
      );
    };
  }

  /*
   * A point at waypoint `there` carried into a shape's frame at `here`, and the
   * turn that carries a direction with it; the point and no turn where the
   * shape is not the same segment at both.
   * Parameter c: The context.
   * Parameter a: The arm.
   * Parameter here: The waypoint whose frame the point is carried into.
   * Parameter there: The waypoint the point is placed at.
   * Parameter shape: The shape's index in the frames at both.
   * Returns: The reader, at the point at `there`, world metres, of the point in
   * the frame at `here`, and the turn.
   */
  export function prepareCarry(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    here: number,
    there: number,
    shape: number,
  ): ReturnType<typeof prepareRelativeHumanArmShape> {
    const now: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
      c.frames[a]![here]!.shapes[shape];
    const next: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
      c.frames[a]![there]!.shapes[shape];
    if (
      here === there ||
      now === undefined ||
      next === undefined ||
      next.bone !== now.bone ||
      next.part !== now.part
    )
      return (p: IAutoMovieVector3): IHumanRelativePlace => ({
        point: p,
        turn: AutoMovieEngineQuaternion.identity(),
      });
    return prepareRelativeHumanArmShape(now, next);
  }
}
