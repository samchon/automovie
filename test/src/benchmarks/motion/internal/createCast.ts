import type * as Archetypes from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMoviePartModel,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IMotionStage } from "../stages/IMotionStage.ts";
import { declareArchetype } from "./declareArchetype.ts";
import { SDK_MISS } from "./SDK_MISS.ts";
import type { sdkCruise } from "./sdkCruise.ts";
import type { sdkDrive } from "./sdkDrive.ts";
import type { sdkFrames } from "./sdkFrames.ts";
import type { sdkStage } from "./sdkStage.ts";
import type { sdkTrot } from "./sdkTrot.ts";
import type { sdkWalk } from "./sdkWalk.ts";

/** One named kind of subject the cast can hold, and the ground each takes. */
interface IKind {
  /** Metres between neighbours, across and along the way they go. */
  readonly spacing: { readonly x: number; readonly z: number };

  /** The model that every subject of the kind shares, absent for a person. */
  model?(modules: createCast.IModules): IAutoMovieModelDeclaration | IAutoMoviePartModel;

  /** Metres per second along `+Z` at which its root goes from the first moment to the last one. Absent, its acts move it. */
  speed?(modules: createCast.IModules): number;

  /** What it does at a place of the floor. */
  acts(props: IActs): readonly IAutoMovieStagingStatement[];
}
interface IActs {
  readonly compiler: AutoMovieCompiler;
  readonly modules: createCast.IModules;

  /** Id of the body. */
  readonly id: string;

  /** Its model. */
  readonly model: IAutoMovieModelDeclaration | IAutoMoviePartModel | null;
  readonly at: sdkStage.ISpot;

  /** Whether an author has changed a number of what it does. */
  readonly edited: boolean;
}

/** Subjects in a row before the next row begins. */
const COLUMNS = 20;

/** Strides of each dog. The whole cast plays as long as the dogs trot. */
const STRIDES = 5;

const KINDS = {
  /** A person who walks 1.25 m and stops. The edit makes the way 5 cm longer. */
  person: {
    spacing: { x: 1.5, z: 4 },
    acts: ({ modules: { sdkWalk, sdkFrames }, id, at, edited }: IActs) => [sdkWalk({
      id: `${id}Walks`, person: id, from: sdkFrames.moment("start"), at, metres: edited ? 1.3 : 1.25, steps: 4, seconds: 0.55, within: SDK_MISS,
    })],
  },
  /** A dog that trots through its place at one speed. */
  dog: {
    spacing: { x: 1.5, z: 9 }, speed: ({ sdkTrot }: createCast.IModules) => sdkTrot.SPEED,
    model: ({ archetypes }: createCast.IModules) =>
      declareArchetype(archetypes, "Dog", "dog", {
        create: { id: "dog", mass: 22 },
        seed: 1,
        part: { massKg: 22 },
      }),
    acts: ({ modules: { sdkTrot }, id }: IActs) => [sdkTrot.steps({ id: `${id}Trots`, dog: id, strides: STRIDES })],
  },
  /** A car that rolls straight on at walking pace. */
  car: {
    spacing: { x: 4, z: 12 }, speed: () => 3,
    model: ({ car }: createCast.IModules) => car("car"),
    acts: ({ compiler, modules: { sdkDrive }, id, model }: IActs) => sdkDrive(compiler, model!, id).rolls,
  },
} as const satisfies Readonly<Record<string, IKind>>;

/**
 * Declare one staging of any number of people, dogs and cars, each on its own ground, and
 * submit their declarations to the session.
 *
 * @param kinds The kinds joined by `+`, which take turns through the cast.
 * @throws {Error} When a kind has no declaration here.
 */
export function createCast(
  compiler: AutoMovieCompiler,
  modules: createCast.IModules,
  kinds: string,
  count: number,
  progress?: (phase: string) => void,
): IMotionStage {
  const names: string[] = kinds.split("+");
  const cast = names.map((name: string): IMember => {
    if (!Object.hasOwn(KINDS, name))
      throw new Error(`No subject ${name}. There are ${Object.keys(KINDS).join(", ")}.`);
    const kind: IKind = KINDS[name as keyof typeof KINDS];
    return { name, kind, model: kind.model?.(modules) ?? null };
  });
  const spacing: IKind["spacing"] = {
    x: Math.max(...cast.map(({ kind }: IMember): number => kind.spacing.x)),
    z: Math.max(...cast.map(({ kind }: IMember): number => kind.spacing.z)),
  };
  const subjects = Array.from(
    { length: count },
    (_: unknown, index: number): ISubject => {
      const member: IMember = cast[index % cast.length]!;
      return {
        ...member,
        id: `${member.name}-${index}`,
        at: {
          x: spacing.x * (index % COLUMNS),
          z: spacing.z * Math.floor(index / COLUMNS),
        },
      };
    },
  );
  const { sdkCruise, sdkFrames, sdkStage, sdkTrot, person } = modules;
  const seconds: number = STRIDES * sdkTrot.STRIDE;
  function acts(edited: string | null): readonly IAutoMovieStagingStatement[] {
    const variant = edited === null ? "original" : "edited";
    progress?.(variant + ".motions");
    const statements = subjects.flatMap(
      ({ id, kind, model, at }: ISubject): readonly IAutoMovieStagingStatement[] =>
        kind.acts({ compiler, modules, id, model, at, edited: id === edited }),
    );
    progress?.(variant + ".stage");
    return statements;
  }
  /** Declare the staging, with an edit of what one subject does or with none. */
  const declare = (edited: string | null): IAutoMovieStaging => sdkCruise(
    sdkStage(compiler, {
      id: "cast",
      end: sdkFrames.moment("start", seconds),
      floor: 10 + Math.max(...subjects.flatMap(({ at }: ISubject): number[] => [at.x, at.z])) + spacing.z,
      people: subjects.flatMap(({ id, model, at }: ISubject) =>
        model === null ? [{ id, human: person, at }] : [],
      ),
      things: subjects.flatMap(({ id, model, at }: ISubject) =>
        model === null ? [] : [{ id, model, at: { ...at, y: 0 } }],
      ),
      statements: acts(edited),
    }),
    subjects.flatMap(({ id, kind }: ISubject) => {
      const speed: number | undefined = kind.speed?.(modules);
      return speed === undefined ? [] : [{ body: id, speed, seconds }];
    }),
  );
  const last: ISubject | undefined = subjects.filter((
    { model }: ISubject,
  ): boolean => model === null).at(
    -1,
  );
  return {
    declarations: [
      ...new Set(subjects.map(({ model }: ISubject) => model ?? person)),
    ],
    staging: declare(null),
    ...(last && { edited: declare(last.id) }),
  };
}

interface IMember {
  readonly name: string;
  readonly kind: IKind;
  readonly model: IAutoMovieModelDeclaration | IAutoMoviePartModel | null;
}
interface ISubject extends IMember {
  readonly id: string;
  readonly at: sdkStage.ISpot;
}

/** What {@link createCast} takes. */
export declare namespace createCast {
  /** The packages, helpers and bodies of the version under test. */
  export interface IModules {
    /** The models of the cast's animals. */
    readonly archetypes: typeof Archetypes;

    /** The frames that the stagings name, the floor with who stands on it, and the ways to go. */
    readonly sdkFrames: typeof sdkFrames;
    readonly sdkStage: typeof sdkStage;
    readonly sdkCruise: typeof sdkCruise;
    readonly sdkDrive: typeof sdkDrive;
    readonly sdkTrot: typeof sdkTrot;
    readonly sdkWalk: typeof sdkWalk;

    /** The body of every person. */
    readonly person: IAutoMovieHumanInput;

    /** Declare the car under an id. */
    readonly car: (id: string) => IAutoMovieModelDeclaration | IAutoMoviePartModel;
  }
}
