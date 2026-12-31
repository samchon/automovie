import type { IAutoMovieVector3 } from "@automovie/interface";

/** One prepared analytical round guide fixed to a rigid carrier link for a cord. */
export interface ILooseGuide {
  /** Index of the cord in {@link ILooseCase.cords}. */
  readonly cord: number;

  /** Index of the led mover carrying the guide, or -1 when carried by a free or jointed rigid body. */
  readonly mover: number;

  /** Index of the rigid body carrying the guide, or -1 when carried by a led mover. */
  readonly rigid: number;

  /** Index of the shift inside that rigid body, or -1 when fixed to the root or a led mover. */
  readonly shift: number;

  /** Guide centre in the carrier's frame, metres. */
  readonly center: IAutoMovieVector3;

  /** Unit axis of an infinite cylinder in the carrier's frame, or `null` for a sphere. */
  readonly axis: IAutoMovieVector3 | null;

  /** Unit passing-side direction in the carrier's frame (orthogonal to `axis` when non-null), or `null`. */
  readonly side: IAutoMovieVector3 | null;

  /** Distance from centre or axis to the cord centreline at contact, metres (`> contactRadius`). */
  readonly radius: number;

  /** Physical surface radius of the round body (`radius - contactRadius`), metres. */
  readonly surfaceRadius: number;

  /** Static Coulomb friction coefficient (`>= 0`). Zero means smooth frictionless sliding. */
  readonly friction: number;

  /** Kinetic Coulomb friction coefficient (`0 <= sliding <= friction`). */
  readonly sliding: number;
}
