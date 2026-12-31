/**
 * Least share of a picture that a step under changing forces takes, `2^-4`. A force that is still too stiff
 * then, or a flight that still drifts too far, is told instead of followed in ever shorter steps.
 */
export const SHORTEST: number = 1 / 16;
