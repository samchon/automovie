import assert from "node:assert/strict";

/**
 * The one name under which each draw of a declaration occurs, by its mean.
 *
 * It fails where a draw stands outside of any name, since every such place draws again, where it has
 * two names, where it occurs only once, and where two draws share a name.
 *
 * @param declaration Its draws have different means.
 */
export function sharedDraws(declaration: unknown): ReadonlyMap<number, string> {
  const found = new Map<number, (string | null)[]>();
  collect(declaration, null, found);
  const names = new Map<number, string>();
  for (const [mean, uses] of found) {
    const name = uses[0];
    assert.ok(typeof name === "string" && uses.every((one) => one === name), `the draw about ${mean} has the names ${JSON.stringify(uses)}`);
    assert.ok(uses.length > 1, `the draw about ${mean} is used at one place`);
    names.set(mean, name);
  }
  assert.equal(new Set(names.values()).size, names.size, "no two draws share a name");
  return names;
}

function collect(value: unknown, name: string | null, found: Map<number, (string | null)[]>): void {
  if (typeof value !== "object" || value === null) return;
  if ("type" in value && value.type === "drawn") {
    assert.ok("mean" in value && typeof value.mean === "number");
    found.set(value.mean, [...found.get(value.mean) ?? [], name]);
    return;
  }
  const inner = "type" in value && value.type === "shared" && "id" in value ? String(value.id) : name;
  for (const nested of Object.values(value)) collect(nested, inner, found);
}
