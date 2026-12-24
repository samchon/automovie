import type { AutoMoviePhysicsWaySearch } from "../../services/AutoMoviePhysicsWaySearch";
import type { IClearancePart } from "../clearance/IClearancePart";
import { createClearanceWorkspace } from "../clearance/createClearanceWorkspace";
import { gatherClearanceSolids } from "../clearance/gatherClearanceSolids";
import { walkToCommonLink } from "../clearance/walkToCommonLink";
import type { IWayPair } from "./IWayPair";
import type { IWaySearch } from "./IWaySearch";

/** Take the solids of all pairs, each pair with the seconds in which it counts. */
export function prepareWaySearch(
  props: AutoMoviePhysicsWaySearch.IProps,
): IWaySearch {
  const { bodies, stages, freedoms } = props;
  const parents: readonly number[] = bodies.links.map(({ parent }) => parent);
  const parts: Map<number, IClearancePart> = new Map();
  const pairs: IWayPair[] = stages.flatMap(({ until, pairs: list }, stage) =>
    list.map((asked, number): IWayPair => {
      const a: IClearancePart = partOf(asked.a), b: IClearancePart = partOf(
        asked.b,
      );
      return {
        after: stage === 0 ? -Infinity : stages[stage - 1]!.until,
        until,
        pair: {
          number,
          type: asked.type,
          a,
          b,
          gap: asked.gap,
          balls: Float64Array.of(...a.ball, ...b.ball),
          common: walkToCommonLink(parents, asked.a, asked.b),
          read: null,
        },
        held: [Infinity, Infinity],
        rounding: ROUNDING * [a.ball[3]!, b.ball[3]!].reduce((sum, radius) => radius === Infinity ? sum : sum + radius, 0),
      };
    }),
  );
  return {
    props,
    pairs,
    ease: Float64Array.from(freedoms, ({ cost }) => 1 / cost),
    places: new Float64Array(7 * bodies.links.length),
    work: createClearanceWorkspace(
      [...parts.values()].flatMap(({ solids }) => solids),
    ),
    placed: 0,
    spent: false,
    nearest: null,
  };

  function partOf(link: number): IClearancePart {
    const known: IClearancePart | undefined = parts.get(link);
    if (known !== undefined) return known;
    const part: IClearancePart = {
      link,
      solids: gatherClearanceSolids(bodies, link),
      ball: bodies.balls.slice(4 * link, 4 * link + 4),
      hull: null,
      span: 0,
      axes: null,
    };
    parts.set(link, part);
    return part;
  }
}

/** Share of the size of two solids below which a missing length is rounding. */
const ROUNDING: number = 1e-9;
