import type { IAutoMovieInspectionPick } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderPickDescriber } from "../../scene/inspection/IAutoMovieRenderPickDescriber";
import { describePickHit } from "./describePickHit";

function hit(
  values: Partial<IAutoMovieRenderPickDescriber.IHit> = {},
): IAutoMovieRenderPickDescriber.IHit {
  return {
    object: new THREE.Mesh(),
    path: "car/rim",
    node: "car",
    material: new THREE.MeshStandardMaterial({ name: "steel" }),
    vertices: [0, 1, 2],
    corners: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    barycentric: [1, 0, 0],
    point: { x: 0, y: 0, z: 0 },
    surface: { path: "car/rim", topology: "sha256:rim", corner: 0, barycentric: [1, 0, 0] },
    ...values,
  };
}

test("tells the node, the copy and the material of any scene, and nothing that is not there", (): void => {
  assert.deepEqual(describePickHit(hit({ instance: 41 }), [], []), [
    { id: "node", label: "node", value: "car" },
    { id: "instance", label: "instance", value: 41 },
    { id: "material", label: "material", value: "steel" },
    { id: "material.type", label: "material type", value: "MeshStandardMaterial" },
  ]);
  assert.deepEqual(
    describePickHit(hit({ node: "", material: new THREE.MeshBasicMaterial() }), [], []),
    [{ id: "material.type", label: "material type", value: "MeshBasicMaterial" }],
  );
});

test("adds what the subject's own describers tell and keeps the rest when one fails", (): void => {
  const failures: IAutoMovieInspectionPick.IFailure[] = [];
  const told = describePickHit(
    hit(),
    [
      { id: "torn", describe: (): never => { throw new Error("no map"); } },
      { id: "gap", describe: () => [{ id: "gap", label: "gap", value: NaN, unit: "m" }] },
      {
        id: "wheels",
        describe: ({ path }) => [{ id: "wheel", label: "wheel", value: path === "car/rim" ? "front left" : "none" }],
      },
    ],
    failures,
  );
  assert.deepEqual(told.map(({ id, value }) => [id, value]), [
    ["node", "car"],
    ["material", "steel"],
    ["material.type", "MeshStandardMaterial"],
    ["wheel", "front left"],
  ]);
  assert.deepEqual(failures, [
    { describer: "torn", path: "car/rim", message: "no map" },
    { describer: "gap", path: "car/rim", message: "\"gap\" is NaN, not a finite number." },
  ]);
});
