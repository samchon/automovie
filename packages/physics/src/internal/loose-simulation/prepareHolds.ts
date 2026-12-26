import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFindingReport } from "../findings/IFindingReport";
import { HELD } from "./HELD";
import type { IEndReader } from "./IEndReader";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseRow } from "./ILooseRow";
import type { ILooseSeat } from "./ILooseSeat";
import { boundCurve } from "./boundCurve";
import { leavesOf } from "./leavesOf";

/**
 * Prepare the holds of a request that have an end on something that is moved here.
 *
 * The points of a cord do not tell how it is twisted, so its axes there have the twist that it had at rest. Where no rigid
 * body is held to it, nothing answers a turn about its own line, which stays free. An end that a rule places turns with
 * what carries it as the rule says.
 *
 * A way that is never longer than a length is a hold with one bound, on that length. One that stretches is the same with
 * its pull.
 *
 * @param stretched Ties with an end on the points of a loose part.
 */
export function prepareHolds(
  report: IFindingReport,
  props: ILooseCase["props"],
  stretched: readonly AutoMoviePhysicsInfluencePreparing.ILaw.ITie[],
  readEnd: IEndReader,
  seatOf: (body: number, link: number) => ILooseSeat | null,
): readonly ILooseHold[] {
  /** Whether nothing between some ends can change: all are led, or one rigid body carries them. */
  function isFirm(ends: readonly ILooseEnd[]): boolean {
    const leaves: readonly ILooseEnd[] = ends.flatMap((end) => leavesOf(end));
    return leaves.every(
      ({ points, rigid }) => points.length === 0 && rigid === leaves[0].rigid,
    );
  }
  /** Whether something that is moved here turns an end. That of a common mass or aligned frame keeps no turned carrier. */
  function isTurned(end: ILooseEnd): boolean {
    const { made, mover } = end;
    if (!made) return mover < 0;
    if (made.rule.axes === "all" || made.rule.axes === "always")
      return made.members.some(({ end, weight }) => weight > 0 && isTurned(end));
    return made.rule.axes === "first" &&
      leavesOf(end, true).some(({ mover }) => mover < 0);
  }
  function lack(statement: number): void {
    report.tell(
      "reference",
      statement,
      "two ends that are moved here or whose movement is given",
      `An end of statement ${statement} is neither on a part of this request nor on a link with a known movement. Nothing is held.`,
      "Name the link among the led ones, or the part among the loose ones.",
      [statement],
    );
  }

  const holds: ILooseHold[] = [];
  const { contactHolds }: ILooseCase["props"] = props;
  const surfaces: ReadonlySet<number> | undefined = contactHolds && props.contacts.some(({ statement, response }: ILooseCase["props"]["contacts"][number]): boolean =>
    statement === contactHolds.contact && typeof response !== "string",
  ) ? contactHolds.statements : undefined;
  for (
    const { statement, during, a, b, directions, turns, rows = [], breaks, closes } of
    props.holds
  ) {
    // A hold between two led links, or inside of one body, is no matter of what is loose.
    const seats: readonly (ILooseSeat | null)[] = [a, b].map(
      (end) => (end.type === "link" ? seatOf(end.body, end.link) : null),
    );
    if (
      a.type === "link" &&
      b.type === "link" &&
      seats[0]?.rigid === seats[1]?.rigid
    )
      continue;
    // The axes of the directions are those of the second end, and a turn needs both.
    const asked: readonly ILooseRow[] = rows.filter(
      ({ least, most }) => least !== null || most !== null,
    );
    const turned: boolean = turns || asked.some(({ axis }) => axis > 2);
    const placed: boolean = (directions.length > 0 &&
      directions.length < 9) ||
      asked.some((
      { axis },
    ) => axis < 3);
    const [one, other]: readonly (ILooseEnd | null)[] = [
      readEnd(statement, a, turned),
      readEnd(statement, b, turned || placed),
    ];
    if (!one || !other) {
      lack(statement);
      continue;
    }
    const leaves: readonly ILooseEnd[] = [one, other].flatMap((end) => leavesOf(end));
    if (isFirm(leaves)) continue;
    if (
      turned &&
      leaves.every(({ rigid }) => rigid < 0) &&
      [one, other].some((
      { site, along },
    ) => site?.site.tangent || along?.axes)
    )
      report.tell("missing", [statement, 3], "a cord whose points tell its twist", `Relation ${statement} holds the attitude of a place on a cord. The points of a cord tell its direction and not its twist, so it is taken as free to turn about its own line there.`, "Fix two neighbouring points of the cord to the link, which holds its twist too, or hold the place and the direction alone.", [statement]);
    const firm: boolean = turned && ![one, other].some(isTurned);
    if (firm)
      report.tell("conflict", statement, "an end that something moved here turns", `Relation ${statement} holds the turn between two ends, and nothing that is moved here turns one of them: a frame at a common mass keeps the axes of the world. Their turn stays as it is.`, "Hold the turn of the thing itself.", [statement]);
    // Two conditions on one number have no single answer, and three directions leave no fourth.
    const held: number = directions.length / 3;
    const kept: readonly ILooseRow[] = asked.filter(({ axis }, at) =>
      (axis > 2 ? !turns && !firm : held + asked.slice(0, at).filter((row) => row.axis < 3).length < HELD / 2) && asked.findIndex((
        row,
      ) => row.axis === axis) === at);
    if (kept.length < asked.length && !firm)
      report.tell("conflict", statement, "one condition for each number between both ends", `Relation ${statement} states ${asked.length - kept.length} conditions more than there are free numbers between its ends. The first ones count.`, "State each direction once.", [statement]);
    const hold: ILooseHold = {
      statement,
      a: one,
      b: other,
      ...(surfaces?.has(statement) && { gap: "contact" }),
      directions,
      turns: turns && !firm,
      rows: kept,
      closes,
      breaks: breaks === null ? null : { force: breaks, moment: Infinity },
      during,
    };
    if (hold.directions.length > 0 || hold.turns || kept.length > 0)
      holds.push(hold);
  }
  for (
    const { statement, during, a, b, over, length, breaks, ...tie } of
    [...(props.strands ?? []), ...stretched]
  ) {
    const [shortest] = boundCurve(length, length.times[0], length.times[length.times.length - 1]);
    if ("stretch" in tie && !(shortest > 0)) {
      report.tell("range", [statement, shortest], "a length above 0 metres", `The tie of statement ${statement} has no length at some second, so its strain has no size. It is left out.`, "Give it a length, or join the two frames by a relation.", [statement]);
      continue;
    }
    const [one, other]: readonly (ILooseEnd | null)[] = [
      readEnd(statement, a, false),
      readEnd(statement, b, false),
    ];
    const between: readonly (ILooseEnd | null)[] = over.map((end) =>
      readEnd(statement, end, false),
    );
    const known: readonly ILooseEnd[] = between.flatMap((end) => (end
      ? [end]
      : []));
    if (!one || !other || known.length < between.length) {
      lack(statement);
      continue;
    }
    const ends: readonly ILooseEnd[] = [one, ...known, other];
    if (isFirm(ends)) continue;
    holds.push({
      statement,
      a: one,
      b: other,
      over: known,
      directions: new Float64Array(0),
      turns: false,
      rows: [{ axis: 0, least: null, most: length }],
      ...("stretch" in tie
        ? { yields: { stretch: tie.stretch, damping: tie.damping, size: tie.size } }
        : {}),
      breaks: breaks === null ? null : { force: breaks, moment: Infinity },
      during,
    });
  }
  return holds;
}
