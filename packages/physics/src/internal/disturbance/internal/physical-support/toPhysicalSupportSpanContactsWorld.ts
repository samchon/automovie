import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD } from "./PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD";

/** Read a world-aligned frame point back in the world. */
export const toPhysicalSupportSpanContactsWorld: (
  point: PhysicalPlanarPolygon.IPoint,
) => PhysicalPlanarPolygon.IWorldResult =
  preparePlanarPolygonWorld(PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD);
