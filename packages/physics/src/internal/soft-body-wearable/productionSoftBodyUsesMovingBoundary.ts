import type {
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftCollider,
} from "@automovie/interface";

/**
 * Identify whether a typed domain declares any moving anchor binding,
 * body-capsule collider or skin. The declaration test does not resolve a
 * pose, certify samples or start a live solver.
 */
export function productionSoftBodyUsesMovingBoundary(
  domain: Pick<IAutoMovieSoftBodyDomain, "anchors" | "colliders" | "skin">,
): boolean {
  return (
    (domain.skin ?? null) !== null ||
    domain.anchors.some(
      (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding !== undefined,
    ) ||
    domain.colliders.some(
      (collider: IAutoMovieSoftCollider): boolean =>
        collider.kind === "body-capsule",
    )
  );
}
