import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieFrameBody,
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
  IAutoMovieStagingBody,
  IAutoMovieStagingBodyStart,
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionContact, type IAutoMovieMotionStance } from "@automovie/motions";

/** A direction in degrees about +Y. The unturned actor faces +Z. */
export interface IActor {
  readonly id: string;
  readonly x: number;
  /** Standing plane in world metres. Defaults to world Y zero. */
  readonly y?: number;
  readonly z: number;
  readonly facing: number;
  readonly values?: readonly IAutoMovieStagingValue[];
}

/** The model and the state in which the audience first sees it. */
export interface IProp {
  readonly model: IAutoMovieModelDeclaration;
  /** When the prop is present on stage. Outside it the model can neither draw nor make contact. */
  readonly exists?: IAutoMovieStagingBody["exists"];
  readonly start?: IAutoMovieStagingBodyStart;
  readonly fixed?: boolean;
  readonly simulates?: readonly string[];
}

/** A beat in staging time. Each event names an instant in the statements. */
export interface ISceneRecipe {
  /** Height of the fixed deck in world metres. Defaults to world Y zero. */
  readonly floorY?: number;
  readonly actors: readonly IActor[];
  readonly props?: readonly IProp[];
  readonly bodies?: readonly IAutoMovieStagingBody[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly end: IAutoMovieInstantReference;
  readonly events: readonly { readonly id: string; readonly label: string }[];
  readonly checks: readonly string[];
  readonly camera?: { readonly eye: IAutoMovieVector3; readonly target: IAutoMovieVector3 };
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
  bearings: [], balanced: [], named: [], joints: [], free: [], root: null,
};

export function turn(degrees: number): IAutoMovieQuaternion {
  const half = degrees * Math.PI / 360;
  return { x: 0, y: AutoMovieGeometryMath.sin(half), z: 0, w: AutoMovieGeometryMath.cos(half) };
}

export function place(x: number, y: number, z: number, facing = 0): IAutoMovieStagingBodyStart {
  return { in: { type: "world" }, place: { position: { x, y, z }, rotation: turn(facing) } };
}

/** Keep both planted soles in their initial floor frames until another act takes over. */
export function stand(id: string, until?: IAutoMovieInstantReference): IAutoMovieStagingGroup {
  const kept = { type: "kept", at: START } as const;
  const sole = (site: string) => ({
    a: FLOOR,
    b: frame(id, site),
    hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept },
  });
  return AutoMovieMotionContact.bear({
    id: id + "Support",
    from: START,
    lasts: until ?? null,
    pose: FREE,
    balanced: [id],
    ends: [sole("leftSole"), sole("rightSole")],
  });
}
