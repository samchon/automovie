import { AutoMovieArchetypeTable as Table } from "@automovie/archetypes";
import assert from "node:assert/strict";

/** Count actual input reads for the same two demands with and without one shared capture. */
export function verifyTableDemand(): void {
  let reads: number = 0;
  const params: Table.IParams = {
    kind: "dining",
    get height(): number {
      ++reads;
      return 0.74;
    },
  };
  const model: ReturnType<typeof Table.create> =
    Table.prepare().edit(params, 42).read({ type: "model" });
  const site: ReturnType<Table.IOutputs["model"]["siteResult"]> =
    Table.prepare().edit(params, 42).read({ type: "site", id: "front" });
  assert.ok(model.success && site.success);
  const separate: number = reads;
  assert.equal(separate, 2);
  const view: Table.IView = Table.prepare().edit(params, 42);
  assert.deepEqual(view.read({ type: "model" }), model);
  assert.deepEqual(view.read({ type: "site", id: "front" }), site);
  const shared: number = reads - separate;
  assert.equal(shared, 1);
  console.log(JSON.stringify({ field: "table.height", separate, shared }));
}
