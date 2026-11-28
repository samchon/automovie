import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieLinearizePhysicalTargetRows,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMoviePhysicalProfile as P,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { PhysicalPointFixtures } from "../../internal/PhysicalPointFixtures";
import { PhysicalTolerance } from "../../internal/PhysicalTolerance";
import { nclose } from "../../internal/predicates";

/** The fit's residual tolerance, metres, and the residual it is held to. */
const SOLVE: number = 1e-8;

/**
 * How far the fitted turn may miss its closed form, radians: the residual on a
 * unit link moves the turn by at most the residual, here ten times over.
 */
const TURN: number = 10 * SOLVE;

/** Borrowed candidate placements for direct primitive arithmetic. */
type Poses = Readonly<Record<string, IAutoMovieRigidTransform>>;

/**
 * Dirty articulation preserves published candidates and the dependencies of
 * every residual.
 *
 * Scenarios:
 *
 * 1. Native-coordinate updates achieve an independently predicted angle without
 *    mutating caller or prior candidate poses, and preserve every joint
 *    anchor.
 * 2. A common rotation preserves self distance while changing world-axis and
 *    fixed-world-start rows; omitted, partial and unrelated movement
 *    declarations retain their actual semantics.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains preserved published candidates, fixed anchors and which residuals depend on shared, partial or omitted native motion.
 * @evidence contracts/development/testing.md#behavioral-verification Fits an articulated unit link while capturing trial poses, and probes distance, world-axis and fixed-origin rows after common and partial movement.
 * @evidence contracts/development/testing.md#independent-expectations The unit link needs a 30-degree turn to reach the endpoint. A common rigid turn preserves its self distance but may change world-dependent residuals.
 */
export function test_engine_physics_linearize_physical_target_rows(): void {
  const profile: P = PhysicalPointFixtures.profile();
  const targets: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
    profile.segments.map(
      (
        segment: IAutoMoviePhysicalSegment,
      ): [string, IAutoMovieRigidTransform] => [
        segment.bone,
        structuredClone(segment.neutral),
      ],
    ),
  );
  const original: string = JSON.stringify(targets);
  const published: { poses: Poses; before: string }[] = [];
  const result: ReturnType<
    typeof AutoMovieEnginePhysics.solvePhysicalArticulationTargets
  > = AutoMovieEnginePhysics.solvePhysicalArticulationTargets({
    profile,
    targets,
    bones: ["carrier"],
    iterations: 24,
    tolerance: SOLVE,
    measure: (poses: Poses): number[] => {
      published.push({ poses, before: JSON.stringify(poses) });
      return [poses.source!.position.y - 1.5];
    },
  });
  TestValidator.predicate(
    "endpoint reaches its original goal",
    nclose(result.residual, 0, SOLVE),
  );
  TestValidator.predicate(
    "independent unit link requires exactly a thirty-degree turn",
    nclose(
      Math.atan2(
        result.targets.source!.position.y - 1,
        result.targets.source!.position.x,
      ),
      Math.PI / 6,
      TURN,
    ),
  );
  assert.equal(JSON.stringify(targets), original);
  for (const observation of published)
    assert.equal(
      JSON.stringify(observation.poses),
      observation.before,
      "later probes and rejected backtracks cannot mutate earlier published poses",
    );
  for (const joint of profile.joints) {
    const first: IAutoMovieRigidTransform["position"] =
      AutoMovieEngineVector3.add(
        result.targets[joint.parent]!.position,
        AutoMovieEngineQuaternion.rotateVector(
          result.targets[joint.parent]!.rotation,
          joint.parentFrame.position,
        ),
      );
    const second: IAutoMovieRigidTransform["position"] =
      AutoMovieEngineVector3.add(
        result.targets[joint.child]!.position,
        AutoMovieEngineQuaternion.rotateVector(
          result.targets[joint.child]!.rotation,
          joint.childFrame.position,
        ),
      );
    TestValidator.predicate(
      "fixed joint anchor " + joint.id,
      nclose(
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(first, second),
        ),
        0,
        PhysicalTolerance.ROUNDING,
      ),
    );
  }

  const accepted: Record<string, IAutoMovieRigidTransform> = {
    a: targets.source!,
    b: targets.reference!,
  };
  const angle: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, 90);
  const probe: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
    Object.entries(accepted).map(
      ([bone, pose]: [string, IAutoMovieRigidTransform]): [
        string,
        IAutoMovieRigidTransform,
      ] => [
        bone,
        {
          position: AutoMovieEngineQuaternion.rotateVector(
            angle,
            pose.position,
          ),
          rotation: AutoMovieEngineQuaternion.multiply(angle, pose.rotation),
        },
      ],
    ),
  );
  const start: IAutoMovieRigidTransform["position"] = {
    ...accepted.a!.position,
  };
  function distance(poses: Poses): number[] {
    return [
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(poses.a!.position, poses.b!.position),
      ),
    ];
  }
  function world(poses: Poses): number[] {
    return [poses.a!.position.y - poses.b!.position.y];
  }
  function weighted(poses: Poses): number[] {
    return [poses.a!.position.x - (start.x + poses.b!.position.x) / 2];
  }
  const rows: IAutoMovieLinearizePhysicalTargetRows.IRows[] = [
    distance,
    world,
    weighted,
  ].map(
    (
      measure: (poses: Poses) => number[],
      index: number,
    ): IAutoMovieLinearizePhysicalTargetRows.IRows => ({
      bones: new Set(["a", "b"]),
      rigidInvariant: index === 0,
      measure,
      linearize: (): typeof measure => measure,
    }),
  );
  const model: ReturnType<
    typeof AutoMovieEnginePhysics.linearizePhysicalTargetRows
  > = AutoMovieEnginePhysics.linearizePhysicalTargetRows(rows, accepted);
  compare(
    "common rigid motion only freezes intrinsic distance",
    model(probe, new Set(["a", "b"])),
    [distance(accepted)[0], world(probe)[0], weighted(probe)[0]],
  );
  compare(
    "unrelated movement keeps all baseline rows",
    model(probe, new Set(["unrelated"])),
    [distance(accepted)[0], world(accepted)[0], weighted(accepted)[0]],
  );
  compare("omission evaluates the complete actual probe", model(probe), [
    distance(probe)[0],
    world(probe)[0],
    weighted(probe)[0],
  ]);
  const partial: Poses = { ...accepted, a: probe.a! };
  compare(
    "a single moved endpoint updates the relative rows",
    model(partial, new Set(["a"])),
    [distance(partial)[0], world(partial)[0], weighted(partial)[0]],
  );

  /** Each scalar row retains its independently evaluated world meaning. */
  function compare(
    label: string,
    actual: readonly number[],
    expected: readonly (number | undefined)[],
  ): void {
    TestValidator.predicate(
      label,
      actual.length === expected.length &&
        actual.every((value: number, index: number): boolean =>
          nclose(value, expected[index]!, PhysicalTolerance.ROUNDING),
        ),
    );
  }
}
