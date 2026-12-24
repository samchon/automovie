import { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";

import { FRAME } from "../influence/FRAME";
import { placeFrame } from "../influence/placeFrame";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndMade } from "./ILooseEndMade";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILooseReader } from "./ILooseReader";
import { readEnd } from "./readEnd";
import { tellDoubt } from "./tellDoubt";

/**
 * Read an end that a rule places from others, as a movement is played.
 *
 * Each carrier holds it by its share. So the shares of a pull add up to the pull, their moments too, and a place
 * beside the frame goes with the mean turn of what carries it.
 */
export function readMade(
  one: ILooseReader,
  { made: { statement, members, rule }, own }: Pick<ILooseEnd, "own"> & { readonly made: ILooseEndMade },
  places: Float64Array,
  states: Float64Array,
  second: number,
): IMadeReading {
  const inner: readonly ILooseEndReading[] = members.map(({ end }) =>
    readEnd(one, end, places, states, second),
  );
  const { value, shares, doubt }: Rule.IRuledFrame = rule.place(
    inner.map(({ place: [x, y, z], frame }) =>
      frame
        ? placeFrame(frame)
        : {
            // What has no axes only gives its place.
            at: {
              position: { x, y, z },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            sources: [],
            given: new Float64Array(6),
          },
    ),
  );
  if (doubt !== null) tellDoubt(one.report, statement, second, doubt);
  const laid: Rule.IFramePlace = Rule.fixFrame(value, placeFrame(own!).at);
  const { x, y, z } = laid.at.position;
  const place: readonly [number, number, number] = [x, y, z];
  const beside: readonly number[] = place.map(
    (middle, axis) =>
      middle -
      inner.reduce((sum, seat, member) => sum + shares[member] * seat.place[axis], 0),
  );
  const framed: boolean = inner.every(
    ({ frame }, member) =>
      frame !== null ||
      rule.axes === "none" ||
      (rule.axes === "first" && member > 0),
  );
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame(laid.at, frame, 0);
  frame.set(laid.given!, 12);
  return {
    shares,
    seats: inner.map(({ place: seat }) => [
      seat[0] + beside[0],
      seat[1] + beside[1],
      seat[2] + beside[2],
    ]),
    reading: {
      place,
      frame: framed ? frame : null,
      line: rule.axes === "all" && inner.length === 1 ? inner[0].line : null,
      reach: Math.min(
        ...inner.flatMap(({ reach }, member) =>
          shares[member] > 0 ? [reach] : [],
        ),
      ),
    },
  };
}

/** An end that a rule places from others, with what each of these does for it. */
interface IMadeReading {
  readonly reading: ILooseEndReading;

  /** Share by which each of the others carries it. They add up to 1. */
  readonly shares: readonly number[];

  /** Where each of the others is held, metres in the world. Their mean by the shares is the end. */
  readonly seats: readonly (readonly [number, number, number])[];
}
