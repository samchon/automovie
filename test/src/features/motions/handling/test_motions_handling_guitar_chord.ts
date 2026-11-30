import { AutoMovieArchetypeGuitar } from "@automovie/archetypes";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanGuitarChord,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { guitarChord } from "../../../../../packages/motions/src/handling/internal/guitarChord";
import { resolveGuitarStringContact } from "../../../../../packages/motions/src/handling/internal/resolveGuitarStringContact";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A strummed two-string chord: the left index and middle fret `string3` at
 * `fret4` and `string2` at `fret5`, and the right index sweeps both strings in
 * one stroke that crosses them at its first and second thirds.
 *
 * Scenarios:
 *
 * 1. Stop at 0.4 s, sweep 0.75 to 1.5 s, release 1.75 s of 2 s, down: the events
 *    fall at those times, with `string3` crossed at 1 s and `string2` at 1.25
 *    s, and `string3` is decisive; up reverses the crossings.
 * 2. At the first crossing the right index tip is over the first string's pluck,
 *    and the left index and middle tips are on their stops.
 * 3. The same chord planned twice samples identically.
 * 4. A sweep before the stop is refused on `stopAt`, a sweep one ulp wide on
 *    `sweepStartAt`, a sideways sweep on `direction`, a held hand on `hands`
 *    and a loose guitar on `prop`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the crossings at the sweep's thirds, the fretted and plucking tips, determinism and each refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on the guitar archetype in both directions, reads its events, resolves the displayed tips at the first crossing, replays it and submits each refused input.
 * @evidence contracts/development/testing.md#independent-expectations Thirds of [0.75, 1.5] are 1 and 1.25 s. The stops and plucks are the fret crossings and the soundboard centre's projections on the guitar's own bars, placed by its unturned frame; the fretted tips sit one defaulted string travel (2 mm) below the stops, inside the 5 mm tolerance.
 */
export async function test_motions_handling_guitar_chord(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const guitar: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "guitar",
    AutoMovieArchetypeGuitar.create(),
    { at: { x: 0.05, y: 0.72, z: 0.36 }, yaw: 0, fixed: true },
  );
  const chord: IAutoMovieMotionHumanGuitarChord = {
    prop: "guitar",
    direction: "down",
    stopAt: 0.4,
    sweepStartAt: 0.75,
    sweepEndAt: 1.5,
    releaseAt: 1.75,
    duration: 2,
  };
  const context = motionActionContext(body, chord, { props: [guitar] });
  const plan = guitarChord.plan(context);

  // 1. Events at the authored times and the sweep's thirds.
  const at = (p: typeof plan, name: string): number =>
    p.events.find((e) => e.name === name)!.share * p.duration;
  TestValidator.predicate(
    "the events fall at the authored times and the sweep's thirds",
    nclose(plan.duration, 2, 1e-12) &&
      nclose(at(plan, "stop"), 0.4, 1e-9) &&
      nclose(at(plan, "sweepStart"), 0.75, 1e-9) &&
      nclose(at(plan, "string3"), 1, 1e-9) &&
      nclose(at(plan, "string2"), 1.25, 1e-9) &&
      nclose(at(plan, "sweepEnd"), 1.5, 1e-9) &&
      nclose(at(plan, "release"), 1.75, 1e-9),
  );
  TestValidator.equals(
    "the first crossing is decisive",
    plan.contact,
    "string3",
  );
  const up = guitarChord.plan({
    ...context,
    params: { ...chord, direction: "up" },
  });
  TestValidator.predicate(
    "an upstroke crosses string2 first",
    nclose(at(up, "string2"), 1, 1e-9) && nclose(at(up, "string3"), 1.25, 1e-9),
  );

  // 2. The tips at the first crossing.
  const origin: IAutoMovieVector3 = guitar.frame.position;
  const sited = (fret: string, string: string) =>
    resolveGuitarStringContact({ fret, string }, guitar.affordances!);
  const index = sited("fret4", "string3");
  const middle = sited("fret5", "string2");
  const played = poseBones(body, resolveHumanPosture(body, plan.posture(1)));
  const tip = (
    region: "indexTipRight" | "indexTipLeft" | "middleTipLeft",
    bones: ReturnType<typeof poseBones> = played,
  ): IAutoMovieVector3 => {
    const surface = body.surfaces.regions[region];
    return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal(
      surface,
      bones.get(surface.bone)!,
    ).point;
  };
  // 5 mm: the arm planner's contact tolerance on the wrist goal plus the
  // tip's offset, and the 2 mm the fretted strings are pressed down.
  TestValidator.predicate(
    "the right index crosses string3 over the soundboard",
    vclose(
      tip("indexTipRight"),
      AutoMovieEngineVector3.add(origin, index.pluck),
      0.005,
    ),
  );
  const gapOf = (a: IAutoMovieVector3, b: IAutoMovieVector3): string =>
    (
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b)) *
      1000
    ).toFixed(1);
  TestValidator.predicate(
    `the left index and middle fret their strings ${gapOf(tip("indexTipLeft"), AutoMovieEngineVector3.add(origin, index.stop))} ${gapOf(tip("middleTipLeft"), AutoMovieEngineVector3.add(origin, middle.stop))} ${JSON.stringify(tip("middleTipLeft"))} ${JSON.stringify(AutoMovieEngineVector3.add(origin, middle.stop))}`,
    vclose(
      tip("indexTipLeft"),
      AutoMovieEngineVector3.add(origin, index.stop),
      0.005,
    ) &&
      vclose(
        tip("middleTipLeft"),
        AutoMovieEngineVector3.add(origin, middle.stop),
        0.005,
      ),
  );
  const second = poseBones(
    body,
    resolveHumanPosture(body, plan.posture(at(plan, "string2"))),
  );
  TestValidator.predicate(
    "the chord remains fretted at the second crossing",
    vclose(
      tip("indexTipLeft", second),
      AutoMovieEngineVector3.add(origin, index.stop),
      0.005,
    ) &&
      vclose(
        tip("middleTipLeft", second),
        AutoMovieEngineVector3.add(origin, middle.stop),
        0.005,
      ),
  );

  // 3. Determinism.
  const samples = (p: typeof plan): string =>
    JSON.stringify(
      Array.from({ length: 9 }, (_, i) => p.posture((i / 8) * p.duration)),
    );
  TestValidator.equals(
    "the chord is deterministic",
    samples(guitarChord.plan(context)),
    samples(plan),
  );

  // 4. Refusals by axis.
  const refused = (staged: typeof context): string | undefined => {
    try {
      guitarChord.plan(staged);
      return undefined;
    } catch (error: unknown) {
      return error instanceof AutoMovieMotionHumanRefusal
        ? error.axis
        : undefined;
    }
  };
  const loose: IAutoMovieMotionHumanProp = { ...guitar, fixed: false };
  TestValidator.equals(
    "each refused input names its axis",
    [
      refused({ ...context, params: { ...chord, sweepStartAt: 0.3 } }),
      refused({
        ...context,
        params: { ...chord, sweepStartAt: 1, sweepEndAt: 1 + Number.EPSILON },
      }),
      refused({
        ...context,
        params: { ...chord, direction: "sideways" as "down" },
      }),
      refused({
        ...context,
        entry: { ...context.entry, holds: { right: "pick" } },
      }),
      refused(motionActionContext(body, chord, { props: [loose] })),
    ],
    ["stopAt", "sweepStartAt", "direction", "hands", "prop"],
  );
}
