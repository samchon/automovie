import {
  AutoMovieEngineMotionLead,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionLead,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineMotionLead.prepare` keeps a led root a distance of path
 * behind its holder, on the holder's own path, facing along it.
 *
 * Scenarios:
 *
 * 1. A holder walking +X at 1 m/s from film 0 to 10, a 2 m station: at 5 s the
 *    root is at x = 3 facing +X; before the holder has walked 2 m it waits at
 *    the start facing the first direction walked; after the window it holds the
 *    last station.
 * 2. A holder on a circle of radius 5 at 0.2 rad/s: the root lies on the circle 2
 *    m of arc behind (within the chord rule's step error), facing the circle's
 *    tangent there.
 * 3. A zero station rides the holder exactly (rigid handles).
 * 4. Reads are pure: a shuffled, repeated order gives the same roots.
 * 5. The outgoing segment owns a turn after a pause at the same arc length.
 */
export function test_engine_motion_lead(): void {
  // 1. Straight.
  const straight: IAutoMovieMotionLead.IStationed =
    AutoMovieEngineMotionLead.prepare({
      path: (s: number): IAutoMovieVector3 => ({ x: s, y: 0, z: 0 }),
      distance: 2,
      from: 0,
      to: 10,
    });
  const facingX: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90);
  const at5: IAutoMovieRigidTransform = straight.root(5);
  const at1: IAutoMovieRigidTransform = straight.root(1);
  const after: IAutoMovieRigidTransform = straight.root(12);
  TestValidator.predicate(
    "straight station, waiting start and held end",
    vclose(at5.position, { x: 3, y: 0, z: 0 }, 1e-9) &&
      qclose(at5.rotation, facingX, 1e-9) &&
      vclose(at1.position, { x: 0, y: 0, z: 0 }) &&
      qclose(at1.rotation, facingX, 1e-9) &&
      vclose(after.position, { x: 8, y: 0, z: 0 }, 1e-9),
  );

  // 2. Circle.
  const radius: number = 5;
  const rate: number = 0.2;
  const circle: IAutoMovieMotionLead.IStationed =
    AutoMovieEngineMotionLead.prepare({
      path: (s: number): IAutoMovieVector3 => ({
        x: radius * Math.sin(rate * s),
        y: 0,
        z: radius * Math.cos(rate * s),
      }),
      distance: 2,
      from: 0,
      to: 20,
    });
  const behind: number = rate * 10 - 2 / radius;
  const onCircle: IAutoMovieRigidTransform = circle.root(10);
  TestValidator.predicate(
    "circle station 2 m of arc behind, facing the tangent",
    vclose(
      onCircle.position,
      { x: radius * Math.sin(behind), y: 0, z: radius * Math.cos(behind) },
      1e-4,
    ) &&
      qclose(
        onCircle.rotation,
        AutoMovieEngineQuaternion.fromAxisAngle(
          { x: 0, y: 1, z: 0 },
          ((behind + Math.PI / 2) * 180) / Math.PI,
        ),
        1e-4,
      ),
  );

  // 3. Rigid handles.
  const rigid: IAutoMovieMotionLead.IStationed =
    AutoMovieEngineMotionLead.prepare({
      path: (s: number): IAutoMovieVector3 => ({ x: 0.5 * s, y: 1, z: -s }),
      distance: 0,
      from: 0,
      to: 4,
    });
  TestValidator.predicate(
    "a zero station rides the holder",
    vclose(rigid.root(2.5).position, { x: 1.25, y: 1, z: -2.5 }, 1e-9),
  );

  // 4. Purity.
  const seconds: number[] = [3, 7, 1, 7, 9.5, 3];
  const first: IAutoMovieRigidTransform[] = seconds.map(
    (s: number): IAutoMovieRigidTransform => circle.root(s),
  );
  TestValidator.predicate(
    "reads are pure",
    seconds.every((s: number, i: number): boolean =>
      vclose(circle.root(s).position, first[i]!.position, 0),
    ),
  );

  const tick: number =
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
  let plannedReads: number = 0;
  const corner: IAutoMovieMotionLead.IStationed =
    AutoMovieEngineMotionLead.prepare({
      path: (time: number): IAutoMovieVector3 => {
        ++plannedReads;
        const step: number = time / tick;
        return {
          x: Math.min(1, step / 2),
          y: 0,
          z: Math.max(0, (step - 4) / 2),
        };
      },
      distance: 1,
      from: 0,
      to: 8 * tick,
    });
  const facingZ: IAutoMovieRigidTransform["rotation"] = {
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  };
  for (const [step, position, rotation] of [
    [6, { x: 1, y: 0, z: 0 }, facingZ],
    [0, { x: 0, y: 0, z: 0 }, facingX],
    [7, { x: 1, y: 0, z: 0.5 }, facingZ],
    [5, { x: 0.5, y: 0, z: 0 }, facingX],
    [6, { x: 1, y: 0, z: 0 }, facingZ],
  ] as const) {
    const read: IAutoMovieRigidTransform = corner.root(step * tick);
    TestValidator.predicate(
      `the paused corner's station and orientation at tick ${step}`,
      vclose(read.position, position, 1e-12) &&
        qclose(read.rotation, rotation, 1e-12),
    );
  }
  TestValidator.equals(
    "the holder is read at the nine plan knots",
    plannedReads,
    9,
  );
}
