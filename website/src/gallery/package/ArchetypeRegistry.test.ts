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
    for (const [name, owner] of Object.entries(archetypes)) {
      if (!name.startsWith("AutoMovieArchetype") || typeof owner !== "object" || owner === null) continue;
      const part = Reflect.get(owner, "part");
      if (typeof part !== "function") continue;
      ++owners;
      if (ArchetypeRegistry.get(name.replace("AutoMovieArchetype", "create")) === undefined)
        unregistered.push(name);
    }
    assert.ok(owners > 0);
    assert.deepEqual(unregistered, [], "each producer has the ID of its name");
  });

  test("publishes AutoMovieArchetypeBook.REFERENCE on createBook", (): void => {
    const book = ArchetypeRegistry.get("createBook");
    assert.ok(book !== undefined);
    assert.equal(book.reference, archetypes.AutoMovieArchetypeBook.REFERENCE);
    const built = ArchetypeRegistry.construct(book, book.reference as Record<string, unknown>);
    assert.equal(built.success, true);
  });

  test("builds part-model declarations with forwarded seed and detail and prefers PART_REFERENCE", (): void => {
    const book = ArchetypeRegistry.get("createBook");
    assert.ok(book !== undefined);
    const bare = book.call({ id: "plain" });
    assert.equal(bare.type, "part-model");
    assert.equal(bare.id, "plain");
    assert.equal(bare.root.seed, undefined);
    assert.equal(bare.root.detail, undefined);

    const configured = book.call({ id: "detailed", detail: "high" }, 7);
    assert.equal(configured.type, "part-model");
    assert.equal(configured.id, "detailed");
    assert.equal(configured.root.seed, 7);
    assert.equal(configured.root.detail, "high");

    const basket = ArchetypeRegistry.get("createScenicBasket");
    assert.ok(basket !== undefined);
    assert.equal(basket.reference, archetypes.AutoMovieArchetypeScenicBasket.PART_REFERENCE);
  });

  test("registers no legacy create-only owners and ignores non-part namespaces", (): void => {
    const legacy = Object.entries(archetypes).filter(([name, owner]: [string, unknown]): boolean =>
      name.startsWith("AutoMovieArchetype") &&
      typeof owner === "object" &&
      owner !== null &&
      typeof Reflect.get(owner, "create") === "function" &&
      typeof Reflect.get(owner, "part") !== "function",
    );
    assert.deepEqual(legacy, []);
    for (const [name, owner] of Object.entries(archetypes)) {
      if (!name.startsWith("AutoMovieArchetype") || typeof owner !== "object" || owner === null) continue;
      if (typeof Reflect.get(owner, "part") === "function") continue;
      assert.equal(ArchetypeRegistry.get(name.replace("AutoMovieArchetype", "create")), undefined, name);
    }
  });
});
