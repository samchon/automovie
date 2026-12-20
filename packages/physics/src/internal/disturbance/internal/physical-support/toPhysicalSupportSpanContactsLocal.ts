import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD } from "./PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD";

/** Read a world point in the world-aligned frame. */
export const toPhysicalSupportSpanContactsLocal: (
  point: PhysicalPlanarPolygon.ILocalPoint,
) => PhysicalPlanarPolygon.IPoint =
  preparePlanarPolygonLocal(PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD);
