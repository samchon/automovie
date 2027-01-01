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
      assert.equal(subject.variantKey, factory.variant.key, subject.id);
      for (const variant of subject.variants) {
        assert.deepEqual(Object.keys(variant).sort(), ["id", "label"], `${subject.id}.${variant.id}`);
        assert.equal(variant.label, variant.id, `${subject.id}.${variant.id}`);
      }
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

test("historical dispatcher order and saved addresses decode through the real catalogue", (): void => {
  const historicalKinds = ["horse", "pony", "donkey", "mule", "dog", "cat", "ox", "camel", "deer"];
  const catalogue = GalleryCatalogue.catalogue();
  const dispatcher = GalleryAddress.findSubject(catalogue, "createQuadruped");
  const alias = catalogue.aliases?.find(({ id }) => id === "createQuadruped");
  assert.ok(dispatcher !== undefined || alias !== undefined, "historical dispatcher is displayed or aliased");
  if (dispatcher !== undefined)
    assert.deepEqual(dispatcher.variants.map(({ id }) => id), historicalKinds);
  for (const kind of historicalKinds) {
    const targetId = `create${kind[0]!.toUpperCase()}${kind.slice(1)}`;
    assert.ok(GalleryAddress.findSubject(catalogue, targetId), `${targetId} is displayed`);
    const saved = `?subject=createQuadruped&variant=${kind}`;
    const canonical = GalleryAddress.canonical(catalogue, "createQuadruped", kind);
    const decoded = GalleryAddress.decode(saved, catalogue);
    if (alias === undefined) {
      assert.ok(dispatcher !== undefined);
      assert.deepEqual(canonical, { subject: "createQuadruped", variant: kind }, `${kind}: canonical unchanged`);
      assert.deepEqual(decoded, {
        subject: "createQuadruped", variant: kind, seed: null, state: {}, affordances: true,
      });
    } else {
      const targetSubject = GalleryAddress.findSubject(catalogue, targetId)!;
      const expectedVariant = targetSubject.variants.length === 0 ? "" : kind;
      assert.ok(targetSubject.variants.length === 0 ||
        targetSubject.variants.some(({ id }) => id === expectedVariant),
      `${kind}: alias target offers the compatible choice`);
      assert.deepEqual(canonical, { subject: targetId, variant: expectedVariant }, `${kind}: canonical alias`);
      assert.deepEqual(decoded, {
        subject: targetId, variant: expectedVariant, seed: null, state: {}, affordances: true,
      });
    }
    assert.deepEqual(GalleryAddress.decode(GalleryAddress.encode(decoded), catalogue), decoded, kind);
  }
  const dog = GalleryAddress.findSubject(catalogue, "createDog");
  assert.ok(dog !== undefined);
  if (alias !== undefined) {
    const dogAlias = alias.variants.find(({ id }) => id === "dog");
    assert.ok(dogAlias !== undefined);
    assert.ok(dog.variants.some(({ id }) => id === dogAlias.variant), "dog alias targets a displayed cohort");
  } else {
    assert.ok(!dog.variants.some(({ id }) => id === "dog"), "dog target choices explain alias refusal");
  }
  const canonicalMissing = GalleryAddress.canonical(catalogue, "createQuadruped", "missing");
  if (alias === undefined)
    assert.deepEqual(canonicalMissing, { subject: "createQuadruped", variant: "missing" });
  else
    assert.deepEqual(canonicalMissing, { subject: "createHorse", variant: "" });
  const decodedMissing = GalleryAddress.decode("?subject=createQuadruped&variant=missing", catalogue);
  if (alias === undefined)
    assert.deepEqual(decodedMissing, {
      subject: "createQuadruped", variant: "horse", seed: null, state: {}, affordances: true,
    });
  else
    assert.deepEqual(decodedMissing, {
      subject: "createHorse", variant: "", seed: null, state: {}, affordances: true,
    });
});

test("builds saved dispatcher variants against their independently selected targets", (): void => {
  const catalogue = GalleryCatalogue.catalogue();
  const compiler = new AutoMovieCompiler();
  try {
    const paramsFor = (producer: GalleryCatalogue.IProducer, variant: string): Record<string, unknown> => {
      const reference = producer.reference;
      const own = reference !== undefined && typeof reference === "object" &&
          Object.hasOwn(reference, variant)
        ? (reference as Record<string, unknown>)[variant]
        : undefined;
      const base = typeof reference === "function" ? reference() : (own ?? reference ?? {});
      return {
        ...(typeof base === "object" && base !== null ? base : {}),
        ...(producer.variant.key === "" || variant === "" ? {} : { [producer.variant.key]: variant }),
      };
    };
    const dispatcher = GalleryCatalogue.producer("createQuadruped");
    for (const kind of ["horse", "dog"] as const) {
      const targetId = `create${kind[0]!.toUpperCase()}${kind.slice(1)}`;
      const target = GalleryCatalogue.producer(targetId)!;
      const saved = GalleryAddress.canonical(catalogue, "createQuadruped", kind);
      const savedProducer = saved.subject === "createQuadruped"
        ? dispatcher!
        : GalleryCatalogue.producer(saved.subject)!;
      assert.ok(savedProducer !== undefined);
      const savedModel = ArchetypeRegistry.construct(
        savedProducer,
        paramsFor(savedProducer, saved.variant === "" && saved.subject === "createQuadruped" ? kind : saved.variant),
        7,
        compiler,
      );
      if (!savedModel.success) assert.fail(JSON.stringify(savedModel.errors));
      const fixedTargetVariant: Readonly<Record<string, string>> = { createDog: "sled" };
      const targetVariant = fixedTargetVariant[targetId] ?? "";
      if (targetId === "createDog") assert.ok(target.variant.values.includes(targetVariant));
      const targetModel = ArchetypeRegistry.construct(
        target,
        paramsFor(target, targetVariant),
        7,
        compiler,
      );
      if (!targetModel.success) assert.fail(JSON.stringify(targetModel.errors));
      assert.ok(savedModel.value !== null && targetModel.value !== null);
      assert.deepEqual(savedModel.value.dimensions, targetModel.value.dimensions, kind);
      assert.deepEqual(
        savedModel.value.affordances.map(({ id, kind: affordanceKind }) => [id, affordanceKind]),
        targetModel.value.affordances.map(({ id, kind: affordanceKind }) => [id, affordanceKind]),
        kind,
      );
    }
  } finally {
    compiler.close();
  }
});

test("alias-only historical mappings and displayed-id collisions resolve independently", (): void => {
  const historicalKinds = ["horse", "pony", "donkey", "mule", "dog", "cat", "ox", "camel", "deer"];
  const subjects = historicalKinds.map((kind) => ({
    id: `create${kind[0]!.toUpperCase()}${kind.slice(1)}`,
    label: kind,
    group: "animals",
    variantKey: "",
    variants: [],
  }));
  const dogWithChoices = {
    id: "createDog", label: "dog", group: "animals", variantKey: "cohort",
    variants: [
      { id: "pet", label: "pet" }, { id: "show", label: "show" }, { id: "sled", label: "sled" },
    ],
  };
  const aliasOnly: IGalleryCatalogue = {
    groups: [{ name: "animals", subjects: subjects.map((subject) =>
      subject.id === "createDog" ? dogWithChoices : subject) }],
    aliases: [{
      id: "createQuadruped",
      variants: historicalKinds.map((kind) => ({
        id: kind,
        subject: `create${kind[0]!.toUpperCase()}${kind.slice(1)}`,
        variant: kind === "dog" ? "sled" : "",
      })),
    }],
  };
  const decodedDog = GalleryAddress.decode("?subject=createQuadruped&variant=dog&seed=7", aliasOnly);
  assert.deepEqual(decodedDog, {
    subject: "createDog", variant: "sled", seed: 7, state: {}, affordances: true,
  });
  assert.deepEqual(GalleryAddress.decode(GalleryAddress.encode(decodedDog), aliasOnly), decodedDog);
  assert.deepEqual(GalleryAddress.canonical(aliasOnly, "createQuadruped", "missing"), {
    subject: "createHorse", variant: "",
  });
  assert.deepEqual(GalleryAddress.decode("?subject=createQuadruped&variant=missing", aliasOnly), {
    subject: "createHorse", variant: "", seed: null, state: {}, affordances: true,
  });
  // Collision: a displayed subject shares the alias id; alias lookup resolves the saved request.
  const colliding: IGalleryCatalogue = {
    groups: [{
      name: "animals",
      subjects: [
        { id: "createQuadruped", label: "Quadruped", group: "animals", variantKey: "kind", variants: [] },
        ...aliasOnly.groups[0]!.subjects,
      ],
    }],
    aliases: aliasOnly.aliases,
  };
  assert.deepEqual(GalleryAddress.canonical(colliding, "createQuadruped", "dog"), {
    subject: "createDog", variant: "sled",
  });
  assert.deepEqual(GalleryAddress.decode("?subject=createQuadruped&variant=dog", colliding), {
    subject: "createDog", variant: "sled", seed: null, state: {}, affordances: true,
  });
  const duplicateVariants: IGalleryCatalogue = {
    ...aliasOnly,
    aliases: [{
      id: "createQuadruped",
      variants: [
        { id: "dog", subject: "createHorse", variant: "" },
        { id: "dog", subject: "createDog", variant: "sled" },
      ],
    }],
  };
  assert.deepEqual(GalleryAddress.canonical(duplicateVariants, "createQuadruped", "dog"), {
    subject: "createHorse", variant: "",
  });
  assert.deepEqual(GalleryAddress.canonical(aliasOnly, "createUnknown", "x"), {
    subject: "createUnknown", variant: "x",
  });
  const invalidChildVariant: IGalleryCatalogue = {
    ...aliasOnly,
    aliases: [{
      id: "createQuadruped",
      variants: [{ id: "dog", subject: "createDog", variant: "missing" }],
    }],
  };
  assert.deepEqual(GalleryAddress.decode("?subject=createQuadruped&variant=dog", invalidChildVariant), {
    subject: "createDog", variant: "pet", seed: null, state: {}, affordances: true,
  });
});

test("production catalogue replaces a compatible dispatcher and retains it when one cohort becomes incompatible", (): void => {
  const child = (variants: readonly string[]): GalleryCatalogue.IProducer => ({
    id: "createDog",
    call: (() => ({})) as unknown as GalleryCatalogue.IProducer["call"],
    variant: { key: "kind", values: variants },
    producers: {},
  });
  const dispatcher = (selected: GalleryCatalogue.IProducer): GalleryCatalogue.IProducer => ({
    id: "createQuadruped",
    call: (() => ({})) as unknown as GalleryCatalogue.IProducer["call"],
    variant: { key: "kind", values: ["dog"] },
    producers: { dog: selected },
  });
  const compatibleChild = child(["dog", "sled"]);
  const compatible = GalleryCatalogue.catalogue([{
    id: "animals",
    factories: [compatibleChild, dispatcher(compatibleChild)],
  }]);
  assert.deepEqual(compatible.aliases, [{
    id: "createQuadruped",
    variants: [{ id: "dog", subject: "createDog", variant: "dog" }],
  }]);
  assert.ok(compatible.groups[0]!.subjects.some(({ id }) => id === "createDog"));
  assert.ok(!compatible.groups[0]!.subjects.some(({ id }) => id === "createQuadruped"));

  const incompatibleChild = child(["sled", "wolf"]);
  const incompatible = GalleryCatalogue.catalogue([{
    id: "animals",
    factories: [incompatibleChild, dispatcher(incompatibleChild)],
  }]);
  assert.deepEqual(incompatible.aliases, []);
  assert.ok(incompatible.groups[0]!.subjects.some(({ id }) => id === "createQuadruped"),
    "dispatcher is retained after cohort refusal");
});
