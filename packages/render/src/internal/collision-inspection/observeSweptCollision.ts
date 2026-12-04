import { AutoMovieEngineCollision } from "@automovie/engine";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
  IAutoMovieSweptCapsuleCollision,
} from "@automovie/interface";

import { createCollisionFinding } from "./createCollisionFinding";

/*
 * Check a layer's source-certified motion cells between placed frames.
 *
 * Each cell takes its allowed depth from the layer's whole-part named windows
 * active over the entire closed cell; a window that starts or ends inside the
 * cell defers it, and pairs inside one managed group or declared never
 * colliding by a jointed body are excluded. Two other parts of one jointed
 * body are allowed at least its give. Without
 * certified cells, every deformable body and the layer as a whole disclose
 * their motion between frames as unverified, without holding a required layer
 * back.
 * Parameter props: The layer's cells, windows, parts, clocks, budget and report
 * sinks.
 */
export function observeSweptCollision(
  props: observeSweptCollision.IProps,
): void {
  const {
    sweeps,
    allowances,
    parts,
    exclusions,
    give,
    budget,
    key,
    report,
    findings,
  } = props;
  if (sweeps === undefined) {
    // Disclosure of motion no source certified, not an obligation the layer
    // declared, so it never holds a required layer back.
    report(key("sweeps"), "unsupported", "no-certified-motion-cells", false, {
      basis: "swept",
    });
    const disclosed: Set<string> = new Set();
    for (const { group } of parts) {
      if (group?.kind !== "deformable-body" || disclosed.has(group.id))
        continue;
      disclosed.add(group.id);
      report(
        key("sweeps", group.id),
        "unsupported",
        "uncertified-cord-motion",
        false,
        { basis: "swept" },
      );
    }
    return;
  }
  if (sweeps.length === 0) return;
  const groups: Map<string, IAutoMovieSceneCollision.IGroup> = new Map();
  for (const { id, group } of parts)
    if (group !== undefined) groups.set(id, group);
  const cells: Set<string> = new Set();
  for (const interval of sweeps) {
    const paths: [string, string] =
      interval.paths[0] < interval.paths[1]
        ? [interval.paths[0], interval.paths[1]]
        : [interval.paths[1], interval.paths[0]];
    const { startSeconds, endSeconds } = interval.props;
    if (!paths[0].trim() || paths[0] === paths[1])
      throw new Error("Invalid collision motion pair");
    const identity: string = key("sweep", ...paths, String(startSeconds));
    if (cells.has(identity)) throw new Error("Repeated collision motion cell");
    cells.add(identity);
    const location = { paths, basis: "swept" as const };
    const group: IAutoMovieSceneCollision.IGroup | undefined = groups.get(
      paths[0],
    );
    const other: IAutoMovieSceneCollision.IGroup | undefined = groups.get(
      paths[1],
    );
    if (
      group !== undefined &&
      other !== undefined &&
      group.id === other.id &&
      group.kind === other.kind
    ) {
      report(identity, "excluded", group.kind, undefined, location);
      continue;
    }
    if (exclusions.get(paths[0])?.has(paths[1]) === true) {
      report(identity, "excluded", "jointed-body", undefined, location);
      continue;
    }
    const named: number | "split" = cellAllowance(
      allowances,
      paths,
      startSeconds,
      endSeconds,
    );
    // Two parts of one jointed body rest in contact within its give.
    const allowance: number | "split" =
      named === "split" ? named : Math.max(named, give(paths[0], paths[1]));
    if (allowance === "split") {
      report(
        identity,
        "deferred",
        "allowance-boundary-inside-cell",
        undefined,
        location,
      );
      continue;
    }
    const sweep: IAutoMovieSweptCapsuleCollision.IResult =
      AutoMovieEngineCollision.measureSweptCapsuleCollision({
        ...interval.props,
        maxPenetration: allowance,
        maxIntervals: Math.min(interval.props.maxIntervals, budget.sweptCells),
      });
    budget.sweptCells -= sweep.compared;
    if (!sweep.success) {
      report(identity, "deferred", sweep.reason, undefined, location);
      continue;
    }
    const proxy: boolean =
      sweep.type === "proxy" ||
      (sweep.type === "clear" && sweep.basis === "proxy");
    report(
      identity,
      proxy ? "deferred" : "checked",
      "proxy-motion-only",
      undefined,
      location,
    );
    if (sweep.type === "clear") continue;
    findings.push(
      createCollisionFinding(
        identity,
        paths,
        "sweep",
        !proxy,
        sweep.separation,
        allowance,
        sweep.point,
        {
          time: {
            filmTime: sweep.seconds + interval.filmOffset,
            ...(props.shotPath === undefined
              ? {}
              : { shot: { path: props.shotPath, time: sweep.seconds } }),
          },
          interval: {
            start: sweep.startSeconds + interval.filmOffset,
            end: sweep.endSeconds + interval.filmOffset,
          },
        },
      ),
    );
  }
}

/*
 * The motion cells of one layer and the sinks the observer shares with them.
 */
export namespace observeSweptCollision {
  /*
   * A source-certified motion cell between two named parts.
   */
  export interface ICell {
    /*
     * The two part paths.
     */
    readonly paths: readonly [string, string];
    /*
     * The Engine cell, without the depth the layer's windows decide.
     */
    readonly props: Omit<IAutoMovieSweptCapsuleCollision.IProps, "maxPenetration">;
    /*
     * Film seconds minus layer seconds.
     */
    readonly filmOffset: number;
  }

  /*
   * The cells, windows, groups, budget and report sinks of one layer.
   */
  export interface IProps {
    /*
     * Certified cells, or undefined when the source supplies none.
     */
    readonly sweeps: readonly ICell[] | undefined;
    /*
     * The layer's named windows.
     */
    readonly allowances: readonly IAutoMovieSceneCollision.IAllowance[];
    /*
     * The parts collected for the frame, including their managed groups.
     */
    readonly parts: readonly IAutoMovieSceneCollision.IPart[];
    /*
     * The parts each collected part never collides with, both ways: the pairs
     * jointed bodies declared (`collectCollisionParts`' `exclusions`).
     */
    readonly exclusions: ReadonlyMap<string, ReadonlySet<string>>;
    /*
     * The give two collected parts share, metres
     * (`collectCollisionParts.give`): their jointed body's when one owns
     * both, zero otherwise.
     */
    readonly give: (first: string, second: string) => number;
    /*
     * Interval work the frame may still spend.
     */
    readonly budget: IPropsBudget;
    /*
     * The layer's coverage key builder.
     */
    readonly key: (...parts: string[]) => string;
    /*
     * The layer's coverage sink; `required` overrides the layer's requirement.
     */
    readonly report: (
      identity: string,
      status: "checked" | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"],
      reason: string,
      required?: boolean,
      location?: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "paths" | "basis">,
    ) => void;
    /*
     * The frame's finding sink.
     */
    readonly findings: IAutoMovieInspectionDiagnostics.IFinding[];
    /*
     * The layer's shot path, when known.
     */
    readonly shotPath?: string;
  }

  /** The `budget` of `IProps`. */
  export interface IPropsBudget {
    sweptCells: number;
  }
}

/*
 * The tightest whole-part named allowance active over a whole closed motion
 * cell, zero when none names the pair, or "split" when a window starts or ends
 * inside it. Joint-scoped windows cannot attribute a capsule cell.
 */
function cellAllowance(
  allowances: readonly IAutoMovieSceneCollision.IAllowance[],
  [first, second]: readonly [string, string],
  start: number,
  end: number,
): number | "split" {
  let limit: number | null = null;
  for (const entry of allowances) {
    if (
      !(
        (entry.first === first && entry.second === second) ||
        (entry.first === second && entry.second === first)
      ) ||
      entry.firstJoints !== undefined ||
      entry.secondJoints !== undefined
    )
      continue;
    if (entry.endSeconds <= start || entry.startSeconds > end) continue;
    if (entry.startSeconds > start || entry.endSeconds <= end) return "split";
    limit =
      limit === null
        ? entry.maxPenetration
        : Math.min(limit, entry.maxPenetration);
  }
  return limit ?? 0;
}
