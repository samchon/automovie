import { nclose } from "@automovie/config";
import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";

import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { createRecoveryConflictingSceneFixture } from "../test/recovery/createRecoveryConflictingSceneFixture";
import { arrangeRecoverySceneFixture } from "../test/recovery/arrangeRecoverySceneFixture";
import { createRecoverySceneNumericalFixture } from "../test/recovery/createRecoverySceneNumericalFixture";
import { admitRecoveryCameraScene } from "./admitRecoveryCameraScene";
import { createRecoveryCameraScene } from "./createRecoveryCameraScene";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("createRecoveryCameraScene", (): void => {
  test("cancellation during the first component retains the seed without committing its cameras", (): void => {
    const fixture: ReturnType<typeof createRecoverySceneNumericalFixture> =
      createRecoverySceneNumericalFixture();
    const stopped: ReturnType<typeof recoveryCancellation> =
      recoveryCancellation("scene-seed-component");
    const result: ReturnType<typeof createRecoveryCameraScene> =
      createRecoveryCameraScene(
        fixture.input,
        fixture.features,
        requireRecoveryValue(admitRecoveryCameraScene(fixture.input)),
        fixture.pairs,
        fixture.comparisons,
        (phase: string): typeof stopped | undefined =>
          phase === "scene-seed-component" ? stopped : undefined,
      );
    assert.ok(!result.success);
    assert.equal(result.errors[0], stopped.errors[0]);
    assert.ok(result.value?.seed.success);
    assert.equal(result.value.descriptorComparisons, fixture.comparisons);
    assert.deepEqual(result.value.registeredViews, []);
    assert.deepEqual(result.value.landmarks, []);
    assert.deepEqual(result.value.refusalReasons, []);
    assert.equal(result.value.work.cameraAttempts, 0);
  });

  type Fixture = ReturnType<typeof arrangeRecoverySceneFixture>;
  function build(fixture: Fixture): IAutoMovieRecoveryCameraSceneEstimate {
    return requireRecoveryValue(createRecoveryCameraScene(
      fixture.input,
      fixture.features,
      requireRecoveryValue(admitRecoveryCameraScene(fixture.input)),
      fixture.pairs,
      fixture.comparisons,
      (): undefined => undefined,
    ));
  }
  /** Compare the cameras with the prescribed ones in the frame of the seed. */
  function assertCameras(result: IAutoMovieRecoveryCameraSceneEstimate, fixture: Fixture, label: string): void {
    const origin: IAutoMovieRecoveryMapPose = fixture.poses[result.seedViews[0]]!;
    const back: number[] = AutoMovieGeometryMatrix3.transpose(origin.rotation);
    function turn(pose: IAutoMovieRecoveryMapPose): { rotation: number[]; translation: number[] } {
      const rotation: number[] = AutoMovieGeometryMatrix3.multiply(pose.rotation, back);
      const moved: number[] = AutoMovieGeometryMatrix3.apply(rotation, origin.translation);
      return { rotation, translation: moved.map((value: number, at: number): number => pose.translation[at]! - value) };
    }
    const unit: number = Math.hypot(...turn(fixture.poses[result.seedViews[1]]!).translation);
    for (const view of result.registeredViews) {
      const { rotation, translation } = turn(fixture.poses[view]!),
        pose: IAutoMovieRecoveryMapPose = result.poses[view]!;
      assert.ok(
        pose.rotation.every((value: number, at: number): boolean => nclose(value, rotation[at]!, 1e-5)) &&
          pose.translation.every((value: number, at: number): boolean => nclose(value, translation[at]! / unit, 1e-5)),
        `${label}: camera ${view}`,
      );
    }
  }

  test("builds two, three, four or five views alike", (): void => {
    for (const count of [2, 3, 4, 5]) {
      const fixture: Fixture = arrangeRecoverySceneFixture([0, 1, 2, 3, 4].slice(0, count).map((view: number) => [0, view] as const));
      const result: IAutoMovieRecoveryCameraSceneEstimate = build(fixture);
      assert.deepEqual(
        [result.stopReason, result.registeredViews.length, result.status, result.others],
        ["all-registered", count, count > 2 ? "accepted-sparse-component" : "seed-only", []],
      );
      assertCameras(result, fixture, `${count} views`);
    }
  });

  test("gives the same cameras for every order of the views", (): void => {
    const plain: IAutoMovieRecoveryCameraSceneEstimate = build(arrangeRecoverySceneFixture([[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]]));
    for (const order of [[4, 3, 2, 1, 0], [2, 0, 4, 1, 3], [1, 0, 2, 3, 4]]) {
      const fixture: Fixture = arrangeRecoverySceneFixture(order.map((view: number) => [0, view] as const));
      const result: IAutoMovieRecoveryCameraSceneEstimate = build(fixture);
      assert.deepEqual(result.poses, order.map((view: number) => plain.poses[view]), order.join());
      assert.deepEqual(result.seedViews.map((view: number): number => order[view]!), plain.seedViews);
      assert.deepEqual(result.sources.map(({ id }): string => id), fixture.input.views.map(({ id }): string => id));
      result.registration.forEach((row, at: number): void => assert.deepEqual([row.viewIndex, row.status], [at, "registered"]));
      for (const { observations, supportingViews } of result.landmarks) {
        for (const { viewIndex, featureIndex, pixel } of observations)
          assert.deepEqual(pixel, fixture.features[viewIndex]!.points[featureIndex]!.point);
        assert.ok(supportingViews.every((view: number): boolean => observations.some(({ viewIndex }): boolean => viewIndex === view)));
      }
    }
  });

  test("starts elsewhere when the first two pictures are from one place", (): void => {
    const fixture: Fixture = arrangeRecoverySceneFixture([[0, 0], [0, 0], [0, 1], [0, 2], [0, 3], [0, 4]]);
    const result: IAutoMovieRecoveryCameraSceneEstimate = build(fixture);
    assert.equal(result.registeredViews.length, 6);
    assert.notDeepEqual(result.seedViews.slice().sort(), [0, 1]);
    assertCameras(result, fixture, "one place twice");
  });

  test("builds one component for each group of views that share points", (): void => {
    const fixture: Fixture = arrangeRecoverySceneFixture([[1, 0], [0, 1], [0, 0], [1, 1], [0, 2], [1, 2], [0, 3]]);
    const result: IAutoMovieRecoveryCameraSceneEstimate = build(fixture);
    assert.deepEqual(result.registeredViews, [1, 2, 4, 6], "the larger group first");
    assert.equal(result.others.length, 1);
    const [other] = result.others;
    assert.deepEqual([other!.registeredViews, other!.unregisteredViews, other!.others], [[0, 3, 5], [1, 2, 4, 6], []]);
    assertCameras(result, fixture, "four views");
    assertCameras(other!, fixture, "three views");
  });

  test("registers cameras unlocked by newly registered landmarks", (): void => {
    const fixture = createRecoverySceneNumericalFixture();
    fixture.input.seedViews = [0, 1];
    const before: string = JSON.stringify({ features: fixture.features, pairs: fixture.pairs, poses: fixture.poses });
    const result = requireRecoveryValue(createRecoveryCameraScene(
      fixture.input,
      fixture.features,
      requireRecoveryValue(admitRecoveryCameraScene(fixture.input)),
      fixture.pairs,
      fixture.comparisons,
      (): undefined => undefined,
    ));
    assert.ok(
      result.status === "accepted-sparse-component" &&
        result.stopReason === "all-registered" &&
        result.registeredViews.length === 5 &&
        result.unregisteredViews.length === 0 &&
        result.landmarks.length === 72 &&
        result.revision === 3,
      "visibility chain completes one qualified component",
    );
    assert.ok(
      result.attempts.map((attempt) => attempt.viewIndex).join(",") === "2,3,4" &&
        result.attempts.every((attempt): boolean => attempt.outcome === "accepted" && attempt.candidates === 24),
      "registration follows only existing-map support",
    );
    assert.ok(
      result.poses.every(
        (pose, at: number): boolean =>
          pose !== null &&
          pose.rotation.every((value: number, axis: number): boolean => nclose(value, fixture.poses[at]!.rotation[axis]!, 1e-5)) &&
          pose.translation.every((value: number, axis: number): boolean => nclose(value, fixture.poses[at]!.translation[axis]!, 1e-5)),
      ),
      "all prescribed cameras share the seed gauge",
    );
    for (const landmark of result.landmarks) {
      const first = landmark.observations[0]!;
      const identity: number = fixture.identities[first.viewIndex]![first.featureIndex]!;
      assert.ok(
        landmark.point.every((value: number, axis: number): boolean => nclose(value, fixture.points[identity]![axis]!, 1e-4)) &&
          landmark.observations.every(
            (observation): boolean => fixture.identities[observation.viewIndex]![observation.featureIndex] === identity,
          ),
        "prescribed point with unchanged material-index seam",
      );
      assert.ok(
        landmark.supportingViews.every((view: number): boolean =>
          landmark.observations.some((observation): boolean => observation.viewIndex === view),
        ) && landmark.acuteParallaxRadians >= Math.PI / 180,
        "support comes from actual retained images",
      );
    }
    assert.ok(
      result.landmarks.some((landmark): boolean => landmark.observations.every((observation): boolean => observation.viewIndex >= 2)),
      "later new points do not require seed visibility",
    );
    assert.ok(
      result.joint?.observationCount === 216 &&
        result.work.cameraAttempts === 3 &&
        result.work.jointFits >= 4 &&
        result.work.triangulations >= 72 &&
        before === JSON.stringify({ features: fixture.features, pairs: fixture.pairs, poses: fixture.poses }),
      "population and unchanged input ownership remain explicit",
    );
  });

  test("withholds conflicting late-image tracks from the seed", (): void => {
    const fixture = createRecoveryConflictingSceneFixture();
    fixture.input.seedViews = [0, 1];
    const result = requireRecoveryValue(createRecoveryCameraScene(
      fixture.input,
      fixture.features,
      requireRecoveryValue(admitRecoveryCameraScene(fixture.input)),
      fixture.pairs,
      fixture.comparisons,
      (): undefined => undefined,
    ));
    assert.ok(
      result.seed.matches.length === 23 &&
        result.conflictingTracks === 1 &&
        result.status === "accepted-sparse-component" &&
        result.stopReason === "all-registered" &&
        result.landmarks.length === 70,
      "global identity policy precedes seed geometry",
    );
    assert.ok(
      result.landmarks.every((landmark): boolean =>
        landmark.observations.every((observation): boolean => {
          const identity: number = fixture.identities[observation.viewIndex]![observation.featureIndex]!;
          return identity !== 0 && identity !== 48;
        }),
      ),
      "neither merged identity leaks into accepted points",
    );
  });

  test("preserves scene checkpoints and defaults through explicit routing", (): void => {
    const fixture = createRecoverySceneNumericalFixture();
    fixture.input.seedViews = [0, 1];
    const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = requireRecoveryValue(admitRecoveryCameraScene(fixture.input));
    function request(): IAutoMovieRecoveryFeasibleJointOptions {
      return {
        directionBudget: { maxIterations: 10000, maxEntries: 25000, maxWork: 10000000000 },
        maxResidentLinearEntries: 250000,
        sqpAcceleration: true,
        adaptiveRegularization: true,
        laggedLagrangianMetric: true,
      };
    }
    const before: string = JSON.stringify({ features: fixture.features, pairs: fixture.pairs, poses: fixture.poses });
    const routed = requireRecoveryValue(createRecoveryCameraScene(
      fixture.input,
      fixture.features,
      charts,
      fixture.pairs,
      fixture.comparisons,
      (): undefined => undefined,
      request(),
    ));
    assert.ok(
      routed.status === "accepted-sparse-component" &&
        routed.seed.success &&
        routed.seed.refusalReasons.length === 0 &&
        routed.seed.consensus.inliers >= fixture.input.seedPolicy.minimumInliers &&
        routed.seed.pose.gauge === "first-camera-unit-baseline" &&
        routed.seed.pose.metricScale === "unknown" &&
        routed.stopReason === "no-qualified-growth" &&
        routed.registeredViews.join(",") === "0,1,2" &&
        routed.landmarks.length === 48 &&
        routed.joint?.converged === true &&
        routed.joint.curvature !== undefined &&
        routed.joint.regularization !== undefined &&
        routed.joint.feasible?.normalKktQualified === true &&
        routed.joint.feasible.lastDirection?.certified === true &&
        routed.attempts[0]!.outcome === "accepted" &&
        routed.attempts[0]!.joint?.curvature !== undefined &&
        routed.attempts[0]!.joint?.feasible?.normalKktQualified === true &&
        routed.attempts.some(
          (attempt): boolean => attempt.outcome === "joint-refused" && attempt.reasons.includes("camera-feasible-capacity: resident"),
        ) &&
        routed.budget.maxResidentLinearEntries === 250000,
      "explicit method uses both checkpoints without bypassing the original ceiling",
    );
    const boundedOptions: IAutoMovieRecoveryFeasibleJointOptions = { ...request(), maxResidentLinearEntries: 90000 };
    const boundedInput: typeof fixture.input = { ...fixture.input, budget: { ...fixture.input.budget } };
    let mutated: boolean = false;
    const bounded = requireRecoveryValue(createRecoveryCameraScene(
      boundedInput,
      fixture.features,
      charts,
      fixture.pairs,
      fixture.comparisons,
      (): undefined => {
        if (!mutated) {
          mutated = true;
          boundedOptions.directionBudget.maxEntries = 1;
          boundedOptions.maxResidentLinearEntries = 1;
          boundedOptions.laggedLagrangianMetric = false;
          boundedInput.budget.maxJointFits = 1;
          boundedInput.budget.maxResidentLinearEntries = 1;
          boundedInput.budget.maxLinearWork = 1;
        }
      },
      boundedOptions,
    ));
    assert.ok(
      bounded.status === "seed-only" &&
        bounded.registeredViews.join(",") === "0,1" &&
        bounded.landmarks.length === 24 &&
        bounded.poses.slice(2).every((pose): boolean => pose === null) &&
        bounded.joint?.converged === true &&
        bounded.joint.curvature !== undefined &&
        bounded.joint.regularization !== undefined &&
        bounded.joint.feasible?.normalKktQualified === true &&
        bounded.joint.feasible.lastDirection?.certified === true &&
        bounded.attempts.length === 1 &&
        bounded.attempts[0]!.outcome === "joint-refused" &&
        bounded.attempts[0]!.reasons.includes("camera-feasible-capacity: resident") &&
        bounded.attempts[0]!.errors?.some(
          (error): boolean => error.kind === "feasible-capacity" &&
            error.value.resource === "resident" &&
            error.value.required > error.value.limit,
        ) &&
        bounded.budget.maxJointFits === 32 &&
        bounded.budget.maxResidentLinearEntries === 250000 &&
        bounded.budget.maxLinearWork === 10000000000 &&
        bounded.work.jointFits === 2 &&
        bounded.work.triangulations >= 48 &&
        bounded.work.linearWork > 256,
      "candidate capacity refuses the entire proposal and keeps the owned method",
    );
    assert.ok(
      bounded.landmarks.every((landmark): boolean => {
        const observation = landmark.observations[0]!;
        const id: number = fixture.identities[observation.viewIndex]![observation.featureIndex]!;
        return (
          landmark.observations.length === 2 &&
          landmark.point.every((value: number, axis: number): boolean => nclose(value, fixture.points[id]![axis]!, 1e-4))
        );
      }) && before === JSON.stringify({ features: fixture.features, pairs: fixture.pairs, poses: fixture.poses }),
      "every accepted point retains prescribed identity and geometry after rollback",
    );
    const tiny = requireRecoveryValue(createRecoveryCameraScene(
      fixture.input,
      fixture.features,
      charts,
      fixture.pairs,
      fixture.comparisons,
      (): undefined => undefined,
      { ...request(), maxResidentLinearEntries: 1 },
    ));
    assert.ok(
      tiny.stopReason === "seed-refused" &&
        tiny.registeredViews.length === 0 &&
        tiny.landmarks.length === 0 &&
        tiny.refusalReasons.includes("camera-feasible-capacity: resident") &&
        tiny.errors?.some(
          (error): boolean => error.kind === "feasible-capacity" &&
            error.value.resource === "resident" &&
            error.value.limit === 1,
        ) &&
        tiny.work.jointFits === 1 &&
        tiny.work.triangulations === 24 &&
        tiny.work.linearWork > 256,
      "seed capacity returns no unqualified checkpoint and preserves consumed work",
    );
    const exhausted = createRecoveryCameraScene(
      { ...fixture.input, budget: { ...fixture.input.budget, maxLinearWork: 256 } },
      fixture.features,
      charts,
      fixture.pairs,
      fixture.comparisons,
      (): undefined => undefined,
      { ...request(), directionBudget: { maxIterations: 10000, maxEntries: 25000, maxWork: 256 } },
    );
    assert.ok(
      !exhausted.success && exhausted.value?.stopReason === "budget-exhausted" &&
        exhausted.value.work.linearWork === 256 && exhausted.value.landmarks.length === 0,
      "aggregate exhaustion remains distinct from fit capacity",
    );
    assert.deepEqual(
      exhausted.errors.map(({ kind, value }) => [kind, value]),
      [["scene-budget", { resource: "linearWork", required: 256, limit: 0 }]],
    );
    const marker: Error = new Error("camera-map: callback is not a geometric refusal");
    let caught: unknown = null;
    try {
      createRecoveryCameraScene(
        fixture.input,
        fixture.features,
        charts,
        fixture.pairs,
        fixture.comparisons,
        (phase: string): undefined => {
          if (phase === "scene-seed-component") throw marker;
        },
        request(),
      );
    } catch (error: unknown) {
      caught = error;
    }
    assert.equal(caught, marker, "callback identity propagates before transaction classification");
  });
});
