import type { IAutoMovieMaterial, IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildMaterialLibrary } from "./buildMaterialLibrary";

function model(id: string, materials: IAutoMovieMaterial[]): IAutoMovieModel {
  return { id, materials, parts: [] } as unknown as IAutoMovieModel;
}
const wool = (roughness: number, patch: Partial<IAutoMovieMaterial> = {}): IAutoMovieMaterial => ({
  id: "wool", name: null, baseColor: { r: 1, g: 0, b: 0, a: 1, hex: null }, metallic: 0, roughness,
  emissive: null, opacity: 1, baseColorTexture: null, ...patch,
});

test("reads model material rows once for missing and conflicting requests", async (): Promise<void> => {
  const counts: number[] = [];
  for (const size of [8, 16]) {
    const ids: string[] = Array.from({ length: size }, (_, i) => "swatch-" + i);
    let visits: number = 0;
    function samples(roughness: number): IAutoMovieMaterial[] {
      return new Proxy(ids.map((id) => wool(roughness, { id })), {
        get(target, key): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
          return Reflect.get(target, key);
        },
      });
    }
    const models = [model("z", samples(0.75)), model("a", samples(0.25))];
    const library = await buildMaterialLibrary({ models, materialIds: [...ids, null, ...ids, "missing"] });
    try {
      for (const id of ids) {
        const material = library.resolve(id);
        assert.ok(material instanceof THREE.MeshStandardMaterial);
        assert.equal(material.roughness, 0.25);
        assert.deepEqual(readDrawFaults(material).map(({ code, about, message }) => [code, about, message]), [[
          "material-conflicting", id,
          `The material of the model "a" is drawn: material "${id}" has conflicting definitions in models: "a", "z".`,
        ]]);
      }
      assert.deepEqual(readDrawFaults(library.resolve("missing")!).map(({ message }) => message), [
        'The default surface is drawn: material "missing" is absent from the compiled model population.',
      ]);
      counts.push(visits);
    } finally {
      library.dispose();
    }
  }
  assert.deepEqual(counts, [16, 32]);
});

test("draws a missing, doubled or bare material and names each", async (): Promise<void> => {
  const faults = async (models: IAutoMovieModel[], id: string): Promise<[number, string[]]> => {
    const library = await buildMaterialLibrary({ models, materialIds: [id, null, id] });
    const material = library.resolve(id);
    assert.ok(material instanceof THREE.MeshStandardMaterial);
    assert.equal(library.resolve(null), undefined);
    library.dispose();
    return [material.roughness, readDrawFaults(material).map(({ code }): string => code)];
  };
  assert.deepEqual(await faults([model("b", [wool(0.25)]), model("a", [wool(0.25)])], "wool"), [0.25, []]);
  for (const order of [[0, 1], [1, 0]]) {
    const models: IAutoMovieModel[] = [model("a", [wool(0.25)]), model("b", [wool(0.5)])];
    assert.deepEqual(await faults(order.map((index) => models[index]!), "wool"), [0.25, ["material-conflicting"]]);
  }
  assert.deepEqual((await faults([], "wool"))[1], ["material-missing"]);
  assert.deepEqual(await faults([model("a", [wool(0.5, { baseColorTexture: "weave" })])], "wool"), [0.5, ["texture-missing"]]);
});
