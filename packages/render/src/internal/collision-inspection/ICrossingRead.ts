import type { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";

/** The drawn surface of a part as physics judges it, or why it is not at hand. */
export type ICrossingRead =
  | ICrossingRead.IReady
  | { readonly success: false; readonly type: "budget" | "incomplete" };
export namespace ICrossingRead {
  /** A surface at its place. */
  export interface IReady {
    readonly success: true;

    /** The placed surface. */
    readonly surface: AutoMoviePhysicsSurfaceCrossing.ISurface;

    /**
     * The joints of the surface by their numbers and the number of each vertex. A vertex
     * without one has -1. `null` where no vertex has one.
     */
    readonly joints: () => IJoints | null;

    /** 1 for each vertex that the part owns and 0 for others, or `null` when it owns all. */
    readonly owned: Uint8Array | null;
  }

  /** The dominant joint of each vertex. */
  export interface IJoints {
    /** The number of each joint. */
    readonly numbers: ReadonlyMap<string, number>;

    /** The number of the joint of each vertex. */
    readonly labels: Int32Array;
  }
}
