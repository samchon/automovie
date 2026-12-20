import type { PhysicalDisturbanceFollow } from "../../physics/dynamics/PhysicalDisturbanceFollow";
import { preparePhysicalDisturbanceFollowSupportFollow } from "./preparePhysicalDisturbanceFollowSupportFollow";

export function preparePhysicalDisturbanceFollow(
  prepared: Pick<PhysicalDisturbanceFollow.IFollowInput, "reference" | "support" | "omega">,
): PhysicalDisturbanceFollow.IPreparedFollow {
  const { omega, support, reference } = prepared;
  return preparePhysicalDisturbanceFollowSupportFollow(support, omega)(
    reference,
  );
}
