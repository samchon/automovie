import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderSceneRenderMode } from "../../index";
import { InspectionScene } from "../../internal/test/render/InspectionScene";

test("updates every visible bone segment across seeks and restores the independent helpers", () => {
  for (const branches of [[2], [-3, 1, 5], [4, 9]]) {
    const root = new THREE.Bone();
    root.position.y = 1;
    for (const x of branches) {
      const child = new THREE.Bone();
      child.position.x = x;
      root.add(child);
    }
    const helper = new THREE.Group().add(new THREE.Line(), InspectionScene.quad("grid"));
    const points = new THREE.Points();
    points.name = "mist";
    const scene = InspectionScene.scene(root, helper, points);
    AutoMovieRenderSceneRenderMode.markHelper(helper);
    const before = [...scene.children];
    const mode = AutoMovieRenderSceneRenderMode.apply(scene, "pose");
    const overlay = scene.children.find((child) => !before.includes(child))!;
    assert.deepEqual(mode.omitted, ['Points "mist"']);
    assert(helper.children.every((object) => !object.visible));
    assert.equal(points.visible, false);
    assert.equal(overlay.children.length, 1);
    const lines = overlay.children[0]!;
    assert(lines instanceof THREE.LineSegments);
    let retired = 0;
    lines.geometry.addEventListener("dispose", () => { ++retired; });
    for (const z of [5, -2, -2, 0, 5]) {
      root.position.z = z;
      mode.update!();
      assert.equal(lines.geometry.drawRange.count, branches.length * 2);
      assert.deepEqual(
        Array.from(lines.geometry.getAttribute("position").array).slice(
          0,
          lines.geometry.drawRange.count * 3,
        ),
        branches.flatMap((x) => [0, 1, z, x, 1, z]),
      );
    }
    mode.restore();
    mode.restore();
    assert.equal(retired, 1);
    assert.deepEqual(scene.children, before);
    assert(helper.children.every((object) => object.visible));
    assert.equal(points.visible, true);
  }
});

test("preserves grouped cutouts, skips borrowed surfaces and rolls back partial factories", () => {
  for (const grouped of [false, true]) {
    const source = new THREE.MeshBasicMaterial({ side: THREE.BackSide, alphaTest: 0.25 });
    const original = grouped ? [source, source] : source;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), original);
    const spare = InspectionScene.quad("spare");
    const own = spare.material;
    const scene = InspectionScene.scene(mesh, spare);
    const made: THREE.Material[] = [];
    const disposed: THREE.Material[] = [];
    const fault = new Error("factory refused");
    let skip = true;
    const apply = () => AutoMovieRenderSceneRenderMode.replaceMaterials({
      scene, mode: "coverage",
      keep: (part) => skip && part === spare,
      make: (slot) => {
        if (slot !== source) throw fault;
        const material = new THREE.MeshBasicMaterial();
        made.push(material);
        material.addEventListener("dispose", () => { disposed.push(material); });
        return material;
      },
    });
    const handle = apply();
    assert.equal(spare.material, own);
    assert.equal(made.length, grouped ? 2 : 1);
    assert.deepEqual([mesh.material].flat(), made);
    for (const replacement of made) {
      assert.equal(replacement.side, THREE.BackSide);
      assert.equal(replacement.alphaTest, 0.25);
    }
    handle.restore();
    handle.restore();
    assert.equal(mesh.material, original);
    assert.deepEqual(disposed, []);
    source.dispose();
    assert.deepEqual(disposed, made);
    skip = false;
    assert.throws(apply, (error: unknown) => error === fault);
    assert.equal(mesh.material, original);
    assert.equal(spare.material, own);
    assert.deepEqual(disposed, made);
  }
});

test("retires nested owners once and preserves primary and independent failure identities", () => {
  for (const fails of [false, true]) {
    const scene = new THREE.Scene();
    const primary = new Error("submit");
    const cleanup = new Error("secondary");
    const calls: string[] = [];
    const retire = AutoMovieRenderSceneRenderMode.restoreOnce(() => {
      AutoMovieRenderSceneRenderMode.guardRetirement(scene, {
        run: () => {
          calls.push("outer");
          retire();
          assert.throws(() => AutoMovieRenderSceneRenderMode.apply(scene, "beauty"), /still being restored/);
          AutoMovieRenderSceneRenderMode.restoreState([
            () => AutoMovieRenderSceneRenderMode.guardRetirement(scene, {
              run: () => {
                calls.push("inner");
                if (fails) throw cleanup;
              },
            }),
            () => { calls.push("last"); },
          ]);
        },
        primary: { error: primary },
      });
    });
    let seen: unknown;
    assert.throws(retire, (error: unknown) => {
      seen = error;
      return fails
        ? error instanceof AggregateError && error.errors.length === 2 &&
          error.errors[0] === primary && error.errors[1] === cleanup
        : error === primary;
    });
    assert.throws(retire, (error: unknown) => error === seen);
    assert.deepEqual(calls, ["outer", "inner", "last"]);
    if (fails)
      assert.throws(() => AutoMovieRenderSceneRenderMode.apply(scene, "beauty"), (error: unknown) => error === seen);
    else AutoMovieRenderSceneRenderMode.apply(scene, "beauty").restore();
  }
});

test("keeps polygonOffset states isolated when reusing guide pass materials", () => {
  const plainMat = new THREE.MeshBasicMaterial();
  const decalMat = new THREE.MeshBasicMaterial({
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -2,
  });
  const plainMesh = new THREE.Mesh(new THREE.BoxGeometry(), plainMat);
  const decalMesh = new THREE.Mesh(new THREE.BoxGeometry(), decalMat);
  const scene = InspectionScene.scene(plainMesh, decalMesh);
  const handle = AutoMovieRenderSceneRenderMode.apply(scene, "normal");
  try {
    const plainOverride = plainMesh.material as THREE.Material;
    const decalOverride = decalMesh.material as THREE.Material;
    assert.notEqual(plainOverride, decalOverride);
    assert.equal(plainOverride.polygonOffset, false);
    assert.equal(decalOverride.polygonOffset, true);
    assert.equal(decalOverride.polygonOffsetFactor, -4);
    assert.equal(decalOverride.polygonOffsetUnits, -2);
  } finally {
    handle.restore();
    plainMesh.geometry.dispose();
    decalMesh.geometry.dispose();
    plainMat.dispose();
    decalMat.dispose();
  }
});
