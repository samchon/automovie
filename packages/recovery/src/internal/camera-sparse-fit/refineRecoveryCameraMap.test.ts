import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryMapJointResult,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
} from "../contracts";

import * as projection from "../camera-calibration/projectRecoveryMapPoint";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { createRecoveryMapNumericalFixture } from "../test/recovery/createRecoveryMapNumericalFixture";
import { createRecoveryCameraChart } from "../camera-calibration/createRecoveryCameraChart";
import { evaluateRecoveryScenePoint } from "../camera-scene/evaluateRecoveryScenePoint";
import { prepareRecoveryMapEvaluation } from "./prepareRecoveryMapEvaluation";
import { refineRecoveryCameraMap } from "./refineRecoveryCameraMap";

describe("refineRecoveryCameraMap", (): void => {
  // Three generating cameras in the unit-baseline gauge see six points at their
  // exact pixels: 18 observations over 11 camera columns.
  const fixture = createRecoveryMapNumericalFixture();
  const intrinsics: number[][] = fixture.input.views.map((view: IAutoMovieRecoveryCameraView): number[] => requireRecoveryValue(createRecoveryCameraChart(view)).matrix);
  const { policy, budget } = fixture.input;
  function landmarks(offset: number = 0, count: number = 6): IAutoMovieRecoveryMapLandmark[] {
    return Array.from(
      { length: count },
      (_: unknown, id: number): IAutoMovieRecoveryMapLandmark => ({
        id,
        point: [fixture.points[id][0] + offset, fixture.points[id][1] - offset, fixture.points[id][2] + offset],
        observations: [0, 1, 2].map((viewIndex: number): IAutoMovieRecoveryMapObservation => ({ viewIndex, featureIndex: id, pixel: [...fixture.pixels[viewIndex][id]] })),
      }),
    );
  }
  function near(actual: readonly number[], expected: readonly number[], tolerance: number): boolean {
    return actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]) <= tolerance);
  }

  test("skips parallax checks only when a trial already violates the pixel limit", (): void => {
    const evaluate = prepareRecoveryMapEvaluation(intrinsics, policy.lossScalePx);
    const rejected: number[] = [];
    for (const size of [8, 16]) {
      const state = { poses: fixture.poses, landmarks: landmarks(0, size) };
      let visits = 0;
      function holds(): boolean {
        for (const landmark of state.landmarks) visits += landmark.observations.length;
        return true;
      }
      for (let trial = 0; trial < size; trial++)
        assert.equal(evaluate({ ...state, landmarks: landmarks(0.1, size) }, 0.01, 0, 0, holds), null);
      rejected.push(visits);
      visits = 0;
      assert.ok(evaluate(state, 0.01, 0, 0, holds));
      assert.equal(visits, 3 * size);
      assert.equal(evaluate(state, 0.01, 0, 0, () => false), null);
    }
    assert.deepEqual(rejected, [0, 0]);
  });

  test("pixel-only rejection leaves derivatives to accepted camera states", () => {
    for (const count of [8, 16]) {
      const state = { poses: fixture.poses, landmarks: landmarks(0.1, count) };
      // Pixel projection and copying the chart read fx and cx equally.
      // The two x-gradient terms each need fx once more, and neither uses cx.
      let focal = 0;
      let center = 0;
      const observed = intrinsics.map((matrix) => new Proxy(matrix, {
        get(target, key, receiver): unknown {
          if (key === "0") ++focal;
          if (key === "2") ++center;
          return Reflect.get(target, key, receiver);
        },
      }));
      const evaluate = prepareRecoveryMapEvaluation(observed, policy.lossScalePx);
      assert.equal(evaluate(state, 0.01, 0, 0, () => true), null);
      assert.deepEqual([focal, center], [1, 1]);
      focal = center = 0;
      for (const landmark of state.landmarks)
        for (const { viewIndex } of landmark.observations)
          assert.ok(projection.projectRecoveryMapPoint(state.poses[viewIndex]!, landmark.point, observed[viewIndex]!));
      assert.deepEqual([focal, center], [9 * count, 3 * count]);
      focal = center = 0;
      const fit = requireRecoveryValue(refineRecoveryCameraMap(
        fixture.poses, landmarks(0, count), observed, policy, budget, () => undefined,
      ));
      assert.equal(fit.report.termination, "gradient");
      assert.equal(fit.report.observationCount, 3 * count);
      assert.equal(focal - center, 2 * 3 * count);
      for (const { id, point } of fit.landmarks)
        assert.ok(near(point, fixture.points[id]!, 1e-4));
    }
  });

  test("stops on the gradient at the exact state after one poll", (): void => {
    let checkpoints: number = 0;
    const fit: ReturnType<typeof refineRecoveryCameraMap> = refineRecoveryCameraMap(
      fixture.poses,
      landmarks(),
      intrinsics,
      policy,
      budget,
      (): undefined => {
        checkpoints++;
      },
    );
    assert.ok(fit.success);
    const result: IAutoMovieRecoveryMapJointResult = fit.value;
    assert.deepEqual(
      [result.report.termination, result.report.converged, result.report.iterations, result.report.acceptedSteps, result.report.observationCount],
      ["gradient", true, 0, 0, 18],
    );
    assert.equal(checkpoints, 1);
  });

  test("returns perturbed landmarks to their generating points", (): void => {
    // Six points leave a nearly flat valley in depth, so all forty condition it.
    // The cost rule stops once a step gains at most 1e-8 of the unit cost floor,
    // which leaves the weakly observed depth within 0.1 mm of the 5 mm offset.
    const fit: ReturnType<typeof refineRecoveryCameraMap> = refineRecoveryCameraMap(fixture.poses, landmarks(0.005, 40), intrinsics, policy, budget, (): undefined => undefined);
    assert.ok(fit.success);
    const result: IAutoMovieRecoveryMapJointResult = fit.value;
    assert.equal(result.report.converged, true, result.report.termination);
    assert.ok(result.report.finalSquaredError <= 1e-8 * result.report.initialSquaredError, `${result.report.finalSquaredError}`);
    result.landmarks.forEach((landmark: IAutoMovieRecoveryMapLandmark): void =>
      assert.ok(
        near(landmark.point, fixture.points[landmark.id], 1e-4),
        `point ${landmark.id} off by ${landmark.point.map((value: number, axis: number): number => value - fixture.points[landmark.id][axis])} after ${result.report.termination} in ${result.report.iterations} with squared error ${result.report.finalSquaredError}`,
      ),
    );
    result.poses.forEach((pose: IAutoMovieRecoveryMapPose, at: number): void =>
      assert.ok(near(pose.rotation, fixture.poses[at].rotation, 1e-5) && near(pose.translation, fixture.poses[at].translation, 1e-4), `camera ${at}`),
    );
    assert.ok(
      result.poses[0].rotation.every((value: number, at: number): boolean => value === fixture.poses[0].rotation[at]),
      "the first camera stays the gauge",
    );
  });

  test("solves ten cameras over five points", (): void => {
    const matrix: number[] = intrinsics[0]!;
    const poses: IAutoMovieRecoveryMapPose[] = Array.from({ length: 10 }, (_: unknown, view: number): IAutoMovieRecoveryMapPose => {
      const c: number = Math.cos(0.03 * view),
        s: number = Math.sin(0.03 * view);
      return {
        rotation: [c, 0, s, 0, 1, 0, -s, 0, c],
        translation: view === 0 ? [0, 0, 0] : view === 1 ? [-1, 0, 0] : [-0.9 * view, 0.1 * view, 0.05 * view],
      };
    });
    const seen: IAutoMovieRecoveryMapLandmark[] = fixture.points.slice(0, 5).map((point, id): IAutoMovieRecoveryMapLandmark => ({
      id,
      point: [point[0] + 0.02, point[1] - 0.02, point[2] + 0.02],
      observations: poses.map((pose, viewIndex): IAutoMovieRecoveryMapObservation => {
        const [x, y, z]: number[] = [0, 1, 2].map((row: number): number =>
          pose.rotation[3 * row]! * point[0] + pose.rotation[3 * row + 1]! * point[1] + pose.rotation[3 * row + 2]! * point[2] + pose.translation[row]!);
        return { viewIndex, featureIndex: id, pixel: [(matrix[0]! * x! + matrix[1]! * y!) / z! + matrix[2]!, (matrix[4]! * y!) / z! + matrix[5]!] };
      }),
    }));
    const fit = refineRecoveryCameraMap(poses, seen, poses.map((): number[] => matrix), policy, { ...budget, maxObservations: 50 }, (): undefined => undefined);
    assert.ok(fit.success && fit.value.report.converged);
    fit.value.landmarks.forEach((landmark): void => assert.ok(near(landmark.point, fixture.points[landmark.id]!, 1e-4), `point ${landmark.id}`));
  });

  test("moves one landmark between two known cameras of any frame", (): void => {
    const known: IAutoMovieRecoveryMapPose[] = fixture.poses.slice(1, 3);
    const seen: IAutoMovieRecoveryMapLandmark[] = [
      {
        id: 0,
        point: [fixture.points[0]![0] + 0.2, fixture.points[0]![1] - 0.2, fixture.points[0]![2] + 0.2],
        observations: [0, 1].map((viewIndex: number): IAutoMovieRecoveryMapObservation => ({ viewIndex, featureIndex: 0, pixel: [...fixture.pixels[viewIndex + 1]![0]!] })),
      },
    ];
    const fit = refineRecoveryCameraMap(known, seen, intrinsics.slice(1, 3), policy, budget, (): undefined => undefined, undefined, ["fixed", "fixed"]);
    assert.ok(fit.success && fit.value.report.converged);
    assert.ok(near(fit.value.landmarks[0]!.point, fixture.points[0]!, 1e-6), `${fit.value.landmarks[0]!.point}`);
    assert.deepEqual(fit.value.poses, known, "known cameras stay");
  });

  test("refuses a fit above a memory limit before its first poll", (): void => {
    // Six landmarks and 18 observations of three cameras with 11 unknowns:
    // 36 * 15 + 18 * 15 + 47 * 12 + 11 * (18 + 18 + 11) = 1891 numbers.
    let polls: number = 0;
    function run(limits: Partial<typeof budget>, within: boolean): ReturnType<typeof refineRecoveryCameraMap> {
      return refineRecoveryCameraMap(
        fixture.poses, landmarks(), intrinsics, policy, { ...budget, ...limits },
        (): undefined => { polls++; },
        within,
      );
    }
    assert.ok(run({ maxResidentLinearEntries: 1891, maxLinearEntries: 834 }, false).success);
    polls = 0;
    for (const [limits, within] of [
      [{ maxResidentLinearEntries: 1890 }, false],
      [{ maxLinearEntries: 833 }, false],
      [{ maxResidentLinearEntries: 1890 }, true],
    ] as const) {
      const fit: ReturnType<typeof refineRecoveryCameraMap> = run(limits, within);
      assert.ok(!fit.success);
      assert.deepEqual(fit.errors.map(({ kind, path }): string => `${kind} ${path}`), [`camera-budget $budget.${Object.keys(limits)[0]!}`]);
    }
    assert.equal(polls, 0);
  });

  test("keeps every observation within the pixel limit, also from a start outside it", (): void => {
    // One mark lies 3 px off. The soft loss leaves most of that error on it.
    const seen: IAutoMovieRecoveryMapLandmark[] = landmarks(0.02, 40).map((landmark) => ({
      ...landmark,
      observations: landmark.observations.map((observation, view): IAutoMovieRecoveryMapObservation => ({
        ...observation,
        pixel: [observation.pixel[0] + (landmark.id === 7 && view === 1 ? 3 : 0), observation.pixel[1]],
      })),
    }));
    function errors(map: Pick<IAutoMovieRecoveryMapJointResult, "poses" | "landmarks">): number[] {
      return map.landmarks.flatMap(({ point, observations }): number[] => observations.map(({ viewIndex, pixel }): number => {
        const [x, y] = projection.projectRecoveryMapPoint(map.poses[viewIndex]!, point, intrinsics[viewIndex]!)!.pixel;
        return Math.hypot(x - pixel[0], y - pixel[1]);
      }));
    }
    const limit: number = 1.7;
    const tight: typeof policy = { ...policy, lossScalePx: 0.1, maximumReprojectionErrorPx: limit };
    const soft = refineRecoveryCameraMap(fixture.poses, seen, intrinsics, tight, budget, (): undefined => undefined);
    const hard = refineRecoveryCameraMap(fixture.poses, seen, intrinsics, tight, { ...budget, maxRefinementIterations: 400 }, (): undefined => undefined, true);
    assert.ok(soft.success && hard.success);
    assert.equal(soft.value.report.pixelLimit, undefined);
    assert.ok(Math.max(...errors({ poses: fixture.poses, landmarks: seen })) > limit);
    assert.ok(Math.max(...errors(soft.value)) > limit, String(Math.max(...errors(soft.value))));
    const worst: number = Math.max(...errors(hard.value));
    assert.ok(worst < limit, String(worst));
    const { report } = hard.value;
    assert.ok(report.converged, report.termination);
    assert.ok(Math.abs(report.pixelLimit!.minimumSlackPx - (limit - worst)) < 1e-12);
    // The limit holds the fit back, so its cost lies above the soft one, by a proven gap from the least.
    assert.ok(report.pixelLimit!.minimumSlackPx < 1e-3, String(report.pixelLimit!.minimumSlackPx));
    assert.ok(report.finalCost > soft.value.report.finalCost);
    assert.ok(report.pixelLimit!.gapPx2! <= 1e-6);
  });

  test("gives the soft map where the limit is far, and the closest where no map keeps it", (): void => {
    const exact = refineRecoveryCameraMap(fixture.poses, landmarks(0.005, 40), intrinsics, policy, budget, (): undefined => undefined, true);
    assert.ok(exact.success && exact.value.report.converged);
    exact.value.landmarks.forEach((landmark): void => assert.ok(near(landmark.point, fixture.points[landmark.id]!, 2e-4), String(landmark.point)));
    // Views 1 and 2 see point 0 forty pixels apart from each other across their epipolar lines.
    const torn: IAutoMovieRecoveryMapLandmark[] = landmarks(0, 40).map((landmark) => landmark.id > 0 ? landmark : {
      ...landmark,
      observations: landmark.observations.map((observation, view): IAutoMovieRecoveryMapObservation => ({ ...observation, pixel: [observation.pixel[0], observation.pixel[1] + 20 * view] })),
    });
    // The closest map is the result, and a spent budget is told apart from a limit that cannot be kept.
    for (const [maxRefinementIterations, termination] of [[1000, "pixel-limit"], [1, "iteration-budget"]] as const) {
      const closest = refineRecoveryCameraMap(fixture.poses, torn, intrinsics, { ...policy, maximumReprojectionErrorPx: 0.5 }, { ...budget, maxRefinementIterations }, (): undefined => undefined, true);
      assert.ok(closest.success);
      const { report } = closest.value;
      assert.deepEqual([report.converged, report.termination], [false, termination]);
      assert.ok(report.pixelLimit!.minimumSlackPx <= 0, String(report.pixelLimit!.minimumSlackPx));
      assert.equal(report.pixelLimit!.gapPx2, null);
    }
  });

  test("keeps the parallax of a point that the start accepts", (): void => {
    const near: IAutoMovieRecoveryMapLandmark[] = landmarks(0, 40);
    // A point closer to the cameras than its generating one has a wider angle.
    near[0] = { ...near[0]!, point: [near[0]!.point[0], near[0]!.point[1], near[0]!.point[2] - 0.02] };
    function angle({ point, observations }: IAutoMovieRecoveryMapLandmark, poses: readonly IAutoMovieRecoveryMapPose[]): number {
      return evaluateRecoveryScenePoint(point, observations, poses, intrinsics.map((matrix) => ({ matrix })), policy).acuteParallaxRadians!;
    }
    const exact: number = angle(landmarks(0, 1)[0]!, fixture.poses);
    const start: number = angle(near[0]!, fixture.poses);
    assert.ok(start > exact);
    const minimumPointParallaxRadians: number = (start + exact) / 2;
    const [free, held] = [false, true].map((within) =>
      refineRecoveryCameraMap(fixture.poses, near, intrinsics, { ...policy, minimumPointParallaxRadians }, budget, (): undefined => undefined, within));
    assert.ok(free!.success && held!.success);
    assert.ok(angle(free!.value.landmarks[0]!, free!.value.poses) < minimumPointParallaxRadians);
    assert.ok(angle(held!.value.landmarks[0]!, held!.value.poses) > minimumPointParallaxRadians);
  });

  test("refuses a broken gauge, sparse population and a budget overrun", (): void => {
    const moved: IAutoMovieRecoveryMapPose[] = [{ ...fixture.poses[0], translation: [0, 0, 1] }, ...fixture.poses.slice(1)];
    assert.throws(() => refineRecoveryCameraMap(moved, landmarks(), intrinsics, policy, budget, (): undefined => undefined), /identity first-camera gauge required/u);
    assert.throws(
      // Three points give 18 pixel coordinates for 11 + 9 unknowns.
      () => refineRecoveryCameraMap(fixture.poses, landmarks(0, 3), intrinsics, policy, budget, (): undefined => undefined),
      { termination: "missingEvidence" },
    );
    const single: IAutoMovieRecoveryMapLandmark[] = landmarks().map((landmark, at) => (at === 0 ? { ...landmark, observations: landmark.observations.slice(0, 1) } : landmark));
    assert.throws(
      () => refineRecoveryCameraMap(fixture.poses, single, intrinsics, policy, budget, (): undefined => undefined),
      /distinct registered observations required per landmark/u,
    );
    assert.throws(
      () => refineRecoveryCameraMap(fixture.poses, landmarks(), intrinsics, policy, { ...budget, maxObservations: 17 }, (): undefined => undefined),
      { termination: "exhausted" },
    );
  });
});
