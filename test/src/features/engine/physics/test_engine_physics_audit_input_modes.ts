import {
  AutoMovieEngineMotionAudit,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMeasurePhysicalMotionConstraint,
  IAutoMovieMotionAudit,
  IAutoMovieMotionAuditGeometryBody,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { PhysicalFixtures } from "../../internal/PhysicalFixtures";
import { nclose } from "../../internal/nclose";

/**
 * Verify which geometry and displayed witnesses a motion audit reads.
 *
 * Scenarios:
 *
 * 1. Physical profile and geometry-only selections reuse their own description.
 * 2. A fixed local point, a ray extension and a blend use different positions, and
 *    an untagged blend reads as the tagged one.
 */
export function test_engine_physics_audit_input_modes(): void {
  const profile: ReturnType<typeof PhysicalFixtures.sphere> =
    PhysicalFixtures.sphere();
  const policy: IAutoMovieMotionAudit.IPolicy = {
    id: "actor",
    speeds: {},
    supports: [],
    floorTolerance: 0,
    overlapTolerance: 0,
    jointTolerance: 0,
  };
  const geometry: IAutoMovieMotionAuditGeometryBody["geometry"] = {
    segments: profile.segments,
    joints: profile.joints,
    materials: profile.materials,
  };
  TestValidator.predicate(
    "body mode selects its declared source",
    AutoMovieEngineMotionAudit.geometry({
      ...policy,
      type: "profile",
      profile,
    }) === profile &&
      AutoMovieEngineMotionAudit.geometry({
        ...policy,
        type: "geometry",
        geometry,
      }) === geometry,
  );
  const states: Readonly<Record<string, IAutoMoviePhysicalSegmentState>> = {
    a: state(1),
    b: state(3),
  };
  const expectations: readonly [
    IAutoMovieMeasurePhysicalMotionConstraint.IAnchor,
    number,
  ][] = [
    [{ type: "local", bone: "a", localPoint: xyz(0.5) }, 1.5],
    [{ type: "ray", bone: "a", ray: { from: "b", distance: 0.5 } }, 0.5],
    [{ type: "blend", bone: "a", blend: { other: "b", weight: 0.25 } }, 1.5],
    [{ bone: "a", blend: { other: "b", weight: 0.25 } }, 1.5],
  ];
  for (const [anchor, expected] of expectations)
    TestValidator.predicate(
      "anchor selects its own world point",
      nclose(distance(anchor), expected, 1e-10),
    );

  function distance(
    point: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor,
  ): number {
    return AutoMovieEnginePhysics.measurePhysicalMotionConstraint(
      {
        kind: "goal",
        label: "origin",
        start: 0,
        end: 1,
        point,
        target: (): IAutoMovieVector3 => xyz(0),
      },
      states,
      0,
    );
  }
}

function xyz(x: number): IAutoMovieVector3 {
  return { x, y: 0, z: 0 };
}

function state(x: number): IAutoMoviePhysicalSegmentState {
  return {
    position: xyz(x),
    rotation: AutoMovieEngineQuaternion.identity(),
    velocity: xyz(0),
    angularVelocity: xyz(0),
  };
}
