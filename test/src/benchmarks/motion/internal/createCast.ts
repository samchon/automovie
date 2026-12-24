import type * as Archetypes from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionMovement,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as Motions from "@automovie/motions";

/** One named kind of subject the cast can hold, and the ground each takes. */
interface IKind {
  /** Metres between neighbours, across and along the way they go. */
  readonly spacing: { readonly x: number; readonly z: number };

  /** The model that every subject of the kind shares, absent for a person. */
  model?(modules: createCast.IModules): IAutoMovieModelDeclaration;

  play(modules: createCast.IModules, id: string, at: IAutoMovieVector3): IAutoMovieMotionPerformance.IPerformer;
}

const LOCATION: IAutoMovieCompilerLocation = {
  file: "test/src/benchmarks/motion/internal/createCast.ts", line: 1, column: 1,
};

/** Subjects in a row before the next row begins. */
const COLUMNS = 20;

/** The one speed at which the declared trot was measured, m/s. */
const TROT = 2.69;

/** A movement as the whole program of a performer. */
const MOVEMENT: IAutoMovieMotionDefinition = {
  type: "program", id: "movement", location: LOCATION,
  parameters: [{ type: "movement", name: "movement" }],
  commands: [{
    type: "solve", id: "move", source: "move", location: LOCATION,
    law: { type: "movement", movement: "movement" },
  }],
  outputs: ["move"],
};

const KINDS = {
  /** A person who walks 1.25 m and stops. */
  person: {
    spacing: { x: 1.5, z: 4 },
    play: ({ motions, person }: createCast.IModules, id: string, at: IAutoMovieVector3) => ({
      id, location: LOCATION,
      source: {
        type: "spawn", subject: person,
        frame: { position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: motions.AutoMovieMotionHumanChain.subject(id).play({
        id: "walk", location: LOCATION,
        ...motions.AutoMovieMotionHumanGait.walk({ to: { ...at, z: at.z + 1.25 } }),
      }).actions,
    }),
  },
  /** A dog that trots through its place at one speed. Bob, nod, fold and lift are authored. */
  dog: {
    spacing: { x: 1.5, z: 9 },
    model: ({ archetypes }: createCast.IModules) =>
      archetypes.AutoMovieArchetypeDog.create({ id: "dog", location: LOCATION, mass: 22 }, 1),
    play: ({ motions }: createCast.IModules, id: string, at: IAutoMovieVector3) => moving(id, "dog",
      motions.AutoMovieMotionLegged.move({
        model: reference("dog"),
        table: motions.AutoMovieMotionQuadrupedGait.dogTrot({
          reference: 0.6, scaling: "absolute", bob: 0, nod: { range: 0, timing: "support" },
          fold: { fore: 45, hind: 30 }, lift: { fore: 0.04, hind: 0.04 }, follow: { fore: 0.3, hind: 0.3 },
        }),
        trajectory: straight(at, TROT, 6),
        ground: { type: "plane", height: 0 },
        neck: "neck",
      })),
  },
  /** A car that rolls straight on at walking pace. */
  car: {
    spacing: { x: 4, z: 12 },
    model: ({ car }: createCast.IModules) => car("car"),
    play: ({ motions }: createCast.IModules, id: string, at: IAutoMovieVector3) => moving(id, "car",
      motions.AutoMovieMotionVehicle.drive({ model: reference("car"), trajectory: straight(at, 3, 6) })),
  },
} as const satisfies Readonly<Record<string, IKind>>;

/**
 * Declare one performance of any number of people, dogs and cars, each on its
 * own ground.
 *
 * @param kinds The kinds joined by `+`, which take turns through the cast.
 * @throws {Error} When a kind has no declaration here.
 */
export function createCast(
  modules: createCast.IModules,
  kinds: string,
  count: number,
  seed: number,
): createCast.ICast {
  const names: string[] = kinds.split("+");
  const cast: IKind[] = names.map((name: string): IKind => {
    if (!Object.hasOwn(KINDS, name)) throw new Error(`No subject ${name}. There are ${Object.keys(KINDS).join(", ")}.`);
    return KINDS[name as keyof typeof KINDS];
  });
  const spacing: IKind["spacing"] = {
    x: Math.max(...cast.map((kind: IKind): number => kind.spacing.x)),
    z: Math.max(...cast.map((kind: IKind): number => kind.spacing.z)),
  };
  const performers: IAutoMovieMotionPerformance.IPerformer[] = [];
  const people: string[] = [];
  for (let index: number = 0; index < count; ++index) {
    const at: number = index % cast.length;
    const id: string = `${names[at]!}-${index}`;
    const place: IAutoMovieVector3 = {
      x: spacing.x * (index % COLUMNS), y: 0, z: spacing.z * Math.floor(index / COLUMNS),
    };
    performers.push({ ...cast[at]!.play(modules, id, place), seed: `${seed}-${index}` });
    if (cast[at]!.model === undefined) people.push(id);
  }
  return {
    declaration: { type: "performance", id: "cast", location: LOCATION, performers },
    models: [...new Set(cast)].flatMap((kind: IKind): IAutoMovieModelDeclaration[] =>
      kind.model === undefined ? [] : [kind.model(modules)]),
    people,
  };
}

/** What {@link createCast} takes and gives. */
export declare namespace createCast {
  /** The packages and bodies of the version under test. */
  export interface IModules {
    /** The models of the cast's animals. */
    readonly archetypes: typeof Archetypes;

    /** The movements the cast performs. */
    readonly motions: typeof Motions;

    /** The body of every person. */
    readonly person: IAutoMovieHumanInput;

    /** Declare the car under an id. */
    readonly car: (id: string) => IAutoMovieModelDeclaration;
  }

  /** The declared performance with what a measurement needs to prepare and read it. */
  export interface ICast {
    /** One performance of the whole cast. */
    readonly declaration: IAutoMovieMotionPerformance;

    /** The models that the performers refer to, to be submitted first. */
    readonly models: readonly IAutoMovieModelDeclaration[];
    /** The performers with a humanoid rig, whose bones are read on request. */
    readonly people: readonly string[];
  }
}

function reference(id: string): IAutoMovieCompilerReference<"model"> {
  return { type: "reference", target: "model", id, location: LOCATION };
}

function moving(
  id: string,
  model: string,
  movement: IAutoMovieMotionMovement,
): IAutoMovieMotionPerformance.IPerformer {
  return {
    id, location: LOCATION,
    source: {
      type: "spawn", subject: reference(model),
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    actions: [{
      id: "move", location: LOCATION, program: MOVEMENT,
      bindings: [{ type: "movement", name: "movement", value: movement }],
    }],
  };
}

/** Straight ahead from a place at one unchanging speed. */
function straight(at: IAutoMovieVector3, speed: number, length: number): IAutoMovieMotionTrajectory.ITrajectory {
  return {
    start: { x: at.x, z: at.z, heading: 0 },
    cruise: speed, startSpeed: speed, endSpeed: speed,
    legs: [{ kind: "straight", length }],
  };
}
