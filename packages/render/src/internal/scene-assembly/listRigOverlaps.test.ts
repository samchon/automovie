import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMovieRig, IAutoMovieRigRange } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test, vi } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { createModel } from "../test/engine/createModel";
import { primitivePart } from "../test/engine/primitivePart";
import type { IModelTemplate } from "./IModelTemplate";
import type { IOwnedResource } from "./IOwnedResource";
import { buildModelTemplate } from "./buildModelTemplate";
import { listRigOverlaps } from "./listRigOverlaps";
import { mountModelTemplate } from "./mountModelTemplate";
import { prepareSceneModel } from "./prepareSceneModel";
import { readModelFits } from "./readModelFits";

const EVEN = { x: 0, y: 0, z: 0, w: 1 } as const;
const cube = { type: "box", width: 1, height: 1, depth: 1 } as const;
const at = (x: number) => ({ translation: { x, y: 0, z: 0 }, rotation: EVEN, scale: { x: 1, y: 1, z: 1 } });

/**
 * A cube that slides along x on a frame with a post at 3 metres, and a second cube that
 * a table lets follow it at twice the way from its place at -10 metres, or that slides by itself.
 */
function slider(
  range: IAutoMovieRigRange | null,
  more: Partial<Pick<IAutoMovieModel, "fits">> = {},
  table: boolean = false,
  tail: IAutoMovieRigRange | null = null,
): IAutoMovieModel {
  const slide = (id: string, x: number, free: IAutoMovieRigRange | null) => ({
    id, parent: "frame", child: id, frame: { position: { x, y: 0, z: 0 }, rotation: EVEN },
    motion: { type: "axes" as const, axes: [{ id: "way", motion: "slide" as const, direction: { x: 1, y: 0, z: 0 }, range: free, rest: 0 }] },
  });
  const rig: IAutoMovieRig = {
    type: "rig", id: "slider",
    links: ["frame", "car", "tail"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [slide("car", 0, range), slide("tail", -10, tail)],
    couplings: table ? [{
      type: "table", id: "pull", leader: { of: "car" }, follower: { of: "tail" },
      rows: [{ leader: -10, follower: -20 }, { leader: 10, follower: 20 }],
    }] : [],
  };
  return {
    ...createModel({ rig, root: { position: { x: 0, y: 0, z: 0 }, rotation: EVEN } }),
    id: "slider",
    ...more,
    parts: [
      { ...primitivePart("car", cube), attachedBone: "car" },
      { ...primitivePart("tail", cube), attachedBone: "tail" },
      { ...primitivePart("post", cube, at(3)), attachedBone: "frame" },
    ],
  };
}

/** What a mounted copy of the model tells of overlaps, and of pairs that are not decided. */
function told(model: IAutoMovieModel): readonly string[] {
  const owned: IOwnedResource[] = [];
  const own = <Resource extends IOwnedResource>(resource: Resource): Resource => {
    owned.push(resource);
    return resource;
  };
  const template: IModelTemplate = buildModelTemplate(model, undefined, own);
  const faults = readDrawFaults(mountModelTemplate(model, template, own).built.object);
  for (const resource of owned) resource.dispose();
  return faults.filter(({ code }) => /^parts-(overlap|undecided)/.test(code)).map(({ code, message }) => `${code}: ${message}`);
}

test("a joint whose end turns one part into another is told with its value and the pair", (): void => {
  assert.deepEqual(told(slider({ least: -1, most: 1.9 })), []);
  const [one, ...none] = told(slider({ least: -1, most: 2.2 }));
  assert.match(one!, /^parts-overlap-at-end: The parts "car" and "post" of the model "slider" lie 0\.\d+ m/);
  assert.match(one!, /with the joint "car" at its "way" of 2\.2 m alone/);
  assert.deepEqual(none, []);
  // Without a stated end there is nothing to look at.
  assert.deepEqual(told(slider(null)), []);
});

test("a part that ends in the very place of another one is told, and one that ends beside it is not", (): void => {
  // The car reaches the face of the post at 2 metres and fills its room at 3.
  assert.deepEqual(told(slider({ least: -1, most: 2 })), []);
  const [one, ...none] = told(slider({ least: -1, most: 3 }));
  assert.match(one!, /^parts-overlap-at-end: The parts "car" and "post" of the model "slider" lie 0\.\d+ m/);
  assert.deepEqual(none, []);
  // Equal parts in one place as built are told once.
  const built: IAutoMovieModel = slider({ least: -0.5, most: 0.5 });
  built.parts[2]!.transform = at(0);
  const [same, ...more] = told(built);
  assert.match(same!, /^parts-overlap: The parts "car" and "post"/);
  assert.deepEqual(more, []);
});

test("a fit admits its depth at an end too", (): void => {
  const parts: readonly string[] = ["car", "post"];
  assert.deepEqual(told(slider({ least: 0, most: 2.2 }, { fits: [{ parts, depth: 0.25 }] })), []);
  assert.equal(told(slider({ least: 0, most: 2.2 }, { fits: [{ parts, depth: 0.1 }] })).length, 1);
});

test("a fit without a depth joins its parts at an end, and each is still seen against the others", (): void => {
  assert.deepEqual(told(slider({ least: 0, most: 2.2 }, { fits: [{ parts: ["car", "post"] }] })), []);
  assert.equal(told(slider({ least: 0, most: 2.2 }, { fits: [{ parts: ["car", "tail"] }] })).length, 1);
});

test("a part that follows the joint is seen where its leader ends", (): void => {
  // The car stands at 7 metres, clear of the post, and the tail at 4.
  assert.deepEqual(told(slider({ least: 0, most: 7 }, {}, true)), []);
  // The car stands at 6.6 metres and the tail in the post, at 3.2.
  const [one, ...none] = told(slider({ least: 0, most: 6.6 }, {}, true));
  assert.match(one!, /The parts "tail" and "post".* with the joint "car"/);
  assert.deepEqual(none, []);
});

test("ends that are read one after another tell what each of them tells alone", (): void => {
  const car: IAutoMovieRigRange = { least: -1, most: 2.2 };
  // The tail ends in the post, or in the car, which is back in its place by then.
  for (const most of [12.7, 9.6]) {
    const tail: IAutoMovieRigRange = { least: 0, most };
    const alone: readonly string[] = [
      ...told(slider(car)), ...told(slider(null, {}, false, tail)),
    ];
    assert.equal(alone.length, 2);
    assert.deepEqual(told(slider(car, {}, false, tail)), alone);
  }
});

/**
 * Cubes 10 metres apart along x, each on a link that slides along x, behind a post at -10 metres.
 * Every link hangs on the frame, or on the one before it.
 */
function row(
  count: number,
  rangeOf: (index: number) => IAutoMovieRigRange | null,
  chained: boolean = false,
): IAutoMovieModel {
  const base: IAutoMovieModel = slider(null);
  const ids: readonly string[] = Array.from({ length: count }, (_, i) => `car-${i}`);
  const [joint] = base.rig!.rig.joints!;
  return {
    ...base,
    rig: {
      ...base.rig!,
      rig: {
        ...base.rig!.rig,
        links: ["frame", ...ids].map((id) => ({ id, mass: null, solids: [] })),
        joints: ids.map((id, i) => ({
          ...joint!,
          id,
          parent: chained && i > 0 ? ids[i - 1]! : "frame",
          child: id,
          frame: { position: { x: chained ? 10 * Math.min(i, 1) : 10 * i, y: 0, z: 0 }, rotation: EVEN },
          motion: {
            type: "axes" as const,
            axes: [{ id: "way", motion: "slide" as const, direction: { x: 1, y: 0, z: 0 }, range: rangeOf(i), rest: 0 }],
          },
        })),
      },
    },
    parts: [
      ...ids.map((id) => ({ ...primitivePart(id, cube), attachedBone: id })),
      { ...primitivePart("post", cube, at(-10)), attachedBone: "frame" },
    ],
  };
}

test("many joints tell in their order what each of them tells alone, also where one carries the next", (): void => {
  // At its least end each cube stands half in the one before it, and the first one in the post.
  const range: IAutoMovieRigRange = { least: -9.5, most: 1 };
  for (const chained of [false, true]) {
    const alone: readonly string[] = [0, 1, 2, 3].flatMap((free) =>
      told(row(4, (index) => (index === free ? range : null), chained)));
    assert.equal(alone.length, 4);
    alone.forEach((line, index) =>
      assert.match(line, new RegExp(`^parts-overlap-at-end: .*with the joint "car-${index}"`)));
    assert.deepEqual(told(row(4, () => range, chained)), alone);
  }
});

test("an end places only the parts that it moves and those that go back", (): void => {
  /** Products of placements in one check. */
  const count = (model: IAutoMovieModel): number => {
    const owned: IOwnedResource[] = [];
    const template: IModelTemplate = buildModelTemplate(model, undefined, (resource) => {
      owned.push(resource);
      return resource;
    });
    const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(model.rig!);
    const spy = vi.spyOn(THREE.Matrix4.prototype, "multiplyMatrices");
    try {
      assert.deepEqual(listRigOverlaps(model.id, template.parts, poser, readModelFits(model)), []);
      return spy.mock.calls.length;
    } finally {
      spy.mockRestore();
      for (const resource of owned) resource.dispose();
    }
  };
  for (const joints of [8, 16]) {
    // Without an end only the model as built is read.
    const ends: number = count(row(joints, () => ({ least: -1, most: 1 }))) - count(row(joints, () => null));
    // Every part is placed once. Then each of the two ends of a joint takes one product for the
    // movement of its link, one for its part and one for the part of the joint before. Placing all
    // links and parts at each end takes 4 (joints + 1) joints.
    assert.ok(ends > 0 && ends <= joints + 1 + 2 * joints * 3, `${ends} products for ${joints} joints`);
  }
});

test("two joints that bring a part to one place are both told", (): void => {
  const base: IAutoMovieModel = slider({ least: 0, most: 3 });
  // The arm carries the car, so either of them alone puts the car into the very place of the post.
  const chained: IAutoMovieModel = {
    ...base,
    rig: {
      ...base.rig!,
      rig: {
        ...base.rig!.rig,
        links: ["frame", "arm", "car", "tail"].map((id) => ({ id, mass: null, solids: [] })),
        joints: base.rig!.rig.joints!.flatMap((joint) => joint.id === "car"
          ? [{ ...joint, id: "arm", child: "arm" }, { ...joint, parent: "arm" }]
          : [joint]),
      },
    },
  };
  const [arm, car, ...none] = told(chained);
  assert.match(arm!, /^parts-overlap-at-end: .*"car" and "post".* the joint "arm"/);
  assert.equal(car, arm!.replace('joint "arm"', 'joint "car"'));
  assert.deepEqual(none, []);
});

test("a pair at an end is told as undecided where only rounding tells it from a touch", (): void => {
  // The car ends ten thousand kilometres away, where its corners are rounded by some nanometres. A
  // smaller cube stands there with a face this deep in the car, beside a tolerance of 0.00001 m.
  const codes = (depth: number): readonly string[] => {
    const model: IAutoMovieModel = slider({ least: 0, most: 1e7 });
    model.parts[2] = {
      ...primitivePart("post", { type: "box", width: 0.5, height: 0.5, depth: 0.5 }, at(1e7 + 0.75 - depth)),
      attachedBone: "frame",
    };
    return told(model).map((line) => line.slice(0, line.indexOf(":")));
  };
  assert.deepEqual(codes(0.000009), []);
  assert.deepEqual(codes(0.000010003), ["parts-undecided-at-end"]);
  assert.deepEqual(codes(0.000011), ["parts-overlap-at-end"]);
});

test("parts that overlap as built are told once, and not again at the ends", (): void => {
  const model: IAutoMovieModel = slider({ least: -0.5, most: 0.5 });
  model.parts[2]!.transform = at(0.9);
  const [one, ...none] = told(model);
  assert.match(one!, /^parts-overlap: The parts "car" and "post"/);
  assert.deepEqual(none, []);
});

test("indexes rig links by id in listRigOverlaps without per-part links.findIndex scans", (): void => {
  const base: IAutoMovieModel = slider({ least: -1, most: 1.9 });
  const many: IAutoMovieModel = {
    ...base,
    parts: [
      ...base.parts,
      ...Array.from({ length: 12 }, (_, index) => ({
        ...primitivePart(`extra-${index}`, cube, at(10 + index * 3)),
        attachedBone: "car",
      })),
    ],
  };
  const countFindIndex = (model: IAutoMovieModel): number => {
    const owned: IOwnedResource[] = [];
    const own = <Resource extends IOwnedResource>(resource: Resource): Resource => {
      owned.push(resource);
      return resource;
    };
    const template: IModelTemplate = buildModelTemplate(model, undefined, own);
    const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(model.rig!);
    const findIndexSpy = vi.spyOn(Array.prototype, "findIndex");
    try {
      assert.deepEqual(listRigOverlaps(model.id, template.parts, poser, readModelFits(model)), []);
      return findIndexSpy.mock.calls.length;
    } finally {
      findIndexSpy.mockRestore();
      for (const resource of owned) resource.dispose();
    }
  };
  // Old code called `links.findIndex` once per attached part (+12 calls for `many`).
  assert.equal(countFindIndex(many), countFindIndex(base));
});

test("reads one topology per shared mesh for rigid and moving groups", (): void => {
  for (const count of [8, 16]) for (const split of [false, true]) {
    const base = slider({ least: -1, most: 1.9 });
    const model = { ...base, parts: Array.from({ length: count }, (_, i) => ({
      ...primitivePart(`plate-${i}`, cube, at(i * 3)), attachedBone: split && i % 2 ? "frame" : "car",
    })) };
    const owned: IOwnedResource[] = [];
    const template = buildModelTemplate(model, undefined, (resource) => {
      owned.push(resource);
      return resource;
    });
    try {
      const visits: number[] = [];
      for (const geometry of new Set(template.parts.map((one) => one.geometry))) {
        if (!geometry) continue;
        const index: number = visits.push(0) - 1;
        const range = geometry.drawRange;
        Object.defineProperty(geometry, "drawRange", { configurable: true, get() {
          ++visits[index]!;
          return range;
        } });
      }
      const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(model.rig!);
      assert.deepEqual(listRigOverlaps(model.id, template.parts, poser, readModelFits(model)), []);
      assert.ok(visits.length > 0);
      assert.ok(visits.every((n) => n <= 2), visits.join());
    } finally {
      for (const item of owned) item.dispose();
    }
  }
});

test("independent instances retain the prepared follower finding without rereading fits", (): void => {
  const base = slider({ least: 0, most: 6.6 }, {}, true);
  let visits: number = 0;
  const model = { ...base, get fits() { ++visits; return base.fits ?? []; } };
  const owner = prepareSceneModel(model);
  try {
    assert.ok(visits > 0);
    const before = visits;
    for (const count of [2, 4]) {
      for (let i: number = 0; i < count; ++i) {
        const copy = owner.instantiate();
        try {
          const faults = readDrawFaults(copy.model.object);
          assert.ok(faults.some(({ message }) => /"tail" and "post".*joint "car"/.test(message)));
        } finally {
          copy.dispose();
        }
      }
      assert.equal(visits, before);
    }
  } finally {
    owner.dispose();
  }
});

test.each([2, 4])("prepares rest, endpoint poses and visibility once in each of %i templates", (count): void => {
  let preparations: number = 0;
  let classifications: number = 0;
  const base = slider({ least: 0, most: 6.6 }, {}, true);
  const model: IAutoMovieModel = {
    ...base,
    rig: {
      ...base.rig!,
      get readings() {
        ++preparations;
        return [];
      },
    },
    // A material without a mesh is read by visibility classification alone.
    materials: [...base.materials, {
      ...base.materials[0]!,
      id: "spare",
      get opacity(): number {
        ++classifications;
        return 1;
      },
    }],
  };
  for (let i: number = 0; i < count; ++i) {
    const owned: IOwnedResource[] = [];
    try {
      const template = buildModelTemplate(model, undefined, (resource) => {
        owned.push(resource);
        return resource;
      });
      assert.ok(template.rest?.links.some(({ id }) => id === "tail"));
      assert.equal(template.overlaps.length, 1);
      assert.match(template.overlaps[0]!.message, /"tail" and "post".*joint "car"/u);
    } finally {
      for (const resource of owned) resource.dispose();
    }
  }
  assert.ok(preparations <= count && classifications <= count,
    `${preparations} rig preparations and ${classifications} visibility classifications for ${count} templates`);
});

test("rechecks the same model and rig identities after edits between templates", (): void => {
  const range = { least: 0, most: 1.9 };
  const fits: { parts: string[]; depth: number }[] = [];
  const model = slider(range, { fits });
  assert.deepEqual(told(model), []);
  range.most = 2.2;
  assert.match(told(model)[0]!, /"car" and "post".*2\.2 m/u);
  fits.push({ parts: ["car", "post"], depth: 0.25 });
  assert.deepEqual(told(model), []);
  model.parts[2]!.transform = at(2.8);
  assert.match(told(model)[0]!, /"car" and "post"/u);
  model.parts[2]!.transform = at(3);
  assert.deepEqual(told(model), []);
});
