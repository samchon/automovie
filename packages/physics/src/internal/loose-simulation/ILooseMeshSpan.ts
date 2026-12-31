import type { IClearanceSolid } from "../clearance/IClearanceSolid";
import type { IClearanceWorkspace } from "../clearance/IClearanceWorkspace";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseWall } from "./ILooseWall";
import type { IPreparedSheetMatter } from "./IPreparedSheetMatter";
import type { IPiercedCache } from "./IPiercedCache";
import type { ISunkenCache } from "./ISunkenCache";
import type { prepareSheetSupports } from "./prepareSheetSupports";

/** What holds for sheets and volumes between two known seconds. */
export interface ILooseMeshSpan {
  /** World targets of sheets supported over this span. */
  readonly supports?: ReturnType<typeof prepareSheetSupports>;

  /** Every point of theirs with every solid that it may meet (empty when broadphase builds active pairs on demand). */
  readonly pairs: readonly ILoosePair[];

  /** Non-led mesh points that may collide with solids. */
  readonly activePoints: Uint32Array;

  /** Total potential (point, solid) pairs for operation-budget accounting. */
  readonly pairCount: number;

  /** Precomputed inverse masses with ties and pins zeroed. */
  readonly lightness: Float64Array;

  /** Precomputed led-point flags (`lightness[p] === 0`). */
  readonly led: readonly boolean[];

  /** Maximum point collision radius across all points. */
  readonly maxRadius: number;

  /** Every sheet and volume with every solid that it does not pass freely, by its number times the count of all solids plus that of the solid. */
  readonly walls: ReadonlyMap<number, ILooseWall>;

  /** Each solid as its distance from a triangle is read, or `null` for one whose points tell everything or that has no distance. */
  readonly solids: readonly (IClearanceSolid | null)[];

  /** Buffers for these distances. */
  readonly work: IClearanceWorkspace;

  /** Every two matters with a sheet or a volume among them that do not pass each other freely, by the first times the count of all matters plus the second. */
  readonly crosses: ReadonlyMap<number, ILooseCross>;

  /** The same for every two that pass each other against a stated force. */
  readonly passes: ReadonlyMap<number, ILooseCross>;

  /** Holds that act and that have one point on what leads. Such a point goes with it. */
  readonly pins: readonly ILooseMeshSpan.IPin[];

  /** Numbers of all others that act and have a point of a sheet or a volume. */
  readonly holds: readonly number[];

  /** Permanent point pairs to check after contacts have moved their ends. */
  readonly pairsHeld?: readonly number[];

  /** The order in which each matter is solved. Cords have an empty one. */
  readonly orders: readonly ILooseMeshOrder[];

  /** Precomputed reversed cell/thread solve orders for alternating sweeps. */
  readonly reversedOrders: readonly ILooseMeshOrder[];

  /** The sheets and volumes at their rest shape of a second. */
  readonly shape: (second: number) => ILooseMeshShape;

  /** Persistent refittable solid AABB tree reused across substeps. */
  readonly solidTreeCache: { tree: IBoxTree | null };

  /** Persistent refittable per-matter mesh AABB trees and box buffers reused across Verlet rebuilds. */
  readonly searchCache: {
    facetTree: IBoxTree | null;
    edgeTree: IBoxTree | null;
    facetBoxes: Float64Array;
    edgeBoxes: Float64Array;
    pointBoxes: Float64Array;
    matterCount: number;
    matterFacetIds: (Uint32Array | null)[];
    matterFacetTrees: (IBoxTree | null)[];
    matterFacetBoxes: (Float64Array | null)[];
    matterFacetWide: (Float64Array | null)[];
    matterEdgeIds: (Uint32Array | null)[];
    matterEdgeTrees: (IBoxTree | null)[];
    matterEdgeBoxes: (Float64Array | null)[];
    matterEdgeLong: (Float64Array | null)[];
    crosses?: ReadonlyMap<number, ILooseCross>;
    partners?: number[][];
    asks?: boolean[];
    /** For each matter the number of its group. Pairs never join two groups. */
    groups?: Int32Array;
  };

  /** Per-sheet prepared thread stiffness/retardation and single-cell masks cached per rest shape. */
  readonly sheetMatterCache: ({
    shape: ILooseSheet;
    prepared: IPreparedSheetMatter;
  } | null)[];

  /** Reusable refittable trees for `listPierced` over what may meet, and for it and `listSunken` over what passes. */
  readonly piercedCache?: IPiercedCache;
  readonly passedCache?: IPiercedCache;
  readonly sunkenCache?: ISunkenCache;
}
export namespace ILooseMeshSpan {
  /** A point that goes with something that leads. */
  export interface IPin {
    /** Number of the hold. */
    readonly hold: number;

    /** Number of the point. */
    readonly point: number;

    /** Whether the point is the first end of the hold. */
    readonly first: boolean;
  }
}
