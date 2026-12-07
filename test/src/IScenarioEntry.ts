/** A scenario selected by its stable export name across both runners. */
export interface IScenarioEntry {
  /** The case name passed to include and exclude selection. */
  id: string;

  /** The workspace-relative source file that runs the case. */
  file: string;

  /** The package or repository test workspace that owns the case. */
  owner: string;

  /** Whether the case is in the legacy tree, beside its owner, or at a host boundary. */
  kind: "legacy" | "unit" | "integration";
}
