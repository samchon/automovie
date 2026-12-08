import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/** A report's findings and the bounds that were read or excluded. */
export type IHumanVerdictInspectionPacket = Pick<
  IAutoMovieInspectionDiagnostics,
  "findings" | "coverage"
>;
