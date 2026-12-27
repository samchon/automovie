import type {
  IAutoMovieRigLink,
  IAutoMovieRigSolid,
} from "@automovie/interface";

/**
 * Return the radius when the links collectively carry a single spherical solid
 * (an isotropic body whose projected drag area is direction-independent), or
 * `null` for any other geometry.
 */
export function soleSphereRadius(
  links: readonly Pick<IAutoMovieRigLink, "solids">[],
): number | null {
  const solids: readonly IAutoMovieRigSolid[] = links.flatMap(
    (link: Pick<IAutoMovieRigLink, "solids">): readonly IAutoMovieRigSolid[] =>
      link.solids,
  );
  const [first, ...others] = solids;
  return first?.kind === "sphere" && others.length === 0 ? first.radius : null;
}
