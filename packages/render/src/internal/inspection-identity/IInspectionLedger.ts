import type { IInspectionChange } from "./IInspectionChange";

/** The changes and resources of one applied inspection, in the order they came. */
export interface IInspectionLedger {
  /**
   * Record a change before or right after making it.
   *
   * @throws {Error} If it declares no effect or an unknown one. The change is
   *   undone with the rest.
   */
  readonly change: (change: IInspectionChange) => void;

  /** Record the release of a resource that changes nothing in the scene. */
  readonly own: (release: () => void) => void;

  /** What the recorded changes did to the scene, combined. */
  readonly effects: () => number;

  /** Every restore and release, the last recorded first. */
  readonly steps: () => (() => void)[];

  /** Forget the changes once they are undone. */
  readonly clear: () => void;
}
