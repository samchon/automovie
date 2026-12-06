import type { Check } from "./Check";

/**
 * A rig or seat without the necessary articulated frame gives no exclusion.
 */
export type OptionalCheck = Check | undefined;
