import type { IAutoMovieGarmentFabric } from "@automovie/interface";

/** What a sheet reads of its cloth. `null` for a stiffness means that the cloth does not give that way. */
export interface IGarmentCloth extends Pick<
  IAutoMovieGarmentFabric,
  "id" | "thickness" | "bending"
> {
  /** Stiffness along the warp, newtons per metre of width. */
  readonly warp: number | null;

  /** The same along the weft. */
  readonly weft: number | null;

  /** Stiffness in shear, newtons per metre of width. */
  readonly shear: number | null;

  /** Kelvin-Voigt retardation time, seconds. Absent, it is unknown. */
  readonly damping?: number;
}
