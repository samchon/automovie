import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRecoveryPhotoCalibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

const rotation: number[] = [1, 0, 0, 0, -1, 0, 0, 0, -1];
const head: AutoMovieRecoveryPhotoCalibration.IAnchor = { site: [0, 1.6, 0], pixel: [500, 100] };
const foot: AutoMovieRecoveryPhotoCalibration.IAnchor = { site: [0, 0, 0], pixel: [500, 500] };
// The least-squares kernel resolves 1e-12. Amplify it by the inverse ray
// ratio 5 and the focal length of 1000 px.
const tolerancePx: number = 5e-9;

function chart(patch: Partial<AutoMovieRecoveryPhotoCalibration.IChart["camera"]> = {}): AutoMovieRecoveryPhotoCalibration.IChart {
  return {
    width: 1000, height: 600,
    camera: {
      type: "pinhole", calibration: "supplied-intrinsics", distortion: "caller-corrected",
      focalPx: [1000, 1000], principalPointPx: [500, 300], skewPx: 0, uncertaintyPx: null, ...patch,
    },
  };
}

function standing(patch: Partial<AutoMovieRecoveryPhotoCalibration.ILocation> = {}): AutoMovieRecoveryPhotoCalibration.ILocation {
  return {
    view: chart(), rotation, anchors: [head, foot], validation: [{ site: [0.4, 0.8, 0], pixel: [600, 300] }],
    minimumRatio: 0.01, tolerancePx, budget: { maxSingularSweeps: 64 }, ...patch,
  };
}

/** Seven points of a car in metres, not on one plane. */
const CAR: AutoMovieVector3Tuple[] = [
  [-1.35, 0.32, 0.8], [1.35, 0.32, 0.8], [-1.35, 0.32, -0.8], [1.35, 0.32, -0.8],
  [-0.4, 1.42, 0.55], [0.7, 1.4, 0.55], [2.1, 0.6, 0.6],
];

/** A camera at the 3:4:5 triangle, 7 m away and turned down a little. */
const TRUE: { rotation: number[]; translation: AutoMovieVector3Tuple } = ((): { rotation: number[]; translation: AutoMovieVector3Tuple } => {
  const c: number = Math.cos(0.15), s: number = Math.sin(0.15);
  // Rows: right, down, forward of a camera that looks along (-0.6, 0, -0.8), then pitched.
  const flat: number[][] = [[0.8, 0, -0.6], [0, -1, 0], [-0.6, 0, -0.8]];
  return {
    rotation: [
      ...flat[0]!,
      ...flat[1]!.map((v: number, i: number): number => c * v - s * flat[2]![i]!),
      ...flat[2]!.map((v: number, i: number): number => s * flat[1]![i]! + c * v),
    ],
    translation: [0.2, 0.5, 7],
  };
})();

function see(site: AutoMovieVector3Tuple, noise: readonly [number, number] = [0, 0]): AutoMovieRecoveryPhotoCalibration.IAnchor {
  const at: number[] = [0, 1, 2].map((row: number): number =>
    TRUE.rotation[3 * row]! * site[0] + TRUE.rotation[3 * row + 1]! * site[1] + TRUE.rotation[3 * row + 2]! * site[2] + TRUE.translation[row]!);
  return { site, pixel: [500 + (1000 * at[0]!) / at[2]! + noise[0], 300 + (1000 * at[1]!) / at[2]! + noise[1]] };
}

function distance(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(...a.map((value: number, i: number): number => value - b[i]!));
}

/** The first finding of a request that fixes no camera. */
function reason(input: AutoMovieRecoveryPhotoCalibration.ILocation): string {
  const result: ReturnType<typeof AutoMovieRecoveryPhotoCalibration.locate> = AutoMovieRecoveryPhotoCalibration.locate(input);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  return `${result.errors[0]!.path} ${result.errors[0]!.reason}`;
}

/** The camera of a request with exactly one finding. */
function located(input: AutoMovieRecoveryPhotoCalibration.ILocation, expected: RegExp): AutoMovieRecoveryPhotoCalibration.ISeed {
  const result: ReturnType<typeof AutoMovieRecoveryPhotoCalibration.locate> = AutoMovieRecoveryPhotoCalibration.locate(input);
  assert.ok(!result.success && result.value !== null);
  assert.equal(result.errors.length, 1);
  assert.match(`${result.errors[0]!.path} ${result.errors[0]!.reason}`, expected);
  return result.value;
}

describe("locatePhotoCamera with a known orientation", (): void => {
  test("localizes overflow to the independent site without dropping the supplied pose", () => {
    const c = Math.SQRT1_2;
    const turn = [c, -c, 0, c, c, 0, 0, 0, 1];
    // At a depth of ten units, a two-unit displacement projects to
    // 200 pixels, split equally between the two axes by the 45 degree turn.
    for (const scale of [1, 1e307]) {
      const anchors: AutoMovieRecoveryPhotoCalibration.IAnchor[] = [-1, 1].map(
        (sign): AutoMovieRecoveryPhotoCalibration.IAnchor => ({
          site: [sign * 2 * scale, 0, 0], pixel: [500 + sign * 200 * c, 300 + sign * 200 * c],
        }),
      );
      const good: AutoMovieRecoveryPhotoCalibration.IAnchor = {
        site: [0, 2 * scale, 0], pixel: [500 - 200 * c, 300 + 200 * c],
      };
      // First overflow a rotation row, then the translated depth. Dividing
      // by infinite depth would falsely confirm the principal point.
      const bad: AutoMovieRecoveryPhotoCalibration.IAnchor = {
        site: scale === 1 ? [Number.MAX_VALUE, Number.MAX_VALUE, 1] : [0, 0, Number.MAX_VALUE],
        pixel: [500, 300],
      };
      const locate = (validation: AutoMovieRecoveryPhotoCalibration.IAnchor[]) =>
        AutoMovieRecoveryPhotoCalibration.locate(standing({ rotation: turn, anchors, validation }));
      const baseline = requireRecoveryValue(locate([good]));
      assert.deepEqual(baseline.pose.rotation, turn);
      assert.ok(nclose(baseline.pose.translation[2] / scale, 10, 5e-12));
      assert.ok(baseline.validationErrorPx! <= tolerancePx);
      for (const validation of [[good, bad], [bad, good]]) {
        const result = locate(validation);
        assert.ok(!result.success && result.value);
        assert.deepEqual(result.errors.map(({ path }) => path), [`$input.validation[${validation.indexOf(bad)}]`]);
        assert.match(result.errors[0]!.reason, /miss the independent site/u);
        assert.deepEqual(result.value, { ...baseline, validationErrorPx: null });
      }
      assert.deepEqual(requireRecoveryValue(locate([good])), baseline);
      const failure = new Error("caller site unavailable");
      assert.throws(() => locate([{ ...good, get site(): AutoMovieVector3Tuple { throw failure; } }]),
        (error: unknown) => error === failure);
    }
  });

  test("scores the rounded site-unit translation at the anchors and independent site", () => {
    const origin = 9007199254740992;
    // In camera coordinates x = 0.4 at both anchors and z = 4.
    // At this origin the published translation loses the 0.4 correction.
    const anchors: AutoMovieRecoveryPhotoCalibration.IAnchor[] = [
      { site: [origin, 1.6, 0], pixel: [600, 100] },
      { site: [origin, 0, 0], pixel: [600, 500] },
    ];
    const check: AutoMovieRecoveryPhotoCalibration.IAnchor = { site: [origin - 2, 0.8, 0], pixel: [100, 300] };
    const result = AutoMovieRecoveryPhotoCalibration.locate(standing({ anchors, validation: [check] }));
    assert.ok(!result.success && result.value);
    const { pose, maximumErrorPx, validationErrorPx } = result.value;
    const [tx, ty, tz] = pose.translation;
    const residual = ({ site: [x, y], pixel: [u, v] }: AutoMovieRecoveryPhotoCalibration.IAnchor): number =>
      Math.hypot(500 + 1000 * (x + tx) / tz - u, 300 + 1000 * (ty - y) / tz - v);
    assert.ok(nclose(maximumErrorPx, 100, tolerancePx));
    assert.ok(nclose(validationErrorPx!, residual(check), tolerancePx));
    for (const [i, anchor] of anchors.entries())
      assert.ok(nclose(result.value.anchors[i]!.errorPx, residual(anchor), tolerancePx));
    assert.deepEqual(result.errors.map(({ path }) => path),
      ["$input.anchors[0]", "$input.validation[0]"]);
  });

  test("contains overflowing rotation rows and applies measurement bounds before division", () => {
    const refused = AutoMovieRecoveryPhotoCalibration.locate(standing({
      rotation: [1e308, 1e308, 0, -1e308, 1e308, 0, 0, 0, 1],
    }));
    assert.ok(!refused.success && refused.value === null);
    assert.deepEqual(refused.errors.map(({ path }) => path), ["$input.rotation", "$input.anchors"]);
    const distance: AutoMovieRecoveryPhotoCalibration.IDistance = {
      source: "ruler", between: [[0, 0, 0], [3, 0, 0]], distanceM: 1, uncertaintyM: 1 - Number.EPSILON / 2,
    };
    const measured = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing({ distances: [distance] })));
    assert.equal(measured.scale!.minimum, Number.EPSILON / 6);
    const unit: AutoMovieRecoveryPhotoCalibration.IDistance = {
      ...distance, between: [[0, 0, 0], [1, 0, 0]], uncertaintyM: 0,
    };
    const conflict = AutoMovieRecoveryPhotoCalibration.locate(standing({
      distances: [unit, { ...unit, source: "other", distanceM: 1 + Number.EPSILON }],
    }));
    assert.ok(!conflict.success && conflict.value?.scale);
    assert.deepEqual(conflict.errors.map(({ path }) => path), ["$input.distances"]);
    assert.deepEqual([conflict.value.scale.minimum, conflict.value.scale.maximum], [null, null]);
  });

  test("places two points and checks a third in whatever unit the sites have", (): void => {
    // At f = 1000 px and h = 400 px, the distance is 2.5 times the height.
    const found: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing()));
    assert.equal(found.scale, null);
    assert.equal(found.rotationSource, "supplied");
    assert.equal(found.covariance, null);
    assert.deepEqual(found.pose.rotation, rotation);
    assert.deepEqual(found.alternatives, []);
    assert.ok(found.validationErrorPx! <= tolerancePx);
    assert.ok(nclose(found.pose.translation[2], 4, 5e-12));
    // Neither point could be left out.
    assert.deepEqual(found.anchors.map(({ heldOutErrorPx }) => heldOutErrorPx), [null, null]);
    for (const scale of [1e-307, 0.75, 1e200]) {
      const scaled: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing({
        anchors: [{ ...head, site: [0, 1.6 * scale, 0] }, foot],
        validation: [{ site: [0.4 * scale, 0.8 * scale, 0], pixel: [600, 300] }],
      })));
      assert.ok(nclose(scaled.pose.translation[1] / scale, 0.8, 5e-12));
      assert.ok(nclose(scaled.pose.translation[2] / scale, 4, 5e-12));
    }
  });

  test("handles skew and two distinct depths away from the principal ray", (): void => {
    // R P + t = (1, -1, 4), R Q + t = (1, 1, 5).
    const found: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing({
      view: chart({ focalPx: [1000, 800], skewPx: 100 }), validation: [],
      anchors: [{ site: [0, 2, 1], pixel: [725, 100] }, { site: [0, 0, 0], pixel: [720, 460] }],
    })));
    assert.ok(distance(found.pose.translation, [1, 1, 5]) <= 1e-11);
    assert.equal(found.validationErrorPx, null);
  });

  test("weighs many points and tells what each would miss without itself", (): void => {
    const shifted: AutoMovieRecoveryPhotoCalibration.IAnchor[] = CAR.map((site: AutoMovieVector3Tuple, i: number): AutoMovieRecoveryPhotoCalibration.IAnchor =>
      see(site, i === 3 ? [3, 0] : [0, 0]));
    const input: AutoMovieRecoveryPhotoCalibration.ILocation = standing({ rotation: TRUE.rotation, anchors: shifted, validation: [], tolerancePx: 4 });
    const plain: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(input));
    const held: number[] = plain.anchors.map(({ heldOutErrorPx }): number => heldOutErrorPx!);
    // Without the shifted point the camera is exact, so its held-out error is its whole shift.
    assert.equal(held.indexOf(Math.max(...held)), 3);
    assert.ok(Math.abs(held[3]! - 3) <= 0.05);
    assert.ok(plain.anchors[3]!.errorPx < held[3]!);
    const doubted: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate({
      ...input, view: chart({ uncertaintyPx: 0.1 }),
      anchors: shifted.map((anchor: AutoMovieRecoveryPhotoCalibration.IAnchor, i: number): AutoMovieRecoveryPhotoCalibration.IAnchor => (i === 3 ? { ...anchor, uncertaintyPx: 10 } : anchor)),
    }));
    assert.ok(distance(doubted.pose.translation, TRUE.translation) < distance(plain.pose.translation, TRUE.translation) / 100);
  });

  test("finds no camera from coincident or weak rays and negative depths", (): void => {
    for (const [trial, expected] of [
      [{ ...head, pixel: foot.pixel }, /rank-degenerate/u],
      [{ ...head, pixel: [500, 499] }, /rank-degenerate/u],
      [{ ...head, pixel: [500, 599] }, /positive fitted depth/u],
      [{ ...head, site: foot.site }, /coincide/u],
      [{ ...head, site: [0, Number.MAX_VALUE, 0] }, /Unrepresentable/u],
    ] as const)
      assert.match(reason(standing({ anchors: [trial, foot], validation: [] })), expected);
    assert.match(reason(standing({ rotation: [2, ...rotation.slice(1)] })), /orthonormal/u);
    assert.match(reason(standing({ rotation: [-1, ...rotation.slice(1)] })), /orientation/u);
    assert.match(reason(standing({ anchors: [head] })), /at least 2/u);
  });

  test("keeps measurable out-of-chart validation residuals and original indices", (): void => {
    const outside: AutoMovieRecoveryPhotoCalibration.IAnchor = { site: [0.4, 0.8, 0], pixel: [1000, 300] };
    const single = AutoMovieRecoveryPhotoCalibration.locate(standing({ validation: [outside] }));
    assert.equal(single.success, false);
    assert.ok(single.value);
    assert.deepEqual(single.errors.map(({ path }) => path), [
      "$input.validation[0].pixel",
      "$input.validation[0]",
    ]);
    assert.ok(nclose(single.value.validationErrorPx!, 400, 1e-9));
    assert.deepEqual(single.value.pose.translation, [0, 0.8, 4]);
    const mixed = AutoMovieRecoveryPhotoCalibration.locate(standing({
      validation: [
        { site: [0.4, 0.8, 0], pixel: [600, 300] },
        outside,
        { site: [0.4, 0.8, 0], pixel: [Number.NaN, 300] },
      ],
    }));
    assert.equal(mixed.success, false);
    assert.ok(mixed.value);
    assert.deepEqual(mixed.errors.map(({ path }) => path), [
      "$input.validation[1].pixel",
      "$input.validation[2].pixel",
      "$input.validation[1]",
    ]);
    assert.ok(nclose(mixed.value.validationErrorPx!, 400, 1e-9));
    // Ambiguous poses still select through a measurable outside site, ignoring an unusable one.
    const three: AutoMovieRecoveryPhotoCalibration.IAnchor[] = [CAR[0]!, CAR[3]!, CAR[5]!].map((site: AutoMovieVector3Tuple): AutoMovieRecoveryPhotoCalibration.IAnchor => see(site));
    const ambiguous = AutoMovieRecoveryPhotoCalibration.locate(standing({
      rotation: undefined, anchors: three, tolerancePx: 1e-6, minimumRatio: 1e-4,
      validation: [see(CAR[6]!), { site: [0.4, 0.8, 0], pixel: [Number.NaN, 300] }],
    }));
    assert.equal(ambiguous.success, false);
    assert.ok(ambiguous.value);
    assert.ok(ambiguous.value.validationErrorPx === null || Number.isFinite(ambiguous.value.validationErrorPx));
    assert.ok(ambiguous.errors.some(({ path }) => path === "$input.validation[1].pixel"));
  });

  test("names invalid pixels, uncertainties, sites and distances without returning NaN", (): void => {
    function assertNoNaN(seed: AutoMovieRecoveryPhotoCalibration.ISeed): void {
      for (const value of [...seed.pose.translation, ...seed.pose.rotation])
        assert.ok(Number.isFinite(value), `non-finite pose value ${value}`);
      for (const anchor of seed.anchors) {
        assert.ok(Number.isFinite(anchor.errorPx));
        if (anchor.heldOutErrorPx !== null) assert.ok(Number.isFinite(anchor.heldOutErrorPx));
      }
      if (seed.validationErrorPx !== null) assert.ok(Number.isFinite(seed.validationErrorPx));
      if (seed.sensorUncertaintyPx !== null) assert.ok(Number.isFinite(seed.sensorUncertaintyPx));
      if (seed.covariance !== null)
        for (const row of seed.covariance)
          for (const entry of row) assert.ok(Number.isFinite(entry));
      if (seed.scale !== null) {
        assert.ok(Number.isFinite(seed.scale.metresPerUnit));
        for (const limit of [seed.scale.minimum, seed.scale.maximum])
          if (limit !== null) assert.ok(Number.isFinite(limit));
        for (const difference of seed.scale.differencesM)
          if (difference !== null) assert.ok(Number.isFinite(difference));
      }
    }
    const validationPixel = located(standing({
      validation: [{ site: [0.4, 0.8, 0], pixel: [Number.NaN, 300] }],
    }), /validation\[0\]\.pixel/u);
    assertNoNaN(validationPixel);
    assert.equal(validationPixel.validationErrorPx, null);
    const validationUncertainty = located(standing({
      validation: [{ site: [0.4, 0.8, 0], pixel: [600, 300], uncertaintyPx: Number.NaN }],
    }), /validation\[0\]\.uncertaintyPx/u);
    assertNoNaN(validationUncertainty);
    const anchorUncertainty = located(standing({
      anchors: [{ ...head, uncertaintyPx: Infinity }, foot], validation: [],
    }), /anchors\[0\]\.uncertaintyPx/u);
    assertNoNaN(anchorUncertainty);
    for (const badPixel of [[Number.NaN, 100], [Infinity, 100]] as const) {
      const result = AutoMovieRecoveryPhotoCalibration.locate(standing({
        anchors: [{ ...head, pixel: badPixel }, foot], validation: [],
      }));
      assert.equal(result.success, false);
      assert.ok(result.errors.some(({ path }) => path === "$input.anchors[0].pixel"));
      if (result.value !== null) assertNoNaN(result.value);
    }
    for (const badSite of [[Number.NaN, 1.6, 0], [Infinity, 1.6, 0]] as const) {
      const result = AutoMovieRecoveryPhotoCalibration.locate(standing({
        anchors: [{ ...head, site: badSite }, foot], validation: [],
      }));
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.match(`${result.errors[0]!.path} ${result.errors[0]!.reason}`, /Unrepresentable/u);
    }
    const door: AutoMovieRecoveryPhotoCalibration.IDistance = {
      source: "door frame", between: [[0, 0, 0], [0, 1.6, 0]], distanceM: 2, uncertaintyM: 0.01,
    };
    for (const [bad, path] of [
      [{ ...door, distanceM: Number.NaN }, "$input.distances[0]"],
      [{ ...door, distanceM: Infinity }, "$input.distances[0]"],
      [{ ...door, between: [[0, 0, 0], [Number.NaN, 1.6, 0]] }, "$input.distances[0].between"],
    ] as const) {
      const seed = located(standing({ distances: [bad] }), new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "u"));
      assert.equal(seed.scale, null);
      assertNoNaN(seed);
    }
    const badUnit = located(standing({ siteUnitM: Infinity }), /\$input\.siteUnitM/u);
    assert.equal(badUnit.scale, null);
    assertNoNaN(badUnit);
    for (const [badLooseness, expected] of [
      [Infinity, /\$input\.rotationUncertaintyRadians/u],
      [Number.MIN_VALUE, /\$input\.rotationUncertaintyRadians/u],
      [Number.NaN, /\$input\.rotationUncertaintyRadians/u],
    ] as const) {
      const seed = located(standing({ rotationUncertaintyRadians: badLooseness }), expected);
      assertNoNaN(seed);
    }
    for (const [viewUncertainty, expected, sensor] of [
      [Number.MIN_VALUE, /\$input\.view\.camera\.uncertaintyPx/u, null],
      [1e-200, /\$input\.view\.camera\.uncertaintyPx/u, 1e-200],
    ] as const) {
      const seed = located(standing({ view: chart({ uncertaintyPx: viewUncertainty }) }), expected);
      assert.equal(seed.sensorUncertaintyPx, sensor);
      assert.equal(seed.covariance, null);
      assertNoNaN(seed);
    }
    for (const uncertainty of [Number.MIN_VALUE, Number.NaN]) {
      const result = AutoMovieRecoveryPhotoCalibration.locate(standing({
        anchors: [{ ...head, uncertaintyPx: uncertainty }, foot], validation: [],
      }));
      assert.equal(result.success, false);
      assert.ok(result.errors.some(({ path }) => path === "$input.anchors[0].uncertaintyPx"));
      if (result.value !== null) assertNoNaN(result.value);
    }
  });

  test("reprojects weighted poses and validation sites independently", (): void => {
    const input: AutoMovieRecoveryPhotoCalibration.ILocation = standing();
    const base: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(input));
    function project(pose: AutoMovieRecoveryPhotoCalibration.ISeed["pose"], site: Readonly<AutoMovieVector3Tuple>): [number, number] {
      const camera: number[] = [0, 1, 2].map((row: number): number =>
        pose.rotation[3 * row]! * site[0] + pose.rotation[3 * row + 1]! * site[1] +
        pose.rotation[3 * row + 2]! * site[2] + pose.translation[row]!);
      return [500 + 1000 * camera[0]! / camera[2]!, 300 + 1000 * camera[1]! / camera[2]!];
    }
    for (const [i, anchor] of input.anchors.entries()) {
      const seen = project(base.pose, anchor.site);
      assert.ok(nclose(base.anchors[i]!.errorPx, Math.hypot(seen[0] - anchor.pixel[0], seen[1] - anchor.pixel[1]), 1e-9));
    }
    const validation = input.validation![0]!;
    const seen = project(base.pose, validation.site);
    assert.ok(nclose(base.validationErrorPx!, Math.hypot(seen[0] - validation.pixel[0], seen[1] - validation.pixel[1]), 1e-9));
    // Shifting only the validation site leaves the pose and anchors unchanged.
    const shifted = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing({
      tolerancePx: 20,
      validation: [{ site: validation.site, pixel: [validation.pixel[0] + 10, validation.pixel[1]] }],
    })));
    assert.deepEqual(shifted.pose, base.pose);
    assert.deepEqual(shifted.anchors, base.anchors);
    assert.ok(nclose(shifted.validationErrorPx!, 10, tolerancePx));
    // Weighted anchors change the pose; their reported residuals still match independent projection.
    const weighted = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing({
      view: chart({ uncertaintyPx: 0.5 }), rotation: TRUE.rotation, validation: [], tolerancePx: 4,
      anchors: CAR.map((site: AutoMovieVector3Tuple, i: number): AutoMovieRecoveryPhotoCalibration.IAnchor =>
        ({ ...see(site, i === 3 ? [3, 0] : [0, 0]), uncertaintyPx: i === 3 ? 10 : 0.5 })),
    })));
    for (const [i, anchor] of CAR.entries()) {
      const pixel = project(weighted.pose, anchor);
      const observed = see(anchor, i === 3 ? [3, 0] : [0, 0]).pixel;
      assert.ok(nclose(weighted.anchors[i]!.errorPx, Math.hypot(pixel[0] - observed[0], pixel[1] - observed[1]), 1e-9));
    }
  });

  test("places the camera with an assumed limit where the stated one has no meaning", (): void => {
    const sound: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing()));
    for (const [patch, path] of [
      [{ minimumRatio: 0 }, /^\$input\.minimumRatio /u],
      [{ budget: { maxSingularSweeps: 0 } }, /^\$input\.budget\.maxSingularSweeps /u],
      [{ budget: { maxSingularSweeps: 64, maxRefinementIterations: 0 } }, /^\$input\.budget\.maxRefinementIterations /u],
      [{ tolerancePx: -1 }, /^\$input\.tolerancePx /u],
    ] as const)
      assert.deepEqual(located(standing(patch), path).pose, sound.pose);
  });

  test("returns the closest camera with the name of what speaks against it", (): void => {
    // The two points stand upright in the world, so 30 px across cannot be met.
    const leaning: AutoMovieRecoveryPhotoCalibration.ISeed = located(standing({ anchors: [{ ...head, pixel: [530, 100] }, foot], validation: [] }), /pixel tolerance/u);
    assert.ok(leaning.maximumErrorPx > tolerancePx && leaning.maximumErrorPx <= 30);
    // The picture ends above the foot, which its pixel does not change.
    const cut: AutoMovieRecoveryPhotoCalibration.ISeed = located(standing({ view: { ...chart(), height: 500 } }), /anchors\[1\]\.pixel/u);
    assert.ok(nclose(cut.pose.translation[2], 4, 5e-12));
    // A site on the line of the anchors cannot see a turn about that line.
    located(standing({ validation: [foot] }), /away from the anchor line/u);
    const missed: AutoMovieRecoveryPhotoCalibration.ISeed = located(standing({ validation: [{ site: [0.4, 0.8, 0], pixel: [610, 300] }] }), /validation\[0\]/u);
    assert.ok(nclose(missed.pose.translation[2], 4, 5e-12));
    assert.ok(nclose(missed.validationErrorPx!, 10, tolerancePx));
    const negative: AutoMovieRecoveryPhotoCalibration.ISeed = located(standing({ view: chart({ uncertaintyPx: -1 }) }), /uncertaintyPx/u);
    assert.equal(negative.sensorUncertaintyPx, null);
  });
});

describe("locatePhotoCamera without a certain orientation", (): void => {
  test("places a car from seven points alone", (): void => {
    const found: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing({
      rotation: undefined, anchors: CAR.map((site: AutoMovieVector3Tuple): AutoMovieRecoveryPhotoCalibration.IAnchor => see(site)), validation: [],
    })));
    assert.equal(found.rotationSource, "estimated");
    assert.ok(distance(found.pose.rotation, TRUE.rotation) <= 1e-9);
    assert.ok(distance(found.pose.translation, TRUE.translation) <= 1e-9);
  });

  test("finds the orientation itself where the stated one is no rotation", (): void => {
    const found: AutoMovieRecoveryPhotoCalibration.ISeed = located(standing({
      rotation: [2, ...TRUE.rotation.slice(1)],
      anchors: CAR.map((site: AutoMovieVector3Tuple): AutoMovieRecoveryPhotoCalibration.IAnchor => see(site)), validation: [],
    }), /\$input\.rotation .*orthonormal/u);
    assert.equal(found.rotationSource, "estimated");
    assert.ok(distance(found.pose.translation, TRUE.translation) <= 1e-9);
  });

  test("lists every pose of three points and lets a fourth decide", (): void => {
    const three: AutoMovieRecoveryPhotoCalibration.IAnchor[] = [CAR[0]!, CAR[3]!, CAR[5]!].map((site: AutoMovieVector3Tuple): AutoMovieRecoveryPhotoCalibration.IAnchor => see(site));
    const input: AutoMovieRecoveryPhotoCalibration.ILocation = standing({ rotation: undefined, anchors: three, validation: [], tolerancePx: 1e-6, minimumRatio: 1e-4 });
    const open: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(input));
    for (const pose of [open.pose, ...open.alternatives])
      for (const { site, pixel } of three) {
        const [x, y, z] = pose.translation.map((shift, i) =>
          shift + site.reduce((sum, v, j) => sum + v * pose.rotation[3 * i + j]!, 0));
        assert.ok(z! > 0);
        assert.ok(Math.hypot(500 + 1000 * x! / z! - pixel[0], 300 + 1000 * y! / z! - pixel[1]) <= input.tolerancePx);
      }
    assert.ok([open.pose, ...open.alternatives].some((pose): boolean => distance(pose.translation, TRUE.translation) <= 1e-6));
    const decided: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate({ ...input, validation: [see(CAR[6]!)] }));
    assert.deepEqual(decided.alternatives, []);
    assert.ok(distance(decided.pose.translation, TRUE.translation) <= 1e-6);
  });

  test("corrects an approximate orientation as far as the points say", (): void => {
    const c: number = Math.cos(0.05), s: number = Math.sin(0.05);
    // The true camera turned by 0.05 rad about its viewing axis.
    const rough: number[] = [
      ...[0, 1, 2].map((k: number): number => c * TRUE.rotation[k]! - s * TRUE.rotation[3 + k]!),
      ...[0, 1, 2].map((k: number): number => s * TRUE.rotation[k]! + c * TRUE.rotation[3 + k]!),
      ...TRUE.rotation.slice(6),
    ];
    const input: AutoMovieRecoveryPhotoCalibration.ILocation = standing({
      view: chart({ uncertaintyPx: 0.5 }), rotation: rough, rotationUncertaintyRadians: 0.1,
      anchors: CAR.map((site: AutoMovieVector3Tuple): AutoMovieRecoveryPhotoCalibration.IAnchor => see(site)), validation: [], tolerancePx: 1,
    });
    const found: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(input));
    assert.equal(found.rotationSource, "adjusted");
    assert.ok(distance(found.pose.rotation, TRUE.rotation) < 0.001);
    // As an exact orientation it misses the points.
    const exact: AutoMovieRecoveryPhotoCalibration.ISeed = located({ ...input, rotationUncertaintyRadians: undefined }, /pixel tolerance/u);
    assert.equal(exact.rotationSource, "supplied");
    // Without any pixel uncertainty nothing weighs the orientation, so it counts as exact.
    const unweighed: ReturnType<typeof AutoMovieRecoveryPhotoCalibration.locate> = AutoMovieRecoveryPhotoCalibration.locate({ ...input, view: chart() });
    assert.ok(!unweighed.success);
    assert.match(unweighed.errors[0]!.reason, /pixel uncertainty/u);
    assert.deepEqual(unweighed.value?.pose, exact.pose);
    // Two points say nothing about a turn about their line, so its uncertainty stays.
    const two: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate({
      ...standing({ view: chart({ uncertaintyPx: 0.5 }), validation: [], tolerancePx: 1 }), rotationUncertaintyRadians: 0.1,
    }));
    assert.ok(Math.abs(Math.sqrt(two.covariance![1]![1]!) - 0.1) <= 0.001);
  });

  test("states a covariance that random pixels confirm", (): void => {
    let seed: number = 7;
    function random(): number {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    }
    function normal(): number {
      return Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
    }
    const input: AutoMovieRecoveryPhotoCalibration.ILocation = standing({ view: chart({ uncertaintyPx: 0.5 }), rotation: undefined, validation: [], tolerancePx: 10 });
    let chi: number = 0;
    const runs: number = 200;
    for (let run: number = 0; run < runs; run++) {
      const found: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate({
        ...input,
        anchors: CAR.map((site: AutoMovieVector3Tuple): AutoMovieRecoveryPhotoCalibration.IAnchor => see(site, [0.5 * normal(), 0.5 * normal()])),
      }));
      chi += (found.pose.translation[2] - TRUE.translation[2]) ** 2 / found.covariance![5]![5]!;
    }
    // The mean of 200 squared standard normals has a standard deviation of 0.1.
    assert.ok(Math.abs(chi / runs - 1) <= 0.4);
  });
});

describe("the scale of a located camera", (): void => {
  const door: AutoMovieRecoveryPhotoCalibration.IDistance = {
    source: "door frame", between: [[0, 0, 0], [0, 1.6, 0]], distanceM: 2, uncertaintyM: 0.01,
  };

  test("takes any measured length and keeps the pose in site units", (): void => {
    const found: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing({ distances: [door] })));
    assert.ok(nclose(found.scale!.metresPerUnit, 1.25, 1e-12));
    assert.ok(nclose(found.scale!.minimum!, 1.99 / 1.6, 1e-12) && nclose(found.scale!.maximum!, 2.01 / 1.6, 1e-12));
    assert.ok(nclose(found.pose.translation[2], 4, 5e-12));
    // A tighter length narrows the interval, one without a bound does not count beside it.
    const three: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(standing({
      distances: [
        door,
        { source: "book", between: [[0, 0, 0], [0.16, 0, 0]], distanceM: 0.2005, uncertaintyM: 0.0005 },
        { source: "guess", between: [[0, 0, 0], [1, 0, 0]], distanceM: 2, uncertaintyM: null },
      ],
    })));
    assert.ok(nclose(three.scale!.minimum!, 1.25, 1e-12) && nclose(three.scale!.maximum!, 2.01 / 1.6, 1e-12));
    assert.ok(Math.abs(three.scale!.differencesM[2]! + 0.746) < 0.001);
  });

  test("keeps useful scale with missing residuals and extreme valid lengths", (): void => {
    const metric: AutoMovieRecoveryPhotoCalibration.ILocation = standing({
      siteUnitM: 1,
      distances: [
        { ...door, distanceM: 1.6, uncertaintyM: 0.005 },
        { ...door, source: "broken", distanceM: Number.NaN, uncertaintyM: null },
      ],
    });
    const result = AutoMovieRecoveryPhotoCalibration.locate(metric);
    assert.equal(result.success, false);
    assert.ok(result.value?.scale);
    assert.equal(result.value.scale.metresPerUnit, 1);
    assert.ok(nclose(result.value.scale.minimum!, 1.595 / 1.6, 1e-12));
    assert.ok(nclose(result.value.scale.maximum!, 1.605 / 1.6, 1e-12));
    assert.equal(result.value.scale.differencesM[0], 0);
    assert.equal(result.value.scale.differencesM[1], null);
    assert.ok(result.errors.some(({ path }) => path === "$input.distances[1]"));
    const extreme: AutoMovieRecoveryPhotoCalibration.IDistance = {
      source: "extreme", between: [[0, 0, 0], [1, 0, 0]], distanceM: 1e308, uncertaintyM: 0,
    };
    const found: AutoMovieRecoveryPhotoCalibration.ISeed = requireRecoveryValue(
      AutoMovieRecoveryPhotoCalibration.locate(standing({ distances: [extreme] })),
    );
    assert.equal(found.scale!.metresPerUnit, 1e308);
    assert.equal(found.scale!.minimum, 1e308);
    assert.equal(found.scale!.maximum, 1e308);
    assert.equal(found.scale!.differencesM[0], 0);
    const overflowing = AutoMovieRecoveryPhotoCalibration.locate(standing({
      siteUnitM: 1e308,
      distances: [{ source: "wide", between: [[0, 0, 0], [2, 0, 0]], distanceM: 1e308, uncertaintyM: null }],
    }));
    assert.equal(overflowing.success, false);
    assert.ok(overflowing.value?.scale);
    assert.equal(overflowing.value.scale.metresPerUnit, 1e308);
    assert.equal(overflowing.value.scale.differencesM[0], null);
    assert.ok(overflowing.errors.some(({ path }) => path === "$input.distances[0]"));
  });

  test("names lengths that contradict each other or the unit of the sites", (): void => {
    const metric: AutoMovieRecoveryPhotoCalibration.ILocation = standing({ siteUnitM: 1, distances: [{ ...door, source: "stature", distanceM: 1.6, uncertaintyM: 0.005 }] });
    assert.equal(requireRecoveryValue(AutoMovieRecoveryPhotoCalibration.locate(metric)).scale!.metresPerUnit, 1);
    assert.equal(located({ ...metric, distances: [door] }, /"door frame" contradicts the stated unit/u).scale!.metresPerUnit, 1);
    // Neither length is preferred, so the unit lies at the middle of their ratios.
    const between: AutoMovieRecoveryPhotoCalibration.ISeed = located(
      standing({ distances: [door, { ...door, source: "tape", distanceM: 1.9 }] }),
      /"door frame" and "tape" contradict/u,
    );
    assert.ok(nclose(between.scale!.metresPerUnit, Math.sqrt(2 * 1.9) / 1.6, 1e-12));
    assert.equal(between.scale!.minimum, null);
    assert.equal(located(standing({ distances: [{ ...door, source: " " }] }), /distances\[0\]/u).scale, null);
    const rest: AutoMovieRecoveryPhotoCalibration.ISeed = located(
      standing({ distances: [{ ...door, between: [[1, 1, 1], [1, 1, 1]] }, door] }), /distinct sites/u);
    assert.ok(nclose(rest.scale!.metresPerUnit, 1.25, 1e-12));
  });
});
