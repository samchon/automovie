import { compileHit } from "./compileHit";

/** The implement hit for each trunk lead and turn count, lowered on first use. */
export const prepareHit: ReturnType<typeof compileHit> = compileHit();
