import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GalleryAddress } from "../GalleryAddress";
import type { IGalleryCatalogue } from "../structures/IGalleryCatalogue";
import { ArchetypeRegistry } from "./ArchetypeRegistry";
import { GalleryCatalogue } from "./GalleryCatalogue";

const SUBJECT = "createPanel";
const ALIASES: NonNullable<IGalleryCatalogue["aliases"]> = [
  { id: "createFrame", variants: [{ id: "plain", subject: SUBJECT, variant: "" }] },
  { id: "createWall", variants: [{ id: "panel", subject: SUBJECT, variant: "" }] },
];
const CATALOGUE: IGalleryCatalogue = {
  groups: [{ name: "architecture", subjects: [{
    id: SUBJECT, label: "Panel", group: "architecture", variantKey: "", variants: [],
  }] }],
  aliases: ALIASES,
};

test("saved links admit only finite decimal values without losing the subject or other axes", () => {
  const route = "subject=createWall&variant=unknown&affordances=0";
  const valid = GalleryAddress.decode(route + "&seed=-3&seed=2&move.a=1&move.a=.25&move.b=-2e-3", CATALOGUE);
  assert.deepEqual(valid, {
    subject: SUBJECT, variant: "", seed: -3, affordances: false, state: { a: 0.25, b: -0.002 },
  });
  assert.deepEqual(GalleryAddress.decode(GalleryAddress.encode(valid), CATALOGUE), valid);
  for (const invalid of ["abc", "1e999", "-1E999", "0x10", " ", "3.4.5", "Infinity"]) {
    const query = new URLSearchParams(route);
    query.append("seed", invalid);
    query.append("seed", "3");
    query.append("move.a", "2");
    query.append("move.b", invalid);
    query.append("move.a", invalid);
    assert.deepEqual(GalleryAddress.decode(query.toString(), CATALOGUE), {
      subject: SUBJECT, variant: "", seed: null, affordances: false, state: { a: 2 },
    }, invalid);
  }
  assert.deepEqual(GalleryAddress.decode("?subject=missing&seed=4", CATALOGUE), GalleryAddress.initial(CATALOGUE));
});

test("resolves saved dispatcher aliases to their displayed subject", () => {
  assert.deepEqual(GalleryAddress.decode("?subject=createWall&variant=panel", CATALOGUE), {
    subject: SUBJECT, variant: "", seed: null, state: {}, affordances: true,
  });
  assert.deepEqual(GalleryAddress.decode("?subject=createFrame&variant=missing", CATALOGUE), {
    subject: SUBJECT, variant: "", seed: null, state: {}, affordances: true,
  });
});

test("stops reading groups after resolving the first displayed subject", () => {
  const catalogue = GalleryCatalogue.catalogue();
  const group = catalogue.groups.find((entry) => entry.subjects.length > 0);
  assert.ok(group);
  const first = group.subjects[0]!;
  for (const size of [8, 16]) {
    let reads = 0;
    const groups = Array.from({ length: size }, (_, index) => ({
      name: group.name,
      get subjects() {
        ++reads;
        return index === 0 ? group.subjects : [];
      },
    }));
    const request = GalleryAddress.decode(`?subject=${encodeURIComponent(first.id)}`, {
      ...catalogue, groups,
    });
    assert.equal(request.subject, first.id);
    assert.equal(reads, 1);
  }
});

test("publishes every installed producer once with its variants and resolves each id", (): void => {
  const catalogue = GalleryCatalogue.catalogue();
  const seen = new Set<string>();
  assert.ok(catalogue.groups.length > 0);
  for (const group of catalogue.groups) {
    assert.ok(group.subjects.length > 0, group.name);
    for (const subject of group.subjects) {
      assert.ok(!seen.has(subject.id), subject.id);
      seen.add(subject.id);
      assert.equal(subject.group, group.name);
      assert.ok(subject.label.length > 0, subject.id);
      assert.equal(new Set(subject.variants.map(({ id }) => id)).size, subject.variants.length, subject.id);
      const factory = ArchetypeRegistry.get(subject.id);
      assert.ok(factory, subject.id);
      assert.equal(factory.id, subject.id);
      assert.deepEqual(factory.variant.values, subject.variants.map(({ id }) => id));
    }
  }
  for (const alias of catalogue.aliases ?? [])
    for (const variant of alias.variants) {
      assert.ok(seen.has(variant.subject), `${alias.id}.${variant.id}`);
      assert.equal(GalleryAddress.decode(`?subject=${alias.id}&variant=${variant.id}`, catalogue).subject,
        variant.subject);
    }
});

test("resolving saved links starts no compiler work", () => {
  const events: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      events.push(`${event.type} ${event.name}`);
    },
  });
  try {
    const catalogue = GalleryCatalogue.catalogue();
    const initial = GalleryAddress.initial(catalogue);
    const request = GalleryAddress.decode(GalleryAddress.encode(initial), catalogue);
    assert.equal(request.subject, initial.subject);
    assert.deepEqual(events, []);
  } finally {
    compiler.close();
  }
});

test("publishes only serializable public catalogue fields", (): void => {
  const catalogue = GalleryCatalogue.catalogue();
  assert.deepEqual(JSON.parse(JSON.stringify(catalogue)), catalogue);
  assert.deepEqual(Object.keys(catalogue).sort(), ["aliases", "groups"]);
  for (const group of catalogue.groups) {
    assert.deepEqual(Object.keys(group).sort(), ["name", "subjects"]);
    for (const subject of group.subjects)
      assert.deepEqual(Object.keys(subject).sort(), ["group", "id", "label", "variantKey", "variants"]);
  }
  for (const alias of catalogue.aliases ?? []) {
    assert.deepEqual(Object.keys(alias).sort(), ["id", "variants"]);
    for (const variant of alias.variants)
      assert.deepEqual(Object.keys(variant).sort(), ["id", "subject", "variant"]);
  }
});

test("resolves a saved historical dispatcher address through its independently recorded replacement", (): void => {
  const historical: IGalleryCatalogue = {
    groups: [{ name: "animals", subjects: [
      { id: "createDog", label: "Dog", group: "animals", variantKey: "", variants: [] },
      { id: "createCat", label: "Cat", group: "animals", variantKey: "", variants: [] },
    ] }],
    aliases: [{
      id: "createQuadruped",
      variants: [
        { id: "dog", subject: "createDog", variant: "" },
        { id: "cat", subject: "createCat", variant: "" },
      ],
    }],
  };
  const decoded = GalleryAddress.decode("?subject=createQuadruped&variant=dog&seed=7", historical);
  assert.deepEqual(decoded, {
    subject: "createDog", variant: "", seed: 7, state: {}, affordances: true,
  });
  assert.deepEqual(
    GalleryAddress.decode(GalleryAddress.encode(decoded), historical),
    decoded,
  );
  // A missing saved variant keeps the dispatcher's former first choice.
  assert.equal(
    GalleryAddress.decode("?subject=createQuadruped&variant=missing", historical).subject,
    "createDog",
  );
  // An unknown alias is not changed.
  assert.deepEqual(
    GalleryAddress.canonical(historical, "createUnknown", "x"),
    { subject: "createUnknown", variant: "x" },
  );
});
