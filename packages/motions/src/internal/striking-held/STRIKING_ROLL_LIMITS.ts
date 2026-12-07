import { MISS } from "./striking-roll-limits/MISS";
import { TRIED } from "./striking-roll-limits/TRIED";

/** A 10 mm fit bound and 16 shortlisted frames for decisive held-tool poses. */
export const STRIKING_ROLL_LIMITS = { MISS, TRIED } as const;
