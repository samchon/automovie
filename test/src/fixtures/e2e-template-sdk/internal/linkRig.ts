import type {
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * State a tree of links that lie along the axes of the model at rest and turn about nothing.
 *
 * A page loads it too, so it imports no module of Node.
 */
export function linkRig(rows: readonly linkRig.IRow[]): IAutoMovieSkinRig {
  const root = rows.find(({ parent }): boolean => parent === null);
  if (root === undefined) throw new Error("No link is the root.");
  return {
    root: { position: { ...root.position }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    rig: {
      type: "rig",
      id: "rig",
      links: rows.map(({ id }): IAutoMovieRigLink => ({ id, mass: null, solids: [] })),
      joints: rows.flatMap(({ id, parent, position }): IAutoMovieRigJoint[] =>
        parent === null
          ? []
          : [{
              id, parent, child: id,
              frame: { position: { ...position }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
              motion: { type: "axes", axes: [] },
            }]),
    },
  };
}

/** What {@link linkRig} reads. */
export declare namespace linkRig {
  /** One link of the tree. */
  export interface IRow {
    readonly id: string;

    /** The link that carries it, or `null` for the root. */
    readonly parent: string | null;

    /** Metres from its parent, and from the origin of the model for the root. */
    readonly position: IAutoMovieVector3;
  }
}
