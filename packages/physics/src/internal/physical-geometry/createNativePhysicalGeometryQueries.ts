import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";

import { projectNativePhysicalGeometry } from "./projectNativePhysicalGeometry";
import { readNativePhysicalGeometryContact } from "./readNativePhysicalGeometryContact";
import { readNativePhysicalGeometryMinimumY } from "./readNativePhysicalGeometryMinimumY";

/** Give a caller its own set of the package's shape queries. */
export function createNativePhysicalGeometryQueries(): IAutoMoviePreparePhysicalGeometry.IQueries {
  return {
    contact: readNativePhysicalGeometryContact,
    minimumY: readNativePhysicalGeometryMinimumY,
    project: projectNativePhysicalGeometry,
  };
}
