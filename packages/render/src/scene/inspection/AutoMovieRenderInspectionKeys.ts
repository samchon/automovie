import { INSPECTION_KEYS } from "../../internal/inspection-identity/INSPECTION_KEYS";

/**
 * Every key `parseInspectionRequest` reads, in the order its table lists them.
 *
 * A host that reads other options from the same address or command line uses it
 * to tell inspection keys from its own, and to carry a request from one host to
 * another without naming the keys again.
 */
export const AutoMovieRenderInspectionKeys: readonly string[] = INSPECTION_KEYS;
