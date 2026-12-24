import type {
  IAutoMovieGeometryError,
  IAutoMoviePlantingMeshPlan,
  IAutoMovieResult,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderBuildPlantingObjectProps } from "./IAutoMovieRenderBuildPlantingObjectProps";

/**
 * A viewer-owned planting cluster: at each level of detail one instanced mesh of
 * the plant's whole wood and one of its leaves, one instance per member.
 */
export interface IAutoMovieRenderPlantingObject {
  /** Add this group to the current scene. */
  object: THREE.Group;

  /** The levels, finest first. Only one is visible at a time. */
  levels: readonly IAutoMovieRenderPlantingObject.ILevel[];

  /**
   * Show the level for one plant's projected size at the middle of the bed, as
   * instance sets choose theirs.
   *
   * @param camera The camera about to draw.
   * @param viewportHeight Height of its picture, pixels.
   */
  update: (camera: THREE.PerspectiveCamera, viewportHeight: number) => void;

  /**
   * Draw other inputs in the same group. Wood whose branches and detail stay as
   * they were keeps its geometry, so do leaves, and both do when only the
   * placements or the materials change.
   *
   * @param props The complete new inputs.
   * @returns The levels, with a finding when there is none to draw. A null value
   *   comes with the finding at the input refused, and leaves the group as it was.
   */
  edit: (
    props: IAutoMovieRenderBuildPlantingObjectProps,
  ) => IAutoMovieResult<
    readonly IAutoMovieRenderPlantingObject.ILevel[],
    IAutoMovieGeometryError,
    readonly IAutoMovieRenderPlantingObject.ILevel[] | null
  >;

  /** Release geometries, and the materials this object created. */
  dispose: () => void;
}

/** Parts of the planting object. */
export namespace IAutoMovieRenderPlantingObject {
  /** One level of detail as it is drawn. */
  export interface ILevel
    extends Pick<
      IAutoMovieRenderBuildPlantingObjectProps.ILevel,
      "tier" | "minimumPixels" | "deadband"
    > {
    /** What one member of this level draws. */
    plan: IAutoMoviePlantingMeshPlan;

    /** The wood, one instance per member; hidden while it has no triangle. */
    wood: THREE.InstancedMesh;

    /** The leaves, one instance per member; hidden while it has no triangle. */
    leaves: THREE.InstancedMesh;
  }
}
