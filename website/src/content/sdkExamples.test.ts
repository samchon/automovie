import { AutoMovieArchetypeDrinkware, AutoMovieArchetypePart, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

/** The declarations are those of `docs/sdk/compiler.mdx` and `docs/sdk/models.mdx`. */
const bench = AutoMovieArchetypePart.model(
  "bench",
  AutoMovieArchetypePart.use(
    AutoMovieArchetypeTable.part({ kind: "workbench", height: 0.92, depth: 0.635, mass: 52 }),
  ),
);
const mug = AutoMovieArchetypePart.model(
  "mug",
  AutoMovieArchetypePart.use(
    AutoMovieArchetypeDrinkware.part({
      kind: "mug",
      wall: 0.004,
      handleLoop: 0.052,
      handleOpening: 0.03,
      handleDiameter: 0.012,
      kg: 0.31,
    }),
  ),
);

test("the workbench of the compiler page has the size that the page states", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const extent = compiler.model.product(bench, { type: "restExtent" });
    assert.ok(extent.success);
    const { min, max } = extent.value;
    assert.ok(Math.abs(max.y - min.y - 0.92) < 1e-9, `${max.y - min.y} m high`);
    assert.ok(Math.abs(max.z - min.z - 0.635) < 1e-9, `${max.z - min.z} m deep`);
  } finally {
    compiler.close();
  }
});

test("the mug of the archetypes page has the sites that the page names", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const sites = compiler.model.product(mug, { type: "affordances" });
    assert.ok(sites.success);
    const ids = sites.value.map(({ id }) => id);
    for (const id of ["grip", "lip"]) assert.ok(ids.includes(id), id);
  } finally {
    compiler.close();
  }
});
