import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieMesh,
  IAutoMoviePlantingArrangement,
  IAutoMoviePlantingDetail,
  IAutoMoviePlantingState,
} from "@automovie/interface";
import type * as THREE from "three";

/**
 * A grown plant and where its members stand, drawn as instanced meshes.
 * Optional materials are borrowed; absent materials are created and owned by the
 * returned planting object.
 */
export interface IAutoMovieRenderBuildPlantingObjectProps {
  /**
   * Derived local branches, leaves, domain and growth stage; numerical
   * admission belongs to the plant owner.
   */
  plant: IAutoMoviePlantingState;

  /**
   * Admitted member placements and rejected-slot metadata, with full
   * translation/quaternion/per-axis scale.
   */
  arrangement: IAutoMoviePlantingArrangement;

  /**
   * How finely the plant is drawn at each size, finest first, in strictly
   * descending `minimumPixels` with 0 on the last. The first is drawn until the
   * planting object reads a camera.
   *
   * @minItems 1
   */
  levels: readonly IAutoMovieRenderBuildPlantingObjectProps.ILevel[];

  /**
   * The leaf of `IAutoMovieMeshPlanting.IProps`, a blade folded on its midrib
   * when absent.
   */
  leaf?: IAutoMovieMesh;

  /**
   * Borrowed wood material; absence creates an owned opaque default.
   */
  branchMaterial?: THREE.Material;

  /**
   * Borrowed leaf material; absence creates an owned double-sided default.
   */
  leafMaterial?: THREE.Material;
}

/** Parts of the inputs. */
export namespace IAutoMovieRenderBuildPlantingObjectProps {
  /** One level of detail and the smallest size it is drawn at. */
  export interface ILevel
    extends Pick<IAutoMovieCompiledFormationLod, "tier" | "minimumPixels" | "deadband"> {
    /** How finely the plant is drawn. */
    detail: IAutoMoviePlantingDetail;
  }
}
