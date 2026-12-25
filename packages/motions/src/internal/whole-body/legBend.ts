import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Two-link flexion angles (degrees) for a limb whose straight reach shortens by `lift` of its
 * full length, keeping the middle joint off its straight singularity.
 *
 * Uses the general law of cosines for arbitrary upper/lower link proportions `[upper, lower]`,
 * so unequal limbs (human thigh/shank, quadruped femur/tibia, or machine boom/stick) keep the
 * end on the plumb line without an equal-link assumption or host `Math.*` transcendentals.
 *
 * When the requested lift would bend the middle joint less than `stance`, both angles follow
 * from the chord at `stance`.
 *
 * @param lift Fraction of total two-link length by which the end rises toward the root.
 * @param links Positive `[upper, lower]` relative link lengths. Defaults to
 *   {@link legBend.HUMAN_LINKS}.
 * @param stance Minimum middle-joint flexion in degrees to stay off the straight singularity.
 *   Defaults to {@link legBend.STANCE}.
 */
export function legBend(
  lift: number,
  links: readonly [upper: number, lower: number] = legBend.HUMAN_LINKS,
  stance: number = legBend.STANCE,
): legBend.IAngles {
  const [rawUpper, rawLower] = links;
  const total: number = rawUpper + rawLower;
  const upper: number = rawUpper / total;
  const lower: number = rawLower / total;
  const minSpan: number = Math.abs(upper - lower);
  const minFlexRad: number = AutoMovieGeometryMath.radians(
    AutoMovieGeometryMath.clamp(stance, 0, 180),
  );
  const maxSpan: number = Math.sqrt(
    Math.max(
      0,
      upper * upper +
        lower * lower +
        2 * upper * lower * AutoMovieGeometryMath.cos(minFlexRad),
    ),
  );
  const span: number = AutoMovieGeometryMath.clamp(1 - lift, minSpan, maxSpan);
  if (span <= 0) return { upper: 90, lower: 180 };
  const cosUpper: number = AutoMovieGeometryMath.clamp(
    (upper * upper + span * span - lower * lower) / (2 * upper * span),
    -1,
    1,
  );
  const cosLower: number = AutoMovieGeometryMath.clamp(
    (span * span - upper * upper - lower * lower) / (2 * upper * lower),
    -1,
    1,
  );
  return {
    upper: AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.acos(cosUpper)),
    lower: AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.acos(cosLower)),
  };
}
export namespace legBend {
  /** Flexion angles of the upper and lower joints, degrees. */
  export interface IAngles {
    readonly upper: number;
    readonly lower: number;
  }

  /**
   * Human thigh and shank length shares of stature (`0.245 H` and `0.246 H`).
   *
   * @reference Winter, *Biomechanics and Motor Control of Human Movement*, 4th ed., ch. 4
   *   (Drillis & Contini / Dempster segment table), as cited in `packages/human`.
   */
  export const HUMAN_LINKS = [0.245, 0.246] as const;

  /**
   * Minimum standing/initial-contact knee flexion (degrees) keeping the two-link warm-start off
   * the straight-leg singularity (distinct from the elbow angle in `HANGING`).
   *
   * @reference Winter, *Biomechanics and Motor Control of Human Movement*, 4th ed., ch. 3
   *   (normal gait knee flexion at heel contact is ~5 degrees).
   */
  export const STANCE: number = 5;
}
