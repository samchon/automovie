import type { IClearanceReader } from "../clearance/IClearanceReader";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseChains } from "./ILooseChains";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseLayout } from "./ILooseLayout";
import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseShapes } from "./ILooseShapes";
import type { ILooseWall } from "./ILooseWall";
import type { ILooseWeave } from "./ILooseWeave";
import type { IPiercedCache } from "./IPiercedCache";
import type { ISunkenCache } from "./ISunkenCache";

/**
 * Search trees of a request, with the orders, layouts and rest shapes that its spans have in common.
 *
 * All spans share them while the meshes and cords stay. A tree that was built once serves every later place, because it
 * is only fitted to the boxes there.
 */
export interface ILooseTrees {
  /** For one immutable list, its original positions by query box and solid. */
  candidates?: WeakMap<readonly object[], ReadonlyMap<number, ReadonlyMap<number, number[]>>>;

  /** Material rules survive changes in pins until a contact starts or ends. */
  meshRules?: {
    readonly contacts: ILooseCase["props"]["contacts"];
    readonly matters: ILooseCase["matters"];
    readonly solids: ILooseCase["solids"];
    readonly links: ILooseCase["links"];
    readonly radii: ILooseCase["radii"];
    readonly start: number;
    readonly end: number;
    readonly walls: Map<number, ILooseWall>;
    readonly crosses: Map<number, ILooseCross>;
    readonly passes: Map<number, ILooseCross>;
    readonly targets: readonly (readonly number[])[];
    readonly maxRadius: number;
  };

  /** Tree over all solids. */
  readonly solidTreeCache: { tree: IBoxTree | null };

  /** Last exact rigid clearance per ordered pair. No manifold or transported reading survives a frame here. */
  rigidGaps?: Map<number, {
    readonly reader: IClearanceReader;
    readonly poses: Float64Array;
    readonly near: number;
    readonly reading: ILooseGap["reading"];
  }>;

  /** Boxes and tree of the pieces of all cords. */
  readonly pieceTree: NonNullable<ILooseWeave["treeCache"]>;

  /** How these pieces hang together. */
  readonly chains: ILooseChains;

  /** Orders of elimination by what pushes each other, the ones used last at the end. */
  readonly layouts: Map<string, ILooseLayout>;

  /** The order in which each sheet and volume was solved last, both ways, with the points that were held then. */
  readonly orders: Map<number, {
    readonly held: ReadonlySet<number>;
    readonly order: ILooseMeshOrder;
    readonly reversed: ILooseMeshOrder;
  }>;

  /** Trees over the triangles and edges of each matter that may meet another. */
  readonly searchCache: ILooseMeshSpan["searchCache"];

  /** Rest shapes of sheets and volumes. */
  readonly shapes: ILooseShapes;

  /** What each sheet has of the rest shape that was read last. */
  readonly sheetMatterCache: ILooseMeshSpan["sheetMatterCache"];

  /** Tree over the triangles of parts that may meet, for edges that go through them. */
  readonly piercedCache: IPiercedCache;

  /** The same of parts that pass each other against a force. */
  readonly passedCache: IPiercedCache;

  /** Trees over the cells of volumes that others pass. */
  readonly sunkenCache: ISunkenCache;
}
