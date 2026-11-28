import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { strict as assert } from "node:assert";

import { guitarNoteEntry } from "../../../../../packages/motions/src/handling/internal/guitarNoteEntry";
import { resolveGuitarStringContact } from "../../../../../packages/motions/src/handling/internal/resolveGuitarStringContact";
import { vclose } from "../../internal/vclose";

/** Rounding of a few products, metres. */
const ROUNDING: number = 1e-12;

/**
 * A stopped note's admission reads its times and contact ownership: times must
 * rise strictly from entry to clearance (`0 < stopAt < pluckAt < releaseAt <
 * duration`), both hands must be free, and the guitar must stand fixed on its
 * own support.
 *
 * Scenarios:
 *
 * 1. A pluck before the stop is refused on `stopAt` as a parameter.
 * 2. A hand that holds something is refused on `hands` as a channel.
 * 3. A guitar that is not fixed is refused on `prop` as an affordance.
 * 4. Where a fret crosses a string (`resolveGuitarStringContact`), on two 0.6 m
 *    strings 10 mm apart: the stop at (0.1, 0, 0), the pluck over the
 *    soundboard's centre at (0.5, 0, 0), the normal +Y, the sweep half the
 *    spacing along -Z; a fret missing the string, a guitar without the fret and
 *    a single string are refused on `fret`, `prop` and `string`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines ordered note phases, free hands, fixed guitar and geometric fret and string contact resolution.
 * @evidence contracts/development/testing.md#behavioral-verification Submits malformed timing, an occupied hand and moving guitar, then resolves two adjacent strings and missing or disconnected fret cases.
 * @evidence contracts/development/testing.md#independent-expectations The straight fixture places stop at x = 0.1 and pluck at x = 0.5. Its 10 mm string spacing gives half-spacing sweep, and refusal axes distinguish each missing prerequisite.
 */
export function test_motions_handling_guitar_note(): void {
  const times = { stopAt: 0.5, pluckAt: 0.9, releaseAt: 1.3, duration: 1.6 };
  guitarNoteEntry.timing(times);
  guitarNoteEntry.hands({});
  guitarNoteEntry.instrument("guitar", { fixed: true });
  assert.throws(
    () => guitarNoteEntry.timing({ ...times, pluckAt: 0.5 }),
    refused("parameter", "stopAt"),
  );
  for (const holds of [{ left: "pick" }, { right: "pick" }])
    assert.throws(
      () => guitarNoteEntry.hands(holds),
      refused("channel", "hands"),
    );
  assert.throws(
    () => guitarNoteEntry.instrument("guitar", { fixed: false }),
    refused("affordance", "prop"),
  );

  // 4. Where a fret crosses a string (`resolveGuitarStringContact`): two 0.6 m
  // strings along X centred at x = 0.3 m, 10 mm apart, a 60 mm fret along -Z
  // at x = 0.1 m and the soundboard's centre at x = 0.5 m.
  function bar(
    id: string,
    at: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    length: number,
  ): IAutoMovieAffordance {
    return {
      id,
      kind: "bar",
      frame: { translation: at, rotation, scale: { x: 1, y: 1, z: 1 } },
      extent: null,
      length,
    };
  }
  const along: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const across: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    90,
  );
  const board: IAutoMovieAffordance = {
    id: "body",
    kind: "surface",
    frame: {
      translation: { x: 0.5, y: 0, z: 0 },
      rotation: along,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
  const strings: IAutoMovieAffordance[] = [
    bar("string1", { x: 0.3, y: 0, z: 0 }, along, 0.6),
    bar("string2", { x: 0.3, y: 0, z: 0.01 }, along, 0.6),
  ];
  const fret: IAutoMovieAffordance = bar(
    "fret1",
    { x: 0.1, y: 0, z: 0.005 },
    across,
    0.06,
  );
  const sites: ReturnType<typeof resolveGuitarStringContact> =
    resolveGuitarStringContact({ fret: "fret1", string: "string1" }, [
      ...strings,
      fret,
      board,
    ]);
  TestValidator.predicate(
    "the sites",
    vclose(sites.stop, { x: 0.1, y: 0, z: 0 }, ROUNDING) &&
      vclose(sites.pluck, { x: 0.5, y: 0, z: 0 }, ROUNDING) &&
      vclose(sites.normal, { x: 0, y: 1, z: 0 }, ROUNDING) &&
      vclose(sites.sweep, { x: 0, y: 0, z: -0.005 }, ROUNDING),
  );
  function unsited(affordances: IAutoMovieAffordance[]): string {
    try {
      resolveGuitarStringContact(
        { fret: "fret1", string: "string1" },
        affordances,
      );
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    }
    return "admitted";
  }
  TestValidator.equals(
    "the site refusals",
    [
      unsited([
        ...strings,
        bar("fret1", { x: 0.9, y: 0, z: 0.005 }, across, 0.06),
        board,
      ]),
      unsited([...strings, board]),
      unsited([strings[0]!, fret, board]),
    ],
    ["fret", "prop", "string"],
  );
}

/** Match the note input that failed admission. */
function refused(
  kind: AutoMovieMotionHumanRefusal["kind"],
  axis: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === kind &&
    error.axis === axis;
}
