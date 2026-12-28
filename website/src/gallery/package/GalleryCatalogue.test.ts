import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { GalleryAddress } from "../GalleryAddress";
import { ArchetypeRegistry } from "./ArchetypeRegistry";
import { GalleryCatalogue } from "./GalleryCatalogue";

// Resolving a saved ID must never start a compiler session.
vi.mock("@automovie/compiler", () => ({
  AutoMovieCompiler: class {
    constructor() {
      throw new Error("The catalogue tried to compile a model.");
    }
  },
}));

vi.mock("@automovie/archetypes", () => {
  const AutoMovieArchetypePanel = {
    create: () => ({ type: "model" }),
    part: () => ({}),
    REFERENCE: { width: 2 },
    PART_REFERENCE: { width: 3 },
  };
  const AutoMovieArchetypeFrame = {
    create: () => ({ type: "model" }),
    CHOICES: { style: ["plain"] },
    PRODUCERS: { plain: AutoMovieArchetypePanel.part },
  };
  const AutoMovieArchetypeWall = {
    create: () => ({ type: "model" }),
    CHOICES: { style: ["panel"] },
    PRODUCERS: { panel: AutoMovieArchetypePanel },
  };
  const fixtures = { AutoMovieArchetypePanel, AutoMovieArchetypeFrame, AutoMovieArchetypeWall };
  return { ...fixtures, AutoMovieArchetypeFamilies: { fixtures } };
});

test("stops reading groups after resolving the first displayed subject", () => {
  for (const size of [8, 16]) {
    const catalogue = GalleryCatalogue.catalogue();
    const first = catalogue.groups[0]!;
    let reads = 0;
    const groups = Array.from({ length: size }, () => ({
      name: first.name,
      get subjects() {
        ++reads;
        return first.subjects;
      },
    }));
    const request = GalleryAddress.decode("?subject=createWall&variant=panel", {
      ...catalogue, groups,
    });
    assert.equal(request.subject, "createPanel");
    assert.equal(reads, 1);
  }
});

test("preserves saved dispatcher IDs for a concrete owner reached by part or namespace", (): void => {
  const catalogue = GalleryCatalogue.catalogue();
  assert.deepEqual(catalogue.groups.flatMap((group) => group.subjects.map(({ id }) => id)), ["createPanel"]);
  assert.deepEqual(catalogue.aliases, [
    { id: "createFrame", variants: [{ id: "plain", subject: "createPanel", variant: "" }] },
    { id: "createWall", variants: [{ id: "panel", subject: "createPanel", variant: "" }] },
  ]);
  const root = ArchetypeRegistry.get("createPanel");
  assert.ok(root !== undefined);
  for (const id of ["createFrame.plain", "createWall.panel"]) {
    const alias = ArchetypeRegistry.get(id);
    assert.equal(alias?.id, id);
    assert.equal(alias?.call, root.call);
    assert.deepEqual(alias?.reference, { width: 2 });
  }
});
