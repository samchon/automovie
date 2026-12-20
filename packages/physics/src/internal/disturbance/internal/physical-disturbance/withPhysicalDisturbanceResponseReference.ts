import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";

export function withPhysicalDisturbanceResponseReference(
  scope: PhysicalDisturbanceResponse.IResponse,
  reference: PhysicalDisturbanceForm.IReference,
): PhysicalDisturbanceResponse.IResponse {
  return {
    ...scope,
    motion: scope.support.follow(reference),
  };
}
