import type * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import type { ICollisionPartRead } from "./ICollisionPartRead";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";

/** One drawn mesh that gives many collision parts: its instances or the solids that enclose it. */
export interface IPersistentCollisionBatch {
  readonly mesh: THREE.Mesh;

  /** Entity path of the mesh, the prefix of parts without a source of their own. */
  readonly path: string;

  /** Whether its parts are the solids that enclose it. */
  readonly capsules: boolean;

  /** Entries of its parts by part identity. */
  readonly members: Map<string, IPersistentBodyProxy>;

  /** Parts read anew at the last synchronization, by identity. */
  readonly fresh: Map<string, ICollisionPartRead>;

  /** What every part depends on, null before the first reading. */
  shared: IPersistentCollisionBatch.IShared | null;

  /** Placement of each instance in the mesh's frame, sixteen numbers each. */
  placements: Float64Array;

  /** Whether each instance draws anything. */
  drawn: boolean[];
}
export namespace IPersistentCollisionBatch {
  /** The state that all parts of a batch share. */
  export interface IShared {
    /** Record the generator bound to the mesh. */
    readonly source: object | undefined;

    /** Reading of the mesh's geometry at its version. */
    readonly rigid: IRigidGeometry | undefined;

    /** Why the drawn surface cannot be read, or undefined when it can. */
    readonly unread: string | undefined;

    /** World matrix, then the instance count and slots or the enclosing solids. */
    readonly numbers: readonly number[];
  }
}
