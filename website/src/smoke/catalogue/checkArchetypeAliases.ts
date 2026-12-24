import * as archetypes from "@automovie/archetypes";
import {
  ArchetypeRegistry,
  PlaygroundAddress,
  SCENES,
  SceneArchetype,
  formatSceneChain,
} from "@automovie/gallery";
import type { IPlaygroundComposition } from "@automovie/gallery";
import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { compileFunction } from "node:vm";
import ts from "typescript";

import { GalleryAddress } from "../../gallery/GalleryAddress";
import { GalleryArchetype } from "../../gallery/package/GalleryArchetype";
import { GalleryCatalogue } from "../../gallery/package/GalleryCatalogue";
import type { IGalleryCatalogue } from "../../gallery/structures/IGalleryCatalogue";
import type { IGalleryRequest } from "../../gallery/structures/IGalleryRequest";
import type { IGalleryView } from "../../gallery/structures/IGalleryView";
import { SceneChainNames } from "../../scenes/package/SceneChainNames";

/** The seed every sample is drawn with, which its address must keep. */
const SEED: number = 7;

/** The rotation two builds of one part may differ by when only one of them passes through a joint. */
const JOINT_ROUNDING: number = 1e-12;

/**
 * Check every archetype and every scene by the same statements.
 *
 * - Every producer is shown, or leads to the producers that replace it.
 * - Every form is built, and its address reads back to the same request.
 * - Every axis of a joint moves the model, or is refused with a reason.
 * - Every address of a replaced producer opens a form with the same model.
 * - Every scene's address and printed source give the things it places.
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
      state(`${subject.id} ${variant}`.trimEnd(), (): void => checkForm(catalogue, subject.id, variant));
  }
  for (const alias of aliases)
    for (const replacement of alias.variants)
      state(`${alias.id} ${replacement.id}`, (): void => checkAlias(catalogue, alias.id, replacement));
  for (const { id, composition } of SCENES)
    if (composition !== null) state(`scene ${id}`, (): void => checkScene(composition));

  if (findings.length !== 0) throw new Error(`The catalogue has faults:\n${findings.join("\n")}`);
}

/** Build one form as its page does, read its address back and move each axis it offers. */
function checkForm(catalogue: IGalleryCatalogue, subject: string, variant: string): void {
  const request: IGalleryRequest = { subject, variant, seed: SEED, state: {}, affordances: true };
  const { archetype, view }: GalleryArchetype.IBuilt = built(request);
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

  const rest: string = JSON.stringify([archetype.parts, archetype.affordances]);
  for (const { id, axes } of view.joints)
    for (const [index, axis] of axes.entries()) {
      if (axis.minimum === axis.maximum) continue;
      const moved = ArchetypeRegistry.pose(archetype, {
        [id]: axes.map((each: IGalleryView.IAxis, k: number): number => (k === index ? end(each) : 0)),
      });
      if (moved.success)
        assert.notEqual(
          JSON.stringify([moved.value.parts, moved.value.affordances]),
          rest,
          `the axis ${axis.key} moves nothing`,
        );
      else
        assert(
          moved.errors.length !== 0 && moved.errors.every(({ reason }): boolean => reason !== ""),
          `the axis ${axis.key} is refused without a reason`,
        );
    }
}

/** The end of an axis's travel away from rest. */
function end(axis: IGalleryView.IAxis): number {
  return axis.maximum !== 0 ? axis.maximum : axis.minimum;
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
): void {
  const saved: IGalleryRequest = { subject, variant: replacement.id, seed: SEED, state: {}, affordances: false };
  const opened: IGalleryRequest = GalleryAddress.decode(GalleryAddress.encode(saved), catalogue);
  assert.deepEqual(
    opened,
    { ...saved, subject: replacement.subject, variant: replacement.variant },
    "it opens its replacement with the same seed",
  );

  const former: GalleryCatalogue.Model = built(saved).archetype;
  const named: GalleryCatalogue.Model = built(opened).archetype;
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

/** Read a scene's address back, and run the statements of its source that make its things. */
function checkScene(composition: IPlaygroundComposition): void {
  const restored: IPlaygroundComposition | null = PlaygroundAddress.decode(PlaygroundAddress.encode(composition)).value;
  assert(restored !== null, "its address reads back");
  assert.deepEqual(
    PlaygroundAddress.decode(PlaygroundAddress.encode(restored)).value,
    restored,
    "its address reads back to itself",
  );

  // A piece fitted to its wearer needs the body that the printed source declares.
  const objects: readonly IPlaygroundComposition.IObject[] = (restored.objects ?? []).filter(
    (object: IPlaygroundComposition.IObject): boolean => !SceneArchetype.fits(object),
  );
  const printed: readonly unknown[] = runModels(formatSceneChain(restored, SceneChainNames.read(restored)));
  assert.equal(printed.length, objects.length, "its source makes every thing it places");
  for (const [index, { subject, producer, kind, params, seed }] of objects.entries()) {
    const key: string = ArchetypeRegistry.get(producer)?.variant.key || "kind";
    const placed: IAutoMovieModelDeclaration = ArchetypeRegistry.declare(
      producer,
      { ...params, id: subject, ...(kind === undefined ? {} : { [key]: kind }) },
      seed,
    );
    assert.equal(statedDeclaration(printed[index]), statedDeclaration(placed), `its source makes ${subject}`);
  }
}

/**
 * Run the statements of a printed scene that call a producer, in their order,
 * without the rest of the source, which needs the prepared bodies.
 */
function runModels(source: string): readonly unknown[] {
  const file: ts.SourceFile = ts.createSourceFile("scene.ts", source, ts.ScriptTarget.ES2022, true);
  const calls: string[] = [];
  function visit(node: ts.Node): void {
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer !== undefined &&
      ts.isCallExpression(node.initializer) &&
      node.initializer.expression.getText(file).startsWith("archetypes.")
    )
      calls.push(node.initializer.getText(file));
    else ts.forEachChild(node, visit);
  }
  visit(file);
  const location: IAutoMovieCompilerLocation = { file: file.fileName, line: 1, column: 1 };
  const made: unknown = compileFunction(`return [${calls.join(",\n")}];`, ["archetypes", "location"], {
    filename: "printed-scene.cjs",
  })(archetypes, location);
  assert(Array.isArray(made));
  return made;
}

/**
 * A declaration's content as text, without where it was written and without
 * the registry's own rule for a producer that is given no seed.
 */
function statedDeclaration(declaration: unknown): string {
  return JSON.stringify(declaration, (key: string, value: unknown): unknown =>
    key === "location" || key === "unseeded" ? undefined : value,
  );
}

/** Build a request as the page does. */
function built(request: IGalleryRequest): GalleryArchetype.IBuilt {
  const result: ReturnType<typeof GalleryArchetype.build> = GalleryArchetype.build(request);
  assert(result.success, result.success ? undefined : result.errors.map(({ reason }): string => reason).join("; "));
  return result.value;
}

/** What a model states beside its parts and sites, without its readers. */
function plain(model: GalleryCatalogue.Model): object {
  const { id, name, origin, archetype, materials, body, entity, dimensions, properties, provenance } = model;
  return { id, name, origin, archetype, materials, body, entity, dimensions, properties, provenance };
}
