/**
 * Film seconds between two changes that count as one (`2^-30 s`), scoped to
 * staged film timelines in seconds so no step is shorter than binary64 rounding.
 */
export const SAME: number = 1 / 1_073_741_824;
