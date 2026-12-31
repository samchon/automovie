import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryPhotoEstimate,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryPhotoMeasurement,
  IAutoMovieRecoveryPhotoSubject,
} from "../internal/contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { compareSubject } from "./compareSubject";
import { HUMAN_PHOTO_SUBJECT } from "./HUMAN_PHOTO_SUBJECT";
import type { IPhotoMarks } from "./IPhotoMarks";
import { listPhotoSites } from "./listPhotoSites";
import { measureSubject } from "./measureSubject";
import { turnPhotoView } from "./turnPhotoView";

const UP: AutoMovieVector3Tuple = [0, 1, 0];
const ALONG: AutoMovieVector3Tuple = [1, 0, 0];
const ACROSS: AutoMovieVector3Tuple = [0, 0, 1];
const { views } = HUMAN_PHOTO_SUBJECT;
const FRONT: readonly number[] = views.front!;

/** A box or a drum, by its outline. */
function solid(outline?: number): IAutoMovieRecoveryPhotoSubject<"height" | "width" | "depth"> {
  return {
    views, up: UP, base: "ground", scales: ["height"], height: "height",
    distances: [{ field: "height", from: "ground", to: "top", direction: UP }],
    sections: [{
      name: "body", ...(outline === undefined ? {} : { outline }),
      measures: [{ field: "width", direction: ACROSS }, { field: "depth", direction: ALONG }],
    }],
  };
}

function photo(yaw: number, width: number, extra: Partial<IPhotoMarks["marks"]> = {}): IPhotoMarks {
  return {
    type: turnPhotoView(FRONT, { yaw }),
    marks: { levels: {}, spans: { body: { left: 100, right: 100 + width, y: 300 } }, length: 100, pixels: 100, ...extra },
  };
}

function values(result: ReturnType<typeof measureSubject>): IAutoMovieRecoveryPhotoMeasurement {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function find(measurement: IAutoMovieRecoveryPhotoMeasurement, name: string): IAutoMovieRecoveryPhotoEstimate {
  return measurement.fields.find(({ field }: IAutoMovieRecoveryPhotoEstimate): boolean => field === name)!;
}

const c: number = Math.cos(Math.PI / 6), s: number = 0.5;

describe("measureSubject", (): void => {
  test("separates the sides of a box and of a drum on two oblique photos", (): void => {
    // 400 mm wide and 200 mm deep, seen 30 degrees from the front and 30 from the side.
    for (const [outline, one, two] of [
      [1, 400 * c + 200 * s, 400 * s + 200 * c],
      [undefined, Math.hypot(400 * c, 200 * s), Math.hypot(400 * s, 200 * c)],
      [1.5, ((400 * c) ** 1.5 + (200 * s) ** 1.5) ** (2 / 3), ((400 * s) ** 1.5 + (200 * c) ** 1.5) ** (2 / 3)],
    ] as const) {
      const found: IAutoMovieRecoveryPhotoMeasurement = values(measureSubject(solid(outline), [photo(30, one), photo(120, two)]));
      assert.ok(nclose(found.values.width!, 400, 1e-9));
      assert.ok(nclose(found.values.depth!, 200, 1e-9));
      const width: IAutoMovieRecoveryPhotoEstimate = find(found, "width");
      assert.ok(width.type === "measured" && width.readings.every(({ residual }): boolean => Math.abs(residual) < 1e-9));
    }
  });

  test("says that one oblique photo mixes them and two nearly equal ones hardly part them", (): void => {
    const single: IAutoMovieRecoveryPhotoMeasurement = values(measureSubject(solid(1), [photo(30, 400 * c + 200 * s)]));
    assert.deepEqual(find(single, "width"), { type: "unresolved", field: "width", reason: "undetermined" });
    const near: number = (31 * Math.PI) / 180;
    const pair: IAutoMovieRecoveryPhotoEstimate = find(values(measureSubject(solid(1), [
      photo(30, 400 * c + 200 * s), photo(31, 400 * Math.cos(near) + 200 * Math.sin(near)),
    ])), "depth");
    // Two directions one degree apart multiply an error by about sqrt(2) / sin(1 deg) cos(30 deg).
    assert.ok(pair.type === "measured" && nclose(pair.value, 200, 1e-6));
    assert.ok(pair.amplification > 60 && pair.amplification < 90);
    // A width that only a negative depth explains.
    assert.equal((find(values(measureSubject(solid(1), [photo(30, 400), photo(120, 100)])), "depth") as { reason?: string }).reason, "contradicting");
  });

  test("takes a straight view as it is and weighs views by what they show", (): void => {
    for (const [yaw, field] of [[0, "width"], [90, "depth"], [180, "width"], [270, "depth"]] as const) {
      const found: IAutoMovieRecoveryPhotoMeasurement = values(measureSubject(solid(), [photo(yaw, 250)]));
      assert.deepEqual(found.values, { [field]: 250 });
    }
    const twice: IAutoMovieRecoveryPhotoEstimate = find(values(measureSubject(solid(), [photo(0, 250), photo(0, 254)])), "width");
    assert.ok(twice.type === "measured" && nclose(twice.value, 252, 1e-12) && nclose(twice.amplification, Math.SQRT1_2, 1e-12));
  });

  test("carries the scale of a known wheelbase over the height to a front view", (): void => {
    const car: IAutoMovieRecoveryPhotoSubject = {
      views: { left: views.side!, nose: FRONT }, up: UP, base: "ground", height: "height",
      scales: ["wheelbase", "height"],
      distances: [
        { field: "height", from: "ground", to: "roof", direction: UP },
        { field: "wheelbase", from: "rear hub", to: "front hub", direction: ALONG },
      ],
      sections: [{ name: "body", measures: [{ field: "width", direction: ACROSS }] }],
    };
    const side: IPhotoMarks = {
      type: "left",
      marks: { levels: { ground: 500, roof: 200 }, points: { "front hub": [160, 450], "rear hub": [700, 450] }, spans: {} },
    };
    const nose: IPhotoMarks = { type: "nose", marks: { levels: { ground: 900, roof: 300 }, spans: { width: { left: 100, right: 800, y: 600 } } } };
    // 540 px are 2700 mm, so 300 px of height are 1500 mm and the nose has 2.5 mm per pixel.
    const found: IAutoMovieRecoveryPhotoMeasurement = values(measureSubject(car, [nose, side], { wheelbase: 2700 }));
    assert.ok(nclose(found.values.height!, 1500, 1e-9) && nclose(found.values.width!, 1750, 1e-9));
    assert.equal(find(found, "wheelbase").type, "supplied");
    const loose: IAutoMovieRecoveryPhotoMeasurement = values(measureSubject(car, [nose, side]));
    assert.deepEqual(loose.values, {});
    const height: IAutoMovieRecoveryPhotoEstimate = find(loose, "height");
    assert.ok(height.type === "relative" && height.ratios[0]!.to === "wheelbase" && nclose(height.ratios[0]!.ratio, 300 / 540, 1e-12));
    const edited = compareSubject(car, [nose, side], { measures: { width: 1800, height: 1500 } }, { wheelbase: 2700 });
    assert.ok(edited.success);
    const width = edited.value.find(({ field }): boolean => field === "width")!;
    assert.equal(width.scale, "height");
    assert.equal(width.scaleSource, "measured");
    assert.ok(nclose(width.residual, 20, 1e-9));
  });

  test("needs opposite photos for a height under a sloping camera", (): void => {
    const pitch: number = Math.PI / 9;
    // The top lies 1000 mm above the ground mark and 300 mm in front of it.
    function slope(yaw: number, forward: number): IPhotoMarks {
      return {
        type: turnPhotoView(FRONT, { yaw, pitch: 20 }),
        marks: { levels: { ground: 1000, top: 1000 - (1000 * Math.cos(pitch) + forward * Math.sin(pitch)) }, spans: {}, length: 1, pixels: 1 },
      };
    }
    const front: IPhotoMarks = slope(0, -300), back: IPhotoMarks = slope(180, 300);
    assert.equal((find(values(measureSubject(solid(), [front])), "height") as { reason?: string }).reason, "undetermined");
    assert.ok(nclose(values(measureSubject(solid(), [front, back])).values.height!, 1000, 1e-9));
  });

  test("names what the subject does not declare and measures the rest", (): void => {
    function refusal(result: ReturnType<typeof measureSubject>): string {
      assert.ok(!result.success);
      return result.errors[0]!.path;
    }
    assert.equal(refusal(measureSubject(solid(), [{ ...photo(0, 1), type: "above" }])), "$input.views[0].type");
    assert.equal(refusal(measureSubject(solid(), [{ ...photo(0, 1), type: [2, 0, 0, 0, 1, 0, 0, 0, 1] }])), "$input.views[0].type");
    assert.equal(refusal(measureSubject(solid(), [photo(0, 1, { levels: { knee: 3 } })])), "$input.views[0].levels[0].landmark");
    assert.equal(refusal(measureSubject(solid(), [photo(0, 1, { spans: { wing: { left: 1, right: 2, y: 3 } } })])), "$input.views[0].widths[0].field");
    assert.equal(refusal(measureSubject(solid(), [], { height: -1 })), "$input.known.height");
    assert.equal(refusal(measureSubject(solid(0.5), [])), "$input.subject.sections[0].outline");
    assert.equal(refusal(measureSubject({ ...solid(), scales: ["width", "wing" as "width"] }, [])), "$input.subject.scales");
    assert.equal(refusal(measureSubject({ ...solid(), up: [0, 2, 0] }, [])), "$input.subject.up");
    // One photo of unknown direction beside a straight one of 250 mm.
    const mixed = measureSubject(solid(), [{ ...photo(0, 1), type: "above" }, photo(0, 250)]);
    assert.ok(!mixed.success && mixed.errors.length === 1);
    assert.deepEqual(mixed.value.values, { width: 250 });
    const width: IAutoMovieRecoveryPhotoEstimate = find(mixed.value, "width");
    assert.ok(width.type === "measured" && width.readings[0]!.view === 1);
    // A direction of twice the length measures the same width.
    const [body] = solid().sections;
    const long: IAutoMovieRecoveryPhotoSubject = {
      ...solid(), sections: [{ ...body!, measures: [{ field: "width", direction: [0, 0, 2] }] }],
    };
    const scaled = measureSubject(long, [photo(0, 250)]);
    assert.ok(!scaled.success && scaled.errors[0]!.path === "$input.subject.sections[0].measures[0].direction");
    assert.deepEqual(scaled.value.values, { width: 250 });
  });
});

test("compareSubject cuts a surface across any level view", (): void => {
  // A two-metre pyramid on a base of 800 by 400 mm, so 400 by 200 halfway up.
  const mesh = {
    positions: [0, 0, 0, 0.4, 0, 0, 0.4, 0, 0.8, 0, 0, 0.8, 0.2, 2, 0.4],
    indices: [0, 1, 2, 0, 2, 3, 0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0],
  };
  const levels: Record<string, number> = { ground: 2000, top: 0 };
  const spans: IPhotoMarks["marks"]["spans"] = { body: { left: 0, right: 400, y: 1000 } };
  const result = compareSubject(solid(), [
    { type: turnPhotoView(FRONT, { yaw: 45 }), marks: { levels, spans } },
    { type: "front", marks: { levels, spans: { width: spans.body! } } },
    { type: turnPhotoView(FRONT, { pitch: 10 }), marks: { levels, spans, length: 1, pixels: 1 } },
  ], { mesh }, { height: 2000 });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  // The sloping camera has no plane section to compare.
  assert.deepEqual(result.value.map(({ view }): number => view), [0, 1]);
  assert.ok(nclose(result.value[0]!.projected, 600 * Math.SQRT1_2, 1e-8));
  assert.ok(nclose(result.value[1]!.residual, 0, 1e-8));
  const handle = compareSubject({
    ...solid(), sections: [{ ...solid().sections[0]!, region: ["cup"] }],
  }, [], { mesh: { ...mesh, owners: ["mug"], coordinates: Array.from({ length: 15 }, (): number => 0) } });
  assert.ok(!handle.success && handle.errors[0]!.path === "$input.mesh.owners");
  // A section of a part that the mesh does not have leaves the others.
  const parts = compareSubject({
    ...solid(),
    sections: [
      { ...solid().sections[0]!, region: ["mug"] },
      { name: "handle", region: ["cup"], measures: [{ field: "reach", direction: ACROSS }] },
    ],
  }, [{ type: "front", marks: { levels, spans: { width: spans.body!, reach: spans.body! } } }],
  { mesh: { ...mesh, owners: ["mug"], coordinates: Array.from({ length: 15 }, (): number => 0) } }, { height: 2000 });
  assert.ok(!parts.success && parts.errors.length === 1 && parts.errors[0]!.path === "$input.mesh.owners");
  assert.deepEqual(parts.value?.map(({ field }) => field), ["width"]);
  assert.ok(nclose(parts.value![0]!.residual, 0, 1e-8));
});

test("compareSubject reads a surface once for the sections of several regions", (): void => {
  // Beside each other a pyramid as above and one of half its width, so 400 and 200 mm across halfway up.
  const corners: readonly number[] = [
    0, 0, 0, 0.4, 0, 0, 0.4, 0, 0.8, 0, 0, 0.8, 0.2, 2, 0.4,
    1, 0, 0, 1.4, 0, 0, 1.4, 0, 0.4, 1, 0, 0.4, 1.2, 2, 0.2,
  ];
  const faces: readonly number[] = [0, 1, 2, 0, 2, 3, 0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0];
  const span = (right: number) => ({ left: 0, right, y: 1000 });
  const sections: IAutoMovieRecoveryPhotoSubject["sections"] = [
    { name: "mug", region: ["mug"], measures: [{ field: "wide", direction: ACROSS }] },
    { name: "jug", region: ["jug"], measures: [{ field: "slim", direction: ACROSS }] },
  ];
  function ask(count: number): number {
    let reads: number = 0;
    const positions: number[] = new Proxy([...corners], {
      get(target: number[], key: string | symbol): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const result = compareSubject({ ...solid(), sections: sections.slice(0, count) }, [{
      type: "front",
      marks: { levels: { ground: 2000, top: 0 }, spans: count === 1 ? { wide: span(400) } : { wide: span(400), slim: span(200) } },
    }], {
      mesh: {
        positions, indices: [...faces, ...faces.map((corner: number): number => corner + 5)], owners: ["mug", "jug"],
        coordinates: corners.map((_, i: number): number => i % 3 === 0 && i >= 15 ? 1 : 0),
      },
    }, { height: 2000 });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.deepEqual(result.value.map(({ field }) => field).sort(), ["slim", "wide"].slice(2 - count));
    for (const { residual } of result.value) assert.ok(nclose(residual, 0, 1e-8));
    return reads;
  }
  const one: number = ask(1);
  assert.ok(one >= corners.length);
  assert.equal(ask(2), one);
});

test("listPhotoSites offers what a camera shows", (): void => {
  assert.deepEqual(listPhotoSites(HUMAN_PHOTO_SUBJECT, "side").widths, ["chestDepth", "waistDepth", "buttockDepth"]);
  assert.deepEqual(listPhotoSites(HUMAN_PHOTO_SUBJECT, "back"), listPhotoSites(HUMAN_PHOTO_SUBJECT, "front"));
  assert.deepEqual(listPhotoSites(HUMAN_PHOTO_SUBJECT, turnPhotoView(FRONT, { yaw: 40 })).widths,
    ["shoulders", "chest", "waist", "hips", "buttocks"]);
  assert.deepEqual(listPhotoSites(HUMAN_PHOTO_SUBJECT, "front").levels.slice(0, 2), ["stature", "floor"]);
});
