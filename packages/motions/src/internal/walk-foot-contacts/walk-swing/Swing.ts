import type { IWalkLocomoteSwingsSwing } from "../../walking-terrain/IWalkLocomoteSwingsSwing";

/**
 * Swing endpoints in action seconds.
 */
export type Swing = Pick<IWalkLocomoteSwingsSwing, "place" | "off" | "on">;
