/**
 * A rigid part of a subject that a detector marks with points: a face, a
 * horse's skull, a car's front.
 *
 * Every point goes by a name. Which points of a detector carry a name is the
 * detector's own table.
 *
 * @template Condition Names of the conditions a measure can depend on.
 */
export interface IPhotoPart<Condition extends string = string> {
  /**
   * Points whose places on the part are known. They turn the part toward the
   * camera, so four of them have to span a volume. Positions share any unit,
   * with x toward the part's left, y up and z out of its front.
   */
  readonly shape: Readonly<Record<string, IPhotoPart.ISite>>;

  /**
   * Largest angle between a length and the picture at which it is measured.
   *
   * @minimum 0
   * @maximum 90
   */
  readonly tiltDegrees: number;

  /**
   * The detector also places points it cannot see, as face detectors do. Then
   * nothing is read once the part turns by more than the largest tilt.
   */
  readonly frontOnly?: true;

  /** The measure whose known length sets the scale of a photo without one. */
  readonly scale: string;

  /** What has to hold before a measure that names it is read. */
  readonly conditions: Readonly<Record<Condition, IPhotoPart.ICondition>>;

  readonly spans: readonly IPhotoPart.ISpan<Condition>[];
}

export namespace IPhotoPart {
  /** One known point of the part. */
  export interface ISite {
    readonly position: readonly [number, number, number];

    /**
     * How much the point counts in the turn.
     *
     * @exclusiveMinimum 0
     */
    readonly weight: number;
  }

  /** A gap that has to stay small, such as the one between closed lips. */
  export interface ICondition {
    /** Pairs of points. The widest gap counts. */
    readonly pairs: readonly (readonly [string, string])[];

    /** Two points whose distance is the unit of the gap. */
    readonly unit: readonly [string, string];

    /**
     * Largest gap that meets the condition, in that unit.
     *
     * @minimum 0
     */
    readonly maximum: number;
  }

  /** One measure: a length between two points of the part. */
  export interface ISpan<Condition extends string = string> {
    /** Path of the measure in the parameters it belongs to. */
    readonly field: string;

    /**
     * The points the length can start at. Of several, the one farthest against
     * the direction counts, as at the edge of a rounded outline.
     */
    readonly from: readonly string[];

    /** The points the length can end at, the farthest along the direction. */
    readonly to: readonly string[];

    /** Direction of the length on the part, of any length. */
    readonly direction: readonly [number, number, number];

    /** Conditions of the measure, in the order they are checked. */
    readonly conditions?: readonly Condition[];

    /**
     * The direction differs too much between subjects, so the bare length is
     * never taken. Only a correction supplies the measure.
     */
    readonly corrected?: true;
  }
}
