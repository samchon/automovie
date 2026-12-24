import type * as Archetypes from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieInstantReference,
  IAutoMovieModelDeclaration,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as Motions from "@automovie/motions";

import type { sdkFrames } from "../../../fixtures/e2e-template-sdk/internal/sdkFrames.ts";
import type { sdkStage } from "../../../fixtures/e2e-template-sdk/internal/sdkStage.ts";
import type { sdkWalk } from "../../../fixtures/e2e-template-sdk/internal/sdkWalk.ts";
import type { IMotionStage } from "../stages/IMotionStage.ts";

/** One named kind of subject the cast can hold, and the ground each takes. */
interface IKind {
  /** Metres between neighbours, across and along the way they go. */
  readonly spacing: { readonly x: number; readonly z: number };

  /** The model that every subject of the kind shares, absent for a person. */
  model?(modules: createCast.IModules): IAutoMovieModelDeclaration;

  /** Metres per second along `+Z` at which its root goes from the first moment to the last one. 0, its acts move it. */
  readonly speed: number;

  /** What it does at a place of the floor. */
  acts(props: IActs): readonly IAutoMovieStagingStatement[];
}
interface IActs {
  readonly compiler: AutoMovieCompiler;
  readonly modules: createCast.IModules;

  /** Id of the body. */
  readonly id: string;

  /** Its model. */
  readonly model: IAutoMovieModelDeclaration | null;
  readonly at: sdkStage.ISpot;
}

const LOCATION: IAutoMovieCompilerLocation = {
  file: "test/src/benchmarks/motion/internal/createCast.ts", line: 1, column: 1,
};

/** Subjects in a row before the next row begins. */
const COLUMNS = 20;

/**
 * Seconds of one stride of a dog's trot, seconds for which a fore and a hind foot stand in it, and
 * the one speed at which they were measured: Choi et al. (2021), doi:10.3390/s21196366, Table 1.
 */
const TROT = { stride: 0.57, fore: 0.23, hind: 0.21, speed: 2.69 } as const;
const STRIDES = 5;

/** The whole cast plays as long as the dogs trot. */
const SECONDS: number = STRIDES * TROT.stride;

const KINDS = {
  /** A person who walks 1.25 m and stops. */
  person: {
    spacing: { x: 1.5, z: 4 }, speed: 0,
    acts: ({ modules: { sdkWalk, sdkFrames }, id, at }: IActs) => [sdkWalk({
      id: `${id}Walks`, person: id, location: LOCATION, from: sdkFrames.moment("start"), at, metres: 1.25, steps: 4, seconds: 0.55, within: 0.02,
    })],
  },
  /**
   * A dog that trots through its place at one speed.
   *
   * At the first and the last moment the left fore and the right hind foot are in the middle of
   * their stance, and the other two pass them in the air. That both feet of a pair go together
   * is a choice of the staging.
   */
  dog: {
    spacing: { x: 1.5, z: 9 }, speed: TROT.speed,
    model: ({ archetypes }: createCast.IModules) =>
      archetypes.AutoMovieArchetypeDog.create({ id: "dog", location: LOCATION, mass: 22 }, 1),
    acts: ({ modules: { motions, sdkFrames }, id }: IActs) => {
      const { beside, moment, near, on, stood } = sdkFrames;
      const start: IAutoMovieInstantReference = moment("start");
      const foot = (limb: string, first: boolean) => {
        const seconds: number = limb.endsWith("Fore") ? TROT.fore : TROT.hind;
        // Where the foot stands follows from where the body is in the middle of its stance.
        const stands = (share: number) => ({
          a: beside(sdkFrames.facing(stood(on(id, limb), start)), { z: share * TROT.stride * TROT.speed }), b: on(id, limb), hold: near(20),
        });
        const [middle, bears]: readonly [number, number] = [first ? 1 : 0.5, seconds / TROT.stride];
        return {
          beside: { ...stands(0), from: start, to: moment("start", seconds / 2) },
          end: {
            id: limb, phase: middle - bears / 2, hangs: !first, limb: null,
            contacts: [{ ...stands(middle), from: 0, to: bears, begin: { over: 0, clear: 0.04 }, end: { over: 0, clear: 0.04 } }],
          },
        } as const;
      };
      const [left, right] = [foot("leftFore", true), foot("rightHind", true)];
      return [motions.AutoMovieMotionPassage.steps({
        id: `${id}Trots`, location: LOCATION, from: start,
        ends: [left.end, right.end, foot("rightFore", false).end, foot("leftHind", false).end], beside: [left.beside, right.beside],
        period: { least: TROT.stride, most: TROT.stride }, count: STRIDES,
        shift: { in: { type: "world" }, by: { position: { x: 0, y: 0, z: TROT.stride * TROT.speed }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        carrier: null, balanced: [],
      })];
    },
  },
  /** A car that rolls straight on at walking pace. */
  car: {
    spacing: { x: 4, z: 12 }, speed: 3,
    model: ({ car }: createCast.IModules) => car("car"),
    acts: ({ compiler, modules: { motions, sdkFrames }, id, model }: IActs) => {
      const gear = compiler.model.product(model!, { type: "runningGear" });
      if (!gear.success) throw new Error(JSON.stringify(gear.errors));
      if (gear.value === null || !("wheels" in gear.value)) throw new Error(`${model!.id} has no wheels.`);
      return gear.value.wheels.map(({ spin }) => motions.AutoMovieMotionContact.roll({
        id: `${id} ${spin} rolls`, location: LOCATION, from: sdkFrames.moment("start"),
        a: sdkFrames.on("floor", "top"), b: sdkFrames.on(id, `${spin}#tread`), way: null, lasts: null,
      }));
    },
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
): IMotionStage {
  const names: string[] = kinds.split("+");
  const cast = names.map((name: string): IMember => {
    if (!Object.hasOwn(KINDS, name)) throw new Error(`No subject ${name}. There are ${Object.keys(KINDS).join(", ")}.`);
    const kind: IKind = KINDS[name as keyof typeof KINDS];
    return { name, kind, model: kind.model?.(modules) ?? null };
  });
  const spacing: IKind["spacing"] = {
    x: Math.max(...cast.map(({ kind }: IMember): number => kind.spacing.x)),
    z: Math.max(...cast.map(({ kind }: IMember): number => kind.spacing.z)),
  };
  const subjects = Array.from({ length: count }, (_: unknown, index: number): ISubject => {
    const member: IMember = cast[index % cast.length]!;
    return { ...member, id: `${member.name}-${index}`, at: { x: spacing.x * (index % COLUMNS), z: spacing.z * Math.floor(index / COLUMNS) } };
  });
  const { sdkFrames, sdkStage, person } = modules;
  const staging: IAutoMovieStaging = sdkStage(compiler, {
    id: "cast", location: LOCATION, end: sdkFrames.moment("start", SECONDS),
    floor: 10 + Math.max(...subjects.flatMap(({ at }: ISubject): number[] => [at.x, at.z])) + spacing.z,
    people: subjects.flatMap(({ id, model, at }: ISubject) => model === null ? [{ id, human: person, at }] : []),
    things: subjects.flatMap(({ id, model, at }: ISubject) => model === null ? [] : [{ id, model, at: { ...at, y: 0 } }]),
    statements: [],
  });
  const bodies: ReadonlyMap<string, IAutoMovieStagingBody> = new Map(staging.bodies.map((body: IAutoMovieStagingBody) => [body.id, body]));
  const speeds: ReadonlyMap<string, number> = new Map(subjects.map(({ id, kind }: ISubject) => [id, kind.speed]));
  return {
    declarations: [...new Set(subjects.map(({ model }: ISubject) => model ?? person))],
    staging: {
      ...staging,
      // Who goes at one speed already has it at the first moment.
      bodies: staging.bodies.map((body: IAutoMovieStagingBody): IAutoMovieStagingBody => {
        const speed: number = speeds.get(body.id) ?? 0;
        return speed === 0 ? body : { ...body, start: { ...body.start!, velocity: { linear: { x: 0, y: 0, z: speed } } } };
      }),
      statements: [
        ...staging.statements,
        ...subjects.flatMap(({ id, kind, model, at }: ISubject): readonly IAutoMovieStagingStatement[] => [
          ...(kind.speed === 0 ? [] : [straight(modules, id, bodies.get(id)!.start!.place, kind.speed)]),
          ...kind.acts({ compiler, modules, id, model, at }),
        ]),
      ],
    },
  };
}

interface IMember {
  readonly name: string;
  readonly kind: IKind;
  readonly model: IAutoMovieModelDeclaration | null;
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

    /** The movements the cast performs. */
    readonly motions: typeof Motions;

    /** The frames that the stagings name, the floor with who stands on it, and a walk. */
    readonly sdkFrames: typeof sdkFrames;
    readonly sdkStage: typeof sdkStage;
    readonly sdkWalk: typeof sdkWalk;

    /** The body of every person. */
    readonly person: IAutoMovieHumanInput;

    /** Declare the car under an id. */
    readonly car: (id: string) => IAutoMovieModelDeclaration;
  }
}

/** The root goes straight ahead from its place at one unchanging speed, to the last moment. */
function straight({ sdkFrames }: createCast.IModules, id: string, { position, rotation }: IAutoMovieRigidTransform, speed: number): IAutoMovieStagingStatement {
  const [start, end] = [sdkFrames.moment("start"), sdkFrames.moment("start", SECONDS)];
  const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: speed };
  return {
    type: "path", id: `${id} goes`, location: LOCATION, during: { type: "interval", from: start, to: end }, pace: { type: "keyed" },
    course: {
      type: "points", frame: sdkFrames.on(id), in: { type: "world" }, attitude: { type: "keyed", keys: [{ at: start, rotation }] },
      points: [{ place: position, at: start, velocity }, { place: { ...position, z: position.z + speed * SECONDS }, at: end, velocity }],
    },
  };
}
