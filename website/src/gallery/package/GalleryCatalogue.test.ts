import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { GalleryAddress } from "../GalleryAddress";
import { ArchetypeRegistry } from "./ArchetypeRegistry";
import { GalleryCatalogue } from "./GalleryCatalogue";

test("saved links admit only finite decimal values without losing the subject or other axes", () => {
  const catalogue = GalleryCatalogue.catalogue();
  const route = "subject=createWall&variant=unknown&affordances=0";
  const valid = GalleryAddress.decode(route + "&seed=-3&seed=2&move.a=1&move.a=.25&move.b=-2e-3", catalogue);
  assert.deepEqual(valid, {
    subject: "createPanel", variant: "", seed: -3, affordances: false, state: { a: 0.25, b: -0.002 },
  });
  assert.deepEqual(GalleryAddress.decode(GalleryAddress.encode(valid), catalogue), valid);
  for (const invalid of ["abc", "1e999", "-1E999", "0x10", " ", "3.4.5", "Infinity"]) {
    const query = new URLSearchParams(route);
    query.append("seed", invalid);
    query.append("seed", "3");
    query.append("move.a", "2");
    query.append("move.b", invalid);
    query.append("move.a", invalid);
    assert.deepEqual(GalleryAddress.decode(query.toString(), catalogue), {
      subject: "createPanel", variant: "", seed: null, affordances: false, state: { a: 2 },
    }, invalid);
  }
  assert.deepEqual(GalleryAddress.decode("?subject=missing&seed=4", catalogue), GalleryAddress.initial(catalogue));
});

// Resolving a saved ID must never start a compiler session.
vi.mock("@automovie/compiler", () => ({
  AutoMovieCompiler: class {
    constructor() {
      throw new Error("The catalogue tried to compile a model.");
    }
  },
}));

vi.mock("@automovie/archetypes", () => {
  const AutoMovieArchetypePart = {
    model: (id: string, root: unknown) => ({ type: "part-model", id, root }),
    use: (part: unknown, options: Record<string, unknown> = {}) => ({ part, ...options }),
  };
  const AutoMovieArchetypePanel = {
    part: () => ({ type: "assembly" }),
    REFERENCE: { width: 2 },
    PART_REFERENCE: { width: 3 },
  };
  const AutoMovieArchetypeFrame = {
    part: () => ({ type: "assembly" }),
    CHOICES: { style: ["plain"] },
    PRODUCERS: { plain: AutoMovieArchetypePanel.part },
  };
  const AutoMovieArchetypeWall = {
    part: () => ({ type: "assembly" }),
    CHOICES: { style: ["panel"] },
    PRODUCERS: { panel: AutoMovieArchetypePanel },
  };
  return {
    AutoMovieArchetypePart,
    AutoMovieArchetypePanel,
    AutoMovieArchetypeFrame,
    AutoMovieArchetypeWall,
  };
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
    assert.deepEqual(alias?.reference, { width: 3 });
  }
});
