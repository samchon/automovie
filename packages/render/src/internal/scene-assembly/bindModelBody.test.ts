import type { IAutoMovieMaterial, IAutoMovieModel, IAutoMovieRig } from "@automovie/interface";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { observePlacedSceneCollisions } from "../inspection-identity/observePlacedSceneCollisions";
import { createModel } from "../test/engine/createModel";
import { primitivePart } from "../test/engine/primitivePart";
import type { IModelTemplate } from "./IModelTemplate";
import type { IMountedModel } from "./IMountedModel";
import type { IOwnedResource } from "./IOwnedResource";
import { buildModelTemplate } from "./buildModelTemplate";
import { mountModelTemplate } from "./mountModelTemplate";

const EVEN = { x: 0, y: 0, z: 0, w: 1 } as const;
const cube = { type: "box", width: 1, height: 1, depth: 1 } as const;
const at = (x: number) => ({ translation: { x, y: 0, z: 0 }, rotation: EVEN, scale: { x: 1, y: 1, z: 1 } });

const rig: IAutoMovieRig = {
  type: "rig", id: "slider",
  links: ["frame", "car"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [{
    id: "car", parent: "frame", child: "car", frame: { position: { x: 0, y: 0, z: 0 }, rotation: EVEN },
    motion: { type: "axes", axes: [{ id: "way", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
  }],
  couplings: [],
};

/** A cube that slides on a frame with a post at 3 metres, and a lamp on the cube that lies half in it. */
function slider(more: Partial<Pick<IAutoMovieModel, "fits" | "outputs" | "materials">> = {}): IAutoMovieModel {
  return {
    ...createModel({ rig, root: { position: { x: 0, y: 0, z: 0 }, rotation: EVEN } }),
    id: "slider",
    ...more,
    parts: [
      { ...primitivePart("car", cube), attachedBone: "car" },
      { ...primitivePart("lamp", cube, at(-0.5)), attachedBone: "car" },
      {
        ...primitivePart("post", cube, at(3)),
        attachedBone: "frame",
        ...(more.materials && { material: more.materials[0]!.id }),
      },
    ],
  };
}

const physical = AutoMoviePhysicsPhysicalGeometry.prepare();

/** The pairs of parts that a placed scene holds for errors while the cube stands at each of `places`. */
async function collide(model: IAutoMovieModel, ...places: readonly number[]): Promise<readonly string[][]> {
  const geometry = await physical;
  const owned: IOwnedResource[] = [];
  const own = <Resource extends IOwnedResource>(resource: Resource): Resource => {
    owned.push(resource);
    return resource;
  };
  const template: IModelTemplate = buildModelTemplate(model, undefined, own);
  const { built, bones }: IMountedModel = mountModelTemplate(model, template, own);
  // What lies in one another on one link is told of the model, in whatever scene it stands.
  assert.equal(
    readDrawFaults(built.object).some(({ code, message }) =>
      code === "parts-overlap" && message.includes('"car" and "lamp"')),
    !model.fits?.some(({ parts }) => parts.includes("lamp")),
  );
  const root: THREE.Scene = new THREE.Scene();
  root.add(built.object);
  try {
    return places.map((place) => {
      bones.get("car")!.position.x = place;
      root.updateMatrixWorld(true);
      return observePlacedSceneCollisions({
        time: { filmTime: 0 },
        layers: [{ id: "main", root, localSeconds: 0 }],
        geometry,
        limits: { comparisons: 100_000, posedVertices: 1_000_000, surfaceTriangles: 10_000_000, sweptCells: 1_000 },
      }).findings
        .filter(({ category }) => category === "error")
        .map(({ paths }) => (paths ?? []).map((path) => path.split("/").at(-1)!).sort().join("+"));
    });
  } finally {
    for (const resource of owned) resource.dispose();
  }
}

test("a placed scene admits the depth that a fit states between two links, and no more", async (): Promise<void> => {
  // At 2.2 metres the cube lies 0.2 in the post, and at 1.9 clear of it.
  assert.deepEqual(await collide(slider(), 1.9, 2.2), [[], ["car+post"]]);
  const parts: readonly string[] = ["car", "post"];
  assert.deepEqual(await collide(slider({ fits: [{ parts, depth: 0.25 }] }), 2.2, 2.3), [[], ["car+post"]]);
  assert.deepEqual(await collide(slider({ fits: [{ parts, depth: 0.1 }] }), 2.2), [["car+post"]]);
  // The fit names the cube, so the lamp on it still meets the post.
  assert.deepEqual(await collide(slider({ fits: [{ parts, depth: 0.25 }] }), 2.7), [["car+post", "lamp+post"]]);
});

test("a placed scene leaves out the parts that a fit joins or that nobody sees", async (): Promise<void> => {
  assert.deepEqual(await collide(slider({ fits: [{ parts: ["car", "post"] }] }), 2.4), [[]]);
  assert.deepEqual(await collide(slider({ fits: [{ parts: ["car", "lamp"] }] }), 2.4), [["car+post"]]);
  const paint = (opacity: number): IAutoMovieMaterial => ({ ...createModel().materials[0]!, opacity });
  assert.deepEqual(await collide(slider({ materials: [paint(0)] }), 2.4), [[]]);
  assert.deepEqual(await collide(slider({ materials: [paint(1)] }), 2.4), [["car+post"]]);
});

test("a part that a channel resizes is compared with the others on its link", async (): Promise<void> => {
  const outputs: IAutoMovieModel["outputs"] = [
    { channel: "swell", factor: 1, to: { type: "scale", part: "lamp", axis: "x" } },
  ];
  assert.deepEqual(await collide(slider(), 0), [[]]);
  assert.deepEqual(await collide(slider({ outputs }), 0), [["car+lamp"]]);
});
