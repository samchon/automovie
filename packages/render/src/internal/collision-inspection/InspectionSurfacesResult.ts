import type { IInspectionSurfacesSuccess } from "./IInspectionSurfacesSuccess";
import type { IInspectionSurfacesFailure } from "./IInspectionSurfacesFailure";

/**
 * The snapshot, or why it was not taken.
 */
export type InspectionSurfacesResult = IInspectionSurfacesSuccess | IInspectionSurfacesFailure;
