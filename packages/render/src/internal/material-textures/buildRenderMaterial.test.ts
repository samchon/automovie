import type {
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildRenderMaterial } from "./buildRenderMaterial";

describe("buildRenderMaterial", (): void => {
  const material: IAutoMovieMaterial = {
    id: "laminate",
    name: null,
    baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
    metallic: 0,
    roughness: 1,
    emissive: null,
    opacity: 1,
    baseColorTexture: "albedo.png",
    normalTexture: "relief.png",
    emissiveTexture: { asset: "glow.png", texCoord: 0, colorSpace: "srgb" },
  };

  test("resolves each shorthand texture in its slot's color space and passes explicit references through", (): void => {
    const requests: Map<string, IAutoMovieTextureReference> = new Map();
    const rendered: THREE.MeshPhysicalMaterial = buildRenderMaterial(
      material,
      (reference: IAutoMovieTextureReference): THREE.Texture => {
        requests.set(reference.asset, reference);
        return new THREE.Texture();
      },
    );
    try {
      assert.deepEqual(requests.get("albedo.png"), {
        asset: "albedo.png",
        texCoord: 0,
        colorSpace: "srgb",
      });
      assert.deepEqual(requests.get("relief.png"), {
        asset: "relief.png",
        texCoord: 0,
        colorSpace: "linear",
      });
      assert.equal(requests.get("glow.png"), material.emissiveTexture);
    } finally {
      rendered.dispose();
    }
  });

  test("binds no texture map without a resolver", (): void => {
    const rendered: THREE.MeshPhysicalMaterial = buildRenderMaterial(material);
    try {
      assert.equal(rendered.map, null);
      assert.equal(rendered.normalMap, null);
      assert.equal(rendered.emissiveMap, null);
    } finally {
      rendered.dispose();
    }
  });
});
