import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import { hullPhysicalSupportSpanContacts } from "../physical-support/hullPhysicalSupportSpanContacts";
import { contactPhysicalDisturbanceForm } from "./contactPhysicalDisturbanceForm";

export function supportPhysicalDisturbanceResponseOf(
  feet: readonly PhysicalDisturbanceForm.Foot[],
): PhysicalPlanarPolygon.IPoint[] {
  return hullPhysicalSupportSpanContacts(
    feet.map(contactPhysicalDisturbanceForm),
  );
}
