import { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";

import { FRAME } from "../influence/FRAME";
import { placeFrame } from "../influence/placeFrame";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndMade } from "./ILooseEndMade";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILoosePass } from "./ILoosePass";
import type { ILooseReader } from "./ILooseReader";
import { readEnd } from "./readEnd";
import { tellDoubt } from "./tellDoubt";

/** The velocity of what carries a frame, for itself. */
const SELF: Float64Array = Float64Array.from({ length: 36 }, (_, k) => (k % 7 === 0 ? 1 : 0));

/**
 * Read an end that a rule places from others, as a movement is played.
 *
 * Each carrier holds its origin by its share, so the shares of a force add up to it. The frame turns with its
 * carriers as its rule says at each second, and a moment on it reaches each of them by the work that it does there.
 * Of a mean these moments add up to it too. What the rule takes from the world, such as the axes of a common mass or an
 * upright direction, or from a member that carries nothing, bears its part of the moment there.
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
    inner.map(({ place: [x, y, z], frame }, member) => {
      const sources: Rule.IFramePlace["sources"] = [{ body: 0, link: member, matrix: SELF }];
      return frame
        ? { ...placeFrame(frame), sources }
        : {
            // What has no axes only gives its place.
            at: {
              position: { x, y, z },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            sources,
            given: new Float64Array(6),
          };
    }),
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
      (rule.axes === "first" && member > 0) ||
      (rule.axes === "second" && member !== 1),
  );
  /** How far the others lie from it that tell where it points. */
  const far: number = rule.axes === "first"
    ? Math.max(...inner.map(({ place: seat }) => Math.sqrt(seat.reduce((sum, value, axis) => sum + (value - place[axis]) ** 2, 0))))
    : 0;
  const { position: origin } = value.at;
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
    passTo: (member, [a, b, c]) => {
      const turns: Float64Array = new Float64Array(18);
      for (const { link, matrix } of laid.sources)
        if (link === member)
          for (let k: number = 0; k < 18; ++k)
            turns[k] += matrix[18 + k] / shares[member];
      return {
        turns,
        arm: [x - origin.x + a, y - origin.y + b, z - origin.z + c],
        lever: [beside[0] + a, beside[1] + b, beside[2] + c],
      };
    },
    reading: {
      place,
      frame: framed ? frame : null,
      line: rule.axes === "all" && inner.length === 1 ? inner[0].line : null,
      reach: Math.min(
        far > 0 ? far : Infinity,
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

  /**
   * Tell how a push reaches one of the others that has a share.
   *
   * @param ahead From the end to the place of the push, which goes with it, metres.
   */
  readonly passTo: (member: number, ahead: readonly [number, number, number]) => ILoosePass;
}
