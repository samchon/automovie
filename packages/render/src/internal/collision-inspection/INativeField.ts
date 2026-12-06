import { NATIVE_ISSUES } from "./NATIVE_ISSUES";

/**
 * A native placement field that can fail.
 */
export type INativeField = keyof typeof NATIVE_ISSUES;
