import { COLLISION_BOUND_BUDGET_REASON } from "./COLLISION_BOUND_BUDGET_REASON";
import type { IReportCollisionScopeProps } from "./IReportCollisionScopeProps";

/** Say which parts, groups and bodies of a placed layer were not checked, and why. */
export function reportCollisionScope(props: IReportCollisionScopeProps): void {
  const { key, report, scope, required }: IReportCollisionScopeProps = props;
  for (const id of scope.unboundedParts) {
    const reason: string = props.reasons.get(id) ?? "no-displayed-geometry";
    report(
      key("part", id),
      reason === COLLISION_BOUND_BUDGET_REASON ? "deferred" : "unsupported",
      reason,
      required,
      { paths: [id], basis: "static" },
    );
  }
  for (const id of scope.proxyParts)
    report(
      key("part", id, "proxy"),
      "deferred",
      "proxy-geometry-only",
      required,
      { paths: [id], basis: "static" },
    );
  for (const group of scope.internalGroups)
    report(key("group", group.kind, group.id), "excluded", group.kind);
  for (const body of props.bodies)
    report(key("body", body), "excluded", "jointed-body");
}
