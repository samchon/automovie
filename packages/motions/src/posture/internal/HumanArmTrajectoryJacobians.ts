import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmJacobian,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "./HUMAN_ARM_SURFACE_PROBE";
import { HumanArmJacobian } from "./HumanArmJacobian";
import { HumanArmShapes } from "./HumanArmShapes";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import type { IHumanArmTrajectoryJacobiansMotion } from "./IHumanArmTrajectoryJacobiansMotion";
import type { IHumanArmTrajectoryJacobiansJacobian } from "./IHumanArmTrajectoryJacobiansJacobian";
import type { HumanArmSegment } from "./HumanArmSegment";

/*
 * The Jacobians of every probe, the contact and the hand's rotation of every
 * arm at every inner waypoint; an outer waypoint's are empty.
 * Parameter c: The context.
 * Returns: The reader, at each arm's coordinates at each waypoint and the
 * iterate's evaluation, of its Jacobians per arm and waypoint.
 */
export function prepareHumanArmTrajectoryJacobians(
  c: HumanArmTrajectoryModel.IContext,
): (
  x: readonly (readonly number[])[][],
  at: HumanArmTrajectoryModel.IEvaluation,
) => IHumanArmTrajectoryJacobiansJacobian[][] {
  const waypoints: readonly (readonly WaypointJacobian[])[] = c.frames.map(
    (
      frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[],
      a: number,
    ): WaypointJacobian[] => {
      const waypoint: ReturnType<typeof prepareHumanArmWaypointJacobian> =
        prepareHumanArmWaypointJacobian(c, a);
      return frames.map(
        (
          _: IAutoMovieMotionHumanArmGeometry.IFrame,
          k: number,
        ): WaypointJacobian => waypoint(k),
      );
    },
  );
  return (
    x: readonly (readonly number[])[][],
    at: HumanArmTrajectoryModel.IEvaluation,
  ): IHumanArmTrajectoryJacobiansJacobian[][] =>
    waypoints.map(
      (
        arm: readonly WaypointJacobian[],
      ): IHumanArmTrajectoryJacobiansJacobian[] =>
        arm.map(
          (read: WaypointJacobian): IHumanArmTrajectoryJacobiansJacobian =>
            read(x, at),
        ),
    );
}

/*
 * The Jacobians of one arm at one waypoint.
 */
type WaypointJacobian = ReturnType<
  ReturnType<typeof prepareHumanArmWaypointJacobian>
>;

/*
 * The hair the hand is turned by, coordinate units, in the rotation-vector
 * central difference.
 */
export const HUMAN_ARM_TRAJECTORY_JACOBIANS_HAIR: number = 1e-4;

/*
 * The Jacobians of one arm at one waypoint, the entry `of` makes there: every
 * probe's, the contact's and the hand rotation's columns at an inner
 * waypoint, empty arrays and no move at an outer one.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Returns: The preparation, at the waypoint, of the reader of its Jacobians, at
 * each arm's coordinates at each waypoint and the iterate's evaluation.
 */
export function prepareHumanArmWaypointJacobian(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
): (
  k: number,
) => (
  x: readonly (readonly number[])[][],
  at: HumanArmTrajectoryModel.IEvaluation,
) => IHumanArmTrajectoryJacobiansJacobian {
  const inner: ReturnType<typeof HumanArmTrajectoryModel.prepareInner> =
    HumanArmTrajectoryModel.prepareInner(c);
  const columnsIn: ReturnType<typeof HumanArmJacobian.prepareColumns> =
    HumanArmJacobian.prepareColumns(c.setups[a]!, c.free[a]!);
  return (k: number) => waypointJacobian(c, a, k, inner(k), columnsIn);
}

/*
 * One waypoint's Jacobians, on its arm's columns.
 */
function waypointJacobian(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  inner: boolean,
  columnsIn: ReturnType<typeof HumanArmJacobian.prepareColumns>,
): (
  x: readonly (readonly number[])[][],
  at: HumanArmTrajectoryModel.IEvaluation,
) => IHumanArmTrajectoryJacobiansJacobian {
  if (!inner)
    return (): IHumanArmTrajectoryJacobiansJacobian => ({
      probe: (): IAutoMovieVector3[] => [],
      pad: [],
      hand: [],
      move: 0,
      segments: [],
    });
  const free: readonly number[] = c.free[a]!;
  const columns: number = free.length;
  const site: HumanArmTrajectoryModel.ISite | undefined = c.sites[a]![k];
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const columnsAt: ReturnType<
    ReturnType<typeof HumanArmJacobian.prepareColumns>
  > = columnsIn(frame);
  // The segment each probe rides, by its index.
  const riding: readonly HumanArmTrajectoryModel.Segment[] = Array.from(
    { length: HUMAN_ARM_SURFACE_PROBE + frame.surface.length },
    (_: unknown, i: number): HumanArmTrajectoryModel.Segment =>
      HumanArmShapes.segment(frame, i),
  );
  // What the site is read by: its contact's point on the arm placed, and, for
  // a site that asks a rotation, the site as the arms placed put it and the
  // rotation the hand is held at.
  const pad: ReturnType<typeof HumanArmTrajectoryPairs.preparePad> | undefined =
    site === undefined
      ? undefined
      : HumanArmTrajectoryPairs.preparePad(site.contact);
  const asked:
    | {
        locate: ReturnType<
          ReturnType<typeof HumanArmTrajectoryPairs.prepareLocated>
        >;
        held: ReturnType<typeof HumanArmTrajectoryPairs.prepareHeld>;
      }
    | undefined =
    site === undefined || site.rotation === undefined
      ? undefined
      : {
          locate: HumanArmTrajectoryPairs.prepareLocated(c, a)(k, site),
          held: HumanArmTrajectoryPairs.prepareHeld(site),
        };
  return (
    x: readonly (readonly number[])[][],
    at: HumanArmTrajectoryModel.IEvaluation,
  ): IHumanArmTrajectoryJacobiansJacobian => {
    const here: IAutoMovieMotionHumanArmGeometry.IPlaced = at.placed[a]![k]!;

    // Each probe's columns as numbers, three a free coordinate, made into
    // vectors only for the probes a row reads (`probe`).
    const rows: Float64Array = new Float64Array(
      here.probes.length * columns * 3,
    );
    const contact: ReturnType<typeof preparePointMotion> | undefined =
      pad === undefined
        ? undefined
        : preparePointMotion(
            AutoMovieEngineVector3.subtract(pad(here), here.wrist),
          );
    // Turned with the hand about the site's free axis (`HumanArmTrajectoryPairs.prepareHeld`): the twist
    // leaves the least angle, so the angle's slope is the swing's alone.
    const target: IAutoMovieQuaternion | undefined =
      asked === undefined
        ? undefined
        : asked.held(
            asked.locate(
              (arm: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
                at.placed[arm]![k]!,
            ),
            here.hand,
          );
    // The hand's rotation residual is taken about the site's rotation
    // where it stands at this evaluation (`HumanArmTrajectoryPairs.located`:
    // a site riding the other arm turns with it), so its slope is taken
    // about the same reference.
    const turned: ReturnType<typeof prepareHumanArmTurnedJacobian> | undefined =
      target === undefined
        ? undefined
        : prepareHumanArmTurnedJacobian(target, here.hand);
    const read: readonly IAutoMovieMotionHumanArmJacobian.IColumn[] =
      columnsAt(x[a]![k]!, here);
    const segments: IHumanArmTrajectoryJacobiansJacobian["segments"] = read.map(
      (
        column: IAutoMovieMotionHumanArmJacobian.IColumn,
      ): IHumanArmTrajectoryJacobiansJacobian["segments"][number] => ({
        upper: motion(column.upper),
        lower: motion(column.lower),
        hand: motion(column.hand),
      }),
    );
    let move: number = 0;
    const scratch: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (let i: number = 0; i < here.probes.length; ++i) {
      const segment: HumanArmTrajectoryModel.Segment = riding[i]!;
      const origin: IAutoMovieVector3 =
        segment === "upperArm"
          ? here.shoulder
          : segment === "lowerArm"
            ? here.elbow
            : here.wrist;
      const point: IAutoMovieVector3 = here.probes[i]![0];
      const dx: number = point.x - origin.x;
      const dy: number = point.y - origin.y;
      const dz: number = point.z - origin.z;
      let offset: number = 3 * i * columns;
      let sum: number = 0;
      for (const column of segments) {
        const twist: IHumanArmTrajectoryJacobiansMotion =
          segment === "upperArm"
            ? column.upper
            : segment === "lowerArm"
              ? column.lower
              : column.hand;
        const o: IAutoMovieVector3 = twist.omega;
        scratch.x = twist.origin.x + (o.y * dz - o.z * dy) * 1000;
        scratch.y = twist.origin.y + (o.z * dx - o.x * dz) * 1000;
        scratch.z = twist.origin.z + (o.x * dy - o.y * dx) * 1000;
        rows[offset++] = scratch.x;
        rows[offset++] = scratch.y;
        rows[offset++] = scratch.z;
        sum += AutoMovieEngineVector3.length(scratch);
      }
      move = Math.max(move, sum);
    }
    return {
      probe: (probe: number): IAutoMovieVector3[] => {
        const start: number = 3 * columns * probe;
        const out: IAutoMovieVector3[] = [];
        if (start >= 0 && start < rows.length)
          for (let f: number = 0; f < columns; ++f)
            out.push({
              x: rows[start + 3 * f]!,
              y: rows[start + 3 * f + 1]!,
              z: rows[start + 3 * f + 2]!,
            });
        return out;
      },
      pad:
        contact === undefined
          ? []
          : segments.map(
              (
                column: IHumanArmTrajectoryJacobiansJacobian["segments"][number],
              ): IAutoMovieVector3 => contact(column.hand),
            ),
      hand:
        turned === undefined
          ? []
          : read.map(
              (
                column: IAutoMovieMotionHumanArmJacobian.IColumn,
              ): IAutoMovieVector3 => turned(column.hand.angular),
            ),
      move,
      segments,
    };
  };
}

/*
 * The motion of a point riding one of an arm's segments, per coordinate: the
 * segment's origin's motion plus its turn about it.
 * Parameter placed: The arm placed at the waypoint.
 * Parameter jac: Its Jacobians there.
 * Returns: The reader of its motion, millimetres per coordinate unit, a column
 * per free coordinate, at the segment the point rides and the point, world
 * metres.
 */
export function prepareHumanArmCarriedJacobian(
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  jac: IHumanArmTrajectoryJacobiansJacobian,
): (owner: HumanArmSegment, p: IAutoMovieVector3) => IAutoMovieVector3[] {
  return (owner: HumanArmSegment, p: IAutoMovieVector3): IAutoMovieVector3[] => {
    const origin: IAutoMovieVector3 =
      owner === "upper"
        ? placed.shoulder
        : owner === "lower"
          ? placed.elbow
          : placed.wrist;
    const moved: ReturnType<typeof preparePointMotion> = preparePointMotion(
      AutoMovieEngineVector3.subtract(p, origin),
    );
    return jac.segments.map(
      (
        column: IHumanArmTrajectoryJacobiansJacobian["segments"][number],
      ): IAutoMovieVector3 =>
        moved(
          owner === "upper"
            ? column.upper
            : owner === "lower"
              ? column.lower
              : column.hand,
        ),
    );
  };
}

/*
 * The derivative of the hand's rotation vector off its site along the hand's
 * world turn per coordinate unit, degrees: the vector read with the hand
 * turned a hair either way about that turn, so the logarithm's own curvature
 * at a residual off the site is kept.
 * Parameter site: The site's rotation.
 * Parameter hand: The hand's rotation.
 * Returns: The reader, at the hand's turn per coordinate unit, radians, of the
 * degrees per coordinate unit.
 */
export function prepareHumanArmTurnedJacobian(
  site: IAutoMovieQuaternion,
  hand: IAutoMovieQuaternion,
): (omega: IAutoMovieVector3) => IAutoMovieVector3 {
  return (omega: IAutoMovieVector3): IAutoMovieVector3 => {
    const size: number = AutoMovieEngineVector3.length(omega);
    if (size === 0) return { x: 0, y: 0, z: 0 };
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      omega,
      1 / size,
    );
    const turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    function read(sign: number): IAutoMovieVector3 {
      return HumanArmTrajectoryPairs.rotationVector(
        site,
        AutoMovieEngineQuaternion.multiply(
          turn((sign * HUMAN_ARM_TRAJECTORY_JACOBIANS_HAIR * size * 180) / Math.PI),
          hand,
        ),
      );
    }
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(read(1), read(-1)),
      1 / (2 * HUMAN_ARM_TRAJECTORY_JACOBIANS_HAIR),
    );
  };
}

/*
 * A point's motion in millimetres at its offset from its segment's origin. Each
 * component keeps the origin + cross-component * 1000 grouping; only the fresh
 * cross product is written before return.
 */
function preparePointMotion(
  offset: IAutoMovieVector3,
): (motion: IHumanArmTrajectoryJacobiansMotion) => IAutoMovieVector3 {
  return (motion: IHumanArmTrajectoryJacobiansMotion): IAutoMovieVector3 => {
    const out: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      motion.omega,
      offset,
    );
    out.x = motion.origin.x + out.x * 1000;
    out.y = motion.origin.y + out.y * 1000;
    out.z = motion.origin.z + out.z * 1000;
    return out;
  };
}

/*
 * A current segment twist in the convex subproblem's millimetres, borrowing
 * only its angular vector.
 */
function motion(twist: IAutoMovieMotionHumanJacobian.ITwist): IHumanArmTrajectoryJacobiansMotion {
  return {
    origin: AutoMovieEngineVector3.scale(twist.linear, 1000),
    omega: twist.angular,
  };
}

