import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";

export const PHYSICAL_SUPPORT_SPAN_CONTACTS_WORLD: PhysicalPlanarPolygon.IFrame = {
  origin: { x: 0, z: 0 },
  forward: { x: 0, z: 1 },
};
