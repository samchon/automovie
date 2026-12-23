/**
 * Preview rates the speed field suggests, each double the one before, so a
 * step halves or doubles the speed. They limit nothing: the field takes any
 * positive rate, and a page can suggest others.
 */
export const PREVIEW_RATES: readonly number[] = [0.125, 0.25, 0.5, 1, 2, 4];
