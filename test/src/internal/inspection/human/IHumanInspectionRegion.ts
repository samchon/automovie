/** A missing or hidden anatomical point cannot silently shrink a requested crop. */
export interface IHumanInspectionRegion {
  /** Anatomical feature or gap to inspect. */
  readonly name: string;
  /** Side of the subject, independent of camera direction. */
  readonly side: "left" | "right" | "midline";
  /** Top-left pixel and inclusive pixel counts, or null when evidence is incomplete. */
  readonly box: readonly [x: number, y: number, width: number, height: number] | null;
  /** Missing landmarks or projection failures that prevent a crop. */
  readonly missing: readonly string[];
}
