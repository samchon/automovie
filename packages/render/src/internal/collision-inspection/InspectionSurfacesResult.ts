import type { IInspectionSurfacesFailure } from "./IInspectionSurfacesFailure";
import type { IInspectionSurfacesSuccess } from "./IInspectionSurfacesSuccess";

/**
 * The snapshot, or why it was not taken.
 */
export type InspectionSurfacesResult = IInspectionSurfacesSuccess | IInspectionSurfacesFailure;
