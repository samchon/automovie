import { nclose } from "@automovie/config";
import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryMapPose,
} from "../contracts";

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
    assert.deepEqual([result.value.stopReason, result.value.refusalReasons], ["cancelled", [stopped.errors[0]!.reason]]);
    assert.ok(result.value.registration.every(({ status, reasons }): boolean => status === "not-attempted" && reasons.join() === "not-tried"));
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

  test("cancellation at each phase and registration boundary keeps the views registered so far and names the others", (): void => {
    const fixture = createRecoverySceneNumericalFixture();
    fixture.input.seedViews = [0, 1];
    const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = requireRecoveryValue(admitRecoveryCameraScene(fixture.input));
    const stopped: ReturnType<typeof recoveryCancellation> = recoveryCancellation("clock");
    const phases = new Map<string, number>();
    function run(last: number): { result: ReturnType<typeof createRecoveryCameraScene>; polls: number } {
      let polls: number = 0;
      const result: ReturnType<typeof createRecoveryCameraScene> = createRecoveryCameraScene(
        fixture.input, fixture.features, charts, fixture.pairs, fixture.comparisons,
        (phase, completed) => {
          ++polls;
          if (last === Infinity) {
            const key = phase === "scene-camera-attempt" ? `${phase}-${completed}` : phase;
            if (!phases.has(key)) phases.set(key, polls);
          }
          return polls === last ? stopped : undefined;
        },
      );
      return { result, polls };
    }
    const { result: whole, polls } = run(Infinity);
    assert.ok(whole.success);
    // A clock that never ends changes nothing.
    assert.deepEqual(whole.value, requireRecoveryValue(createRecoveryCameraScene(
      fixture.input, fixture.features, charts, fixture.pairs, fixture.comparisons, (): undefined => undefined,
    )));
    const reached: Set<number> = new Set();
    assert.ok(phases.size > 1);
    for (const last of new Set([...phases.values(), polls])) {
      const { result } = run(last);
      assert.ok(!result.success && result.errors[0] === stopped.errors[0], `poll ${last}`);
      if (result.value === null) continue;
      const { poses, registeredViews, unregisteredViews, registration, stopReason } = result.value;
      reached.add(registeredViews.length);
      assert.equal(stopReason, "cancelled");
      assert.deepEqual([...registeredViews, ...unregisteredViews].sort(), [0, 1, 2, 3, 4]);
      for (const row of registration) {
        assert.equal(row.status === "registered", poses[row.viewIndex] !== null);
        assert.ok(row.status === "registered" || row.reasons.length > 0, `poll ${last}: view ${row.viewIndex}`);
      }
    }
    assert.ok(reached.size >= 3, [...reached].join());
  });

  test("each total of the run ends it at one step and keeps the views registered so far", (): void => {
    const fixture = createRecoverySceneNumericalFixture();
    fixture.input.seedViews = [0, 1];
    const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = requireRecoveryValue(admitRecoveryCameraScene(fixture.input));
    function run(limits: Partial<typeof fixture.input.budget>): ReturnType<typeof createRecoveryCameraScene> {
      return createRecoveryCameraScene(
        { ...fixture.input, budget: { ...fixture.input.budget, ...limits } },
        fixture.features, charts, fixture.pairs, fixture.comparisons, (): undefined => undefined,
      );
    }
    const whole: IAutoMovieRecoveryCameraSceneEstimate = requireRecoveryValue(run({}));
    const { work } = whole;
    for (const [field, resource] of [
      ["maxCameraAttempts", "cameraAttempts"],
      ["maxTotalResectionTrials", "resectionTrials"],
      ["maxTriangulations", "triangulations"],
      ["maxJointFits", "jointFits"],
    ] as const) {
      // What the run needs changes nothing, also as its limit.
      const enough: IAutoMovieRecoveryCameraSceneEstimate = requireRecoveryValue(run({ [field]: work[resource] }));
      assert.deepEqual({ ...enough, budget: whole.budget }, whole, field);
      const reached: number[] = [];
      for (const limit of [1, Math.ceil(work[resource] / 2), work[resource] - 1]) {
        const ended: ReturnType<typeof createRecoveryCameraScene> = run({ [field]: limit });
        assert.ok(!ended.success && ended.value !== null, `${field} ${limit}`);
        if (limit === Math.ceil(work[resource] / 2))
          assert.deepEqual(run({ [field]: limit }), ended, "the same step every time");
        assert.deepEqual([ended.value.stopReason, ended.errors[0]!.value], ["budget-exhausted", { resource, required: limit + 1, limit }]);
        assert.ok(ended.value.work[resource] <= limit, field);
        reached.push(ended.value.registeredViews.length);
        for (const row of ended.value.registration) {
          assert.equal(row.status === "registered", ended.value.poses[row.viewIndex] !== null);
          assert.ok(row.status === "registered" || row.reasons.length > 0);
        }
      }
      assert.ok(reached[0]! < 5 && reached[0]! <= reached[1]! && reached[1]! <= reached[2]!, `${field}: ${reached.join()}`);
    }
  });

  test("a joint fit above the memory limit refuses its view alone", (): void => {
    const fixture = createRecoverySceneNumericalFixture();
    fixture.input.seedViews = [0, 1];
    // The first pair shares 24 points: 96 rows of 5 unknowns fit into 4,000
    // numbers, and the 11 unknowns of a third camera do not.
    const result: IAutoMovieRecoveryCameraSceneEstimate = requireRecoveryValue(createRecoveryCameraScene(
      { ...fixture.input, budget: { ...fixture.input.budget, maxResidentLinearEntries: 4000 } },
      fixture.features, requireRecoveryValue(admitRecoveryCameraScene(fixture.input)), fixture.pairs, fixture.comparisons, (): undefined => undefined,
    ));
    assert.deepEqual([result.status, result.registeredViews, result.stopReason], ["seed-only", [0, 1], "no-qualified-growth"]);
    assert.ok(result.attempts.length > 0);
    for (const attempt of result.attempts)
      assert.deepEqual([attempt.outcome, attempt.errors?.map(({ kind }): string => kind)], ["joint-refused", ["camera-budget"]]);
  });

  test("names the tracks without a point when the first pair is refused", (): void => {
    const fixture = createRecoverySceneNumericalFixture();
    fixture.input.seedViews = [0, 1];
    // No two rays of this pair meet at 1.5 radians.
    fixture.input.policy = { ...fixture.input.policy, minimumPointParallaxRadians: 1.5 };
    const result: IAutoMovieRecoveryCameraSceneEstimate = requireRecoveryValue(createRecoveryCameraScene(
      fixture.input, fixture.features, requireRecoveryValue(admitRecoveryCameraScene(fixture.input)), fixture.pairs, fixture.comparisons, (): undefined => undefined,
    ));
    assert.deepEqual([result.status, result.registeredViews], ["refused", []]);
    // Points 0 to 47 are seen by view 1, points 0 to 23 by both.
    assert.equal(result.refusedTracks.length, 24);
    assert.ok(result.refusedTracks.every(({ reasons }): boolean => reasons.join() === "low-point-parallax"));
  });

  test("starts from a pair that missed a check when no pair passes, and says so", (): void => {
    // The two views share 24 points, all of them exact.
    const fixture: Fixture = arrangeRecoverySceneFixture([[0, 0], [0, 1]]);
    fixture.input.seedPolicy = { ...fixture.input.seedPolicy, minimumInliers: 25 };
    const result: IAutoMovieRecoveryCameraSceneEstimate = build(fixture);
    assert.equal(result.seed.success, false);
    assert.deepEqual([result.status, result.registeredViews, result.refusalReasons], ["seed-only", [0, 1], ["seed-pair-refused"]]);
    assertCameras(result, fixture, "refused pair");
  });

  test("registers every view within hard pixel limits on request", (): void => {
    const fixture = createRecoverySceneNumericalFixture();
    fixture.input.seedViews = [0, 1];
    const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = requireRecoveryValue(admitRecoveryCameraScene(fixture.input));
    const routed = requireRecoveryValue(createRecoveryCameraScene(
      fixture.input,
      fixture.features,
      charts,
      fixture.pairs,
      fixture.comparisons,
      (): undefined => undefined,
      true,
    ));
    assert.deepEqual(
      [routed.stopReason, routed.registeredViews, routed.landmarks.length, routed.attempts.map(({ outcome }): string => outcome)],
      ["all-registered", [0, 1, 2, 3, 4], 72, ["accepted", "accepted", "accepted"]],
    );
    for (const joint of [routed.joint, ...routed.attempts.map(({ joint }) => joint)])
      assert.ok(
        joint?.converged === true &&
          joint.pixelLimit !== undefined &&
          joint.pixelLimit.minimumSlackPx > 0 &&
          joint.pixelLimit.gapPx2! <= 1.001e-8 * Math.max(joint.finalCost, fixture.input.policy.maximumReprojectionErrorPx ** 2),
      );
    assert.ok(routed.maximumReprojectionErrorPx! <= fixture.input.policy.maximumReprojectionErrorPx);
    routed.poses.forEach((pose, at: number): void =>
      assert.ok(
        [...pose!.rotation, ...pose!.translation].every((value: number, axis: number): boolean =>
          nclose(value, [...fixture.poses[at]!.rotation, ...fixture.poses[at]!.translation][axis]!, 1e-5)),
        `camera ${at}`,
      ),
    );
  });

  test("passes an error of the callback on", (): void => {
    const fixture = createRecoverySceneNumericalFixture();
    fixture.input.seedViews = [0, 1];
    const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = requireRecoveryValue(admitRecoveryCameraScene(fixture.input));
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
      );
    } catch (error: unknown) {
      caught = error;
    }
    assert.equal(caught, marker, "callback identity propagates before transaction classification");
  });
});
