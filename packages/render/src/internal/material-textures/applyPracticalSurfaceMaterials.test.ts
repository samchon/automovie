import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmView } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../index";
import { applyShadowParticipation } from "../environment-lighting/applyShadowParticipation";
import { fixShadowRole } from "../environment-lighting/fixShadowRole";
import { applyPracticalSurfaceMaterials } from "./applyPracticalSurfaceMaterials";

describe("applyPracticalSurfaceMaterials", (): void => {
  /** A display prop whose panel, frame and an alias of the panel are parts. */
  function fixture() {
    const idle: THREE.Material = new THREE.MeshBasicMaterial();
    const active: THREE.Material = new THREE.MeshBasicMaterial();
    const panel: THREE.Mesh = new THREE.Mesh(undefined, idle);
    const frame: THREE.Mesh = new THREE.Mesh(undefined, idle);
    const list: THREE.Material[] = [idle, idle, idle];
    const multi: THREE.Mesh = new THREE.Mesh(undefined, list);
    const pane: THREE.Mesh = new THREE.Mesh(undefined, idle);
    const window: THREE.Group = new THREE.Group();
    window.add(new THREE.Group().add(pane));
    const model: IAutoMovieRenderModelObject = {
      object: new THREE.Group(),
      bones: new Map(),
      parts: new Map<string, THREE.Object3D>([
        ["panel", panel],
        ["frame", frame],
        ["alias", panel],
        ["multi", multi],
        ["group", new THREE.Group()],
        ["window", window],
      ]),
    };
    const materials: Record<string, THREE.Material> = { idle, active };
    const lookups: string[] = [];
    const apply = (surfaces: IAutoMovieFilmView["practicalSurfaces"]): (() => void) =>
      applyPracticalSurfaceMaterials(
        { practicalSurfaces: surfaces },
        (node: string) => {
          lookups.push(node);
          return node === "display" ? model : undefined;
        },
        (_node: string, _part: string, material: string) => materials[material],
      );
    return { idle, active, panel, frame, multi, list, pane, apply, lookups };
  }

  const switching = {
    node: "display",
    part: "panel",
    material: "active",
  };

  test("assigns each tracked part the material its key selects at the second", (): void => {
    const { idle, active, panel, frame, apply } = fixture();
    apply([{ ...switching, material: "idle" }]);
    assert.equal(panel.material, idle);
    apply([switching]);
    assert.equal(panel.material, active);
    assert.equal(frame.material, idle);
  });

  test("keeps a surface casting across blend and mask cues in either playback order", (): void => {
    const { idle, active, panel, apply } = fixture();
    idle.transparent = true;
    active.alphaTest = 0.5;
    applyShadowParticipation(panel);
    assert.equal(panel.castShadow, true);
    const mask = panel.onBeforeShadow;
    assert.notEqual(mask, THREE.Object3D.prototype.onBeforeShadow);
    for (const time of [0.75, 0, 0.5, 0.25]) {
      apply([{ ...switching, material: time >= 0.5 ? "active" : "idle" }]);
      assert.equal(panel.castShadow, true);
      assert.equal(panel.receiveShadow, true);
      assert.equal(panel.onBeforeShadow, mask);
    }
    fixShadowRole(panel, { cast: false, receive: false });
    applyShadowParticipation(panel);
    apply([switching]);
    assert.equal(panel.castShadow, false);
    assert.equal(panel.receiveShadow, false);
  });

  test("changes one slot of a copied list and puts the staged list back", (): void => {
    const { idle, active, multi, list, apply } = fixture();
    const glass = { node: "display", part: "multi", material: "active" };
    apply([{ ...glass, slot: 1 }]);
    assert.deepEqual(list, [idle, idle, idle]);
    assert.deepEqual(multi.material, [idle, active, idle]);
    const drawn: THREE.Material | THREE.Material[] = multi.material;
    apply([{ ...glass, slot: 1 }]);
    assert.equal(multi.material, drawn);
    // A slot no cue names any more is as staged, and two slots go together.
    const restore: () => void = apply([{ ...glass, slot: 0 }, { ...glass, slot: 2 }]);
    assert.deepEqual(multi.material, [active, idle, active]);
    restore();
    assert.equal(multi.material, list);
  });

  test("changes every mesh below a part that is a group", (): void => {
    const { idle, active, pane, apply } = fixture();
    const restore: () => void = apply([{ node: "display", part: "window", material: "active" }]);
    assert.equal(pane.material, active);
    restore();
    assert.equal(pane.material, idle);
  });

  test("refuses a target it cannot tell, assigning nothing", (): void => {
    const cases: readonly (readonly [string, string])[] = [
      ["missing", 'Practical surface "display" part "missing" has no mesh'],
      ["group", 'Practical surface "display" part "group" has no mesh'],
      ["multi", 'Practical surface "display" part "multi" draws 3 materials; name the slot the cue changes'],
      // The alias names the panel a second time.
      ["alias", 'Practical surface "display" part "alias" changes the same material as Practical surface "display" part "panel"'],
    ];
    for (const [part, message] of cases) {
      const { idle, panel, apply } = fixture();
      assert.throws(
        (): unknown => apply([switching, { node: "display", part, material: "active" }]),
        { message },
        part,
      );
      assert.equal(panel.material, idle, part);
    }
  });

  test("refuses a slot the part does not have", (): void => {
    const { apply } = fixture();
    assert.throws(
      (): unknown => apply([{ node: "display", part: "multi", slot: 3, material: "active" }]),
      { message: 'Practical surface "display" part "multi" slot 3 does not exist' },
    );
  });

  test("refuses an unprepared material by name, assigning nothing", (): void => {
    const { idle, panel, apply } = fixture();
    assert.throws(
      (): unknown => apply([switching, { node: "display", part: "frame", material: "lost" }]),
      { message: 'Practical surface "display" part "frame" has no prepared material "lost"' },
    );
    assert.equal(panel.material, idle);
  });

  test("does not touch unrelated parts when no surfaces are selected", (): void => {
    const { apply, lookups } = fixture();
    apply([]);
    assert.deepEqual(lookups, []);
  });
});
