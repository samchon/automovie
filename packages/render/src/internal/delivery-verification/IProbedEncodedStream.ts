import type { IAutoMovieAuditEncodedPresentationProbe } from "@automovie/interface";

/**
 * One stream record of an encoded file's probe.
 */
export type IProbedEncodedStream =
  IAutoMovieAuditEncodedPresentationProbe["streams"][number];
