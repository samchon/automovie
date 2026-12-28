import { nclose } from "@automovie/config";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { projectPhotoSubject } from "../internal/photo-subject-fit/projectPhotoSubject";
import { requireRecoveryValue } from "../internal/test/requireRecoveryValue";
import type { IPhotoSubjectFit } from "./IPhotoSubjectFit";
import type { IPhotoSubjectModel } from "./IPhotoSubjectModel";
import type { IPhotoSubjectView } from "./IPhotoSubjectView";
import { fitSubject } from "./fitSubject";

// A chair by seat width, seat depth, seat height and back height, metres, Y up.
const TRUTH: number[] = [0.42, 0.4, 0.45, 0.9];
const PATHS: string[] = ["seat.width", "seat.depth", "seat.height", "back.height"];

function box([w, d, low, high]: readonly number[]): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  for (const y of [low!, high!]) for (const z of [-d! / 2, d! / 2]) for (const x of [-w! / 2, w! / 2]) positions.push(x, y, z);
  return { positions, indices: BOX };
}
// Corner i has bits x, z, y.
const BOX: number[] = [0, 1, 3, 0, 3, 2, 4, 7, 5, 4, 6, 7, 0, 5, 1, 0, 4, 5, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3];

function chair(start: readonly number[], prior?: IPhotoSubjectModel.IParameter["prior"]): IPhotoSubjectModel {
  return {
    parameters: PATHS.map((path: string, j: number) => ({
      path, start: start[j]!, minimum: 0.1, maximum: 2, step: 0.001, ...(j === 3 && prior ? { prior } : {}),
    })),
    evaluate: ([w, d, seat, back]: readonly number[]): IPhotoSubjectModel.IShape => {
      const landmarks: Map<string, AutoMovieVector3Tuple> = new Map();
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          landmarks.set(`foot${x}${z}`, [(x * w!) / 2, 0, (z * d!) / 2]);
          landmarks.set(`seat${x}${z}`, [(x * w!) / 2, seat!, (z * d!) / 2]);
        }
      for (const x of [-1, 1]) landmarks.set(`back${x}`, [(x * w!) / 2, back!, -d! / 2]);
      return { landmarks, surface: box([w!, d!, 0, seat!]) };
    },
  };
}

/** A camera at a distance, turned about the upright axis and tilted down. */
function rotation(yaw: number, tilt: number): number[] {
  const [a, b]: number[] = [yaw, tilt].map((value: number): number => (value * Math.PI) / 180);
  const [c, s, p, q]: number[] = [Math.cos(a!), Math.sin(a!), Math.cos(b!), Math.sin(b!)];
  return [c!, 0, -s!, q! * s!, -p!, q! * c!, -p! * s!, -q!, -p! * c!];
}
function camera(yaw: number, free?: ("pose" | "focal")[]): IPhotoSubjectView.IPerspective {
  return {
    type: "perspective", intrinsic: [1500, 0, 960, 0, 1500, 540, 0, 0, 1],
    pose: { rotation: rotation(yaw, 20), translation: [0, 0.4, 3] }, free,
  };
}
function see(from: IPhotoSubjectView.ICamera, as: IPhotoSubjectView.ICamera = from, names?: (name: string) => boolean): IPhotoSubjectView {
  const { landmarks } = chair(TRUTH).evaluate(TRUTH, 0)!;
  return {
    camera: as,
    landmarks: [...landmarks].filter(([name]) => names?.(name) ?? true).map(([name, point]) => ({
      name, pixel: projectPhotoSubject(from, point)!, deviationPx: 0.5,
    })),
  };
}
function near(fit: IPhotoSubjectFit, expected: number[], tolerance: number): void {
  for (const [j, value] of expected.entries())
    assert.ok(nclose(fit.values[j]! / value, 1, tolerance), `${PATHS[j]} is ${fit.values[j]}, not ${value}`);
}

test("distinguishes an unavailable camera difference from an observed zero", () => {
  for (const n of [8, 16])
    for (const x of [0, 1]) {
      const model: IPhotoSubjectModel = {
        parameters: [{ path: "width", start: 1, step: 1 }],
        evaluate: () => ({ landmarks: new Map([["mark", [x, 0, 1] as const]]) }),
      };
      const result = fitSubject(model, [{
        camera: {
          type: "parallel", rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], scale: 1,
          offset: [0, 0], free: ["scale"],
        },
        landmarks: Array.from({ length: n }, () => ({
          name: "mark", pixel: [x, 0] as const, deviationPx: 1e-315,
        })),
      }], {});
      assert.ok(result.value);
      assert.equal(result.value.converged, x === 0);
      if (x === 0) assert.ok(result.success);
      else {
        assert.ok(!result.success);
        assert.deepEqual(result.errors.map(({ path }) => path), ["$input.views[0].camera"]);
      }
    }
});

test("two calibrated photos return the four measures of a chair", (): void => {
  const fit: IPhotoSubjectFit = requireRecoveryValue(fitSubject(chair([0.6, 0.6, 0.6, 0.6]), [see(camera(30)), see(camera(-50))]));
  assert.ok(fit.converged);
  near(fit, TRUTH, 1e-6);
  for (const { source, share } of fit.parameters) assert.ok(source === "measured" && nclose(share!, 1, 1e-9));
  // Cameras that start a few degrees and centimetres off are fitted along.
  const off: IPhotoSubjectView.IPerspective = camera(33, ["pose"]);
  const free: IPhotoSubjectFit = requireRecoveryValue(fitSubject(
    chair([0.5, 0.5, 0.5, 0.8]), [see(camera(30), { ...off, pose: { ...off.pose, translation: [0.05, 0.42, 3.2] } }), see(camera(-50))]));
  near(free, TRUTH, 1e-6);
  const found: IPhotoSubjectView.ICamera = free.cameras[0]!;
  assert.ok(found.type === "perspective" && nclose(found.pose.translation[2], 3, 1e-6));
});

test("the stated deviations cover the errors of noisy marks", (): void => {
  let state: number = 1;
  function normal(): number {
    let sum: number = -6;
    for (let k: number = 0; k < 12; k++) sum += (state = (state * 48271) % 2147483647) / 2147483647;
    return sum;
  }
  const views: IPhotoSubjectView[] = [see(camera(30)), see(camera(-50))];
  const trials: number = 200;
  const variances: number[] = PATHS.map((): number => 0);
  for (let k: number = 0; k < trials; k++) {
    const noisy: IPhotoSubjectView[] = views.map((view) => ({
      ...view,
      landmarks: view.landmarks!.map((mark) => ({
        ...mark, pixel: [mark.pixel[0] + 0.5 * normal(), mark.pixel[1] + 0.5 * normal()] satisfies AutoMovieVector2Tuple,
      })),
    }));
    const fit: IPhotoSubjectFit = requireRecoveryValue(fitSubject(chair(TRUTH), noisy));
    for (const [j, { value, deviation }] of fit.parameters.entries())
      variances[j]! += ((value - TRUTH[j]!) / deviation!) ** 2 / trials;
  }
  // Four standard deviations of a mean over 200 squared normal values.
  for (const variance of variances) assert.ok(Math.abs(variance - 1) < 4 * Math.sqrt(2 / trials), String(variances));
});

test("a photo without a known size returns ratios, and one length turns them into measures", (): void => {
  const distant: IPhotoSubjectView.IParallel = {
    type: "parallel", rotation: rotation(30, 20), scale: 700, offset: [900, 600], free: ["pose", "scale"],
  };
  const view: IPhotoSubjectView = see(distant, { ...distant, rotation: rotation(25, 24), scale: 500, offset: [850, 640] });
  const fit: IPhotoSubjectFit = requireRecoveryValue(fitSubject(chair([0.5, 0.5, 0.5, 0.9]), [view]));
  assert.ok(fit.parameters.every(({ source, deviation }) => source === "unresolved" && deviation === null));
  for (const [j, { ratio }] of fit.parameters.entries()) {
    if (j === 0) assert.equal(ratio, undefined);
    else assert.ok(ratio?.to === "seat.width" && nclose(ratio.value, TRUTH[j]! / TRUTH[0]!, 1e-6));
  }
  const sized: IPhotoSubjectFit = requireRecoveryValue(fitSubject(chair([0.5, 0.5, 0.5, 0.9]), [view],
    { lengths: [{ from: "foot-11", to: "foot11", length: 0.42, deviation: 0.001 }] }));
  near(sized, TRUTH, 1e-6);
  assert.ok(sized.parameters.every(({ source }) => source === "measured"));
});

test("an unseen measure comes from the prior, from a limit or stays open", (): void => {
  const views: IPhotoSubjectView[] = [30, -50].map((yaw) => see(camera(yaw), camera(yaw), (name) => !name.startsWith("back")));
  const prior: IPhotoSubjectFit.IParameter = requireRecoveryValue(
    fitSubject(chair([0.5, 0.5, 0.5, 0.5], { mean: 0.85, deviation: 0.1 }), views)).parameters[3]!;
  assert.ok(prior.source === "prior" && nclose(prior.value, 0.85, 1e-9) && nclose(prior.deviation!, 0.1, 1e-9) && prior.share! < 1e-9);
  const open: IPhotoSubjectFit.IParameter = requireRecoveryValue(fitSubject(chair([0.5, 0.5, 0.5, 0.5]), views)).parameters[3]!;
  assert.deepEqual(open, { path: "back.height", value: 0.5, source: "unresolved", deviation: null, share: null });
  const model: IPhotoSubjectModel = chair([0.35, 0.5, 0.5, 0.5]);
  const narrow: IPhotoSubjectFit = requireRecoveryValue(fitSubject(
    { ...model, parameters: model.parameters.map((item, j) => (j === 0 ? { ...item, maximum: 0.38 } : item)) }, views));
  assert.deepEqual(narrow.parameters[0], { path: "seat.width", value: 0.38, source: "limit", deviation: null, share: null });
});

test("outlines alone return the size of a box, and a gross mark is held back", (): void => {
  const model: IPhotoSubjectModel = {
    parameters: ["width", "depth", "height"].map((path, j) => ({ path, start: [0.5, 0.5, 0.5][j]!, minimum: 0.1, step: 0.001 })),
    evaluate: ([w, d, h]) => ({ landmarks: new Map(), surface: box([w!, d!, 0, h!]) }),
  };
  const views: IPhotoSubjectView[] = [30, -50].map((yaw): IPhotoSubjectView => {
    const from: IPhotoSubjectView.IPerspective = camera(yaw);
    // The outline of a convex box is the hull of its corners.
    const { positions } = box([0.42, 0.4, 0, 0.45]);
    const corners: AutoMovieVector2Tuple[] = Array.from({ length: 8 }, (_, i) =>
      projectPhotoSubject(from, [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!])!);
    const points: AutoMovieVector2Tuple[] = corners.flatMap((a, i) => corners.slice(i + 1).flatMap((b) => {
      const sides: number[] = corners.map((c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
      const rim: boolean = sides.every((side) => side < 1e-6) || sides.every((side) => side > -1e-6);
      return rim ? [0.2, 0.4, 0.6, 0.8].map((t): AutoMovieVector2Tuple => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]) : [];
    }));
    return { camera: from, outline: { points, deviationPx: 1 } };
  });
  const fit: IPhotoSubjectFit = requireRecoveryValue(fitSubject(model, views));
  for (const [j, expected] of [0.42, 0.4, 0.45].entries()) assert.ok(nclose(fit.values[j]!, expected, 1e-6), String(fit.values));
  // A model that lists its triangles anew for each shape is compared alike.
  const anew: IPhotoSubjectModel = {
    ...model,
    evaluate: ([w, d, h]) => ({ landmarks: new Map(), surface: { ...box([w!, d!, 0, h!]), indices: [...BOX] } }),
  };
  assert.deepEqual(requireRecoveryValue(fitSubject(anew, views)), fit);

  const marked: IPhotoSubjectView[] = [see(camera(30)), see(camera(-50))];
  const wrong: IPhotoSubjectView[] = marked.map((view, i) => (i === 0
    ? { ...view, landmarks: view.landmarks!.map((mark, k) => (k === 0 ? { ...mark, pixel: [mark.pixel[0] + 60, mark.pixel[1]] } : mark)) }
    : view));
  function miss(outlierDeviations?: number): number {
    const { values } = requireRecoveryValue(fitSubject(chair(TRUTH), wrong, { outlierDeviations }));
    return Math.max(...values.map((value, j) => Math.abs(value - TRUTH[j]!)));
  }
  assert.ok(miss(1) < miss() / 5);
});

test("a joint prior moves a measure that no photo shows", (): void => {
  // Seat height and back height vary together: 5 cm and 10 cm, correlated by 0.8.
  const model: IPhotoSubjectModel = chair([0.42, 0.4, 0.5, 0.8]);
  const joint: IPhotoSubjectModel = {
    ...model,
    parameters: model.parameters.map((item, j) => (j < 2 ? item : { ...item, prior: { mean: [0.5, 0.8][j - 2]!, deviation: 1 } })),
    priorCovariance: [[0.0025, 0.004], [0.004, 0.01]],
  };
  const views: IPhotoSubjectView[] = [30, -50].map((yaw) => see(camera(yaw), camera(yaw), (name) => !name.startsWith("back")));
  const back: number = requireRecoveryValue(fitSubject(joint, views)).values[3]!;
  // The regression of the back on the seat: 0.8 + 0.004 / 0.0025 (0.45 - 0.5).
  assert.ok(nclose(back, 0.72, 1e-3), String(back));
  const result = fitSubject({ ...joint, priorCovariance: [[1, 2], [2, 1]] }, views);
  assert.ok(!result.success && result.errors[0]!.path === "$input.model.priorCovariance");
});

test("what cannot be compared is named by its place and the rest is fitted", (): void => {
  const views: IPhotoSubjectView[] = [see(camera(30)), see(camera(-50))];
  const start: number[] = [0.6, 0.6, 0.6, 0.6];
  function check(path: string, model: IPhotoSubjectModel, seen: IPhotoSubjectView[], options?: Parameters<typeof fitSubject>[2]): void {
    const result = fitSubject(model, seen, options);
    assert.ok(!result.success && result.value !== null, path);
    assert.deepEqual(result.errors.map((error) => error.path), [path]);
    near(result.value, TRUTH, 1e-6);
  }
  const [first, second] = views as [IPhotoSubjectView, IPhotoSubjectView];
  check("$input.model.parameters[0].start", chair([3, 0.6, 0.6, 0.6]), views);
  check("$input.model.parameters[3].prior.deviation", chair(start, { mean: 5, deviation: 0 }), views);
  const flat: IPhotoSubjectModel = chair(start);
  check("$input.model.parameters[1].step", {
    ...flat, parameters: flat.parameters.map((item, j) => (j === 1 ? { ...item, step: 0 } : item)),
  }, views);
  check("$input.views[0].landmarks[0].name", chair(start),
    [{ ...first, landmarks: [{ name: "arm", pixel: [0, 0], deviationPx: 1 }, ...first.landmarks!] }, second]);
  check("$input.views[0].landmarks[0].deviationPx", chair(start),
    [{ ...first, landmarks: [{ name: "back1", pixel: [0, 0], deviationPx: 0 }, ...first.landmarks!] }, second]);
  check("$input.options.lengths[0].length", chair(start), views, { lengths: [{ from: "foot-11", to: "foot11", length: -1, deviation: 1 }] });
  // The third camera looks away from the chair and keeps its place.
  const away: IPhotoSubjectView = { ...first, camera: { ...camera(30), pose: { ...camera(30).pose, translation: [0, 0, -3] } } };
  check("$input.views[2].camera", chair(start), [...views, away]);

  const none = fitSubject(chair(TRUTH), []);
  assert.ok(!none.success && none.value === null && none.errors[0]!.path === "$input.views");
  // Alone, such a photo leaves the parameters where they start.
  const alone = fitSubject(chair(start), [away]);
  assert.ok(!alone.success && alone.errors[0]!.path === "$input.views[0].camera");
  assert.deepEqual(alone.value?.values, start);
});
