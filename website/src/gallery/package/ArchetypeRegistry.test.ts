import * as archetypes from "@automovie/archetypes";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ArchetypeRegistry } from "./ArchetypeRegistry";

describe("ArchetypeRegistry", (): void => {
  test("gives every root ID once", (): void => {
    const ids: string[] = ArchetypeRegistry.rootIds();
    assert.ok(ids.length > 0);
    assert.equal(new Set(ids).size, ids.length);
  });

  test("resolves nothing for a name no producer has and hands out records a caller may change", (): void => {
    const [id] = ArchetypeRegistry.rootIds();
    assert.ok(id !== undefined);
    for (const name of ["", "constructor", "toString", `${id}.constructor`, `${id}.toString`])
      assert.equal(ArchetypeRegistry.get(name), undefined, name);
    ArchetypeRegistry.get(id)!.id = "changed";
    assert.equal(ArchetypeRegistry.get(id)?.id, id);
  });

  test("offers the names of the first parameter that a producer chooses by name", (): void => {
    for (const [id, { CHOICES }] of [
      ["createBarrel", archetypes.AutoMovieArchetypeBarrel],
      ["createHat", archetypes.AutoMovieArchetypeHat],
      ["createCue", archetypes.AutoMovieArchetypeCue],
    ] as const) {
      const [key, values] = Object.entries(CHOICES)[0]!;
      assert.deepEqual(ArchetypeRegistry.get(id)?.variant, { key, values: [...values] }, id);
    }
    assert.deepEqual(ArchetypeRegistry.get("createBook")?.variant, { key: "", values: [] });
  });

  test("refuses a form no dispatcher publishes with the forms it has", (): void => {
    for (const factory of ArchetypeRegistry.families().flatMap(({ factories }) => factories)) {
      const { key, values } = factory.variant;
      if (key === "") continue;
      const refused = ArchetypeRegistry.construct(factory, { [key]: "" });
      assert.ok(!refused.success, factory.id);
      const [error] = refused.errors;
      assert.ok(error !== undefined && ArchetypeRegistry.isArchetypeError(error), factory.id);
      assert.equal(error.path, key, factory.id);
      assert.deepEqual(error.feasible, { kind: "alternatives", values }, factory.id);
    }
  });

  test("offers only families with models", (): void => {
    const families: readonly ArchetypeRegistry.IFamily[] = ArchetypeRegistry.families();
    for (const family of families)
      assert.ok(family.factories.length > 0, `${family.id} has no models`);
    assert.deepEqual(
      families.flatMap((family: ArchetypeRegistry.IFamily): string[] =>
        family.factories.map((factory: ArchetypeRegistry.IFactory): string => factory.id),
      ),
      ArchetypeRegistry.rootIds(),
    );
  });

  test("registers every model owner of the package under its public name", (): void => {
    let owners = 0;
    const unregistered: string[] = [];
    for (const family of Object.values(archetypes.AutoMovieArchetypeFamilies)) {
      for (const [name, owner] of Object.entries(family)) {
        if (typeof owner !== "object" || owner === null) continue;
        const create = Reflect.get(owner, "create");
        if (typeof create !== "function") continue;
        ++owners;
        if (ArchetypeRegistry.get(name.replace("AutoMovieArchetype", "create"))?.call !== create)
          unregistered.push(name);
      }
    }
    assert.ok(owners > 0);
    assert.deepEqual(unregistered, [], "each producer has the ID of its name");
  });

  test("publishes AutoMovieArchetypeBook.REFERENCE on createBook without weakening required inputs", (): void => {
    const book = ArchetypeRegistry.get("createBook");
    assert.ok(book !== undefined);
    assert.equal(book.reference, archetypes.AutoMovieArchetypeBook.REFERENCE);
    const missing = ArchetypeRegistry.construct(book, {});
    assert.equal(missing.success, false, "construct without reference must still refuse missing required dimensions");
    const built = ArchetypeRegistry.construct(book, book.reference as Record<string, unknown>);
    assert.equal(built.success, true);
  });

  test("registers every part-only or create-backed model owner under its public name", (): void => {
    const unregistered: string[] = Object.values(archetypes.AutoMovieArchetypeFamilies)
      .flatMap((family: object): [string, unknown][] => Object.entries(family))
      .filter(([name, owner]: [string, unknown]): boolean => {
        if (typeof owner !== "object" || owner === null) return false;
        const hasProducer: boolean =
          typeof Reflect.get(owner, "create") === "function" ||
          typeof Reflect.get(owner, "part") === "function";
        return hasProducer && ArchetypeRegistry.get(name.replace("AutoMovieArchetype", "create")) === undefined;
      })
      .map(([name]: [string, unknown]): string => name);
    assert.deepEqual(unregistered, []);
  });
});
