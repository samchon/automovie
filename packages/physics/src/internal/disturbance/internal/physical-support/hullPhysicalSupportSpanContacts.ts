import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalSupportSpanContacts } from "../../physics/contact/PhysicalSupportSpanContacts";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { toPhysicalSupportSpanContactsLocal } from "./toPhysicalSupportSpanContactsLocal";

export function hullPhysicalSupportSpanContacts(
  contacts: readonly PhysicalSupportSpanContacts.IContact[],
): PhysicalPlanarPolygon.IPoint[] {
  return planarPolygonHull(
    contacts.flatMap(
      (
        contact: PhysicalSupportSpanContacts.IContact,
      ): PhysicalPlanarPolygon.IPoint[] =>
        contact.points.map(
          (
            p: { x: number; z: number },
          ): PhysicalPlanarPolygon.IPoint =>
            toPhysicalSupportSpanContactsLocal(p),
        ),
    ),
  );
}
