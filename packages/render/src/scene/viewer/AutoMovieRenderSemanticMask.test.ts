import { nclose } from "@automovie/config";
import type { IAutoMovieSemanticMask, IAutoMovieSemanticMaskEntry } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderPass, AutoMovieRenderSceneRenderMode, AutoMovieRenderSemanticMask } from "../../index";
import { sceneFixture } from "../../internal/test/engine/sceneFixture";

test("keeps semantic owners across a reordered build and restores borrowed materials", () => {
  for (const reversed of [false, true]) {
    const design = sceneFixture({ reversed, extra: reversed });
    const scene = new THREE.Scene();
    const fog = new THREE.Fog(0x888888, 2, 12);
    scene.fog = fog;
    const child = reversed ? "crate" : "lantern";
    const entry = (id: string, color: string): IAutoMovieSemanticMaskEntry =>
      ({ id, kind: "node", label: null, nodes: [id], owner: null, slot: null, color });
    const mask: IAutoMovieSemanticMask = {
      version: 3,
      protocol: "automovie.semantic-mask.v3",
      background: "#000000",
      entries: [entry(child, "#00ff00"), entry("tower/hall-wall", "#ff0000"), entry("tower/loft-slab", "#0000ff")],
      unaddressed: [],
      digest: "local",
    };
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshStandardMaterial());
    const prop = new THREE.Mesh(reversed ? new THREE.BoxGeometry() : new THREE.SphereGeometry());
    const stray = new THREE.Mesh();
    stray.visible = false;
    const root = new THREE.Group().add(wall, prop);
    root.name = child;
    AutoMovieRenderSemanticMask.bindNode(root, "tower/hall-wall");
    AutoMovieRenderSemanticMask.bindNode(prop, child);
    if (reversed) scene.add(stray, root);
    else scene.add(root, stray);
    const original = [wall.material, prop.material, stray.material];
    const binding = { design, mask };
    const gap = { unaddressed: 1, unresolved: ["tower/loft-slab"] };
    assert.equal(AutoMovieRenderSemanticMask.of(scene), null);
    assert.deepEqual(AutoMovieRenderSemanticMask.auditScene({ scene, ...binding }), gap);
    assert.equal(wall.material, original[0]);
    AutoMovieRenderSemanticMask.attach(scene, binding);
    assert.equal(AutoMovieRenderSemanticMask.of(scene), binding);
    const pass = AutoMovieRenderPass.list().find(({ id }) => id === "mask")!;
    assert.equal(pass.report!(scene, {}).semanticMask, mask);
    const direct = AutoMovieRenderSemanticMask.apply({ scene, ...binding });
    assert.equal(direct.painted, 2);
    assert.deepEqual(direct.unresolved, gap.unresolved);
    assert.equal(direct.unaddressed, gap.unaddressed);
    const meshes: THREE.Mesh[] = [wall, prop, stray];
    function check(): void {
      assert.equal(scene.fog, null);
      assert.deepEqual(meshes.map(({ material }) => {
        assert(material instanceof THREE.MeshBasicMaterial);
        return material.color.getHex();
      }), [0xff0000, 0x00ff00, 0]);
    }
    check();
    let released = 0;
    for (const { material } of meshes)
      for (const slot of [material].flat())
        slot.addEventListener("dispose", () => { ++released; });
    direct.restore();
    direct.restore();
    const shade = AutoMovieRenderSceneRenderMode.apply(scene, "mask");
    assert.deepEqual(shade.semantic, { painted: 2, ...gap });
    check();
    // The next mask is drawn while the one before still holds the shader programs.
    assert.equal(released, 0);
    shade.restore();
    assert.equal(released, 3);
    assert.equal(scene.fog, fog);
    meshes.forEach((mesh, index) => assert.equal(mesh.material, original[index]));
    root.add(stray);
    assert.equal(AutoMovieRenderSemanticMask.auditScene({ scene, ...binding }).unaddressed, 0);
    AutoMovieRenderSemanticMask.bindNode(prop, "tower/loft-slab");
    assert.deepEqual(AutoMovieRenderSemanticMask.auditScene({ scene, ...binding }), {
      unaddressed: 0, unresolved: [child],
    });
    const rebound = AutoMovieRenderSemanticMask.apply({ scene, ...binding });
    try {
      const changed: THREE.Mesh[] = [prop, wall];
      assert.deepEqual(changed.map(({ material }) => {
        assert(material instanceof THREE.MeshBasicMaterial);
        return material.color.getHex();
      }), [0x0000ff, 0xff0000]);
    } finally {
      rebound.restore();
    }
    assert.equal(prop.material, original[1]);
  }
});

test("paints and restores the one colour buffer that the levels of a crowd share", () => {
  const design = sceneFixture();
  const crowd = new THREE.Group();
  crowd.name = "crowd";
  const level = (): THREE.InstancedMesh => new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2);
  const near = level();
  const far = level();
  near.setColorAt(0, new THREE.Color(0.25, 0.5, 0.75));
  near.setColorAt(1, new THREE.Color(0.5, 0.25, 0));
  far.instanceColor = near.instanceColor;
  for (const mesh of [near, far]) mesh.userData.automovieSlots = [0, 1];
  const scene = new THREE.Scene().add(crowd.add(near, far));
  const own = [...near.instanceColor!.array];
  const entry = { kind: "population", label: null, owner: null, slot: null, nodes: ["crowd"] };
  const handle = AutoMovieRenderSemanticMask.apply({
    scene, design, mask: {
      version: 3, protocol: "automovie.semantic-mask.v3", background: "#000000", unaddressed: [], digest: "local",
      entries: [
        { ...entry, id: "crowd", color: "#FFFFFF" },
        ...["#FF0000", "#0000FF"].map((color, index) => ({
          ...entry, id: `crowd#${index}`, color, owner: "crowd", nodes: [], slot: { population: "crowd", index },
        })),
      ],
    },
  });
  assert.deepEqual([...far.instanceColor!.array], [1, 0, 0, 0, 0, 1]);
  handle.restore();
  assert.equal(far.instanceColor, near.instanceColor);
  assert.deepEqual([...near.instanceColor!.array], own);
});

test("paints index colours on both sides of a palette hue wrap", () => {
  const colors = [0, 1, 2, 3, 1].map((index) => AutoMovieRenderSemanticMask.colorForIndex(index));
  const hues = colors.map((color) => color.getHSL({ h: 0, s: 0, l: 0 }));
  // The golden angle, within half of the palette's millidegree precision.
  for (let i = 1; i < 4; ++i) {
    const turn = (hues[i]!.h - hues[i - 1]!.h + 1) % 1;
    assert(nclose(turn * 360, 180 * (3 - Math.sqrt(5)), 0.0005));
  }
  assert(colors[1]!.equals(colors[4]!));
  colors[4]!.copy(AutoMovieRenderSemanticMask.colorForIndex(4));
  assert(!colors[1]!.equals(colors[4]!));
  const scene = new THREE.Scene();
  const design = sceneFixture();
  const entries = design.nodes.map(({ id }, i): IAutoMovieSemanticMaskEntry => {
    const mesh = new THREE.Mesh();
    mesh.name = id;
    scene.add(mesh);
    return {
      id, kind: "node", label: null, owner: null, slot: null,
      nodes: [id], color: "#" + colors[i]!.getHexString(),
    };
  });
  const handle = AutoMovieRenderSemanticMask.apply({
    scene, design, mask: {
      version: 3, protocol: "automovie.semantic-mask.v3", background: "#000000",
      entries, unaddressed: [], digest: "local",
    },
  });
  try {
    assert.equal(handle.painted, design.nodes.length);
    for (const [index, mesh] of scene.children.entries()) {
      assert(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshBasicMaterial);
      assert.equal(mesh.material.color.getHex(), colors[index]!.getHex());
    }
  } finally {
    handle.restore();
  }
});
