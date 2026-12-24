import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndMade } from "./ILooseEndMade";
import type { ILooseEndReading } from "./ILooseEndReading";
import { readEnd } from "./readEnd";
import { readFrameTurn } from "./readFrameTurn";
import { shareTurns } from "./shareTurns";

/**
 * Read an end that is made of others.
 *
 * Its place is their mean and its attitude the nearest to theirs, as a movement is played. A place beside the
 * mean goes with that attitude.
 */
export function readMade(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  { made: { statement, members }, own }: Pick<ILooseEnd, "own"> & { readonly made: ILooseEndMade },
  places: Float64Array,
  states: Float64Array,
  second: number,
): IMadeReading {
  const inner: readonly ILooseEndReading[] = members.map(({ end }) =>
    readEnd(one, end, places, states, second),
  );
  const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) =>
    inner.reduce(
      (sum, { place }, member) => sum + members[member].weight * place[axis],
      0,
    ),
  );
  const turns: readonly [number, number, number, number][] = inner.flatMap(
    ({ frame }) => (frame ? [readFrameTurn(frame)] : []),
  );
  if (turns.length < inner.length)
    return { reading: { place: [x, y, z], frame: null, line: null, reach: Infinity }, beside: [0, 0, 0], places: inner.map((
      { place },
    ) => place), more: inner.map(() => null) };
  const { rotation: [a, b, c, d], shares, single } = shareTurns(
    turns,
    members.map(({ weight }) => weight),
  );
  if (!single && one.report.once(`made/${statement}`))
    one.report.tell("undecided", [statement, second], "attitudes with one nearest rotation", `At second ${second} the frames of which an end of relation ${statement} is made are turned so far apart that no single rotation is nearest to all. That of the greatest weight counts there.`, "Give one of them more weight, or name frames that are turned less against each other.", [statement]);
  const [mean, frame]: readonly Float64Array[] = [
    new Float64Array(FRAME),
    new Float64Array(FRAME),
  ];
  writeStillFrame(
    { position: { x, y, z }, rotation: { x: a, y: b, z: c, w: d } },
    mean,
    0,
  );
  carryFrame(mean, 0, own!, 0, frame, 0);
  const beside: readonly [number, number, number] = [
    frame[0] - x,
    frame[1] - y,
    frame[2] - z,
  ];
  return {
    reading: {
      place: [frame[0], frame[1], frame[2]],
      frame,
      line: inner.length === 1 ? inner[0].line : null,
      reach: Math.min(...inner.map(({ reach }) => reach)),
    },
    beside,
    places: inner.map(({ place }) => [
      place[0] + beside[0],
      place[1] + beside[1],
      place[2] + beside[2],
    ]),
    more: shares.map((share, member) => (inner.length === 1
      ? null
      : share.map(
          (value, entry) => value - (entry % 4 === 0 ? members[member].weight : 0),
        ))),
  };
}

/** An end made of others, with what each of these does for it. */
interface IMadeReading {
  readonly reading: ILooseEndReading;

  /** From the mean of the places to the end, metres in the world. */
  readonly beside: readonly [number, number, number];

  /** Where each of the others is, moved by `beside`. */
  readonly places: readonly (readonly [number, number, number])[];

  /**
   * How the attitude follows that of each of the others beyond its weight, row by row. `null` when it does by
   * its weight alone, or when the end has no attitude.
   */
  readonly more: readonly (readonly number[] | null)[];
}
