import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryImageFeaturesMatching,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryTrackPair,
} from "@automovie/interface";

import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { createRecoveryMapNumericalFixture } from "../test/recovery/createRecoveryMapNumericalFixture";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { admitRecoveryCameraMap } from "./admitRecoveryCameraMap";
import { createRecoveryCameraMap } from "./createRecoveryCameraMap";

describe("createRecoveryCameraMap", (): void => {
  // Three prescribed cameras in the first camera's unit-baseline gauge see
  // forty points; feature i is point i in every view.
  type Fixture = ReturnType<typeof createRecoveryMapNumericalFixture>;
  const solid: Fixture = createRecoveryMapNumericalFixture();
  const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = requireRecoveryValue(admitRecoveryCameraMap(solid.input));

  function matches(fixture: Fixture, first: number, second: number, count: number): IAutoMovieRecoveryImageFeaturesMatching.IResult {
    return fixture.pixels[first]!.slice(0, count).map((pixel: [number, number], at: number) => ({
      firstIndex: at,
      secondIndex: at,
      first: pixel,
      second: fixture.pixels[second]![at]!,
      squaredDescriptorDistance: 0,
      descriptorDistanceRatio: 0,
    }));
  }
  function pairs(fixture: Fixture, count: number): IAutoMovieRecoveryTrackPair[] {
    return ([[0, 1], [0, 2], [1, 2]] as const).map(([first, second]): IAutoMovieRecoveryTrackPair => ({
      first,
      second,
      forward: matches(fixture, first, second, count),
      reverse: matches(fixture, second, first, count),
    }));
  }
  function create(fixture: Fixture, count: number = 40): IAutoMovieRecoveryCameraSceneEstimate {
    return requireRecoveryValue(createRecoveryCameraMap(
      { ...fixture.input, seedViews: [0, 1] },
      fixture.features,
      charts,
      pairs(fixture, count),
      0,
      (): undefined => undefined,
    ));
  }
  function assertCameras(result: IAutoMovieRecoveryCameraSceneEstimate, fixture: Fixture, tolerance: number): void {
    assert.deepEqual([result.status, result.stopReason, result.refusalReasons], ["accepted-sparse-component", "all-registered", []]);
    result.poses.forEach((pose: IAutoMovieRecoveryMapPose | null, at: number): void => {
      const truth: number[] = [...fixture.poses[at]!.rotation, ...fixture.poses[at]!.translation];
      assert.ok(
        pose !== null &&
          [...pose.rotation, ...pose.translation].every((value: number, axis: number): boolean => Math.abs(value - truth[axis]!) <= tolerance),
        `camera ${at}`,
      );
    });
  }

  test("retains measured work when a later joint fit is cancelled", (): void => {
    const stop: ReturnType<typeof recoveryCancellation> = recoveryCancellation("scene-joint-component");
    const result: ReturnType<typeof createRecoveryCameraMap> = createRecoveryCameraMap(
      { ...solid.input, seedViews: [0, 1] },
      solid.features,
      charts,
      pairs(solid, 40),
      0,
      (at: string): typeof stop | undefined => (at === "scene-joint-component" ? stop : undefined),
    );
    assert.ok(!result.success && result.value !== null);
    assert.equal(result.errors[0], stop.errors[0]);
    assert.deepEqual([result.value.status, result.value.registeredViews, result.value.poses[2]], ["seed-only", [0, 1], null]);
    assert.equal(result.value.landmarks.length, 40);
    assert.equal(result.value.attempts[0]!.resection?.inliers, 40);
  });

  test("registers the generating cameras and points from exact observations", (): void => {
    const result: IAutoMovieRecoveryCameraSceneEstimate = create(solid);
    assertCameras(result, solid, 1e-6);
    assert.equal(result.landmarks.length, 40);
    assert.deepEqual([result.linkedObservations, result.refusedTracks], [120, []]);
    result.landmarks.forEach((landmark: IAutoMovieRecoveryMapLandmark): void => {
      const identity: number = landmark.observations[0]!.featureIndex;
      assert.ok(
        landmark.point.every((value: number, axis: number): boolean => Math.abs(value - solid.points[identity]![axis]!) <= 1e-5),
        `point ${identity}`,
      );
    });
    assert.ok(result.maximumReprojectionErrorPx !== null && result.maximumReprojectionErrorPx <= 1e-6, `${result.maximumReprojectionErrorPx}`);
  });

  test("lets the third view decide between the two motions of a flat scene", (): void => {
    const wall: Fixture = createRecoveryMapNumericalFixture((x: number, y: number): number => 9 + x / 2 + y / 4);
    assertCameras(create(wall), wall, 1e-5);
  });

  test("refuses the map and leaves every track untriangulated when no pair qualifies", (): void => {
    const result: IAutoMovieRecoveryCameraSceneEstimate = create(solid, 4);
    assert.deepEqual([result.status, result.refusalReasons, result.poses, result.landmarks], ["refused", ["seed-pair-refused"], [null, null, null], []]);
    assert.equal(result.seed.success, false);
    assert.equal(result.untriangulatedTracks, result.linkedTracks);
  });
});
