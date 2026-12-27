import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICollisionWitness } from "./ICollisionWitness";
import type { IReportCollisionHitProps } from "./IReportCollisionHitProps";
import { collisionPairKey } from "./collisionPairKey";
import { createCollisionFinding } from "./createCollisionFinding";

/**
 * Say of one pair whether its surfaces were checked, and add the finding where
 * they overlap or may. A pair that proved clear is no row.
 */
export function reportCollisionHit(props: IReportCollisionHitProps): void {
  const { hit, outcome, required, settledOutcomes }: IReportCollisionHitProps =
    props;
  const paths: readonly string[] = [hit.first, hit.second];
  const identity: string = props.key("frame", ...paths);
  const location: Pick<
    IAutoMovieInspectionDiagnostics.ICoverage,
    "paths" | "basis"
  > = { paths, basis: "static" };
  if (outcome.success && outcome.type === "clear") return;
  if (outcome.success && outcome.type === "permitted") {
    props.report(
      identity,
      outcome.separation < 0 ? "checked" : "excluded",
      "named-contact-allowance",
      required,
      location,
    );
    if (outcome.separation < 0)
      props.findings.push(createCollisionFinding(
        identity, paths, "frame", true, outcome.separation, outcome.allowance, outcome.point,
        { time: props.time }, true,
      ));
    return;
  }
  const witness: ICollisionWitness | undefined =
    outcome.success ? outcome : undefined;
  const spent: boolean = !outcome.success && outcome.type === "budget";
  settledOutcomes?.set(
    collisionPairKey(hit.first, hit.second),
    witness !== undefined
      ? {
          kind: "witness",
          point: witness.point,
          separation: witness.separation,
        }
      : {
          kind: "limit",
          reason: spent
            ? "motion-surface-witness-limit"
            : "motion-surface-witness-incomplete",
        },
  );
  props.report(
    identity,
    witness !== undefined ? "checked" : "deferred",
    spent
      ? "surface-witness-limit"
      : hit.basis === "displayed"
        ? "surface-witness-incomplete"
        : `${hit.basis}-geometry-without-solid`,
    required,
    location,
  );
  const separation: number | null = witness?.separation ?? hit.separation;
  const point: IAutoMovieVector3 | null = witness?.point ?? hit.point;
  if (witness === undefined && separation !== null && separation >= 0) return;
  props.findings.push(
    createCollisionFinding(
      identity,
      paths,
      "frame",
      witness !== undefined,
      separation,
      hit.allowance ?? 0,
      point,
      {
        time: {
          filmTime: props.time.filmTime,
          outputFrame: props.time.outputFrame,
          ...(props.shotPath === undefined
            ? {}
            : { shot: { path: props.shotPath, time: props.localSeconds } }),
        },
      },
      false,
      witness?.cut,
    ),
  );
}
