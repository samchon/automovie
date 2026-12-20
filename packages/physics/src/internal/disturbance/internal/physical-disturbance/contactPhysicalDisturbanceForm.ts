import type { PhysicalSupportSpanContacts } from "../../physics/contact/PhysicalSupportSpanContacts";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import { outlinePhysicalDisturbanceForm } from "./outlinePhysicalDisturbanceForm";

export function contactPhysicalDisturbanceForm(
  foot: PhysicalDisturbanceForm.Foot,
): PhysicalSupportSpanContacts.IContact {
  return { bone: foot.bone, points: outlinePhysicalDisturbanceForm(foot) };
}
