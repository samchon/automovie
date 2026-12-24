import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmView } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../index";
import { applyShadowParticipation } from "../environment-lighting/applyShadowParticipation";
import { fixShadowRole } from "../environment-lighting/fixShadowRole";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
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
    const messages = (): readonly string[] =>
      [...new Set([model.object, ...model.parts.values()])].flatMap((object) => readDrawFaults(object).map(({ message }) => message));
    return { idle, active, panel, frame, multi, list, pane, apply, lookups, messages };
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

  test("names a cue it cannot apply, applies the others and forgets it when they are put back", (): void => {
    const cases: readonly (readonly [{ part: string; slot?: number; material?: string }, string])[] = [
      [{ part: "missing" }, 'Practical surface "display" part "missing" keeps its material: it has no mesh.'],
      [{ part: "group" }, 'Practical surface "display" part "group" keeps its material: it has no mesh.'],
      [{ part: "multi" }, 'Practical surface "display" part "multi" keeps its material: it draws 3 materials and the cue names no slot.'],
      [{ part: "multi", slot: 3 }, 'Practical surface "display" part "multi" slot 3 keeps its material: it has no such slot.'],
      // The alias names the panel a second time.
      [{ part: "alias" }, 'Practical surface "display" part "alias" keeps its material: Practical surface "display" part "panel" changes the same material.'],
      [{ part: "frame", material: "lost" }, 'Practical surface "display" part "frame" keeps its material: the material "lost" was not prepared for it.'],
    ];
    for (const [cue, message] of cases) {
      const { idle, active, panel, frame, multi, list, apply, messages } = fixture();
      const restore: () => void = apply([switching, { node: "display", material: "active", ...cue }]);
      assert.equal(panel.material, active, cue.part);
      assert.equal(frame.material, idle, cue.part);
      assert.equal(multi.material, list, cue.part);
      assert.deepEqual(messages(), [message]);
      restore();
      assert.equal(panel.material, idle, cue.part);
      assert.deepEqual(messages(), []);
    }
  });

  test("does not touch unrelated parts when no surfaces are selected", (): void => {
    const { apply, lookups } = fixture();
    apply([]);
    assert.deepEqual(lookups, []);
  });
});
