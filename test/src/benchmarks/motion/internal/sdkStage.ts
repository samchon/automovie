import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieInstantReference,
  IAutoMovieModelDeclaration,
  IAutoMoviePartModel,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SDK_STAGE_TOLERANCE } from "./SDK_STAGE_TOLERANCE";
import { sdkFrames } from "./sdkFrames";

/**
 * Submit the people and things of a staging to a session and stand them on a level floor.
 *
 * The floor is the body `floor`. Its site `top` lies at the origin of the world with the axes
 * of the world. The first moment is `start`, at second 0. Several bodies may share one
 * declaration when each states its own id.
 *
 * @throws An error that lists the findings of a declaration that was refused.
 */
export function sdkStage(
  compiler: AutoMovieCompiler,
  props: sdkStage.IProps,
): IAutoMovieStaging {
  const { id, floor = 20, people = [], things = [], blocks = [], end, statements } = props;
  const declared = compiler.replace([...new Set([
    ...people.map(({ human }) => human),
    ...things.map(({ model }) => model),
  ])]);
  if (!declared.success) throw new Error(JSON.stringify(declared.errors));
  return {
    type: "staging",
    id,
    end,
    tolerance: SDK_STAGE_TOLERANCE,
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    bodies: [
      block({
        id: "floor",
        half: { x: floor, y: 0.5, z: floor },
        top: upright({ x: 0, z: 0 }),
      }),
      ...blocks.map(block),
      ...people.map(standing),
      ...things.map((thing) => lying(compiler, thing)),
    ],
    statements: [
      {
        type: "instant",
        id: "start",
        at: { type: "second", second: 0 },
      },
      ...statements,
    ],
  };
}
/** What a stage holds. */
export declare namespace sdkStage {
  /** Who and what there is, and what happens. */
  export interface IProps {
    readonly id: string;

    /** Metres from the origin to each edge of the floor. 20 when absent. */
    readonly floor?: number;
    readonly people?: readonly IPerson[];
    readonly things?: readonly IThing[];
    readonly blocks?: readonly IBlock[];

    /** When it is over. */
    readonly end: IAutoMovieInstantReference;
    readonly statements: readonly IAutoMovieStagingStatement[];
  }

  /** A place in metres and a heading in degrees. At 0 one faces `+Z`, at 90 `+X`. */
  export interface ISpot {
    readonly x: number;
    readonly z: number;
    readonly facing?: number;
  }

  /** A person who stands with hanging arms at first. */
  export interface IPerson {
    /** Id of the body. That of the human when absent. */
    readonly id?: string;
    readonly human: IAutoMovieHumanInput;
    readonly at: ISpot;
  }

  /** A thing and where its origin is at first. */
  export interface IThing {
    /** Id of the body. That of the model when absent. */
    readonly id?: string;
    readonly model: IAutoMovieModelDeclaration | IAutoMoviePartModel;

    /** `null`, a statement places it from the first moment on. */
    readonly at: (ISpot & { readonly y: number }) | null;

    /** Whether nothing moves it. */
    readonly fixed?: boolean;
  }

  /** A box that stands still. The middle of its upper face is its site `top`. */
  export interface IBlock {
    readonly id: string;

    /** Half of each edge, metres. */
    readonly half: IAutoMovieVector3;

    /** Its site `top` in the world. `+Y` points out of the box. */
    readonly top: IAutoMovieRigidTransform;
  }
}

/** The left sole is on the floor, a hand's breadth beside the place, and the body follows from there. */
function standing(
  { human, at, id = human.id }: sdkStage.IPerson,
): IAutoMovieStagingBody {
  const { beside, facing, on } = sdkFrames;
  const { x, z, facing: turn = 0 } = at;
  return {
    id,
    rig: { type: "reference", target: "human", id: human.id },
    start: {
      in: facing(
        beside(beside(on("floor", "top"), { x, z, turn }), { x: 0.1, z: 0.04 }),
      ),
      frame: "leftSole",
      place: upright({ x: 0, z: 0 }),
    },
  };
}

/** The origin of the model is at the place, and its root where it rests from there. */
function lying(
  compiler: AutoMovieCompiler,
  { model, at, fixed, id = model.id }: sdkStage.IThing,
): IAutoMovieStagingBody {
  const body: IAutoMovieStagingBody = {
    id,
    rig: { type: "reference", target: model.type, id: model.id },
    ...(fixed === undefined ? {} : { fixed }),
  };
  if (at === null) return body;
  const entity = compiler.model.product(model, { type: "entity" });
  if (!entity.success) throw new Error(JSON.stringify(entity.errors));
  // A model without joints has no entity, and its root is its origin.
  const rest: IAutoMovieRigidTransform | undefined = entity.value?.root.frame;
  const placed: IAutoMovieRigidTransform = upright(at);
  return {
    ...body,
    start: {
      in: { type: "world" },
      place: rest === undefined
        ? placed
        : AutoMovieGeometryRigidTransform.prepareCompose(placed)(rest),
    },
  };
}

function block({ id, half, top }: sdkStage.IBlock): IAutoMovieStagingBody {
  const { x, y, z } = half;
  const still: IAutoMovieRigidTransform = upright({ x: 0, z: 0 });
  return {
    id,
    fixed: true,
    start: { in: { type: "world" }, place: top },
    rig: {
      type: "rig",
      id,
      materials: [{ id: "wood", friction: 0.6, restitution: 0, compliance: 0 }],
      links: [
        {
          id: "slab",
          mass: null,
          solids: [
            {
              kind: "box",
              id: "hull",
              material: "wood",
              halfExtents: half,
              transform: { ...still, position: { x: 0, y: -y, z: 0 } },
            },
          ],
        },
      ],
      sites: [
        {
          id: "top",
          material: "wood",
          on: { type: "link", id: "slab", frame: still },
          surface: {
            type: "patch",
            outline: [
              { x: -x, z: -z },
              { x, z: -z },
              { x, z },
              { x: -x, z },
            ],
          },
        },
      ],
    },
  };
}

function upright(
  { x, y = 0, z, facing = 0 }: sdkStage.ISpot & { readonly y?: number },
): IAutoMovieRigidTransform {
  const half: number = (facing * Math.PI) / 360;
  return {
    position: { x, y, z },
    rotation: { x: 0, y: AutoMovieGeometryMath.sin(half), z: 0, w: AutoMovieGeometryMath.cos(half) },
  };
}
