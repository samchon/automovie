import type { PhysicalDisturbanceFollow } from "../../physics/dynamics/PhysicalDisturbanceFollow";
import { preparePhysicalDisturbanceFollow } from "./preparePhysicalDisturbanceFollow";

export function followPhysicalDisturbanceFollow(
  input: PhysicalDisturbanceFollow.IFollowInput,
): PhysicalDisturbanceFollow.IFollowResult {
  return preparePhysicalDisturbanceFollow(input).follow(input);
}
