import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMovieRig, IAutoMovieRigRange } from "@automovie/interface";
import assert from "node:assert/strict";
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
 * a table lets follow it at twice the way from its place at -10 metres.
 */
function slider(
  range: IAutoMovieRigRange | null,
  more: Partial<Pick<IAutoMovieModel, "fits">> = {},
  table: boolean = false,
): IAutoMovieModel {
  const slide = (id: string, x: number, free: IAutoMovieRigRange | null) => ({
    id, parent: "frame", child: id, frame: { position: { x, y: 0, z: 0 }, rotation: EVEN },
    motion: { type: "axes" as const, axes: [{ id: "way", motion: "slide" as const, direction: { x: 1, y: 0, z: 0 }, range: free, rest: 0 }] },
  });
  const rig: IAutoMovieRig = {
    type: "rig", id: "slider",
    links: ["frame", "car", "tail"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [slide("car", 0, range), slide("tail", -10, null)],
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

/** What a mounted copy of the model tells of overlaps. */
function told(model: IAutoMovieModel): readonly string[] {
  const owned: IOwnedResource[] = [];
  const own = <Resource extends IOwnedResource>(resource: Resource): Resource => {
    owned.push(resource);
    return resource;
  };
  const template: IModelTemplate = buildModelTemplate(model, undefined, own);
  const faults = readDrawFaults(mountModelTemplate(model, template, own).built.object);
  for (const resource of owned) resource.dispose();
  return faults.filter(({ code }) => code.startsWith("parts-overlap")).map(({ code, message }) => `${code}: ${message}`);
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
