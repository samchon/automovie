import * as archetypes from "@automovie/archetypes";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * Every model that the installed archetypes publish, in every kind and by the example that its
 * producer publishes beside it.
 *
 * The published families are walked, so a producer or a kind that is added stands here without an
 * edit.
 */
export function sdkPublished(): sdkPublished.IPublished {
  const families = Object.entries(archetypes.AutoMovieArchetypeFamilies).map(([family, exports]) => ({
    family,
    owners: Object.entries<unknown>(exports).flatMap(([name, owner]) => (isProducer(owner) ? [{ name, owner }] : [])),
  }));
  const published: ReadonlyMap<unknown, IProducer> = new Map(families.flatMap(({ owners }) => owners.map(({ owner }) => [owner.create, owner] as const)));
  const models: sdkPublished.IModel[] = [];
  const refused: string[] = [];
  const unexampled: string[] = [];
  for (const { family, owners } of families)
    for (const { name, owner } of owners) {
      const [key, kinds] = kindsOf(owner);
      const failed: string[] = [];
      let made: number = 0;
      let shown: boolean = false;
      for (const kind of kinds) {
        const example: Example = { ...exampleOf(owner, kind), ...exampleOf(kind === null ? undefined : published.get(owner.PRODUCERS?.[kind]), kind) };
        shown ||= Object.keys(example).length > 0;
        const id: string = kind === null ? name : `${name} ${kind}`;
        try {
          const model: IAutoMovieModelDeclaration = owner.create({ ...example, ...(kind === null ? {} : { [key]: kind }), id: "published", location: HERE }, 1);
          models.push({ family, name: id, model });
          ++made;
        } catch (error) {
          failed.push(`${id}: ${error instanceof Error ? error.message : JSON.stringify(error)}`);
        }
      }
      // One that needs sizes and shows no example of them has nothing that could be built.
      (made === 0 && !shown ? unexampled : refused).push(...failed);
    }
  return { models, refused, unexampled };
}

/** What {@link sdkPublished} gives. */
export declare namespace sdkPublished {
  /** The models that could be built, and the producers whose models could not. */
  export interface IPublished {
    /** Models that were built. */
    readonly models: readonly IModel[];

    /** Models whose own published example was refused, and why. */
    readonly refused: readonly string[];

    /** Models that need sizes of which nothing is published, and why. */
    readonly unexampled: readonly string[];
  }

  /** One model that was built. */
  export interface IModel {
    /** Its family, such as `animals`. */
    readonly family: string;

    /** The public name of its producer, and its kind. */
    readonly name: string;

    /** Its declaration, always under the id `published`. */
    readonly model: IAutoMovieModelDeclaration;
  }
}

type Example = Readonly<Record<string, unknown>>;

/** What a producer may publish beside its `create`. */
interface IProducer {
  readonly create: (props: Example, seed: number) => IAutoMovieModelDeclaration;
  readonly KINDS?: readonly string[];
  readonly FRAMES?: readonly string[];
  readonly FORMATS?: readonly string[];
  readonly MODELS?: readonly string[];
  readonly REFERENCE?: Example | (() => Example);
  readonly PRODUCERS?: Readonly<Record<string, IProducer["create"]>>;
}

function isProducer(owner: unknown): owner is IProducer {
  return typeof owner === "object" && owner !== null && "create" in owner && typeof owner.create === "function";
}

/** The input that chooses the kind, and all kinds. One without kinds has the kind `null`. */
function kindsOf({ KINDS, FRAMES, FORMATS, MODELS }: IProducer): readonly [string, readonly (string | null)[]] {
  if (KINDS !== undefined) return ["kind", KINDS];
  if (FRAMES !== undefined) return ["frame", FRAMES];
  if (FORMATS !== undefined) return ["format", FORMATS];
  return MODELS === undefined ? ["", [null]] : ["model", MODELS];
}

/** The published example: one for all kinds, or one under the name of each. */
function exampleOf(owner: IProducer | undefined, kind: string | null): Example {
  const { REFERENCE: published = {} } = owner ?? {};
  const example: Example = typeof published === "function" ? published() : published;
  const own: unknown = kind === null ? undefined : example[kind];
  return typeof own === "object" && own !== null ? own as Example : example;
}

/** No author wrote these declarations. */
const HERE = { file: "sdkPublished.ts", line: 1, column: 1 } as const;
