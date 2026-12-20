import type { PhysicalDisturbanceFollow } from "../../physics/dynamics/PhysicalDisturbanceFollow";

export type IPhysicalDisturbanceFollowState = Omit<PhysicalDisturbanceFollow.IFollowInput, "reference" | "support" | "omega">;
