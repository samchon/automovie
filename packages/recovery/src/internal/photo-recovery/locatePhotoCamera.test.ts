import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRecoveryPhotoCalibration as Calibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

const rotation: number[] = [1, 0, 0, 0, -1, 0, 0, 0, -1];
const head: Calibration.IAnchor = { site: [0, 1.6, 0], pixel: [500, 100] };
const foot: Calibration.IAnchor = { site: [0, 0, 0], pixel: [500, 500] };
// The least-squares kernel resolves 1e-12. Amplify it by the inverse ray
// ratio 5 and the focal length of 1000 px.
const tolerancePx: number = 5e-9;

function chart(patch: Partial<Calibration.IChart["camera"]> = {}): Calibration.IChart {
  return {
    width: 1000, height: 600,
    camera: {
      type: "pinhole", calibration: "supplied-intrinsics", distortion: "caller-corrected",
      focalPx: [1000, 1000], principalPointPx: [500, 300], skewPx: 0, uncertaintyPx: null, ...patch,
    },
  };
}

function standing(patch: Partial<Calibration.ILocation> = {}): Calibration.ILocation {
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

function see(site: AutoMovieVector3Tuple, noise: readonly [number, number] = [0, 0]): Calibration.IAnchor {
  const at: number[] = [0, 1, 2].map((row: number): number =>
    TRUE.rotation[3 * row]! * site[0] + TRUE.rotation[3 * row + 1]! * site[1] + TRUE.rotation[3 * row + 2]! * site[2] + TRUE.translation[row]!);
  return { site, pixel: [500 + (1000 * at[0]!) / at[2]! + noise[0], 300 + (1000 * at[1]!) / at[2]! + noise[1]] };
}

function distance(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(...a.map((value: number, i: number): number => value - b[i]!));
}

function reason(input: Calibration.ILocation): string {
  const result: ReturnType<typeof Calibration.locate> = Calibration.locate(input);
  assert.ok(!result.success);
  assert.equal(result.value, null);
  return `${result.errors[0]!.path} ${result.errors[0]!.reason}`;
}

describe("locatePhotoCamera with a known orientation", (): void => {
  test("places two points and checks a third in whatever unit the sites have", (): void => {
    // At f = 1000 px and h = 400 px, the distance is 2.5 times the height.
    const found: Calibration.ISeed = requireRecoveryValue(Calibration.locate(standing()));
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
      const scaled: Calibration.ISeed = requireRecoveryValue(Calibration.locate(standing({
        anchors: [{ ...head, site: [0, 1.6 * scale, 0] }, foot],
        validation: [{ site: [0.4 * scale, 0.8 * scale, 0], pixel: [600, 300] }],
      })));
      assert.ok(nclose(scaled.pose.translation[1] / scale, 0.8, 5e-12));
      assert.ok(nclose(scaled.pose.translation[2] / scale, 4, 5e-12));
    }
  });

  test("handles skew and two distinct depths away from the principal ray", (): void => {
    // R P + t = (1, -1, 4), R Q + t = (1, 1, 5).
    const found: Calibration.ISeed = requireRecoveryValue(Calibration.locate(standing({
      view: chart({ focalPx: [1000, 800], skewPx: 100 }), validation: [],
      anchors: [{ site: [0, 2, 1], pixel: [725, 100] }, { site: [0, 0, 0], pixel: [720, 460] }],
    })));
    assert.ok(distance(found.pose.translation, [1, 1, 5]) <= 1e-11);
    assert.equal(found.validationErrorPx, null);
  });

  test("weighs many points and tells what each would miss without itself", (): void => {
    const shifted: Calibration.IAnchor[] = CAR.map((site: AutoMovieVector3Tuple, i: number): Calibration.IAnchor =>
      see(site, i === 3 ? [3, 0] : [0, 0]));
    const input: Calibration.ILocation = standing({ rotation: TRUE.rotation, anchors: shifted, validation: [], tolerancePx: 4 });
    const plain: Calibration.ISeed = requireRecoveryValue(Calibration.locate(input));
    const held: number[] = plain.anchors.map(({ heldOutErrorPx }): number => heldOutErrorPx!);
    // Without the shifted point the camera is exact, so its held-out error is its whole shift.
    assert.equal(held.indexOf(Math.max(...held)), 3);
    assert.ok(Math.abs(held[3]! - 3) <= 0.05);
    assert.ok(plain.anchors[3]!.errorPx < held[3]!);
    const doubted: Calibration.ISeed = requireRecoveryValue(Calibration.locate({
      ...input, view: chart({ uncertaintyPx: 0.1 }),
      anchors: shifted.map((anchor: Calibration.IAnchor, i: number): Calibration.IAnchor => (i === 3 ? { ...anchor, uncertaintyPx: 10 } : anchor)),
    }));
    assert.ok(distance(doubted.pose.translation, TRUE.translation) < distance(plain.pose.translation, TRUE.translation) / 100);
  });

  test("refuses coincident and weak rays, an inconsistent pose, negative depths and unusable input", (): void => {
    for (const [trial, expected] of [
      [{ ...head, pixel: foot.pixel }, /rank-degenerate/u],
      [{ ...head, pixel: [500, 499] }, /rank-degenerate/u],
      [{ ...head, pixel: [530, 100] }, /pixel tolerance/u],
      [{ ...head, pixel: [500, 599] }, /positive fitted depth/u],
      [{ ...head, site: foot.site }, /coincide/u],
      [{ ...head, site: [0, Number.MAX_VALUE, 0] }, /Unrepresentable/u],
    ] as const)
      assert.match(reason(standing({ anchors: [trial, foot], validation: [] })), expected);
    assert.match(reason(standing({ rotation: [2, ...rotation.slice(1)] })), /orthonormal/u);
    assert.match(reason(standing({ rotation: [-1, ...rotation.slice(1)] })), /orientation/u);
    assert.match(reason(standing({ minimumRatio: 0 })), /conditioning/u);
    assert.match(reason(standing({ budget: { maxSingularSweeps: 0 } })), /limits/u);
    assert.match(reason(standing({ view: { ...chart(), height: 500 } })), /anchors\[1\]\.pixel/u);
    assert.match(reason(standing({ anchors: [head] })), /at least 2/u);
    // A site on the line of the anchors cannot see a turn about that line.
    assert.match(reason(standing({ validation: [foot] })), /away from the anchor line/u);
    assert.match(reason(standing({ validation: [{ site: [0.4, 0.8, 0], pixel: [610, 300] }] })), /validation\[0\]/u);
  });
});

describe("locatePhotoCamera without a certain orientation", (): void => {
  test("places a car from seven points alone", (): void => {
    const found: Calibration.ISeed = requireRecoveryValue(Calibration.locate(standing({
      rotation: undefined, anchors: CAR.map((site: AutoMovieVector3Tuple): Calibration.IAnchor => see(site)), validation: [],
    })));
    assert.equal(found.rotationSource, "estimated");
    assert.ok(distance(found.pose.rotation, TRUE.rotation) <= 1e-9);
    assert.ok(distance(found.pose.translation, TRUE.translation) <= 1e-9);
  });

  test("lists every pose of three points and lets a fourth decide", (): void => {
    const three: Calibration.IAnchor[] = [CAR[0]!, CAR[3]!, CAR[5]!].map((site: AutoMovieVector3Tuple): Calibration.IAnchor => see(site));
    const input: Calibration.ILocation = standing({ rotation: undefined, anchors: three, validation: [], tolerancePx: 1e-6, minimumRatio: 1e-4 });
    const open: Calibration.ISeed = requireRecoveryValue(Calibration.locate(input));
    assert.ok([open.pose, ...open.alternatives].some((pose): boolean => distance(pose.translation, TRUE.translation) <= 1e-6));
    const decided: Calibration.ISeed = requireRecoveryValue(Calibration.locate({ ...input, validation: [see(CAR[6]!)] }));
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
    const input: Calibration.ILocation = standing({
      view: chart({ uncertaintyPx: 0.5 }), rotation: rough, rotationUncertaintyRadians: 0.1,
      anchors: CAR.map((site: AutoMovieVector3Tuple): Calibration.IAnchor => see(site)), validation: [], tolerancePx: 1,
    });
    const found: Calibration.ISeed = requireRecoveryValue(Calibration.locate(input));
    assert.equal(found.rotationSource, "adjusted");
    assert.ok(distance(found.pose.rotation, TRUE.rotation) < 0.001);
    // As an exact orientation it misses the points.
    assert.match(reason({ ...input, rotationUncertaintyRadians: undefined }), /pixel tolerance/u);
    assert.match(reason({ ...input, view: chart() }), /pixel uncertainty/u);
    // Two points say nothing about a turn about their line, so its uncertainty stays.
    const two: Calibration.ISeed = requireRecoveryValue(Calibration.locate({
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
    const input: Calibration.ILocation = standing({ view: chart({ uncertaintyPx: 0.5 }), rotation: undefined, validation: [], tolerancePx: 10 });
    let chi: number = 0;
    const runs: number = 200;
    for (let run: number = 0; run < runs; run++) {
      const found: Calibration.ISeed = requireRecoveryValue(Calibration.locate({
        ...input,
        anchors: CAR.map((site: AutoMovieVector3Tuple): Calibration.IAnchor => see(site, [0.5 * normal(), 0.5 * normal()])),
      }));
      chi += (found.pose.translation[2] - TRUE.translation[2]) ** 2 / found.covariance![5]![5]!;
    }
    // The mean of 200 squared standard normals has a standard deviation of 0.1.
    assert.ok(Math.abs(chi / runs - 1) <= 0.4);
  });
});

describe("the scale of a located camera", (): void => {
  const door: Calibration.IDistance = {
    source: "door frame", between: [[0, 0, 0], [0, 1.6, 0]], distanceM: 2, uncertaintyM: 0.01,
  };

  test("takes any measured length and keeps the pose in site units", (): void => {
    const found: Calibration.ISeed = requireRecoveryValue(Calibration.locate(standing({ distances: [door] })));
    assert.ok(nclose(found.scale!.metresPerUnit, 1.25, 1e-12));
    assert.ok(nclose(found.scale!.minimum!, 1.99 / 1.6, 1e-12) && nclose(found.scale!.maximum!, 2.01 / 1.6, 1e-12));
    assert.ok(nclose(found.pose.translation[2], 4, 5e-12));
    // A tighter length narrows the interval, one without a bound does not count beside it.
    const three: Calibration.ISeed = requireRecoveryValue(Calibration.locate(standing({
      distances: [
        door,
        { source: "book", between: [[0, 0, 0], [0.16, 0, 0]], distanceM: 0.2005, uncertaintyM: 0.0005 },
        { source: "guess", between: [[0, 0, 0], [1, 0, 0]], distanceM: 2, uncertaintyM: null },
      ],
    })));
    assert.ok(nclose(three.scale!.minimum!, 1.25, 1e-12) && nclose(three.scale!.maximum!, 2.01 / 1.6, 1e-12));
    assert.ok(Math.abs(three.scale!.differencesM[2]! + 0.746) < 0.001);
  });

  test("refuses lengths that contradict each other or the unit of the sites", (): void => {
    const metric: Calibration.ILocation = standing({ siteUnitM: 1, distances: [{ ...door, source: "stature", distanceM: 1.6, uncertaintyM: 0.005 }] });
    assert.equal(requireRecoveryValue(Calibration.locate(metric)).scale!.metresPerUnit, 1);
    assert.match(reason({ ...metric, distances: [door] }), /"door frame" contradicts the stated unit/u);
    assert.match(
      reason(standing({ distances: [door, { ...door, source: "tape", distanceM: 1.9 }] })),
      /"door frame" and "tape" contradict/u,
    );
    assert.match(reason(standing({ distances: [{ ...door, source: " " }] })), /distances\[0\]/u);
    assert.match(reason(standing({ distances: [{ ...door, between: [[1, 1, 1], [1, 1, 1]] }] })), /distinct sites/u);
  });
});
