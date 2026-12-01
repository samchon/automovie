import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "./HUMAN_ARM_SURFACE_PROBE";
import { placeHumanArm } from "./placeHumanArm";
import { prepareHumanArmHermite } from "./prepareHumanArmHermite";
import { HumanArmShapeBox } from "./HumanArmShapeBox";
import { HumanArmShapes } from "./HumanArmShapes";
import { HumanArmTrajectoryHalfStep } from "./HumanArmTrajectoryHalfStep";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import type { HumanArmTrajectorySweep } from "./HumanArmTrajectorySweep";
import { HUMAN_ARM_TRAJECTORY_CHECK } from "./HUMAN_ARM_TRAJECTORY_CHECK";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "./HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";

/*
 * Find an interior hand-material violation on a free transport beside the
 * body's authored support. Both endpoints must admit the same material pair. A
 * chord in the moving obstacle frame selects a possible encounter second. The
 * reconstructed clinical curve and the body's actual posed digit at that second
 * must also violate the material allowance before the pair gets a row.
 * Parameter c: The original trajectory's setup, samples and authored body reader.
 * Parameter a: The moving arm in the canonical problem.
 * Parameter k: The first waypoint of the free interval.
 * Parameter n: Its last waypoint, the next one read.
 * Parameter from: The arm placed at that waypoint.
 * Parameter to: The arm placed at its last waypoint.
 * Parameter contacts: The existing corner-pair readings for this arm.
 * Parameter coordinates: The clinical waypoints used by playback's quintic.
 * Returns: Confirmed encounters with their relative-chord correction rows.
 */
export function HumanArmTrajectoryMaterialSweep(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  n: number,
  from: IAutoMovieMotionHumanArmGeometry.IPlaced,
  to: IAutoMovieMotionHumanArmGeometry.IPlaced,
  contacts: HumanArmTrajectoryModel.IEvaluation["pairs"][number],
  coordinates: readonly (readonly number[])[],
): HumanArmTrajectorySweep.ISwept[] {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const material: HumanArmTrajectoryModel.IMaterial | undefined = c.material;
  const support: number = material?.parts[a] ?? -1;
  if (
    material === undefined ||
    support < 0 ||
    c.sites[a]![k] !== undefined ||
    c.sites[a]![n] !== undefined
  )
    return [];
  // The pair of a part and a shape at a waypoint.
  function found(
    j: number,
    of: HumanArmTrajectoryPairs.IPair,
  ): HumanArmTrajectoryPairs.IPair | undefined {
    return contacts[j]?.deepest.find(
      (pair: HumanArmTrajectoryPairs.IPair): boolean =>
        pair.shape === of.shape &&
        frame.segments[pair.probe - HUMAN_ARM_SURFACE_PROBE] ===
          frame.segments[of.probe - HUMAN_ARM_SURFACE_PROBE],
    );
  }
  const active: HumanArmTrajectoryPairs.IPair[] = [];
  for (const j of [k, n])
    for (const pair of contacts[j]?.deepest ?? []) {
      if (
        frame.shapes[pair.shape]!.part !== support ||
        pair.short < -HUMAN_ARM_TRAJECTORY_CHECK ||
        frame.owners[pair.probe - HUMAN_ARM_SURFACE_PROBE] !== "hand"
      )
        continue;
      if (
        frame.resting.includes(frame.shapes[pair.shape]!.part) &&
        c.frames[a]![n]!.resting.includes(frame.shapes[pair.shape]!.part)
      )
        continue;
      // A pair of both waypoints is read by its probe at the last.
      const before: number = active.findIndex(
        (other: HumanArmTrajectoryPairs.IPair): boolean =>
          found(j, other) === pair,
      );
      if (before < 0) active.push(pair);
      else active[before] = pair;
    }
  if (active.length === 0) return [];
  const encounters: IEncounter[] = [];
  for (const pair of active) {
    const part: number = frame.segments[pair.probe - HUMAN_ARM_SURFACE_PROBE]!;
    const shape = frame.shapes[pair.shape]!;
    const first: number = found(k, pair)?.short ?? Infinity;
    const last: number = found(n, pair)?.short ?? Infinity;
    if (
      first > HUMAN_ARM_TRAJECTORY_SKIN + HUMAN_ARM_TRAJECTORY_TOLERANCE ||
      last > HUMAN_ARM_TRAJECTORY_SKIN + HUMAN_ARM_TRAJECTORY_TOLERANCE
    )
      continue;
    let worst: number = HUMAN_ARM_TRAJECTORY_TOLERANCE;
    let witness: Omit<HumanArmTrajectorySweep.ISwept, "near"> | undefined;
    const gap: ReturnType<typeof HumanArmShapes.prepareGap> =
      HumanArmShapes.prepareGap(frame, pair.shape);
    // HumanArmFrame appends all material corners of each collider together.
    let start: number = pair.probe - HUMAN_ARM_SURFACE_PROBE;
    while (start > 0 && frame.segments[start - 1] === part) --start;
    for (let index: number = start; frame.segments[index] === part; ++index) {
      const probe: number = HUMAN_ARM_SURFACE_PROBE + index;
      const [point, radius] = from.probes[probe]!;
      const moved: ReturnType<typeof HumanArmTrajectoryHalfStep.carry> =
        HumanArmTrajectoryHalfStep.carry(
          c,
          a,
          k,
          n,
          pair.shape,
          to.probes[probe]![0],
        );
      const travel: number = AutoMovieEngineVector3.distance(
        point,
        moved.point,
      );
      if (
        travel === 0 ||
        Math.min(first, last) + 1000 * travel <=
          HUMAN_ARM_TRAJECTORY_SKIN + worst
      )
        continue;
      const lower: number =
        Math.min(
          c.allowed(a, k, probe, pair.shape),
          c.allowed(a, n, probe, pair.shape),
        ) -
        HUMAN_ARM_TRAJECTORY_SKIN / 1000;
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
        point,
        moved.point,
        0.5,
      );
      const margin: number = lower + radius + travel / 2 - worst / 1000;
      if (
        AutoMovieEngineVector3.distance(centre, shape.centre) - shape.radius >
          margin ||
        HumanArmShapeBox(shape, centre) > margin
      )
        continue;
      const clear: number = gap(point, moved.point) - radius;
      const short: number = 1000 * (lower - clear);
      if (short > worst) {
        worst = short;
        witness = {
          probe,
          shape: pair.shape,
          from: k,
          start: point,
          first: { x: 0, y: 0, z: 0, w: 1 },
          other: n,
          to: moved.point,
          turn: moved.turn,
          clear,
          lower,
        };
      }
    }
    if (witness === undefined) continue;
    const [startPoint, radius] = from.probes[witness.probe]!;
    const endPoint: IAutoMovieVector3 = witness.to;
    const nearest = AutoMovieEnginePhysics.physicalShapeNearest(
      shape.pose,
      shape.shape,
      startPoint,
      endPoint,
    );
    const travel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      endPoint,
      startPoint,
    );
    const u: number =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(nearest.at, startPoint),
        travel,
      ) / AutoMovieEngineVector3.dot(travel, travel);
    if (u <= 0 || u >= 1) continue;
    const seconds: number = c.times[k]! + u * (c.times[n]! - c.times[k]!);
    encounters.push({
      sweep: { ...witness, near: nearest },
      seconds,
      radius,
      shape,
    });
  }
  if (encounters.length === 0) return [];
  const curve: ReturnType<typeof prepareHumanArmHermite> =
    prepareHumanArmHermite(c.times, coordinates);
  const result: HumanArmTrajectorySweep.ISwept[] = [];
  for (const { sweep, seconds, radius, shape } of encounters) {
    const actual: IAutoMovieMotionHumanArmGeometry.IFrame = material.frame(
      a,
      seconds,
    );
    const obstacle: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
      actual.shapes[sweep.shape];
    if (obstacle?.part !== shape.part || obstacle.bone !== shape.bone) continue;
    const arm: IAutoMovieMotionHumanArmGeometry.IPlaced = placeHumanArm(
      c.setups[a]!,
      actual,
      curve(seconds).coordinates,
    );
    const point: IAutoMovieVector3 = arm.probes[sweep.probe]![0];
    const clear: number =
      HumanArmShapes.gap(actual, sweep.shape, point, point) - radius;
    if (1000 * (sweep.lower - clear) > HUMAN_ARM_TRAJECTORY_TOLERANCE)
      result.push(sweep);
  }
  return result;
}

/*
 * A relative chord that needs its actual material pose inspected.
 */
interface IEncounter {
  /*
   * The chord's clearance witness and nearest point.
   */
  sweep: HumanArmTrajectorySweep.ISwept;
  /*
   * The instant selected by the chord, seconds.
   */
  seconds: number;
  /*
   * The probe's radius, metres.
   */
  radius: number;
  /*
   * The material collider's identity at the first frame.
   */
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
}
