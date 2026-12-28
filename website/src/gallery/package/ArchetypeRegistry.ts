import * as archetypes from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieError,
  IAutoMovieModelDeclaration,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareArchetypeModel } from "./prepareArchetypeModel";

/** What every public archetype owner's name starts with. */
const OWNER_PREFIX: string = "AutoMovieArchetype";

/** The producers of the archetype package by the ids that the pages' addresses carry. */
export namespace ArchetypeRegistry {
  /** A compiled archetype with the reader of its joints. */
  export type Model = prepareArchetypeModel.IModel;

  /** Move a compiled model's joints in their authored units. */
  export const pose = prepareArchetypeModel.pose;

  /** A factory and only the metadata website consumers use. */
  export interface IFactory {
    /** Stable authored producer ID, or its parent ID plus a variant. */
    id: string;
    /** The installed producer with its declared construction outcome. */
    call: InstalledFactory;
    /** The selector parameter and supported variant IDs. */
    variant: IVariant;
    /** Parameters the package states for an example of it. */
    reference?: Record<string, unknown> | (() => Record<string, unknown>);
    /** Concrete factories exposed by a dispatcher. */
    producers: Readonly<Record<string, IFactory>>;
    /** Selector translation for legacy dispatcher variants. */
    producerVariants?: Readonly<Record<string, string>>;
  }

  /** A producer's selector: the first parameter that it chooses by name. Its example states the others. */
  export interface IVariant {
    /** The name of the parameter, such as `kind`, or empty for one form. */
    key: string;
    /** Supported values, in package order. */
    values: readonly string[];
  }

  /** Metadata a producer or its owning namespace publishes for dispatch. */
  interface IFactoryMetadata {
    CHOICES?: Readonly<Record<string, readonly string[]>>;
    REFERENCE?: IFactory["reference"];
    PRODUCERS?: Readonly<Record<string, unknown>>;
    PRODUCER_VARIANTS?: Readonly<Record<string, string>>;
  }

  /** One family of actual package factories. */
  export interface IFamily {
    /** Stable group ID. */
    id: string;
    /** Factories in the order the family lists their owners. */
    factories: readonly IFactory[];
  }

  /** A factory's original installed return contract. */
  type InstalledFactory = (
    params: Record<string, unknown>,
    seed?: number,
  ) => IAutoMovieModelDeclaration | IAutoMoviePartModel;

  /** A part producer's declaration contract. */
  type PartFactory = (params?: Record<string, unknown>) => IAutoMoviePartUse["part"];

  /** A package export associated with a stable authored root ID. */
  interface IRoot extends Pick<IFactory, "id"> {
    call: InstalledFactory;
  }

  /** Installed roots under one family ID. */
  interface IFamilyRoots {
    id: string;
    roots: IRoot[];
  }

  /** Registration order and direct lookup of the same installed producers. */
  interface IRegistration {
    families: IFamilyRoots[];
    byId: ReadonlyMap<string, IRoot>;
    ids: readonly string[];
    /** Each owner's public name by its installed factory, which dispatcher tables cite. */
    owners: ReadonlyMap<InstalledFactory, string>;
    /** Installed factories that wrap a `.part` producer rather than a legacy `.create`. */
    partWrapped: ReadonlySet<InstalledFactory>;
    /** Lookup from raw `.part` function or owner namespace to its wrapped installed factory. */
    byPartSource: ReadonlyMap<unknown, InstalledFactory>;
  }

  let registration: IRegistration | undefined;

  /** Register the installed function bindings when a factory is first requested. */
  function registered(): IRegistration {
    if (registration !== undefined) return registration;
    const byId: Map<string, IRoot> = new Map();
    const owners: Map<InstalledFactory, string> = new Map();
    const partWrapped: Set<InstalledFactory> = new Set();
    const byPartSource: Map<unknown, InstalledFactory> = new Map();
    const ids: string[] = [];
    const families: IFamilyRoots[] = Object.entries(
      archetypes.AutoMovieArchetypeFamilies,
    ).map(([family, exports]): IFamilyRoots => {
      const roots: IRoot[] = [];
      for (const [name, owner] of Object.entries<unknown>(exports)) {
        if (!isRecord(owner)) continue;
        // The public name states the ID, so publishing an owner registers it.
        const id: string = `create${name.slice(OWNER_PREFIX.length)}`;
        const create: unknown = owner["create"];
        const part: unknown = owner["part"];
        const defaultModelId: string = name.slice(OWNER_PREFIX.length).toLowerCase();
        const wrappedPart: InstalledFactory | undefined = isPartFactory(part)
          ? wrapPart(defaultModelId, part)
          : undefined;
        let factory: InstalledFactory | undefined;
        if (isFactory(create)) {
          factory = create;
        } else if (wrappedPart !== undefined) {
          factory = wrappedPart;
          partWrapped.add(wrappedPart);
        }
        if (wrappedPart !== undefined) {
          byPartSource.set(part, wrappedPart);
          byPartSource.set(owner, wrappedPart);
          if (!owners.has(wrappedPart)) owners.set(wrappedPart, name);
          partWrapped.add(wrappedPart);
        }
        if (factory === undefined) continue;
        const root: IRoot = {
          id,
          call: factory,
        };
        roots.push(root);
        ids.push(id);
        if (!byId.has(id)) byId.set(id, root);
        owners.set(factory, name);
      }
      return { id: family, roots };
    }).filter(({ roots }: IFamilyRoots): boolean => roots.length > 0);
    return (registration = {
      families,
      byId,
      ids,
      owners,
      partWrapped,
      byPartSource,
    });
  }

  /** Resolves the package's model-producing exports by their source family. */
  export function families(): readonly IFamily[] {
    return registered().families.map(
      ({ id, roots }): IFamily => ({
        id,
        factories: roots.map(({ id, call }): IFactory => record(id, call)),
      }),
    );
  }

  /** Resolves a saved producer ID against the installed package and aliases. */
  export function get(id: string): IFactory | undefined {
    const separator: number = id.indexOf(".");
    if (separator !== -1) {
      let found: IFactory | undefined = get(id.slice(0, separator));
      for (const part of id.slice(separator + 1).split(".")) {
        if (found === undefined || !Object.hasOwn(found.producers, part))
          return undefined;
        found = found.producers[part];
      }
      return found;
    }
    const root: IRoot | undefined = registered().byId.get(id);
    return root === undefined ? undefined : record(root.id, root.call);
  }

  /** Stable top-level producer IDs available through the installed package. */
  export function rootIds(): string[] {
    return [...registered().ids];
  }

  /** What is told of an id that no producer of the package has. */
  export function missingProducer(
    producer: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
    return { success: false, value: null, errors: [{
      domain: "archetype", kind: "parameter", severity: "error",
      archetype: producer, axis: "producer", path: "producer", value: producer,
      expected: "a published archetype producer",
      reason: `The installed @automovie/archetypes has no producer named ${producer}`,
      fix: "Choose a producer from the catalogue of archetypes.",
      feasible: null, location: { subject: producer },
    }] };
  }

  /** Identify an archetype finding from a producer. */
  export function isArchetypeError(error: unknown): error is IAutoMovieArchetypeError {
    return typeof error === "object" && error !== null &&
      "domain" in error && error.domain === "archetype";
  }

  /** Read the model from its installed producer, retaining what is wrong with it. */
  export function construct(
    producer: IFactory,
    params: Record<string, unknown>,
    seed?: number,
    session?: AutoMovieCompiler,
  ): IAutoMovieResult<Model, IAutoMovieError, Model | null> {
    const declared = declareFrom(producer, params, seed);
    if (!declared.success) return declared;
    return prepareArchetypeModel(declared.value, session);
  }

  /** Build the declaration for one installed producer without compiling it. */
  function declareFrom(
    producer: IFactory,
    params: Record<string, unknown>,
    seed?: number,
  ): IAutoMovieResult<IAutoMovieModelDeclaration | IAutoMoviePartModel, IAutoMovieError, null> {
    const { key, values } = producer.variant;
    const variant: unknown = params[key];
    if (key !== "" && variant !== undefined) {
      if (typeof variant !== "string" || !values.includes(variant))
        return { success: false, value: null, errors: [{
          domain: "archetype",
          kind: "parameter",
          severity: "error",
          archetype: producer.id,
          axis: key,
          path: key,
          value: variant,
          feasible: { kind: "alternatives", values },
          expected: `a published ${key}`,
          reason: `the ${key} does not name one of this producer's forms`,
          fix: `choose a published ${key}`,
        }] };
    }
    try {
      const declaration: IAutoMovieModelDeclaration | IAutoMoviePartModel =
        producer.call({
          ...params,
        }, seed);
      return {
        success: true,
        value: declaration.type === "model"
          ? {
              ...declaration,
              draw: { ...declaration.draw, unseeded: "midpoint" },
            }
          : declaration,
      };
    } catch (error) {
      if (!isArchetypeError(error)) throw error;
      return { success: false, value: null, errors: [error] };
    }
  }

  /** Reads exact producer metadata and child factory references. */
  function record(
    id: string,
    factory: InstalledFactory,
  ): IFactory {
    const reg: IRegistration = registered();
    const owner: string | undefined = reg.owners.get(factory);
    const metadata: IFactoryMetadata = factoryMetadata(
      owner === undefined ? factory : Reflect.get(archetypes, owner),
      reg.partWrapped.has(factory),
    );
    const [key, values]: readonly [string, readonly string[]] = Object.entries(metadata.CHOICES ?? {})[0] ?? ["", []];
    const producers: Record<string, IFactory> = {};
    for (const [name, child] of Object.entries(metadata.PRODUCERS ?? {})) {
      const wrapped: InstalledFactory | undefined = reg.byPartSource.get(child);
      if (wrapped !== undefined)
        producers[name] = record(`${id}.${name}`, wrapped);
      else if (isFactory(child))
        producers[name] = record(`${id}.${name}`, child);
    }
    return {
      id,
      call: factory,
      variant: { key, values },
      ...(metadata.REFERENCE === undefined
        ? {}
        : { reference: metadata.REFERENCE }),
      producers,
      ...(metadata.PRODUCER_VARIANTS === undefined
        ? {}
        : { producerVariants: metadata.PRODUCER_VARIANTS }),
    };
  }

  /** A producer the registry can call. */
  function isFactory(value: unknown): value is InstalledFactory {
    return typeof value === "function";
  }

  /** A part producer the registry can wrap as a part-model declaration. */
  function isPartFactory(value: unknown): value is PartFactory {
    return typeof value === "function";
  }

  /** Wrap a part producer as a root part-model declaration factory. */
  function wrapPart(defaultId: string, part: PartFactory): InstalledFactory {
    return (
      params: Record<string, unknown>,
      seed?: number,
    ): IAutoMoviePartModel => {
      const id: string =
        typeof params["id"] === "string" && params["id"].length > 0
          ? params["id"]
          : defaultId;
      const rawDetail: unknown = params["detail"];
      const detail: IAutoMoviePartUse["detail"] =
        rawDetail === "low" || rawDetail === "high" ? rawDetail : undefined;
      const { id: _id, location: _location, detail: _detail, ...rest } = params;
      const options: Omit<IAutoMoviePartUse, "part"> | undefined =
        detail !== undefined || seed !== undefined
          ? {
              ...(detail !== undefined ? { detail } : {}),
              ...(seed !== undefined ? { seed } : {}),
            }
          : undefined;
      return archetypes.AutoMovieArchetypePart.model(
        id,
        archetypes.AutoMovieArchetypePart.use(part(rest), options),
      );
    };
  }

  /** Reads recognized metadata safely from a producer or producer namespace. */
  function factoryMetadata(
    value: unknown,
    preferPartReference: boolean,
  ): IFactoryMetadata {
    if (
      (typeof value !== "function" && typeof value !== "object") ||
      value === null
    )
      return {};
    const owner: object = value;
    const choices: unknown = Reflect.get(owner, "CHOICES");
    const partReference: unknown = preferPartReference
      ? Reflect.get(owner, "PART_REFERENCE")
      : undefined;
    const reference: unknown = isReference(partReference)
      ? partReference
      : Reflect.get(owner, "REFERENCE");
    const producers: unknown = Reflect.get(owner, "PRODUCERS");
    const producerVariants: unknown = Reflect.get(owner, "PRODUCER_VARIANTS");
    return {
      ...(isChoices(choices) ? { CHOICES: choices } : {}),
      ...(isReference(reference) ? { REFERENCE: reference } : {}),
      ...(isRecord(producers) ? { PRODUCERS: producers } : {}),
      ...(isStringRecord(producerVariants)
        ? { PRODUCER_VARIANTS: producerVariants }
        : {}),
    };
  }

  /** Whether a value is a non-array object with string-keyed properties. */
  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  /** Whether a value gives each of its parameters a list of names. */
  function isChoices(value: unknown): value is Readonly<Record<string, readonly string[]>> {
    return isRecord(value) && Object.values(value).every((names: unknown): boolean =>
      Array.isArray(names) && names.every((item: unknown): boolean => typeof item === "string"));
  }

  /** Whether a value maps string keys to string values. */
  function isStringRecord(
    value: unknown,
  ): value is Readonly<Record<string, string>> {
    return (
      isRecord(value) &&
      Object.values(value).every((item: unknown) => typeof item === "string")
    );
  }

  /** Whether a value can be used as the parameters of a producer's example. */
  function isReference(
    value: unknown,
  ): value is NonNullable<IFactory["reference"]> {
    return typeof value === "function" || isRecord(value);
  }
}
