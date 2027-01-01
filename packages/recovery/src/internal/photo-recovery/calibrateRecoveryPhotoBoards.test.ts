import { nclose } from "@automovie/config";
import type {
  AutoMovieVector2Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryCameraMapBudget } from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRecoveryCameraGeometry } from "../../geometry/AutoMovieRecoveryCameraGeometry";
import { AutoMovieRecoveryHumanPhoto } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { AutoMovieRecoveryPhotoCalibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import type { IRecoveryPhotoBoard } from "./IRecoveryPhotoBoard";
import type { IRecoveryPhotoCalibration } from "./IRecoveryPhotoCalibration";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { calibrateRecoveryPhotoBoards } from "./calibrateRecoveryPhotoBoards";

describe("calibrateRecoveryPhotoBoards", (): void => {
  const budget: IAutoMovieRecoveryCameraMapBudget = {
    ...recoveryStereoChart.budget,
    maxPixels: 1,
    maxObservations: 120,
    maxResectionTrials: 32,
    maxRefinementIterations: 40,
  };
  const policy: IRecoveryPhotoCalibrationPolicy = {
    model: "pinhole",
    supportPx: 2,
    minimumSupport: 0.9,
    lossPx: 1,
    tolerancePx: 1e-5,
    minimumRatio: 1e-5,
    maximumNullRatio: 0.05,
    gradientPx: 1e-10,
    seed: 79,
  };
  const lens: IRecoveryPhotoLens = {
    matrix: [1200, 3, 645, 0, 1110, 473, 0, 0, 1],
    distortion: [-0.03, 0.004, 0.001, -0.0015],
  };

  /** Independently project a 5 by 4 board under R_y(q) R_x(p). */
  function sequence(
    distortion: IRecoveryPhotoLens["distortion"],
    tilt: number = 1,
    badAnchor: boolean = false,
    noisePx: number = 0,
  ): IRecoveryPhotoBoard[] {
    const views: IRecoveryPhotoBoard[] = [];
    for (const [k, angles] of [[0, 0], [0.35, 0.12], [-0.44, 0.26], [0.21, -0.48], [-0.3, -0.31]].entries()) {
      const p: number = tilt * angles[0]!;
      const q: number = tilt * angles[1]!;
      const anchors: IRecoveryPhotoCorner[] = [];
      const heldOut: IRecoveryPhotoCorner[] | null = k === 4 ? [] : null;
      for (let i: number = 0; i < 20; i++) {
        const site: AutoMovieVector2Tuple = [((i % 5) - 2) * 0.05, (Math.floor(i / 5) - 1.5) * 0.05];
        const [x, y] = site;
        const z: number = Math.sin(p) * y;
        const depth: number = Math.cos(q) * z - Math.sin(q) * x + 0.55 + 0.06 * k;
        let u: number = (Math.cos(q) * x + Math.sin(q) * z + (k - 2) * 0.03) / depth;
        let v: number = (Math.cos(p) * y + ((k % 3) - 1) * 0.03) / depth;
        if (distortion !== null) {
          // Vector form of tangential distortion, r²P + 2(P·x)x.
          const [k1, k2, py, px] = distortion;
          const r: number = u * u + v * v;
          const scale: number = 1 + r * (k1 + r * k2) + 2 * (px * u + py * v);
          u = scale * u + r * px;
          v = scale * v + r * py;
        }
        const pixel: AutoMovieVector2Tuple = [1200 * u + 3 * v + 645, 1110 * v + 473];
        if (badAnchor && k === 1 && i === 3) pixel[0] += 70;
        (heldOut && i % 3 === 0 ? heldOut : anchors).push({ site, pixel });
      }
      for (const [j, corner] of [...anchors, ...(heldOut ?? [])].entries()) {
        const pixel: AutoMovieVector2Tuple = [
          corner.pixel[0] + noisePx * Math.sin(7 * j + k),
          corner.pixel[1] + noisePx * Math.cos(11 * j + 3 * k),
        ];
        if (j < anchors.length) anchors[j] = { ...corner, pixel };
        else heldOut![j - anchors.length] = { ...corner, pixel };
      }
      views.push({ capture: String(k), anchors, heldOut });
    }
    return views;
  }

  /** The matrix of the exact boards, whatever was left out of them. */
  function same(result: ReturnType<typeof calibrateRecoveryPhotoBoards>): IRecoveryPhotoCalibration {
    assert.ok(result.value !== null);
    for (const [i, value] of result.value.lens.matrix.entries())
      assert.ok(nclose(value, lens.matrix[i]!, policy.tolerancePx));
    return result.value;
  }

  function calibrate(
    boards: IRecoveryPhotoBoard[],
    settings: IRecoveryPhotoCalibrationPolicy = policy,
  ): ReturnType<typeof calibrateRecoveryPhotoBoards> {
    return calibrateRecoveryPhotoBoards(boards, 1280, 960, settings, budget);
  }

  test("recovers a skewed pinhole after one gross correspondence error", (): void => {
    const found: IRecoveryPhotoCalibration = requireRecoveryValue(calibrate(sequence(null, 1, true)));
    assert.deepEqual(found.rejected, [[], [3], [], [], []]);
    // The exact synthetic image tolerance is 1e-5 px. Require the
    // same absolute accuracy for each independent matrix entry.
    for (const [i, value] of found.lens.matrix.entries())
      assert.ok(nclose(value, lens.matrix[i]!, policy.tolerancePx));
    assert.ok(found.heldOutErrorPx! <= policy.tolerancePx);
    assert.equal(found.lens.distortion, null);
  });

  test("refines radial and tangential coefficients against held-out corners", (): void => {
    const found: IRecoveryPhotoCalibration = requireRecoveryValue(
      calibrate(sequence(lens.distortion), { ...policy, model: "brown" }),
    );
    assert.ok(found.lens.distortion !== null);
    assert.ok(found.anchorErrorPx < policy.tolerancePx && found.heldOutErrorPx! < policy.tolerancePx);
    // A 1e-6 coefficient error at radius 0.3 changes the radial pixel
    // by 3.24e-5 px at most. Check coefficients independently of fit.
    for (const [i, value] of found.lens.distortion.entries())
      assert.ok(nclose(value, lens.distortion![i]!, 1e-6));
    for (const [i, value] of found.lens.matrix.entries())
      assert.ok(nclose(value, lens.matrix[i]!, policy.tolerancePx));
  });

  test("says which coefficients the boards determine", (): void => {
    const found: IRecoveryPhotoCalibration = requireRecoveryValue(
      calibrate(sequence(lens.distortion, 1, false, 0.03), { ...policy, model: "brown-conrady", gradientPx: 1e-7, tolerancePx: 0.05 }),
    );
    assert.deepEqual(found.parameters.map(({ name }) => name), ["fx", "fy", "skew", "cx", "cy", "k1", "k2", "p1", "p2", "k3"]);
    assert.deepEqual(found.parameters.slice(5).map(({ value }) => value), found.lens.distortion);
    for (const { name, value, deviation, determined } of found.parameters) {
      assert.ok(deviation !== null && deviation > 0, name);
      assert.equal(determined, Math.abs(value) > deviation, name);
    }
    assert.ok(found.parameters[0]!.determined);
    assert.ok(found.designRatio > 0 && found.designRatio < 1);
  });

  test("needs fewer boards for a lens with held numbers and one focal length", (): void => {
    const square: readonly number[] = [900, 0, 639.5, 0, 900, 479.5, 0, 0, 1];
    const views: IRecoveryPhotoBoard[] = sequence(null).map((board: IRecoveryPhotoBoard): IRecoveryPhotoBoard => {
      function convert({ site, pixel }: IRecoveryPhotoCorner): IRecoveryPhotoCorner {
        const v: number = (pixel[1] - 473) / 1110;
        return { site, pixel: [900 * (pixel[0] - 645 - 3 * v) / 1200 + 639.5, 900 * v + 479.5] };
      }
      return { ...board, anchors: board.anchors.map(convert), heldOut: board.heldOut?.map(convert) ?? null };
    });
    for (const [held, training] of [[["skew"], [1, 3]], [["skew", "cx", "cy"], [1]]] as const) {
      const found: IRecoveryPhotoCalibration = requireRecoveryValue(
        calibrate([...training.map((k: number): IRecoveryPhotoBoard => views[k]!), views[4]!], { ...policy, focal: "shared", held }),
      );
      for (const [i, value] of found.lens.matrix.entries()) assert.ok(nclose(value, square[i]!, policy.tolerancePx));
      assert.equal(found.parameters[2]!.deviation, null);
      assert.equal(found.parameters[0]!.deviation, found.parameters[1]!.deviation);
    }
    const unknown: ReturnType<typeof calibrate> = calibrate(views, { ...policy, held: ["k1"] });
    assert.ok(!unknown.success);
    assert.equal(unknown.errors[0]!.path, "$input.policy.held");
  });

  test("calibrates a fisheye that sees nearly the whole half space", (): void => {
    const matrix: readonly number[] = [330, 0, 645, 0, 332, 473, 0, 0, 1];
    const views: IRecoveryPhotoBoard[] = [[0, 0, 0, 0], [0.5, 0.2, -0.12, 0], [-0.5, 0.3, 0.1, 0.05], [0.3, -0.6, 0.1, -0.05], [-0.4, -0.4, -0.05, 0.05]].map(
      ([p, q, tx, ty], k: number): IRecoveryPhotoBoard => {
        const anchors: IRecoveryPhotoCorner[] = [];
        const heldOut: IRecoveryPhotoCorner[] = [];
        for (let i: number = 0; i < 30; i++) {
          const x: number = ((i % 6) - 2.5) * 0.09;
          const y: number = (Math.floor(i / 6) - 2) * 0.09;
          const z: number = Math.sin(p!) * y;
          const depth: number = Math.cos(q!) * z - Math.sin(q!) * x + 0.12 + 0.02 * k;
          const across: number = Math.cos(q!) * x + Math.sin(q!) * z + tx!;
          const down: number = Math.cos(p!) * y + ty!;
          const angle: number = Math.atan2(Math.hypot(across, down), depth);
          const image: number = angle * (1 + 0.02 * angle ** 2 - 0.004 * angle ** 4) / Math.hypot(across, down);
          const pixel: AutoMovieVector2Tuple = [330 * across * image + 645, 332 * down * image + 473];
          if (depth <= 0 || pixel[0] < 0 || pixel[0] > 1279 || pixel[1] < 0 || pixel[1] > 959) continue;
          (k === 4 && i % 3 === 0 ? heldOut : anchors).push({ site: [x, y], pixel });
        }
        return { capture: String(k), anchors, heldOut: k === 4 ? heldOut : null };
      },
    );
    const wide: typeof budget = { ...budget, maxObservations: 150, maxRefinementIterations: 60 };
    const found: IRecoveryPhotoCalibration = requireRecoveryValue(
      calibrateRecoveryPhotoBoards(views, 1280, 960, { ...policy, model: "fisheye", supportPx: 12 }, wide),
    );
    // Rays up to 88 degrees from the axis.
    assert.ok(found.radius > Math.tan(88 * Math.PI / 180));
    for (const [i, value] of found.lens.matrix.entries()) assert.ok(nclose(value, matrix[i]!, policy.tolerancePx));
    for (const [i, value] of [0.02, -0.004, 0, 0].entries()) assert.ok(nclose(found.lens.distortion![i]!, value, 1e-6));
    // The polynomial of the tangent does not describe these boards.
    assert.ok(!calibrateRecoveryPhotoBoards(views, 1280, 960, { ...policy, model: "brown", supportPx: 200, tolerancePx: 1, maximumNullRatio: 0.9 }, wide).success);
  });

  test("corrects an independent subject point without assigning it a scale or a sensor uncertainty", (): void => {
    const input: AutoMovieRecoveryPhotoCalibration.IInput = {
      mode: "board-native", width: 1280, height: 960, boards: sequence(lens.distortion), budget,
      policy: { ...policy, model: "brown" }, tolerancePx: 1e-9, maxIterations: 32,
    };
    const prepared: AutoMovieRecoveryPhotoCalibration.IPrepared = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.prepare(input));
    assert.equal(prepared.camera.uncertaintyPx, null);
    assert.ok(!prepared.correct(input, [0, 0]).success);
    assert.ok(!prepared.correct(input, [-1, 400]).success);
    assert.ok(!prepared.correct({ ...input, mode: "cropped" }, [645, 473]).success);
    assert.ok(!prepared.correct({ ...input, width: 960, height: 1280 }, [645, 473]).success);
    // Independent ray (0.1, -0.05), squared radius 0.0125, Brown radial
    // scale 0.999625625 and tangential displacement (-58.75, 32.5) / 1e6.
    const u: number = 0.1 * 0.999625625 - 58.75e-6;
    const v: number = -0.05 * 0.999625625 + 32.5e-6;
    const pixel: AutoMovieVector2Tuple = requireRecoveryValue(prepared.correct(input, [1200 * u + 3 * v + 645, 1110 * v + 473]));
    assert.ok(Math.hypot(pixel[0] - 764.85, pixel[1] - 417.5) < policy.tolerancePx);
    for (const scale of [1, 1000]) {
      const score: AutoMovieRecoveryHumanPhoto.IProjection = requireRecoveryValue(AutoMovieRecoveryHumanPhoto.project({
        width: prepared.width, height: prepared.height, camera: prepared.camera,
        pose: { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 2 * scale] },
        visible: new Map([["site", { pixel, confidence: null }]]),
      }, { visible: new Map([["site", [0.2 * scale, -0.1 * scale, 0] as const]]) }));
      assert.ok(score.rmsPx !== null && score.rmsPx < policy.tolerancePx);
    }
    // Without an inverse the lens still comes back and claims no corrected pixel.
    const forward: ReturnType<typeof AutoMovieRecoveryPhotoCalibration.prepare> = AutoMovieRecoveryPhotoCalibration.prepare({ ...input, tolerancePx: Number.MIN_VALUE });
    assert.ok(!forward.success && forward.value !== null && forward.errors[0]!.path === "$input.boards");
    assert.deepEqual(forward.value.camera, prepared.camera);
    assert.ok(!forward.value.correct(input, [645, 473]).success);
    const excluded: Uint8Array = requireRecoveryValue(forward.value.mask(input, new Uint8Array(input.width * input.height)));
    assert.ok(excluded.every((label: number): boolean => label === 255));
    const assumed: ReturnType<typeof AutoMovieRecoveryPhotoCalibration.prepare> = AutoMovieRecoveryPhotoCalibration.prepare({
      ...input, maxIterations: 0, budget: { ...budget, maxObservations: 0 }, policy: { ...input.policy, lossPx: 0 },
    });
    assert.ok(!assumed.success && assumed.value !== null);
    assert.deepEqual(
      assumed.errors.map(({ path }) => path),
      ["$input.maxIterations", "$input.budget.maxObservations", "$input.policy.lossPx"],
    );
    assert.deepEqual(assumed.value.camera, prepared.camera);
    assert.ok(assumed.value.correct(input, [645, 473]).success);
    const unchecked: ReturnType<typeof AutoMovieRecoveryPhotoCalibration.prepare> = AutoMovieRecoveryPhotoCalibration.prepare({ ...input, boards: input.boards.slice(0, 4) });
    assert.ok(!unchecked.success && unchecked.value?.evidence.heldOutErrorPx === null);
    // At (945,473) the normalized ray is (0.25,0). The Brown model
    // moves the horizontal pixel 0.895 px left. Pull from column 944.
    const labels = new Uint8Array(input.width * input.height);
    const mid: number = 473 * input.width;
    labels[mid + 944] = 1;
    labels[mid + 645] = 255;
    const observed: AutoMovieRecoveryHumanPhoto.IProjectionView = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.observe(prepared, {
      capture: input, mask: labels,
      visible: new Map([["eye", { pixel: [1200 * u + 3 * v + 645, 1110 * v + 473], confidence: 0.4 }]]),
      pose: { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 2] },
    }));
    const corrected: Uint8Array = observed.mask!;
    assert.equal(corrected[mid + 945], 1);
    assert.equal(corrected[mid + 944], 0);
    assert.equal(corrected[mid + 645], 255);
    assert.equal(corrected[0], 255);
    // A site outside the capture and an unknown label leave the others as they are.
    const strange: Uint8Array = labels.slice();
    strange[mid + 644] = 7;
    const partial: ReturnType<typeof AutoMovieRecoveryPhotoCalibration.observe> = AutoMovieRecoveryPhotoCalibration.observe(prepared, {
      capture: input, mask: strange, pose: observed.pose,
      visible: new Map<string, AutoMovieRecoveryHumanPhoto.IVisibleSite>([
        ["eye", { pixel: [1200 * u + 3 * v + 645, 1110 * v + 473], confidence: 0.4 }],
        ["ear", { pixel: [-9, 0], confidence: null }],
      ]),
    });
    assert.ok(!partial.success && partial.value !== null);
    assert.deepEqual(partial.errors.map(({ path }) => path), ['$input.visible["ear"]', "$input.labels"]);
    assert.deepEqual(partial.value.visible, observed.visible);
    assert.equal(partial.value.mask![mid + 945], 1);
    assert.equal(partial.value.mask![mid + 644], 255);
    assert.ok(!prepared.mask({ ...input, mode: "resized" }, labels).success);
    labels.fill(0);
    labels[mid + 945] = 1;
    const score: AutoMovieRecoveryHumanPhoto.IProjection = requireRecoveryValue(AutoMovieRecoveryHumanPhoto.project(observed, {
      visible: new Map([["eye", [0.2, -0.1, 0] as const]]), mask: labels,
    }));
    assert.equal(score.iou, 1);
    assert.equal(score.sites.get("eye")?.confidence, 0.4);
    assert.ok(score.rmsPx !== null && score.rmsPx < policy.tolerancePx);
  });

  test("requires independent views even with subpixel detector noise", (): void => {
    // The per-axis perturbation is 0.15 px. Allow twice the largest
    // input displacement to cover propagated pose error on unused sites.
    const noisy: IRecoveryPhotoCalibrationPolicy = {
      ...policy, gradientPx: 1e-7, tolerancePx: 2 * Math.SQRT2 * 0.15,
    };
    const result: IRecoveryPhotoCalibration = requireRecoveryValue(calibrate(sequence(null, 1, false, 0.15), noisy));
    assert.ok(result.heldOutErrorPx! > 0 && result.heldOutErrorPx! < noisy.tolerancePx);
    const weak: ReturnType<typeof calibrate> = calibrate(sequence(null, 0.001, false, 0.15), noisy);
    assert.ok(!weak.success);
    assert.match(weak.errors[0]!.reason, /rank-degenerate/u);
  });

  test("finds no lens on parallel boards and evaluates every validation corner without refitting the lens", (): void => {
    const parallel: ReturnType<typeof calibrate> = calibrate(sequence(null, 0));
    assert.ok(!parallel.success);
    assert.match(parallel.errors[0]!.reason, /independent plane orientations/u);
    const views: IRecoveryPhotoBoard[] = sequence(null);
    const validation: IRecoveryPhotoBoard = views[4]!;
    const first: IRecoveryPhotoCorner = validation.heldOut![0]!;
    views[4] = { ...validation, heldOut: [
      { site: first.site, pixel: [first.pixel[0] + 1, first.pixel[1]] }, ...validation.heldOut!.slice(1),
    ] };
    const missed: ReturnType<typeof calibrate> = calibrate(views);
    assert.ok(!missed.success);
    assert.match(missed.errors[0]!.reason, /Held-out reprojection/u);
    assert.ok(nclose(same(missed).heldOutErrorPx!, 1, 1e-3));
    views[4] = { ...validation, heldOut: [validation.anchors[0]!] };
    const leaked: ReturnType<typeof calibrate> = calibrate(views);
    assert.ok(!leaked.success);
    assert.match(leaked.errors[0]!.reason, /appears twice/u);
    assert.equal(same(leaked).heldOutErrorPx, null);
  });

  test("requires separate training and evaluation captures and bounded refinement", (): void => {
    const views: IRecoveryPhotoBoard[] = sequence(lens.distortion);
    const few: ReturnType<typeof calibrate> = calibrate(views.slice(2));
    assert.ok(!few.success && few.value === null);
    assert.match(few.errors[0]!.reason, /at least 3 training/u);
    const unchecked: ReturnType<typeof calibrate> = calibrate(sequence(null).slice(0, 4));
    assert.ok(!unchecked.success);
    assert.deepEqual(unchecked.errors.map(({ reason }) => reason), ["No held-out capture checks the lens. Supply one."]);
    assert.equal(same(unchecked).heldOutErrorPx, null);
    const stopped: ReturnType<typeof calibrate> = calibrateRecoveryPhotoBoards(
      views, 1280, 960, { ...policy, model: "brown" }, { ...budget, maxRefinementIterations: 1 },
    );
    assert.ok(!stopped.success);
    // The last lens is no least error, so its numbers have no deviation.
    assert.ok(stopped.value !== null && stopped.value.parameters.every(({ deviation }) => deviation === null));
    assert.equal(stopped.errors[0]?.kind, "undecided");
    if (stopped.errors[0]?.kind === "undecided") {
      assert.equal(stopped.errors[0].value.termination, "exhausted");
      assert.equal(stopped.errors[0].value.limit, 1);
      assert.equal(stopped.errors[0].value.unit, "px");
      assert.equal(typeof stopped.errors[0].value.residual, "number");
    }
    assert.match(stopped.errors[0]!.reason, /refinement budget exhausted/u);
    const empty: ReturnType<typeof calibrate> = calibrate([...views.slice(0, 4), { ...views[4]!, heldOut: [] }]);
    assert.ok(!empty.success);
    assert.match(empty.errors[0]!.reason, /unused corners/u);
  });

  test("rejects all anchor ordinals when a validation homography crosses the camera plane", () => {
    const training = sequence(null).slice(0, 4);
    const baseline = same(calibrate(training));
    const q = -80 * Math.PI / 180;
    const anchors: IRecoveryPhotoCorner[] = [];
    // The two columns have opposite depths but finite in-frame pixels.
    for (const x of [-0.2, 0.2]) for (const y of [-0.01, 0.01]) {
      const depth = 0.02 - x * Math.sin(q);
      anchors.push({ site: [x, y], pixel: [645 + (1200 * x * Math.cos(q) + 3 * y) / depth, 473 + 1110 * y / depth] });
    }
    const invalid: IRecoveryPhotoBoard = {
      capture: "straddling", anchors, heldOut: [{ site: [0, 0], pixel: [645, 473] }],
    };
    const result = AutoMovieRecoveryPhotoCalibration.prepare({
      mode: "board-native", width: 1280, height: 960, boards: [...training, invalid],
      policy, budget, tolerancePx: 1e-5, maxIterations: 32,
    });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.boards[4]"]);
    assert.match(result.errors[0]!.reason, /crosses the camera plane/u);
    const evidence = result.value.evidence;
    assert.deepEqual(evidence.rejected, [[], [], [], [], [0, 1, 2, 3]]);
    assert.equal(evidence.heldOutErrorPx, null);
    assert.deepEqual(evidence.lens, baseline.lens);
    assert.equal(evidence.anchorErrorPx, baseline.anchorErrorPx);
    const mixed = same(calibrate([...training, invalid, sequence(null)[4]!]));
    assert.deepEqual(mixed.rejected, [[], [], [], [], [0, 1, 2, 3], []]);
    assert.ok(mixed.heldOutErrorPx !== null && mixed.heldOutErrorPx <= policy.tolerancePx);
  });

  test("retains calibration when a held-out corner overflows the validation rotation", () => {
    const boards = sequence(null);
    const validation = boards[4]!;
    const good = validation.heldOut!;
    const bad: IRecoveryPhotoCorner = {
      site: [Number.MAX_VALUE, Number.MAX_VALUE], pixel: [645, 473],
    };
    // In view 4, the first row of Ry(-0.31) Rx(-0.3) gives a
    // coefficient sum above one. Both products fit, their sum cannot.
    assert.ok(Math.cos(-0.31) + Math.sin(-0.31) * Math.sin(-0.3) > 1);
    const prepare = (heldOut: IRecoveryPhotoCorner[]) => AutoMovieRecoveryPhotoCalibration.prepare({
      mode: "board-native", width: 1280, height: 960,
      boards: [...boards.slice(0, 4), { ...validation, heldOut }],
      policy, budget, tolerancePx: 1e-5, maxIterations: 32,
    });
    const baseline = requireRecoveryValue(prepare([...good])).evidence;
    assert.ok(baseline.heldOutErrorPx !== null && baseline.heldOutErrorPx <= policy.tolerancePx);
    for (const corners of [[bad, ...good], [...good, bad], [bad]]) {
      const result = prepare(corners);
      assert.ok(!result.success && result.value);
      assert.deepEqual(result.errors.map(({ path }) => path), ["$input.boards[4]"]);
      const evidence = result.value.evidence;
      assert.equal(result.errors[0]!.reason, "A validation corner is unrepresentable.");
      assert.deepEqual(evidence.lens, baseline.lens);
      assert.deepEqual(evidence.rejected, [[], [], [], [], []]);
      assert.equal(evidence.anchorErrorPx, baseline.anchorErrorPx);
      assert.equal(evidence.heldOutErrorPx, corners.length === 1 ? null : baseline.heldOutErrorPx);
      if (corners.length > 1) assert.deepEqual(evidence, baseline);
    }
    const first = good[0]!;
    const shifted: IRecoveryPhotoCorner = {
      site: first.site, pixel: [first.pixel[0] + 3, first.pixel[1] + 4],
    };
    for (const corners of [[bad, shifted], [shifted, bad]]) {
      const result = prepare(corners);
      assert.ok(!result.success && result.value);
      const evidence = result.value.evidence;
      assert.deepEqual(evidence.lens, baseline.lens);
      assert.equal(evidence.anchorErrorPx, baseline.anchorErrorPx);
      // Moving a validation pixel by (3,4) changes its residual by at most
      // the original calibration error from the exact five-pixel distance.
      const error = evidence.heldOutErrorPx;
      assert.ok(error !== null && Math.abs(error - 5) <= policy.tolerancePx);
      assert.deepEqual(result.errors.map(({ path, reason }) => [path, reason]), [
        ["$input.boards[4]", "A validation corner is unrepresentable."],
        ["$input.boards[4]", `Held-out reprojection of ${error} px exceeds the tolerance of ${policy.tolerancePx} px.`],
      ]);
    }
    const sentinel = new Error("held-out site iterator");
    const opposite: IRecoveryPhotoCorner = { site: [-Number.MAX_VALUE, -Number.MAX_VALUE], pixel: [645, 473] };
    const repeated = prepare([bad, shifted, opposite]);
    assert.ok(!repeated.success && repeated.value);
    assert.deepEqual(repeated.errors.map((item) => item.path), Array(3).fill("$input.boards[4]"));
    assert.deepEqual(repeated.errors.slice(0, 2).map((item) => item.reason),
      Array(2).fill("A validation corner is unrepresentable."));
    assert.match(repeated.errors[2]!.reason, /^Held-out reprojection of /u);
    assert.deepEqual(repeated.value.evidence.lens, baseline.lens);
    const site = new Proxy(first.site, {
      get(target, key, receiver) {
        if (key === Symbol.iterator) throw sentinel;
        return Reflect.get(target, key, receiver);
      },
    });
    assert.throws(() => prepare([{ site, pixel: first.pixel }]), (error: unknown) => error === sentinel);
    assert.deepEqual(requireRecoveryValue(prepare([...good])).evidence, baseline);
  });

  test("refuses a two-cycle between distinct sixteen-corner supports", () => {
    const anchors: IRecoveryPhotoCorner[] = [];
    // Distances in units of 100 pixels. Opposite tangential offsets on
    // alternating spokes cancel rotation and preserve fourfold symmetry.
    function ring(r: number, radial: number, tangent: number): void {
      for (let i = 0; i < 8; ++i) {
        const x = Math.cos(i * Math.PI / 4), y = Math.sin(i * Math.PI / 4);
        const t = i % 2 === 0 ? tangent : -tangent;
        anchors.push({
          site: [0.1 * r * x, 0.1 * r * y],
          pixel: [645 + 100 * (radial * x - t * y), 473 + 100 * (radial * y + t * x)],
        });
      }
    }
    ring(1, 0.99361, 0);
    ring(2, 1.9999, Math.sqrt(0.01 - 0.0001 ** 2));
    ring(0.01, 0.011, Math.sqrt(0.01 - 0.001 ** 2));
    const all = [...anchors.keys()];
    const outer = all.slice(0, 16);
    const inner = [...all.slice(0, 8), ...all.slice(16)];
    // For normalized DLT, minimize sum((s*r-radial)^2 + tangent^2)
    // divided by 1 + 2*(s*mean(r)/mean(pixel radius))^2. The positive
    // stationary scales are about 1.0013 (all), 0.99995 (inner) and
    // 1.00002 (outer). The outer ring needs 0.9999 <= s <= 1 and the
    // inner ring needs 1 <= s <= 1.2 at the ten-pixel boundary.
    function support(indices: number[]): number[] {
      const { matrix: h } = requireRecoveryValue(AutoMovieRecoveryCameraGeometry.fitHomography(
        indices.map(i => anchors[i]!.site), indices.map(i => anchors[i]!.pixel),
        policy.minimumRatio, budget.maxSingularSweeps,
      ));
      return all.filter(i => {
        const { site: [x, y], pixel: [u, v] } = anchors[i]!;
        const w = h[6]! * x + h[7]! * y + h[8]!;
        return Math.hypot(
          (h[0]! * x + h[1]! * y + h[2]!) / w - u,
          (h[3]! * x + h[4]! * y + h[5]!) / w - v,
        ) <= 10;
      });
    }
    assert.deepEqual(support(all), inner);
    assert.deepEqual(support(inner), outer);
    assert.deepEqual(support(outer), inner);
    const board: IRecoveryPhotoBoard = {
      capture: "cycle", anchors, heldOut: [{ site: [0, 0], pixel: [645, 473] }],
    };
    const result = AutoMovieRecoveryPhotoCalibration.prepare({
      mode: "board-native", width: 1280, height: 960, boards: [...sequence(null).slice(0, 4), board],
      policy: { ...policy, supportPx: 10, minimumSupport: 0.5 },
      budget: { ...budget, maxResectionTrials: 1 }, tolerancePx: 1e-5, maxIterations: 32,
    });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [["undecided", "$input.boards[4]"]]);
    assert.match(result.errors[0]!.reason, /consensus membership cycles/u);
    assert.deepEqual(result.value.evidence.rejected, [[], [], [], [], all]);
    assert.equal(result.value.evidence.heldOutErrorPx, null);
  });

  test("recovers the lens through public preparation with one wrong corner", (): void => {
    const prepared = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.prepare({
      mode: "board-native", width: 1280, height: 960, boards: sequence(null, 1, true), budget,
      policy, tolerancePx: 1e-5, maxIterations: 32,
    }));
    assert.deepEqual(prepared.evidence.rejected, [[], [3], [], [], []]);
    for (const [i, value] of prepared.evidence.lens.matrix.entries())
      assert.ok(nclose(value, lens.matrix[i]!, policy.tolerancePx));
    assert.equal(prepared.camera.focalPx[0], prepared.evidence.lens.matrix[0]);
  });

  test("publishes the usable partial fit with its unmet sampling request", () => {
    const result = AutoMovieRecoveryPhotoCalibration.prepare({
      mode: "board-native", width: 1280, height: 960, boards: sequence(null, 1, true), budget,
      policy: { ...policy, samplingConfidence: 1 }, tolerancePx: 1e-5, maxIterations: 32,
    });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [["undecided", "$input.boards[1]"]]);
    assert.match(result.errors[0]!.reason, /31 random draws/u);
    assert.deepEqual(result.value.evidence.rejected, [[], [3], [], [], []]);
    assert.ok(result.value.evidence.heldOutErrorPx! <= policy.tolerancePx);
  });

  test("maps missing-corner rejected indices back to original anchors", (): void => {
    const views = sequence(null);
    const original = views[1]!;
    const shifted: IRecoveryPhotoCorner[] = original.anchors.map((corner: IRecoveryPhotoCorner, at: number): IRecoveryPhotoCorner =>
      at === 3 ? { ...corner, pixel: [corner.pixel[0] + 70, corner.pixel[1]] } : corner);
    const outOfFrame: IRecoveryPhotoCorner = { site: [9, 9], pixel: [-100, -100] };
    views[1] = {
      ...original,
      anchors: [outOfFrame, ...shifted],
    };
    const result = calibrate(views);
    assert.equal(result.success, false);
    assert.ok(result.value !== null);
    assert.deepEqual(result.value.rejected[1], [0, 4]);
    assert.ok(result.errors.some(({ path }) => path === "$input.boards[1]"));
  });

  test("validates observation confidence at inclusive endpoints and rejects each bad site", (): void => {
    const input: AutoMovieRecoveryPhotoCalibration.IInput = {
      mode: "board-native", width: 1280, height: 960, boards: sequence(null), budget,
      policy, tolerancePx: 1e-5, maxIterations: 32,
    };
    const prepared: AutoMovieRecoveryPhotoCalibration.IPrepared = requireRecoveryValue(
      AutoMovieRecoveryPhotoCalibration.prepare(input),
    );
    const pixel: AutoMovieVector2Tuple = requireRecoveryValue(prepared.correct(input, [645, 473]));
    const empty = AutoMovieRecoveryPhotoCalibration.observe(prepared, {
      capture: input, visible: new Map([["lost", { pixel, confidence: -1 }]]),
      pose: { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 2] },
    });
    assert.ok(!empty.success && empty.value === null);
    assert.deepEqual(empty.errors.map(({ path }) => path), ['$input.visible["lost"]']);
    const bad: readonly [string, number][] = [
      ["nan", Number.NaN], ["positive", Infinity], ["negative", -Infinity], ["low", -0.1], ["high", 1.1],
    ];
    const visible = new Map<string, AutoMovieRecoveryHumanPhoto.IVisibleSite>([
      ...bad.map(([id, confidence]): [string, AutoMovieRecoveryHumanPhoto.IVisibleSite] => [id, { pixel, confidence }]),
      ["null", { pixel, confidence: null }],
      ["zero", { pixel, confidence: 0 }],
      ["one", { pixel, confidence: 1 }],
      ["half", { pixel, confidence: 0.5 }],
    ]);
    const observed = AutoMovieRecoveryPhotoCalibration.observe(prepared, {
      capture: input, visible,
      pose: { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 2] },
    });
    assert.equal(observed.success, false);
    assert.ok(observed.value !== null);
    assert.deepEqual(observed.errors.map(({ path }) => path), bad.map(([id]) => `$input.visible[${JSON.stringify(id)}]`));
    assert.deepEqual([...observed.value.visible.keys()], ["null", "zero", "one", "half"]);
    assert.equal(observed.value.visible.get("null")?.confidence, null);
    assert.equal(observed.value.visible.get("zero")?.confidence, 0);
    assert.equal(observed.value.visible.get("one")?.confidence, 1);
    assert.equal(observed.value.visible.get("half")?.confidence, 0.5);
  });

  test("keeps inclusive board confidence endpoints and names out-of-range scores", (): void => {
    const base: AutoMovieRecoveryPhotoCalibration.IInput = {
      mode: "board-native", width: 1280, height: 960, boards: sequence(null), budget,
      policy, tolerancePx: 1e-5, maxIterations: 32,
    };
    for (const confidence of [0, 0.75, 1]) {
      const prepared = AutoMovieRecoveryPhotoCalibration.prepare({
        ...base, policy: { ...policy, samplingConfidence: confidence },
      });
      assert.ok(prepared.success, `confidence ${confidence}`);
    }
    for (const confidence of [-0.1, 1.1, Number.NaN]) {
      const prepared = AutoMovieRecoveryPhotoCalibration.prepare({
        ...base, policy: { ...policy, samplingConfidence: confidence },
      });
      assert.equal(prepared.success, false);
      assert.ok(prepared.value !== null);
      assert.deepEqual(
        prepared.errors.filter(({ path }) => path === "$input.policy.samplingConfidence").length,
        1,
      );
    }
  });

  test("keeps the lens and training metrics fixed when only held-out corners change", (): void => {
    const settings: IRecoveryPhotoCalibrationPolicy = { ...policy, model: "brown", tolerancePx: 1 };
    const views: IRecoveryPhotoBoard[] = sequence(lens.distortion);
    const base: IRecoveryPhotoCalibration = requireRecoveryValue(calibrate(views, settings));
    const moved: IRecoveryPhotoBoard[] = views.map((board, index) => index !== 4 ? board : {
      ...board,
      heldOut: board.heldOut!.map((corner, at) => at !== 0 ? corner : {
        site: corner.site,
        pixel: [corner.pixel[0] + 0.5, corner.pixel[1]],
      }),
    });
    const changed: IRecoveryPhotoCalibration = requireRecoveryValue(calibrate(moved, settings));
    assert.deepEqual(changed.lens, base.lens);
    assert.equal(changed.anchorErrorPx, base.anchorErrorPx);
    assert.equal(changed.designRatio, base.designRatio);
    assert.deepEqual(changed.parameters.map(({ determined }) => determined), base.parameters.map(({ determined }) => determined));
    assert.deepEqual(changed.parameters.map(({ deviation }) => deviation), base.parameters.map(({ deviation }) => deviation));
    assert.ok(nclose(changed.heldOutErrorPx!, 0.5, 1e-3));
    assert.ok(base.heldOutErrorPx! < 1e-5);
  });

  test("does not require a resident pixel allocation to calibrate measured sites", (): void => {
    const views: IRecoveryPhotoBoard[] = sequence(null);
    const result: ReturnType<typeof calibrate> = calibrateRecoveryPhotoBoards(
      views, 1280, 960, policy, { ...budget, maxObservations: 100 },
    );
    assert.ok(result.success);
    const short: ReturnType<typeof calibrate> = calibrateRecoveryPhotoBoards(
      views, 1280, 960, policy, { ...budget, maxObservations: 99 },
    );
    assert.ok(!short.success);
    assert.equal(short.errors[0]!.kind, "camera-budget");
  });

  test("shows fourth-power ambiguity on a compact noisy board", (): void => {
    const noisy: IRecoveryPhotoCalibrationPolicy = {
      ...policy, model: "brown", gradientPx: 1e-7, tolerancePx: 0.05,
    };
    const result: IRecoveryPhotoCalibration = requireRecoveryValue(
      calibrate(sequence(lens.distortion, 1, false, 0.03), noisy),
    );
    // Changing k₂ by the entire injected coefficient displaces even
    // the outermost observed ray by less than the scoring tolerance.
    assert.ok(1204 * Math.abs(lens.distortion![1]) * result.radius ** 5 < noisy.tolerancePx);
    assert.ok(result.heldOutErrorPx! < noisy.tolerancePx);
    assert.ok(result.lens.distortion![1] * lens.distortion![1] < 0);
  });

  test("leaves out duplicate captures and invalid coordinates and refuses excessive work before solving", (): void => {
    const views: IRecoveryPhotoBoard[] = sequence(null);
    const repeated: ReturnType<typeof calibrate> = calibrate([...views.slice(0, 4), { ...views[4]!, capture: "0" }]);
    assert.ok(!repeated.success);
    assert.match(repeated.errors[0]!.reason, /distinct capture/u);
    assert.equal(same(repeated).rejected[4]!.length, views[4]!.anchors.length);
    const over: ReturnType<typeof calibrate> = calibrateRecoveryPhotoBoards(views, 1280, 960, policy, {
      ...budget, maxObservations: 10,
    });
    assert.ok(!over.success);
    assert.equal(over.errors[0]!.kind, "camera-budget");
    views[0] = { ...views[0]!, anchors: [
      { site: [0, 0], pixel: [-1, 100] }, ...views[0]!.anchors.slice(1),
    ] };
    const invalid: ReturnType<typeof calibrate> = calibrate(views);
    assert.ok(!invalid.success);
    assert.match(invalid.errors[0]!.reason, /inside the image/u);
    assert.equal(invalid.errors.length, 1);
    assert.deepEqual(same(invalid).rejected, [[0], [], [], [], []]);
  });
});
