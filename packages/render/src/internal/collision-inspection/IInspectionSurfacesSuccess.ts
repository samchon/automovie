import type { IInspectionSurfacesSnapshot } from "./IInspectionSurfacesSnapshot";

export interface IInspectionSurfacesSuccess {
  /**
   * The surfaces were read.
   */
  success: true;

  /**
   * The surfaces, the meshes left out and the triangles read.
   */
  value: IInspectionSurfacesSnapshot;
}
