import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { SETTLED } from "./SETTLED";
import { createState } from "./createState";
import { measureApart } from "./measureApart";
import { measurePieces } from "./measurePieces";
import { namePart } from "./namePart";
import { prepareSpan } from "./prepareSpan";
import { readOpen } from "./readOpen";
import { standStill } from "./standStill";
import { stepLoose } from "./stepLoose";
import { stopState } from "./stopState";

/**
 * Bring a given begin to the lengths of its cords, its holds, its joints and what these owe each other, at one second.
 *
 * What is firm cannot be longer or shorter than it is. A begin that is, by however little, would
 * be corrected within the first step, and the way of that correction over a short step is a great
 * speed that nothing gave. So it is corrected before, where no time passes, and the given speeds stay.
 *
 * Everything moves as little as the lengths ask, the light more than the heavy, and what leads
 * stays. All conditions are met together, so nothing depends on where one begins to count. Each round
 * is a step without any force and speed that goes to the nearest places on the conditions as they are
 * there, and the next one starts from these places and no pull. With the pulls of all rounds together a
 * line that is pushed apart far would fold instead. A cord that gives way keeps the stretch in which
 * it is given, because that is a strain and no fault. What moved by more than the tolerance is told.
 *
 * @param given The state at the begin, with the turns that its holds keep.
 * @param budget Operations that are left. They are counted down. Without enough of them the given state
 *   stays, and the first step behind it names what is missing.
 * @returns The state, which is the given one when it met everything.
 * @reference Baumgarte, Stabilization of constraints and integrals of motion in dynamical systems,
 *   1972: a begin that does not meet its conditions carries the fault on.
 * @reference Goldenthal, Harmon, Fattal, Bercovier and Grinspun, Efficient simulation of inextensible
 *   cloth, ACM TOG 26(3), 2007, section 4: the nearest place on the conditions, weighed by the masses,
 *   and the fast projection, which starts each round from the last places.
 */
export function layLengths(
  moving: ILooseCase,
  given: ILooseState,
  second: number,
  budget: { left: number },
): ILooseState {
  const { report } = moving;
  const still: ILooseCase = standStill(moving, second);
  const one: ILooseCase = {
    ...still,
    report: report.open(),
    laws: [],
    pushes: [],
    // What is only being drawn together is no fault of the begin, and a stretch is a strain.
    holds: still.holds.map((hold) => (hold.yields || readOpen(hold, second) > 0
      ? { ...hold, during: { start: Infinity, end: Infinity } }
      : hold)),
    bends: [],
    curls: [],
    clamps: [],
    guides: [],
    props: { ...still.props, gravity: { x: 0, y: 0, z: 0 } },
    rigids: still.rigids.map((rigid) => ({ ...rigid, outside: null })),
    joints: still.joints.map((joint) => ({
      ...joint,
      freedoms: joint.freedoms.map((freedom) => ({
        ...freedom,
        stiffness: 0,
        damping: 0,
        friction: 0,
      })),
    })),
    bounds: false,
  };
  const { places, speeds, rigids, turns, bases, lengths } = given;
  const long: Float64Array = measurePieces(one.pieces, places);
  const from: ILooseState = {
    ...createState(one, { places, speeds: new Float64Array(speeds.length), rigids: rigids.map((
      value,
      k,
    ) => (k % STATE < 7 ? value : 0)), turns }, second, bases),
    lengths: lengths.map((length, piece) => (one.gives[piece] > 0
      ? long[piece]
      : length)),
    ties: given.ties,
    bonds: given.bonds,
    parted: given.parted,
  };
  const free: ILooseSpan = prepareSpan(one, second, second + 1, from);
  const span: ILooseSpan = {
    ...free,
    pairs: [],
    meets: [],
    weave: { ...free.weave, crosses: new Map() },
    shape: null,
  };
  let found: ILooseState = from;
  let left: number = Infinity;
  for (
    let round: number = 0;
    round < ROUNDS && left > SETTLED * one.distance;
    ++round
  ) {
    const read: ILooseStep | null = stepLoose(
      one,
      span,
      found,
      second,
      second + 1,
      false,
      budget,
      1,
    );
    if (!read) break;
    left = measureApart(one, read.state, found);
    found =
      { ...stopState(one, read.state, second), lengths: from.lengths, pulls: new Float64Array(from.pulls.length) };
  }
  if (budget.left < 0) return given;
  const settled: boolean = left <= SETTLED * one.distance;
  if (!settled) {
    report.tell(
      "undecided",
      [second, left],
      "places that keep every length",
      `At second ${second} no places were found near the given ones that keep the lengths of all cords, holds and joints. The last round still moved them by ${left} metres. It begins at the given places, and the first step corrects them.`,
      "Give a begin that is as long as the cords are.",
    );
    return given;
  }

  if (measureApart(one, found, given) <= SETTLED * one.distance) return given;
  const laid: ILooseState = {
    ...createState(moving, { places: found.places, speeds, rigids: rigids.map((
      value,
      k,
    ) => (k % STATE < 7 ? found.rigids[k] : value)), turns: found.turns }, second, bases),
    ties: given.ties,
    bonds: given.bonds,
  };
  const none: Float64Array = new Float64Array(0);
  function tell(part: Parameters<typeof namePart>[0], far: number): void {
    if (far <= one.distance) return;
    report.tell(
      "conflict",
      [second, far],
      `a begin that keeps every length to within ${one.distance} metres`,
      `At second ${second} the given places of ${namePart(part)} are not as far apart as its lengths and what holds it ask. It begins at the nearest places that are, up to ${far} metres from the given ones.`,
      "Give a begin that is as long as the cords are, or state how far they stretch.",
    );
  }
  for (const { part, first, count } of one.cords)
    tell(part, measureApart({ rigids: [] }, { places: laid.places.subarray(3 * first, 3 * (first + count)), rigids: none }, { places: places.subarray(3 * first, 3 * (first + count)), rigids: none }));
  for (const { part, first, count } of one.groups) {
    const [from13, to13]: [number, number] = [
      STATE * first,
      STATE * (first + count),
    ];
    tell(
      part,
      measureApart(
        { rigids: one.rigids.slice(first, first + count) },
        { places: none, rigids: laid.rigids.subarray(from13, to13) },
        { places: none, rigids: rigids.subarray(from13, to13) },
      ),
    );
  }
  return laid;
}

/** Most rounds. The fault that is left falls with its square, so few are needed where places exist at all. */
const ROUNDS: number = 32;
