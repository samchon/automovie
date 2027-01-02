import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionConsensus,
} from "../contracts";

import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { createRecoveryMapNumericalFixture } from "../test/recovery/createRecoveryMapNumericalFixture";
import { createRecoveryCameraChart } from "../camera-calibration/createRecoveryCameraChart";
import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { fitRecoveryResectionConsensus } from "./fitRecoveryResectionConsensus";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("fitRecoveryResectionConsensus", (): void => {
  const fixture = createRecoveryMapNumericalFixture();
  const chart: IAutoMovieRecoveryCameraChartCreation.IResult = requireRecoveryValue(createRecoveryCameraChart(fixture.input.views[2]));
  const truth: IAutoMovieRecoveryMapPose = fixture.poses[2];

  function fit(pixels: [number, number][]): IAutoMovieRecoveryResectionConsensus {
    return requireRecoveryValue(fitRecoveryResectionConsensus(
      fixture.points,
      pixels,
      chart.matrix,
      chart.inverse,
      fixture.input.policy,
      fixture.input.budget,
      (): undefined => undefined,
    ));
  }

  function near(pose: IAutoMovieRecoveryMapPose | null): boolean {
    return (
      pose !== null &&
      pose.rotation.every((value: number, at: number): boolean => Math.abs(value - truth.rotation[at]) <= 1e-8) &&
      pose.translation.every((value: number, at: number): boolean => Math.abs(value - truth.translation[at]) <= 1e-8)
    );
  }

  test("registers the generating pose with every exact observation", (): void => {
    const result: IAutoMovieRecoveryResectionConsensus = fit(fixture.pixels[2]);
    assert.ok(near(result.pose), JSON.stringify(result.pose));
    assert.deepEqual(result.indices, fixture.points.map((_: unknown, at: number): number => at));
    assert.equal(result.stable, true);
    assert.deepEqual(result.alternatives, [], "a solid set has one pose");
    assert.ok(result.trials >= fixture.input.budget.minimumResectionTrials && result.trials <= fixture.input.budget.maxResectionTrials, "trials");
  });

  test("excludes observations displaced beyond the reprojection gate", (): void => {
    // Five pixels moved 40 px, twenty times the 2 px gate.
    const pixels: [number, number][] = fixture.pixels[2].map(
      (pixel: [number, number], at: number): [number, number] => (at < 5 ? [pixel[0] + 40, pixel[1]] : pixel),
    );
    const result: IAutoMovieRecoveryResectionConsensus = fit(pixels);
    assert.ok(near(result.pose), JSON.stringify(result.pose));
    assert.deepEqual(result.indices, fixture.points.slice(5).map((_: unknown, at: number): number => at + 5));
    const precise = requireRecoveryValue(fitRecoveryResectionConsensus(
      fixture.points, pixels, chart.matrix, chart.inverse, fixture.input.policy, fixture.input.budget,
      (): undefined => undefined, undefined, undefined,
      () => RECOVERY_LEAST_SQUARES_RULES,
    ));
    assert.equal(result.trials, precise.trials);
    assert.equal(result.numericalRefusals, precise.numericalRefusals);
    assert.deepEqual(result.indices, precise.indices);
    assert.deepEqual(result.pose, precise.pose);
    assert.deepEqual(result.alternatives, precise.alternatives);
    assert.deepEqual(result.refusalReasons, precise.refusalReasons);
  });

  test("registers a flat facade although half of its matches are wrong", (): void => {
    const points: [number, number, number][] = Array.from({ length: 40 }, (_: unknown, at: number): [number, number, number] => {
      const x: number = (((at * 7) % 23) - 11) / 8,
        y: number = (((at * 11) % 29) - 14) / 10;
      return [x, y, 9 + x / 2 + y / 4];
    });
    const pixels: [number, number][] = points.map((point: [number, number, number], at: number): [number, number] => {
      const pixel: [number, number] = projectRecoveryMapPoint(truth, point, chart.matrix)!.pixel;
      return at % 2 === 0 ? pixel : [(at * 97) % 640, (at * 61) % 480];
    });
    const result: IAutoMovieRecoveryResectionConsensus = requireRecoveryValue(fitRecoveryResectionConsensus(
      points,
      pixels,
      chart.matrix,
      chart.inverse,
      fixture.input.policy,
      fixture.input.budget,
      (): undefined => undefined,
    ));
    assert.ok(near(result.pose), JSON.stringify(result));
    assert.deepEqual(result.indices, points.map((_: unknown, at: number): number => at).filter((at: number): boolean => at % 2 === 0));
  });

  test("returns the second reading of a flat set far away", (): void => {
    // From sixty units a tilted board and its mirrored tilt look alike.
    const points: [number, number, number][] = Array.from({ length: 30 }, (_: unknown, at: number): [number, number, number] => {
      const x: number = (((at * 7) % 23) - 11) / 6,
        y: number = (((at * 11) % 29) - 14) / 7;
      return [x, y, 60 + 0.6 * x + 0.3 * y];
    });
    const pixels: [number, number][] = points.map(
      (point: [number, number, number]): [number, number] => projectRecoveryMapPoint(truth, point, chart.matrix)!.pixel,
    );
    const result: IAutoMovieRecoveryResectionConsensus = requireRecoveryValue(fitRecoveryResectionConsensus(
      points,
      pixels,
      chart.matrix,
      chart.inverse,
      fixture.input.policy,
      fixture.input.budget,
      (): undefined => undefined,
    ));
    assert.ok(near(result.pose), JSON.stringify(result.pose));
    assert.equal(result.alternatives!.length, 1);
    assert.equal(result.alternatives![0]!.score.indices.length, points.length, "the mirrored tilt also keeps every point");
    assert.ok(result.alternatives![0]!.score.cost > 1, "but not exactly");
  });

  test("reports each proposal and checkpoint it spends", (): void => {
    let proposals: number = 0,
      checkpoints: number = 0;
    const result: IAutoMovieRecoveryResectionConsensus = requireRecoveryValue(fitRecoveryResectionConsensus(
      fixture.points,
      fixture.pixels[2],
      chart.matrix,
      chart.inverse,
      fixture.input.policy,
      fixture.input.budget,
      (): undefined => {
        checkpoints++;
      },
      (): undefined => {
        proposals++;
      },
    ));
    assert.equal(proposals, result.trials, "one proposal per trial");
    assert.ok(checkpoints >= result.trials, "at least one checkpoint per trial");
  });

  test("distinguishes equal-size support replacements by ordered indices", (): void => {
    const base: [number, number][] = fixture.pixels[2];
    const first: [number, number][] = base.map((pixel, at): [number, number] =>
      at === 3 ? [pixel[0] + 40, pixel[1]] : pixel);
    const second: [number, number][] = base.map((pixel, at): [number, number] =>
      at === 7 ? [pixel[0] + 40, pixel[1]] : pixel);
    const one = fit(first);
    const two = fit(second);
    assert.ok(near(one.pose) && near(two.pose));
    assert.equal(one.indices.length, base.length - 1);
    assert.equal(two.indices.length, one.indices.length);
    assert.ok(!one.indices.includes(3) && one.indices.includes(7));
    assert.ok(!two.indices.includes(7) && two.indices.includes(3));
    assert.notDeepEqual(one.indices, two.indices);
  });

  test("refuses an unpaired population", (): void => {
    assert.throws(() => fit(fixture.pixels[2].slice(1)), /paired resection population/u);
  });
});
