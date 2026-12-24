import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsWaySearch } from "../../services/AutoMoviePhysicsWaySearch";
import { clearanceFault } from "../clearance/clearanceFault";
import { clearanceFinding } from "../clearance/clearanceFinding";

/** Name everything that makes a request no request. */
export function wayFaults(
  { bodies, interval, stages, freedoms, slack, most }: AutoMoviePhysicsWaySearch.IProps,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  if (!(interval.start < interval.end))
    refuse("range", ["interval"], [interval.start, interval.end], "An end after the start", `The interval runs from ${interval.start} to ${interval.end}, which leaves no time to leave the way.`, "Give a later end.");
  if (freedoms.length === 0)
    refuse("missing", ["freedoms"], null, "At least one coordinate", "No coordinate may leave its way.", "Name a coordinate that may.");
  for (const [k, { cost }] of freedoms.entries())
    if (!(cost >
      0))
      refuse("range", ["freedoms", k, "cost"], cost, "A number above 0", `Freedom ${k} costs ${cost}, so nothing says how far it goes.`, "Give a cost above 0.");
  if (!(slack >=
    0))
    refuse("range", ["slack"], slack, "A length of 0 or more", `The slack is ${slack}.`, "Give a slack of 0 or more.");
  if (!(most >=
    1))
    refuse("range", ["most"], most, "At least one pose", `At most ${most} poses may be placed.`, "Allow at least one pose.");
  for (const [number, { until, pairs }] of stages.entries()) {
    if (number > 0 && !(until > stages[number - 1]!.until))
      refuse("range", ["stages", number, "until"], until, "A second after that of the stage before", `Stage ${number} ends at ${until}, and the one before it at ${stages[number - 1]!.until}.`, "Order the stages by their seconds.");
    for (const [index, { type, a, b }] of pairs.entries()) {
      const ends: readonly (AutoMoviePhysicsClearancePreparing.ILink | undefined)[] = [
        bodies.links[a],
        bodies.links[b],
      ];
      const [first, second] = ends;
      if (first === undefined || second === undefined) {
        const wrong: number = first === undefined ? a : b;
        refuse(
          "reference",
          ["stages", number, "pairs", index],
          wrong,
          `The number of one of the ${bodies.links.length} links`,
          `Pair ${index} of stage ${number} names link ${wrong}, and there are ${bodies.links.length} links.`,
          "Name a link that was prepared.",
        );
        continue;
      }
      if (first.solids.length === 0 || second.solids.length === 0) {
        const bare: number = first.solids.length === 0 ? a : b;
        refuse(
          "missing",
          ["stages", number, "pairs", index],
          bare,
          "A link with a solid",
          `Link ${bare} of pair ${index} in stage ${number} has no solid, so nothing of it is in a way.`,
          "Give the link a solid, or leave the pair out.",
        );
        continue;
      }
      const fault: string | null = clearanceFault(
        type,
        first.solids,
        second.solids,
      );
      if (fault !== null)
        refuse("unsupported", ["stages", number, "pairs", index], null, "Two links whose solids have a distance", fault, "State the pair with another solid, or leave it out.");
    }
  }
  const last: number | undefined = stages[stages.length - 1]?.until;
  if (last === undefined || last < interval.end)
    refuse("range", ["stages"], last ?? null, "Stages up to the end of the interval", `The interval ends at ${interval.end}, and the stages say what counts up to ${last ?? "no second"}.`, "Give a stage that lasts to the end, with no pairs where nothing counts.");
  return errors;

  function refuse(
    kind: AutoMovieStagingFindingKind,
    segments: readonly (string | number)[],
    value: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>["value"],
    expected: string,
    reason: string,
    fix: string,
  ): void {
    errors.push(
      clearanceFinding("AutoMoviePhysicsWaySearch.find", {
        kind,
        segments,
        value,
        expected,
        reason,
        fix,
      }),
    );
  }
}
