import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";

import { GalleryAddress } from "../../gallery/GalleryAddress";
import { ArchetypeRegistry } from "../../gallery/package/ArchetypeRegistry";
import { GalleryArchetype } from "../../gallery/package/GalleryArchetype";
import { GalleryCatalogue } from "../../gallery/package/GalleryCatalogue";
import type { IGalleryCatalogue } from "../../gallery/structures/IGalleryCatalogue";
import type { IGalleryRequest } from "../../gallery/structures/IGalleryRequest";
import type { IGalleryView } from "../../gallery/structures/IGalleryView";

/** The seed every sample is drawn with, which its address must keep. */
const SEED: number = 7;

/** The rotation two builds of one part may differ by when only one of them passes through a joint. */
const JOINT_ROUNDING: number = 1e-12;

/**
 * Check every archetype by the same statements.
 *
 * - Every producer is shown, or leads to the producers that replace it.
 * - Every form is built, and its address reads back to the same request.
 * - Every axis of a joint moves the model, or is refused with a reason.
 * - Every address of a replaced producer opens a form with the same model.
 *
 * @throws {Error} When any of them fails, naming each.
 */
export function checkArchetypeAliases(): void {
  const catalogue: IGalleryCatalogue = GalleryCatalogue.catalogue();
  const aliases: readonly IGalleryCatalogue.IAlias[] = catalogue.aliases ?? [];
  const subjects: readonly IGalleryCatalogue.ISubject[] = catalogue.groups.flatMap(
    (group: IGalleryCatalogue.IGroup): IGalleryCatalogue.ISubject[] => group.subjects,
  );
  const findings: string[] = [];
  /** Run one statement and keep what it finds, so one fault hides no other. */
  function state(label: string, statement: () => void): void {
    try {
      statement();
    } catch (error: unknown) {
      findings.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const session: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    state("the catalogue", (): void => {
      assert.deepEqual(
        [...subjects, ...aliases].map(({ id }): string => id).sort(),
        ArchetypeRegistry.rootIds().sort(),
        "every producer is shown or replaced, once",
      );
    });
    for (const subject of subjects) {
      const variants: readonly string[] =
        subject.variants.length === 0 ? [""] : subject.variants.map(({ id }): string => id);
      for (const variant of variants)
        state(`${subject.id} ${variant}`.trimEnd(), (): void => checkForm(catalogue, subject.id, variant, session));
    }
    for (const alias of aliases)
      for (const replacement of alias.variants)
        state(`${alias.id} ${replacement.id}`, (): void => checkAlias(catalogue, alias.id, replacement, session));
  } finally {
    session.close();
  }

  if (findings.length !== 0) throw new Error(`The catalogue has faults:\n${findings.join("\n")}`);
}

/** Build one form as its page does, read its address back and move each axis it offers. */
function checkForm(
  catalogue: IGalleryCatalogue,
  subject: string,
  variant: string,
  session: AutoMovieCompiler,
): void {
  const request: IGalleryRequest = { subject, variant, seed: SEED, state: {}, affordances: true };
  const { archetype, view }: GalleryArchetype.IBuilt = built(request, session);
  const everything: IGalleryRequest = {
    ...request,
    affordances: false,
    // An axis at rest is not written.
    state: Object.fromEntries(
      view.joints
        .flatMap(({ axes }: IGalleryView.IJoint): [string, number][] =>
          axes.map((axis: IGalleryView.IAxis): [string, number] => [axis.key, end(axis)]),
        )
        .filter(([, travel]: [string, number]): boolean => travel !== 0),
    ),
  };
  for (const stated of [request, everything])
    assert.deepEqual(
      GalleryAddress.decode(GalleryAddress.encode(stated), catalogue),
      stated,
      "its address reads back",
    );

  for (const { id, axes } of view.joints)
    for (const [index, axis] of axes.entries()) {
      if (axis.minimum === axis.maximum) continue;
      const moved = ArchetypeRegistry.pose(archetype, {
        [id]: axes.map((each: IGalleryView.IAxis, k: number): number =>
          k === index ? end(each) : (each.home ?? 0),
        ),
      });
      if (moved.success)
        assert(
          !sameValue(moved.value.parts, archetype.parts) ||
            !sameValue(moved.value.affordances, archetype.affordances),
          `the axis ${axis.key} moves nothing`,
        );
      else
        assert(
          moved.errors.length !== 0 && moved.errors.every(({ reason }): boolean => reason !== ""),
          `the axis ${axis.key} is refused without a reason`,
        );
    }
}

/** Exact structural comparison with identity short-circuit and early exit. */
function sameValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (typeof left === "number" && typeof right === "number")
    return Number.isNaN(left) && Number.isNaN(right);
  if (typeof left !== "object" || typeof right !== "object" || left === null || right === null)
    return false;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length)
      return false;
    for (let i: number = 0; i < left.length; i += 1)
      if (!sameValue(left[i], right[i])) return false;
    return true;
  }
  if (ArrayBuffer.isView(left) || ArrayBuffer.isView(right)) {
    if (
      !ArrayBuffer.isView(left) ||
      !ArrayBuffer.isView(right) ||
      left.constructor !== right.constructor ||
      left.byteLength !== right.byteLength
    )
      return false;
    if (left instanceof Float32Array || left instanceof Float64Array) {
      const b = right as Float32Array | Float64Array;
      for (let i: number = 0; i < left.length; i += 1) {
        const x: number = left[i]!;
        const y: number = b[i]!;
        if (x !== y && !(Number.isNaN(x) && Number.isNaN(y))) return false;
      }
      return true;
    }
    const a: Uint8Array = new Uint8Array(left.buffer, left.byteOffset, left.byteLength);
    const b: Uint8Array = new Uint8Array(right.buffer, right.byteOffset, right.byteLength);
    for (let i: number = 0; i < a.length; i += 1)
      if (a[i] !== b[i]) return false;
    return true;
  }
  const a: Record<string, unknown> = left as Record<string, unknown>;
  const b: Record<string, unknown> = right as Record<string, unknown>;
  const keysA: string[] = Object.keys(a);
  for (let i: number = 0; i < keysA.length; i += 1) {
    const key: string = keysA[i]!;
    const valueA: unknown = a[key];
    if (valueA === undefined) continue;
    if (!Object.hasOwn(b, key) || !sameValue(valueA, b[key])) return false;
  }
  const keysB: string[] = Object.keys(b);
  for (let i: number = 0; i < keysB.length; i += 1) {
    const key: string = keysB[i]!;
    if (b[key] !== undefined && a[key] === undefined) return false;
  }
  return true;
}

/** The end of an axis's travel away from rest. */
function end(axis: IGalleryView.IAxis): number {
  const rest: number = axis.home ?? 0;
  return axis.maximum !== rest ? axis.maximum : axis.minimum;
}

/**
 * Open the address of a replaced producer and compare what it opens with what
 * the replaced producer builds.
 *
 * The new form keeps every part, material, dimension and site. It may add
 * sites, and a joint that moves some of them.
 */
function checkAlias(
  catalogue: IGalleryCatalogue,
  subject: string,
  replacement: IGalleryCatalogue.IAliasVariant,
  session: AutoMovieCompiler,
): void {
  const saved: IGalleryRequest = { subject, variant: replacement.id, seed: SEED, state: {}, affordances: false };
  const opened: IGalleryRequest = GalleryAddress.decode(GalleryAddress.encode(saved), catalogue);
  assert.deepEqual(
    opened,
    { ...saved, subject: replacement.subject, variant: replacement.variant },
    "it opens its replacement with the same seed",
  );

  const former: GalleryCatalogue.Model = built(saved, session).archetype;
  const named: GalleryCatalogue.Model = built(opened, session).archetype;
  assert.deepEqual(plain(named), plain(former), "it keeps the model");
  const jointed: ReadonlySet<string> = new Set(
    named.affordances
      .filter(({ id }): boolean => former.affordances.every((site): boolean => site.id !== id))
      .flatMap(({ parts }): string[] => parts ?? []),
  );
  assert.equal(named.parts.length, former.parts.length, "it keeps the number of parts");
  for (const [index, part] of former.parts.entries()) {
    const present: GalleryCatalogue.Model["parts"][number] = named.parts[index]!;
    if (part.transform === null || present.transform === null || !jointed.has(part.id)) {
      assert.deepEqual(present, part, `it keeps the part ${part.id}`);
      continue;
    }
    const { rotation } = part.transform;
    assert.deepEqual(
      { ...present, transform: { ...present.transform, rotation } },
      part,
      `it keeps the part ${part.id}`,
    );
    for (const axis of ["x", "y", "z", "w"] as const)
      assert(
        Math.abs(present.transform.rotation[axis] - rotation[axis]) <= JOINT_ROUNDING,
        `it keeps the turn of the part ${part.id}`,
      );
  }
  for (const site of former.affordances) {
    const present: GalleryCatalogue.Model["affordances"][number] | undefined =
      named.affordances.find(({ id }): boolean => id === site.id);
    assert(present !== undefined, `it keeps the site ${site.id}`);
    const { rides, ...kept } = present;
    const { rides: rode, ...expected } = site;
    assert.deepEqual(kept, expected, `it keeps the site ${site.id}`);
    if (rode !== undefined) assert.equal(rides, rode, `the site ${site.id} keeps its joint`);
  }
}

/** Build a request as the page does. */
function built(request: IGalleryRequest, session: AutoMovieCompiler): GalleryArchetype.IBuilt {
  const result: ReturnType<typeof GalleryArchetype.build> = GalleryArchetype.build(request, session);
  assert(result.success, result.success ? undefined : result.errors.map(({ reason }): string => reason).join("; "));
  return result.value;
}

/** What a model states beside its parts and sites, without its readers. */
function plain(model: GalleryCatalogue.Model): object {
  const { id, name, origin, archetype, materials, body, entity, dimensions, properties, provenance } = model;
  return { id, name, origin, archetype, materials, body, entity, dimensions, properties, provenance };
}
