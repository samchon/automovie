import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";

/** Bind a floor frame for a frame point's world x and z, the local inverse. */
export function preparePlanarPolygonWorld(
  frame: PhysicalPlanarPolygon.IFrame,
): (
  point: PhysicalPlanarPolygon.IPoint,
) => PhysicalPlanarPolygon.IWorldResult {
  const ox: number = frame.origin.x;
  const oz: number = frame.origin.z;
  const fx: number = frame.forward.x;
  const fz: number = frame.forward.z;
  return (
    point: PhysicalPlanarPolygon.IPoint,
  ): PhysicalPlanarPolygon.IWorldResult => ({
    x: ox + point.x * fx + point.y * fz,
    z: oz + point.x * fz - point.y * fx,
  });
}
