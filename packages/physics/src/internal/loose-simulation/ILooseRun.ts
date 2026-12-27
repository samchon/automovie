import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseGlue } from "./ILooseGlue";
import type { ILooseLever } from "./ILooseLever";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseRoom } from "./ILooseRoom";
import type { ILooseState } from "./ILooseState";
import type { ILooseSum } from "./ILooseSum";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseWall } from "./ILooseWall";

/** One small step over all sheets and volumes, with everything that its parts share. */
export interface ILooseRun {
  /** The request. */
  readonly one: ILooseCase;

  /** What holds for the sheets and volumes. */
  readonly meshes: ILooseMeshSpan;

  /** The places, forces and bodies that it works on. */
  readonly sweep: ILooseSweep;

  /** The state at its begin. */
  readonly from: ILooseState;

  /** The marks, anchors and overlaps at its end, which are written. */
  readonly kept: Pick<ILooseState, "marks" | "anchors" | "sunk">;

  /** Second of its end. */
  readonly end: number;

  /** The link of each solid at the begin, and at the end without what the small step moves it. */
  readonly frames: readonly (readonly [Float64Array, Float64Array])[];

  /** Half of the matter around each point now, metres. */
  readonly radii: Float64Array;

  /** How far points are from the solids at least. */
  readonly room: ILooseRoom;

  /** Metres by which each point still lies in a solid, by slot. */
  readonly left: Map<number, number>;

  /** What sticks. It is written. */
  readonly glues: ILooseGlue[];

  /** What matters and solids do to each other, each material of a matter for itself. */
  readonly touches: Map<ILooseWall, ILooseSum>;

  /** What two matters do to each other, each two of their materials for themselves. */
  readonly laps: Map<ILooseCross, ILooseSum>;

  /** Touches that part again behind the step. */
  readonly bounces: ILooseRun.IBounce[];

  /** Matters and solids that stuck and let go, with their statement and the place where they did. */
  readonly loosened: { readonly cord: number; readonly solid: number; readonly statement: number; readonly place: readonly [number, number, number] }[];

  /** Keys of matters that stuck to each other and let go, with the place where they did. */
  readonly unlapped: { readonly key: number; readonly place: readonly [number, number, number] }[];

  /**
   * Receives the nearest place of each triangle that touches a solid that stands still, or lacks no more than `within` metres
   * to it, and behind it the `kept` places of the same pair, told anew where they are now.
   */
  readonly leans?: {
    readonly within: number;
    readonly list: ILooseRun.ILean[];
    readonly kept?: ReadonlyMap<number, readonly ILooseRun.ILean[]>;
  };

  /** Precomputed link poses shared across readWalls and pressFacets within this substep. */
  poses?: Float64Array;

  /** Precomputed solid AABBs shared across readWalls and pressFacets within this substep. */
  solidBoxes?: Float64Array;

  /** Persistent refitted solid AABB BVH shared across readWalls and pressFacets within this substep. */
  solidTree?: IBoxTree | null;
}
export namespace ILooseRun {
  /** A place of a triangle that has to stay on the outer side of a plane. */
  export interface ILean {
    /** Number of the pair of both. */
    readonly pair: number;

    readonly points: readonly number[];
    readonly shares: readonly number[];

    /** Unit way out of the solid. */
    readonly up: readonly [number, number, number];

    /** Metres from the origin along that way that the place has at least. */
    readonly need: number;

    /** Metres by which it was farther out than that when it was told, below 0 where it lay deeper. */
    readonly gap: number;

    /** Share of that push with which the solid holds it along itself at most. */
    readonly friction: number;

    /** Newtons with which the solid was found to bear it there, if that was asked. */
    push?: number;

    /** Newtons along each axis with which the solid was found to hold it along itself. */
    pull?: Float64Array;
  }

  /** A touch that parts with a share of the speed with which both met. */
  export interface IBounce {
    /** What moves. */
    readonly lever: ILooseLever;

    /** Number of the solid that is led on the second side, or -1. */
    readonly solid: number;

    /** Unit direction in which the first side leaves. */
    readonly up: readonly [number, number, number];

    /** Metres per second at which both part. */
    readonly parts: number;

    /** The sum to which its push belongs, and whether the second side of that sum is the first one here. */
    readonly sum: ILooseSum;
    readonly turned: boolean;
  }
}
