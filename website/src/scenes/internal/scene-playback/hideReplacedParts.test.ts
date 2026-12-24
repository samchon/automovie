import type { ITake } from "@automovie/gallery";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { hideReplacedParts } from "./hideReplacedParts";

/** A surface that is drawn in place of these parts. */
function surface(...replaces: ITake.ITextile["replaces"]): ITake.ITextile {
  return { subject: "sail", replaces, topology: { indices: [], uvs: null }, status: "solved", frames: [] };
}

test("a surface hides the parts it names of each prop, with their meshes, and no other", () => {
  const take: Pick<ITake, "textiles"> = {
    textiles: [surface({ subject: "sail", part: "sheet" }, { subject: "mast", part: "furled" })],
  };
  for (const [subject, hidden] of [["sail", ["sheet"]], ["mast", ["furled"]], ["hull", []]] as const) {
    const parts: Map<string, THREE.Object3D> = new Map(
      ["sheet", "furled", "spar"].map((id: string): [string, THREE.Object3D] => [id, new THREE.Group().add(new THREE.Mesh())]),
    );
    hideReplacedParts(take, subject, parts);
    for (const [id, part] of parts) {
      const shown: boolean = !(hidden as readonly string[]).includes(id);
      assert.equal(part.visible, shown, `${subject} ${id}`);
      assert.equal(part.children[0]!.visible, shown, `${subject} ${id}'s mesh`);
    }
  }
});
