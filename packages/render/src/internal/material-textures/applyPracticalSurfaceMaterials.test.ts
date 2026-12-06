import type { IAutoMovieShot } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderModelObject } from "../../index";
import { applyPracticalSurfaceMaterials } from "./applyPracticalSurfaceMaterials";

describe("applyPracticalSurfaceMaterials", (): void => {
  /** A display prop whose panel, frame and an alias of the panel are parts. */
  function fixture() {
    const idle: THREE.Material = new THREE.MeshBasicMaterial();
    const active: THREE.Material = new THREE.MeshBasicMaterial();
    const panel: THREE.Mesh = new THREE.Mesh(undefined, idle);
    const frame: THREE.Mesh = new THREE.Mesh(undefined, idle);
    const multi: THREE.Mesh = new THREE.Mesh(undefined, [idle, idle]);
    const model: IAutoMovieRenderModelObject = {
      object: new THREE.Group(),
      bones: new Map(),
      parts: new Map<string, THREE.Object3D>([
        ["panel", panel],
        ["frame", frame],
        ["alias", panel],
        ["multi", multi],
        ["group", new THREE.Group()],
      ]),
    };
    const materials: Record<string, THREE.Material> = { idle, active };
    const lookups: string[] = [];
    const apply = (surfaces: IAutoMovieShot["practicalSurfaces"], seconds: number): void =>
      applyPracticalSurfaceMaterials(
        {
          id: "shot",
          name: null,
          scene: "set",
          camera: "fixed",
          cameraMotion: null,
          duration: 1,
          performances: [],
          objectMotions: [],
          practicalSurfaces: surfaces,
        },
        seconds,
        (node: string) => {
          lookups.push(node);
          return node === "display" ? model : undefined;
        },
        (_node: string, _part: string, material: string) => materials[material],
      );
    return { idle, active, panel, frame, apply, lookups };
  }

  const switching = {
    node: "display",
    part: "panel",
    keys: [
      { time: 0, material: "idle" },
      { time: 0.5, material: "active" },
    ],
  };

  test("assigns each tracked part the material its key selects at the second", (): void => {
    const { idle, active, panel, frame, apply } = fixture();
    apply([switching], 0.25);
    assert.equal(panel.material, idle);
    apply([switching], 0.5);
    assert.equal(panel.material, active);
    assert.equal(frame.material, idle);
  });

  test("refuses a target without one distinct single-material mesh, assigning nothing", (): void => {
    const cases: readonly (readonly [string, string])[] = [
      ["missing", 'Practical surface "display" part "missing" has no distinct single-material mesh'],
      ["group", 'Practical surface "display" part "group" has no distinct single-material mesh'],
      ["multi", 'Practical surface "display" part "multi" has no distinct single-material mesh'],
      // The alias names the panel a second time.
      ["alias", 'Practical surface "display" part "alias" has no distinct single-material mesh'],
    ];
    for (const [part, message] of cases) {
      const { idle, panel, apply } = fixture();
      assert.throws(
        (): void => apply([switching, { node: "display", part, keys: [{ time: 0, material: "active" }] }], 0.5),
        { message },
        part,
      );
      assert.equal(panel.material, idle, part);
    }
  });

  test("refuses an unprepared material by name, assigning nothing", (): void => {
    const { idle, panel, apply } = fixture();
    assert.throws(
      (): void => apply([switching, { node: "display", part: "frame", keys: [{ time: 0, material: "lost" }] }], 0.5),
      { message: 'Practical surface "display" part "frame" has no prepared material "lost"' },
    );
    assert.equal(panel.material, idle);
  });

  test("samples only inside [0, duration) and skips a shot without tracks", (): void => {
    const { apply, lookups } = fixture();
    for (const seconds of [-0.25, 1])
      assert.throws((): void => apply([switching], seconds), RangeError, String(seconds));
    assert.deepEqual(lookups, []);
    apply(undefined, 1);
    apply([], 1);
    assert.deepEqual(lookups, []);
  });
});
