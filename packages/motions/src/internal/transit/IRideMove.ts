import type { passage } from "./passage";

/** One answer of a standing passenger to the vehicle: over, held, and back upright. */
export interface IRideMove {
  /** The instant it begins. It is full at `<name>Full`, eases at `<name>Eased` and is over at `<name>Over`. */
  readonly name: string;

  readonly seconds: {
    /** @exclusiveMinimum 0 */
    readonly rise: number;

    /** @exclusiveMinimum 0 */
    readonly hold: number;

    /** @exclusiveMinimum 0 */
    readonly fall: number;

    /** Seconds until the next one. @exclusiveMinimum 0 */
    readonly rest: number;
  };

  /**
   * The lean of the trunk from the hips. Its azimuth is counted from the way the vehicle
   * goes, positive to the left.
   *
   * @todo Waits for a body that answers the acceleration of what carries it. Then the lean, the
   *   bend of the knees and their seconds follow from the course of the vehicle, and an author
   *   states only how firmly the passenger stands.
   */
  readonly lean: { readonly degrees: number; readonly azimuth: number };

  /** How far the hips sink over soft knees, in thigh lengths. @minimum 0 */
  readonly knees: number;

  /** A small step that lands as the lean is full; both feet stay when absent. */
  readonly step?: passage.IStep;
}
