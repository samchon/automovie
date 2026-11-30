import { AutoMovieArchetypeGuitar } from "@automovie/archetypes";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanGuitarNote,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { guitarNote } from "../../../../../packages/motions/src/handling/internal/guitarNote";
import { resolveGuitarStringContact } from "../../../../../packages/motions/src/handling/internal/resolveGuitarStringContact";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** Rounding of a few products, metres. */
const ROUNDING: number = 1e-12;

/**
 * A stopped note: the left index lands on the fret's crossing with the string
 * by `stopAt` and holds it, the right index sweeps across the same string over
 * the soundboard centred on `pluckAt`, and both lift away by the end. Times
 * must rise strictly, both hands must be free and the guitar must stand fixed
 * on its own support.
 *
 * Scenarios:
 *
 * 1. On a guitar lying on its back on a table, neck to the performer's left, the
 *    note lasts its authored duration and its events fall at the authored stop,
 *    pluck and release.
 * 2. At the pluck the left index tip is on the stop and the right index tip on the
 *    string over the soundboard's centre.
 * 3. The same note planned twice samples identically.
 * 4. A pluck before the stop is refused on `stopAt` as a parameter, a hand that
 *    holds something on `hands` as a channel, and a guitar that is not fixed on
 *    `prop` as an affordance.
 * 5. Where a fret crosses a string (`resolveGuitarStringContact`), on two 0.6 m
 *    strings 10 mm apart: the stop at (0.1, 0, 0), the pluck over the
 *    soundboard's centre at (0.5, 0, 0), the normal +Y, the sweep half the
 *    spacing along -Z; a fret missing the string, a guitar without the fret and
 *    a single string are refused on `fret`, `prop` and `string`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two fingertips' contacts and timing, determinism, the admission refusals and the fret and string geometry.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on the guitar archetype, reads its events, resolves the displayed index tips at the pluck, replays it, submits each refused input, and resolves two adjacent strings with missing or disconnected fret cases.
 * @evidence contracts/development/testing.md#independent-expectations The events are the authored times over the authored duration. The stop and the pluck are the fret's crossing with the string and the soundboard centre's projection on it, read from the guitar's own bars and placed by its unturned frame; the straight fixture places them at x = 0.1 and x = 0.5 with a half-spacing sweep.
 */
export async function test_motions_handling_guitar_note(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const model = AutoMovieArchetypeGuitar.create();
  const at: IAutoMovieVector3 = { x: 0.05, y: 0.72, z: 0.36 };
  const guitar: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "guitar",
    model,
    { at, yaw: 0, fixed: true },
  );
  const note: IAutoMovieMotionHumanGuitarNote = {
    prop: "guitar",
    fret: "fret3",
    string: "string1",
    stopAt: 0.6,
    pluckAt: 1.1,
    releaseAt: 1.6,
    duration: 2,
  };
  const context = motionActionContext(body, note, { props: [guitar] });
  const plan = guitarNote.plan(context);

  // 1. Duration and events.
  TestValidator.predicate(
    "the note keeps its authored duration and times",
    nclose(plan.duration, note.duration, ROUNDING) &&
      (["stop", "pluck", "release"] as const).every((name) =>
        nclose(
          plan.events.find((e) => e.name === name)!.share * plan.duration,
          note[`${name}At`],
          1e-9,
        ),
      ),
  );

  // 2. The fingertips at the pluck.
  const sites = resolveGuitarStringContact(note, guitar.affordances!);
  const origin: IAutoMovieVector3 = guitar.frame.position;
  const played = poseBones(
    body,
    resolveHumanPosture(body, plan.posture(note.pluckAt)),
  );
  const tip = (
    region: "indexTipLeft" | "indexTipRight",
    bones: ReturnType<typeof poseBones> = played,
  ): IAutoMovieVector3 => {
    const surface = body.surfaces.regions[region];
    return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal(
      surface,
      bones.get(surface.bone)!,
    ).point;
  };
  // 5 mm: the arm planner's contact tolerance on the wrist goal plus the
  // pointing hand's tip offset, against strings about 7 mm apart.
  TestValidator.predicate(
    "the left index tip stops the string at the fret",
    vclose(
      tip("indexTipLeft"),
      AutoMovieEngineVector3.add(origin, sites.stop),
      0.005,
    ),
  );
  TestValidator.predicate(
    "the right index tip crosses the string over the soundboard",
    vclose(
      tip("indexTipRight"),
      AutoMovieEngineVector3.add(origin, sites.pluck),
      0.005,
    ),
  );
  const fretted = poseBones(
    body,
    resolveHumanPosture(body, plan.posture(note.releaseAt - 0.05)),
  );
  TestValidator.predicate(
    "the fret remains stopped after the pluck until release",
    vclose(
      tip("indexTipLeft", fretted),
      AutoMovieEngineVector3.add(origin, sites.stop),
      0.005,
    ),
  );

  // 3. Determinism.
  const samples = (p: typeof plan): string =>
    JSON.stringify(
      Array.from({ length: 9 }, (_, i) => p.posture((i / 8) * p.duration)),
    );
  TestValidator.equals(
    "the note is deterministic",
    samples(guitarNote.plan(context)),
    samples(plan),
  );

  // 4. Admission refusals.
  const loose: IAutoMovieMotionHumanProp = { ...guitar, fixed: false };
  for (const [label, staged, kind, axis] of [
    [
      "a pluck before the stop",
      { ...context, params: { ...note, pluckAt: 0.6 } },
      "parameter",
      "stopAt",
    ],
    [
      "a held hand",
      { ...context, entry: { ...context.entry, holds: { left: "pick" } } },
      "channel",
      "hands",
    ],
    [
      "a loose guitar",
      motionActionContext(body, note, { props: [loose] }),
      "affordance",
      "prop",
    ],
  ] as const)
    TestValidator.predicate(`${label} is refused`, () => {
      try {
        guitarNote.plan(staged);
      } catch (error: unknown) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === kind &&
          error.axis === axis
        );
      }
      return false;
    });

  // 5. Where a fret crosses a string: two 0.6 m strings along X centred at
  // x = 0.3 m, 10 mm apart, a 60 mm fret along -Z at x = 0.1 m and the
  // soundboard's centre at x = 0.5 m.
  function bar(
    id: string,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    length: number,
  ): IAutoMovieAffordance {
    return {
      id,
      kind: "bar",
      frame: { translation: point, rotation, scale: { x: 1, y: 1, z: 1 } },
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
  const straight = resolveGuitarStringContact(
    { fret: "fret1", string: "string1" },
    [...strings, fret, board],
  );
  TestValidator.predicate(
    "the sites",
    vclose(straight.stop, { x: 0.1, y: 0, z: 0 }, ROUNDING) &&
      vclose(straight.pluck, { x: 0.5, y: 0, z: 0 }, ROUNDING) &&
      vclose(straight.normal, { x: 0, y: 1, z: 0 }, ROUNDING) &&
      vclose(straight.sweep, { x: 0, y: 0, z: -0.005 }, ROUNDING),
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
