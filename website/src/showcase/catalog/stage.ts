import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieFrameBody,
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
  IAutoMoviePartModel,
  IAutoMovieQuaternion,
  IAutoMovieStagingBodyStart,
  IAutoMovieStagingGroup,
  IAutoMovieStagingPhasePose,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionContact, type IAutoMovieMotionStance } from "@automovie/motions";

/** A person standing on the floor. The heading is in degrees about +Y; an unturned person faces +Z. */
export interface IActor {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/** A model and the state in which the audience first sees it. */
export interface IProp {
  readonly model: IAutoMoviePartModel;
  readonly start?: IAutoMovieStagingBodyStart;
  readonly fixed?: boolean;
}

/** One example: who and what is on the floor, what happens, and where the viewer stands at first. */
export interface ISceneRecipe {
  readonly actors: readonly IActor[];
  readonly props?: readonly IProp[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly end: IAutoMovieInstantReference;
  readonly camera: { readonly eye: IAutoMovieVector3; readonly target: IAutoMovieVector3 };
}

export function mark(id: string, offset?: number): IAutoMovieInstantNamed {
  return offset === undefined ? { type: "instant", id } : { type: "instant", id, offset };
}

export function frame(body: string, part?: string): IAutoMovieFrameBody {
  return part === undefined ? { type: "body", body } : { type: "body", body, frame: part };
}

export const START = mark("start");
export const FLOOR = frame("floor", "top");
export const FREE: IAutoMovieMotionStance = {
  bearings: [], named: [], joints: [], free: [], root: null,
};

/** Left and right leg chains for phase-posed human showcase recipes. */
export const LEG_CHAINS: readonly IAutoMovieStagingPhasePose.IChain[] = [
  {
    upper: "leftUpperLeg",
    bend: "leftLowerLeg",
    end: "leftFoot",
    pole: { x: 0, y: 0, z: 1 },
    sites: ["leftSole"],
  },
  {
    upper: "rightUpperLeg",
    bend: "rightLowerLeg",
    end: "rightFoot",
    pole: { x: 0, y: 0, z: 1 },
    sites: ["rightSole"],
  },
];

export function turn(degrees: number): IAutoMovieQuaternion {
  const half = degrees * Math.PI / 360;
  return { x: 0, y: AutoMovieGeometryMath.sin(half), z: 0, w: AutoMovieGeometryMath.cos(half) };
}

export function place(x: number, y: number, z: number, facing = 0): IAutoMovieStagingBodyStart {
  return { in: { type: "world" }, place: { position: { x, y, z }, rotation: turn(facing) } };
}

/** Keep both planted soles in their initial floor frames until another act takes over. */
export function stand(id: string): IAutoMovieStagingGroup {
  const kept = { type: "kept", at: START } as const;
  const sole = (site: string) => ({
    a: FLOOR,
    b: frame(id, site),
    hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept },
  });
  return AutoMovieMotionContact.bear({
    id: id + "Support",
    from: START,
    lasts: null,
    pose: FREE,
    ends: [sole("leftSole"), sole("rightSole")],
  });
}
