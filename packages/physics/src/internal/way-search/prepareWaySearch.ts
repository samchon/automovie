import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMoviePhysicsWaySearch } from "../../services/AutoMoviePhysicsWaySearch";
import type { IClearanceGrounds } from "../clearance/IClearanceGrounds";
import type { IClearancePart } from "../clearance/IClearancePart";
import { clearanceFault } from "../clearance/clearanceFault";
import { clearanceFinding } from "../clearance/clearanceFinding";
import { prepareClearanceGrounds } from "../clearance/prepareClearanceGrounds";
import { walkToCommonLink } from "../clearance/walkToCommonLink";
import type { IWayPair } from "./IWayPair";
import type { IWaySearch } from "./IWaySearch";

/**
 * Take the solids of all pairs, each pair with the seconds in which it counts.
 *
 * What cannot be taken as it stands is told and left out, and the rest is searched.
 */
export function prepareWaySearch(
  props: AutoMoviePhysicsWaySearch.IProps,
  work?: IAutoMovieWorkObserver,
): { readonly search: IWaySearch; readonly errors: readonly IFinding[] } {
  const { bodies, freedoms, stages } = props;
  const errors: IFinding[] = [];
  const slack: number = props.slack > 0 ? props.slack : SLACK;
  if (slack !== props.slack)
    refuse("range", ["slack"], props.slack, "A length above 0", `The slack is ${props.slack}. ${SLACK} m is taken.`, "Give a slack above 0.");
  const ease: Float64Array = Float64Array.from(freedoms, ({ cost }, k) => {
    if (cost > 0) return 1 / cost;
    refuse(
      "range",
      ["freedoms", k, "cost"],
      cost,
      "A number above 0",
      `Freedom ${k} costs ${cost}, so nothing says how far it goes. It costs 1 here.`,
      "Give a cost above 0.",
    );
    return 1;
  });

  const stride: number = 7 * bodies.links.length;
  const places: Float64Array = new Float64Array(stride);
  const none: Float64Array = new Float64Array(freedoms.length);
  const uniqueSeconds: readonly number[] = [...new Set(props.seconds)].sort((a, b) => a - b);
  const validSeconds: number[] = [];
  const rawDeclared: Float64Array = new Float64Array(uniqueSeconds.length * stride);
  for (let i: number = 0; i < uniqueSeconds.length; ++i) {
    const second: number = uniqueSeconds[i]!;
    const offset: number = validSeconds.length * stride;
    work?.debit("operations");
    if (props.pose(second, none, rawDeclared.subarray(offset, offset + stride)))
      validSeconds.push(second);
  }
  const seconds: readonly number[] = validSeconds;
  const declaredPlaces: Float64Array =
    validSeconds.length === uniqueSeconds.length
      ? rawDeclared
      : rawDeclared.subarray(0, validSeconds.length * stride);
  if (seconds.length < 2)
    refuse("range", ["seconds"], seconds.length, "Two seconds at which the declared way has a pose", `The declared way has a pose at ${seconds.length} of the ${props.seconds.length} seconds, which leaves no time to leave it.`, "Give a time in which all bodies stand somewhere.");

  const { parents, partOf, workspace }: IClearanceGrounds = prepareClearanceGrounds()(
    bodies,
  );
  const pairs: readonly IWayPair[] = stages.flatMap((
    { until, pairs: list },
    stage,
  ) =>
    list.flatMap((asked, number): readonly IWayPair[] => {
      const lost: number | undefined = [asked.a, asked.b].find(
        (link) => bodies.links[link] === undefined,
      );
      if (lost !== undefined) {
        refuse("reference", ["stages", stage, "pairs", number], lost, `The number of one of the ${bodies.links.length} links`, `Pair ${number} of stage ${stage} names link ${lost}, and there are ${bodies.links.length} links.`, "Name a link that was prepared.");
        return [];
      }
      // What is wrong with a solid was told when it was prepared.
      if ((bodies.faults[asked.a] ?? bodies.faults[asked.b] ?? null) !== null)
        return [];
      const [first, second] = [asked.a, asked.b].map((link) => bodies.links[link]!.solids);
      if (first!.length === 0 || second!.length === 0) {
        const bare: number = first!.length === 0 ? asked.a : asked.b;
        refuse("missing", ["stages", stage, "pairs", number], bare, "A link with a solid", `Link ${bare} of pair ${number} in stage ${stage} has no solid, so nothing of it is in a way.`, "Give the link a solid, or leave the pair out.");
        return [];
      }
      const fault: string | null = clearanceFault(asked.type, first!, second!);
      if (fault !== null) {
        refuse("unsupported", ["stages", stage, "pairs", number], null, "Two links whose solids have a distance", fault, "State the pair with another solid, or leave it out.");
        return [];
      }
      const [a, b]: readonly [IClearancePart, IClearancePart] = [
        partOf(asked.a, slack),
        partOf(asked.b, slack),
      ];
      const ab: Float64Array = a.ball;
      const bb: Float64Array = b.ball;
      const balls: Float64Array = new Float64Array(8);
      balls[0] = ab[0]!;
      balls[1] = ab[1]!;
      balls[2] = ab[2]!;
      balls[3] = ab[3]!;
      balls[4] = bb[0]!;
      balls[5] = bb[1]!;
      balls[6] = bb[2]!;
      balls[7] = bb[3]!;
      return [
        {
          after: stage === 0 ? -Infinity : stages[stage - 1]!.until,
          until,
          pair: {
            number,
            type: asked.type,
            a,
            b,
            gap: asked.gap,
            balls,
            common: walkToCommonLink(parents, asked.a, asked.b),
            read: null,
          },
        },
      ];
    }),
  );
  const search: IWaySearch = {
    props,
    seconds,
    pairs,
    ordered: stages.every(({ until }, k) => (k === 0 ? until >= -Infinity : stages[k - 1]!.until <= until)),
    ease,
    slack,
    places,
    declaredPlaces,
    work: workspace(),
  };
  return { search, errors };

  function refuse(
    kind: AutoMovieStagingFindingKind,
    segments: readonly (string | number)[],
    value: IFinding["value"],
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

/** Slack of a request without one, metres. */
const SLACK: number = 0.001;

type IFinding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
