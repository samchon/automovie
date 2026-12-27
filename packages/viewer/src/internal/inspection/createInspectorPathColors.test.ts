import assert from "node:assert/strict";
import { AutoMovieRenderInspectionPath } from "@automovie/render";
import * as THREE from "three";
import { describe, test } from "vitest";

import { InspectorMountRecording } from "../test/viewer/InspectorMountRecording";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { createInspectorPathColors } from "./createInspectorPathColors";

describe("createInspectorPathColors", (): void => {
  function mesh(name: string, material: THREE.Material): THREE.Mesh {
    const object: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      material,
    );
    object.name = name;
    return object;
  }
  function read(
    ...objects: THREE.Object3D[]
  ): (path: string) => IAutoMovieViewerInspectorScene.IPathColors | null {
    return createInspectorPathColors({
      objects: AutoMovieRenderInspectionPath.list(
        new THREE.Scene().add(...objects),
      ),
      marks: [],
    });
  }
  const red: THREE.Color = new THREE.Color(0.5, 0, 0);

  test("reads a material's colour in sRGB", (): void => {
    const colors = read(
      mesh("door", new THREE.MeshStandardMaterial({ color: red })),
    );
    // Half the linear light is 188 of 255 in sRGB.
    assert.deepEqual(colors("door"), { colors: [0xbc0000], textured: false });
    assert.equal(colors("window"), null);
  });

  test("keeps the own colour when the object is given another material", (): void => {
    const door: THREE.Mesh = mesh(
      "door",
      new THREE.MeshStandardMaterial({ color: red }),
    );
    const colors = read(door);
    door.material = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    assert.deepEqual(colors("door")?.colors, [0xbc0000]);
  });

  test("gives a path that only leads to others the colours beneath it, each once", (): void => {
    const car: THREE.Group = new THREE.Group();
    car.name = "car";
    car.add(
      mesh("door", new THREE.MeshStandardMaterial({ color: 0xff0000 })),
      mesh("tyre", new THREE.MeshStandardMaterial({ color: 0x000000 })),
      mesh("roof", new THREE.MeshStandardMaterial({ color: 0xff0000 })),
    );
    assert.deepEqual(read(car)("car")?.colors, [0xff0000, 0x000000]);
  });

  test("multiplies by the mean of the texture and of the vertex colours in linear light", (): void => {
    const map: THREE.DataTexture = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 255, 255, 255, 255, 255]),
      2,
      1,
    );
    map.colorSpace = THREE.SRGBColorSpace;
    assert.deepEqual(
      read(mesh("flag", new THREE.MeshBasicMaterial({ map })))("flag"),
      { colors: [0xbcbcbc], textured: false },
    );
    const painted: THREE.Mesh = mesh(
      "hide",
      new THREE.MeshBasicMaterial({ vertexColors: true }),
    );
    painted.geometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute([1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], 3),
    );
    assert.deepEqual(read(painted)("hide")?.colors, [0xbc0000]);
  });

  test("says that a texture it cannot read is there, and that a material has no colour", (): void => {
    const map: THREE.Texture = new THREE.Texture();
    assert.deepEqual(
      read(mesh("flag", new THREE.MeshBasicMaterial({ color: 0xff0000, map })))(
        "flag",
      ),
      { colors: [0xff0000], textured: true },
    );
    assert.deepEqual(read(mesh("water", new THREE.ShaderMaterial()))("water"), {
      colors: [],
      textured: false,
    });
  });

  test("gives a mark the colour of its kind", (): void => {
    const colors = createInspectorPathColors({
      objects: [],
      marks: [InspectorMountRecording.CONTACT],
    });
    assert.deepEqual(colors("hero/contact")?.colors, [0x00c2a8]);
  });
});

test("a path's own marks take precedence over all of its children", () => {
  const colors = createInspectorPathColors({
    objects: [],
    marks: [
      { path: "hall/a/door", color: 1 }, { path: "hall/b", color: 2 },
      { path: "hall/a", color: 3 }, { path: "hallway", color: 4 },
    ] as unknown as Parameters<typeof createInspectorPathColors>[0]["marks"],
  });
  assert.deepEqual(colors("hall"), { colors: [1, 2, 3], textured: false });
  assert.deepEqual(colors("hall/a"), { colors: [3], textured: false });
  assert.equal(colors("hal"), null);
});
