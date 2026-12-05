const MISS: number = 0.01;

const TRIED: number = 16;

/** A 10 mm fit bound and 16 shortlisted frames for decisive held-tool poses. */
export const STRIKING_ROLL_LIMITS = { MISS, TRIED } as const;
