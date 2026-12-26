import type { IAutoMovieLandmarkSet } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionMaterial,
  AutoMovieRenderPass,
  AutoMovieRenderSceneRenderMode,
  type IAutoMovieRenderPass,
} from "../../index";
import { InspectionScene } from "../../internal/test/render/InspectionScene";

test("applies the depth law before swapping surfaces and restores each admitted range", () => {
  const depth = AutoMovieRenderPass.describe().find(({ id }) => id === "depth")!;
  const mesh = InspectionScene.quad("tile");
  const scene = InspectionScene.scene(mesh);
  const own = mesh.material;
  const defaults = AutoMovieRenderPass.read(depth);
  assert.equal(AutoMovieRenderPass.write(depth, defaults), null);
  for (const field of depth.parameters.slice(1))
    assert(!AutoMovieRenderPass.applies(field, defaults));
  for (const [range, near, far] of [["linear", 0, 40], ["inverse", 1, 3]] as const) {
    const text = AutoMovieRenderPass.write(depth, { range, near, far });
    assert.equal(text, range === "linear" ? "linear:0,40" : "inverse:1,3");
    const values = AutoMovieRenderPass.read(depth, text);
    assert.deepEqual(values, { range, near, far });
    assert(depth.parameters.every((parameter) => AutoMovieRenderPass.applies(parameter, values)));
    const mode = AutoMovieRenderInspection.applyShade({ scene, shade: depth.id, settings: text });
    assert.notEqual(mesh.material, own);
    mode.restore();
    assert.equal(mesh.material, own);
    assert.throws(() => AutoMovieRenderInspection.applyShade({
      scene, shade: depth.id, settings: range + ":8,2",
    }), /near.*far/);
    assert.equal(mesh.material, own);
  }
  assert.throws(() => AutoMovieRenderPass.write(depth, { near: -1 }), /near/);
  assert.throws(() => AutoMovieRenderPass.read(depth, "linear:0,4,6"), /4 settings/);
});

test("keeps a supplied landmark set in place and carries its escaped identity to the report", () => {
  const built = AutoMovieRenderPass.list();
  for (const [id, figure, joint] of [["link,axis:0", "crane", "pivot"], ["left%20 wing", "bird", "tip"]] as const) {
    const set: IAutoMovieLandmarkSet = {
      id, label: "Anchor",
      points: [{ id: "p", source: [{ type: "joint", joint, weight: 1 }] }],
      layers: [[{ type: "disc", at: "p", color: [0, 1, 0], radius: 3 }]],
    };
    const pass = AutoMovieRenderPass.pose([{ set, figures: [figure] }]);
    const passes = AutoMovieRenderPass.list([pass]);
    const index = built.findIndex(({ id }) => id === "pose");
    assert.equal(passes.length, built.length);
    assert.equal(passes[index], pass);
    const description = AutoMovieRenderPass.describe([pass])[index]!;
    assert.equal(description.colors, false);
    const settings = AutoMovieRenderPass.write(pass, { keypoints: id });
    const values = AutoMovieRenderPass.read(description, settings);
    assert.equal(values.keypoints, id);
    const group = new THREE.Group();
    group.name = figure;
    const part = InspectionScene.quad(joint);
    const scene = InspectionScene.scene(group.add(part));
    const mode = AutoMovieRenderSceneRenderMode.apply(scene, "pose", { passes: [pass], values });
    try {
      assert.equal(part.visible, false);
      assert.equal(pass.report!(scene, values).landmarkSet, set);
      assert.equal(part.visible, false);
    } finally {
      mode.restore();
    }
    assert.equal(part.visible, true);
    assert.throws(() => AutoMovieRenderPass.pose([{
      set: { ...set, points: [] }, figures: [figure],
    }]), /no point/);
    assert.throws(() => AutoMovieRenderPass.list([{ ...pass, id: "views" }]), /request key/);
  }
});

test("round trips rig-only landmark names before the subject supplies any choices", () => {
  const pose = AutoMovieRenderPass.describe().find(({ id }) => id === "pose")!;
  const roundTrip = ["rig-only", "mark:A,B", "tip%2C", "two words;A", "팔:끝"];
  assert.deepEqual(roundTrip.map((keypoints) =>
    AutoMovieRenderPass.read(pose, AutoMovieRenderPass.write(pose, { keypoints })).keypoints,
  ), roundTrip);
});

test("writes only numeric settings the request reader can recover", () => {
  const depth = AutoMovieRenderPass.describe().find(({ id }) => id === "depth")!;
  for (const far of [1e-7, 1.5, Number.MAX_SAFE_INTEGER]) {
    const text = AutoMovieRenderPass.write(depth, { range: "linear", far });
    assert.equal(AutoMovieRenderPass.read(depth, text).far, far);
  }
  assert.throws(() => AutoMovieRenderPass.read(depth, "linear:0,9007199254740992"), /far/);
  assert.throws(() => AutoMovieRenderPass.write(depth, {
    range: "linear", far: Number.MAX_SAFE_INTEGER + 1,
  }), /far/);
});

test("distinguishes a recolourable lit picture from a picture of measurements", () => {
  const menu = AutoMovieRenderPass.describe();
  for (const id of ["beauty", "clay", "depth"]) {
    const pass: IAutoMovieRenderPass = AutoMovieRenderPass.list().find((entry) => entry.id === id)!;
    const traits = AutoMovieRenderPass.traits(pass);
    assert.equal(traits.filler, id !== "depth");
    assert.equal(traits.samples, id === "beauty");
    assert.equal(menu.find((entry) => entry.id === id)!.colors, id !== "depth");
    const mesh = InspectionScene.quad("wall");
    const own = mesh.material;
    const restore = AutoMovieRenderInspectionMaterial.colorObjects({
      meshes: [{ mesh, path: "wall" }], shade: pass.id,
      color: [{ pattern: "wall", color: 0xff0000 }, { pattern: "wall", color: 0x00ff00 }],
    });
    let disposed = 0;
    if (id === "depth") assert.equal(mesh.material, own);
    else {
      const material = mesh.material;
      assert(material instanceof THREE.MeshLambertMaterial || material instanceof THREE.MeshBasicMaterial);
      assert.equal(material instanceof THREE.MeshLambertMaterial, id === "clay");
      assert.equal(material.color.getHex(), 0x00ff00);
      material.addEventListener("dispose", () => { ++disposed; });
    }
    restore();
    assert.equal(disposed, id === "depth" ? 0 : 1);
    assert.equal(mesh.material, own);
  }
});
