import type { PhysicalBalanceTypes } from "../../physics/dynamics/PhysicalBalanceTypes";
import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";

export function plantedPhysicalDisturbanceResponse(
  scope: PhysicalDisturbanceResponse.IResponse,
): PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] {
  return scope.contacts[scope.contacts.length - 1]!.feet.map(
    (
      index: number,
    ): PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot =>
      scope.placed[index]!,
  );
}
