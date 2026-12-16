import { buildNewtonBasis } from "./buildNewtonBasis";

/**
 * Normalized falling factorials through degree six, the largest prepared
 * motion degree. These 28 numbers are independent of samples and duration.
 */
export const NEWTON_BASIS: readonly (readonly number[])[] = buildNewtonBasis(6);
