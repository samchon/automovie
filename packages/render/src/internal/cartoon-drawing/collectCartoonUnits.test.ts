import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderStyle } from "../../scene/material/AutoMovieRenderStyle";
import { attachMorphRegionMesh } from "../scene-assembly/attachMorphRegionMesh";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import type { ICartoonUnit } from "./ICartoonUnit";
import { collectCartoonUnits } from "./collectCartoonUnits";

describe("collectCartoonUnits", (): void => {
  /** A cube that one bone carries. */
  function cube(): PosedSkinnedMesh {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 1);
    const count: number = geometry.getAttribute("position").count;
    geometry.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint16Array(4 * count), 4));
    geometry.setAttribute(
      "skinWeight",
      new THREE.BufferAttribute(new Float32Array(4 * count).map((_, i) => (i % 4 === 0 ? 1 : 0)), 4),
    );
    const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(geometry, new THREE.MeshStandardMaterial(), "linear");
    const bone: THREE.Bone = new THREE.Bone();
    mesh.add(bone);
    mesh.bind(new THREE.Skeleton([bone]));
    return mesh;
  }

  test("counts a morph region as its part, and tells bodies, masses and flat ones apart", (): void => {
    const part: PosedSkinnedMesh = cube();
    const region: PosedSkinnedMesh = attachMorphRegionMesh(part, part.geometry, []);
    const second: THREE.Material = new THREE.MeshBasicMaterial();
    second.userData.automovieCartoonInk = { crease: false };
    region.material = [new THREE.MeshBasicMaterial(), second];
    const crown: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    const lamp: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    const hidden: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    hidden.visible = false;
    AutoMovieRenderStyle.describe(part, { form: "surface", smoothing: 0.01 });
    AutoMovieRenderStyle.describe(crown, { form: "mass" });
    AutoMovieRenderStyle.describe(lamp, { form: "flat" });
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(part, crown, lamp, hidden, new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));

    const units: ICartoonUnit[] = collectCartoonUnits(scene, new THREE.PerspectiveCamera());
    assert.equal(units.length, 4);
    const [body, mass, flat, plain]: ICartoonUnit[] = units;
    assert.ok(body!.pieces.length === 2 && body!.pieces[0] === part && body!.pieces[1] === region);
    assert.ok(mass!.pieces.length === 1 && mass!.pieces[0] === crown);
    assert.ok(flat!.pieces.length === 1 && flat!.pieces[0] === lamp);
    assert.equal(body!.form.smoothing, 0.01);
    assert.equal(body!.slots, 3);
    assert.equal(body!.hasInk, true);
    assert.equal(plain!.hasInk, false);
    // An averaged body, whose creases draw no line, is told from a plain one.
    assert.ok(body!.id > 0 && body!.id % 1 !== 0 && body!.id % 1 !== flat!.id % 1);
    assert.ok(Number.isInteger(plain!.id));
    assert.ok(mass!.id < 0);
  });
});
