import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { HELD } from "./HELD";
import type { IEndReader } from "./IEndReader";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseRow } from "./ILooseRow";
import type { ILooseSeat } from "./ILooseSeat";
import { boundCurve } from "./boundCurve";
import { leavesOf } from "./leavesOf";

/** All directions, for an end without axes. */
const EVERY: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);

/**
 * Prepare the holds of a request that have an end on something that is moved here.
 *
 * The points of a cord do not tell how it is twisted. So where no rigid body is held to it, its turn about its own line
 * stays free. So does the turn of an end that a rule places on something loose, since its axes do not go with that.
 *
 * A way that is never longer than a length is a hold with one bound, on that length. One that stretches is the same with
 * its pull.
 *
 * @param stretched Ties with an end on the points of a loose part.
 */
export function prepareHolds(
  report: IFindingReport,
  props: AutoMoviePhysicsLooseSimulation.IProps,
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
  /** Whether an end is placed by a rule on something loose, whose turn it does not take. */
  function isAside({ made }: ILooseEnd): boolean {
    return made !== undefined &&
      (made.rule.axes === "all"
        ? made.members.some(({ end }) => isAside(end))
        : made.members.some(({ end, weight }) =>
            weight > 0 && leavesOf(end, true).some(({ mover }) => mover < 0)));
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
  for (
    const { statement, during, a, b, directions: ways, turns: stated, rows: bounds = [], breaks, closes } of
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
    // A place that runs along a cord tells neither a turn nor axes, so without these all of the place is held.
    const free: boolean = b.type === "along" &&
      (bounds.length > 0 || (ways.length > 0 && ways.length < 9));
    const plain: boolean = free ||
      ((a.type === "along" || b.type === "along") &&
      (stated || bounds.some(({ axis }) => axis > 2)));
    if (plain)
      report.tell("uncalculated", statement, "an end whose axes something tells", `Relation ${statement} holds a place that runs along a cord, which has no axes. ${free ? "All of its place is held" : "Its turn stays free"}.`, "Hold the place alone, and state the axes at the other end.", [statement]);
    const directions: Float64Array = free ? EVERY : ways;
    const turns: boolean = stated && !plain;
    const rows: typeof bounds = plain
      ? bounds.filter(({ axis }) => axis < 3 && !free)
      : bounds;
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
      { site },
    ) => site?.site.tangent)
    )
      report.tell("missing", [statement, 3], "a cord whose points tell its twist", `Relation ${statement} holds the attitude of a place on a cord. The points of a cord tell its direction and not its twist, so it is taken as free to turn about its own line there.`, "Hold the place and the direction of the cord alone.", [statement]);
    const aside: boolean = turned && [one, other].some(isAside);
    if (aside)
      report.tell("uncalculated", statement, "an end whose axes turn with what carries it", `Relation ${statement} holds the turn of a frame that a rule places on something loose. That frame does not turn with what carries it, so its turn stays free.`, "Hold the place alone, or the turn of the thing itself.", [statement]);
    // Two conditions on one number have no single answer, and three directions leave no fourth.
    const held: number = directions.length / 3;
    const kept: readonly ILooseRow[] = asked.filter(({ axis }, at) =>
      (axis > 2 ? !turns && !aside : held + asked.slice(0, at).filter((row) => row.axis < 3).length < HELD / 2) && asked.findIndex((
        row,
      ) => row.axis === axis) === at);
    if (kept.length < asked.length && !aside)
      report.tell("conflict", statement, "one condition for each number between both ends", `Relation ${statement} states ${asked.length - kept.length} conditions more than there are free numbers between its ends. The first ones count.`, "State each direction once.", [statement]);
    const hold: ILooseHold = {
      statement,
      a: one,
      b: other,
      directions,
      turns: turns && !aside,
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
