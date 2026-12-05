import type { IRaise as IPickUpLiftRaise } from "./IRaise";

/**
 * The arm alone: no trunk, no straightening.
 */
export const ARM: IPickUpLiftRaise = { trunk: null, share: 1 };
