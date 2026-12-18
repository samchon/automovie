import { AutoMovieCoreFilmTolerance, AutoMovieCoreGravity, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { evaluatorPrepareRead } from "../../../../internal/evaluator/evaluatorPrepareRead";
import { preparedMotion } from "../../../../internal/test/motions/preparedMotion";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../../../internal/phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanFlight } from "./AutoMovieMotionHumanFlight";

const PUSH: number = 0.4;
const APEX: number = 0.4;
/** Time up and down the same height, from free fall. */
const AIR: number = (2 * Math.sqrt(2 * AutoMovieCoreGravity.STANDARD * APEX)) / AutoMovieCoreGravity.STANDARD;

describe("AutoMovieMotionHumanFlight on a prepared clock", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  const clock = <Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    phases: { name: Instant; length: number; event?: boolean }[],
  ): IAutoMovieMotionHumanPhases<Instant> =>
    requireMotionValue(
      prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: phases.map((phase) => ({ ...phase, fixed: true })),
      }),
    ) as IAutoMovieMotionHumanPhases<Instant>;

  const names = (part: IAutoMovieMotionHumanPreparedPart): string[] => part.events.map(({ name }) => name);

  test("a push emits the takeoff and the flight after it its apex", () => {
    const context = motionActionContext(body, {});
    const phases = clock(context, [
      { name: "push", length: PUSH, event: false },
      { name: "air", length: AIR },
    ]);
    const launch = { type: "course" as const, start: "support" as const, apex: APEX };
    const pushed = requireMotionValue(
      AutoMovieMotionHumanFlight.takeoff(context, { phases, start: "push", time: "air", feet: "both", launch }),
    );
    assert.deepEqual(names(pushed), ["takeoff"]);
    const flown = requireMotionValue(
      AutoMovieMotionHumanFlight.arc(
        { ...context, beneath: [pushed] },
        { phases, start: "air", end: "end", launch, landing: "feet" },
      ),
    );
    assert.ok(names(flown).includes("apex"), names(flown).join());
    // The flight leaves from where the push left the body.
    const root = (part: IAutoMovieMotionHumanPreparedPart) =>
      evaluatorPrepareRead(body, { ...preparedMotion.of(part.tracks), end: PUSH + AIR })(
        PUSH,
        [],
        undefined,
        context.entry.posture,
      ).root;
    const gap: number = AutoMovieCoreVector3.distance(root(pushed), root(flown));
    assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE, `${gap} m at the release`);
  });

  test("a turning flight closes, peaks and opens", () => {
    const context = motionActionContext(body, {});
    const phases = clock(context, [
      { name: "push", length: PUSH, event: false },
      { name: "air", length: AIR },
    ]);
    const launch = { type: "course" as const, start: "support" as const, apex: APEX };
    const pushed = requireMotionValue(
      AutoMovieMotionHumanFlight.takeoff(context, { phases, start: "push", time: "air", feet: "both", launch }),
    );
    const flown = requireMotionValue(
      AutoMovieMotionHumanFlight.rotate(
        { ...context, beneath: [pushed] },
        { phases, start: "air", end: "end", launch, landing: "feet", turns: { somersault: 1 }, shape: "tuck" },
      ),
    );
    for (const name of ["closed", "apex", "opened"]) assert.ok(names(flown).includes(name), names(flown).join());
  });

  test("a fall comes down as gravity says", () => {
    const context = motionActionContext(body, {}, { at: { x: 0, y: 6, z: 0 } });
    const seconds: number = Math.sqrt((2 * 6) / AutoMovieCoreGravity.STANDARD);
    const fell = requireMotionValue(
      AutoMovieMotionHumanFlight.fall(context, {
        phases: clock(context, [{ name: "drop", length: seconds, event: false }]),
        start: "drop",
        end: "end",
      }),
    );
    assert.ok(names(fell).includes("touchdown"), names(fell).join());
    const read = evaluatorPrepareRead(body, { ...preparedMotion.of(fell.tracks), end: seconds });
    const t: number = seconds / 2;
    const dropped: number =
      context.entry.posture.root.y - read(t, [], undefined, context.entry.posture).root.y;
    assert.ok(Math.abs(dropped - (AutoMovieCoreGravity.STANDARD * t * t) / 2) < 1e-6, `${dropped} m`);
  });

  test("a landing touches down on both feet and ends standing", () => {
    const context = motionActionContext(body, {}, {
      base: { kind: "airborne" },
      velocity: { x: 0, y: -0.8, z: 0 },
    });
    const landed = requireMotionValue(
      AutoMovieMotionHumanFlight.land(context, {
        phases: clock(context, [{ name: "land", length: 1, event: false }]),
        time: "start",
        end: "end",
      }),
    );
    assert.equal(landed.events.find(({ name }) => name === "touchdown")?.time, 0);
    assert.deepEqual(landed.contacts.map(({ part }) => part).sort(), ["leftFoot", "rightFoot"]);
    assert.equal(landed.ends?.kind, "standing");
  });

  test("a push off one foot is refused on the launch's own path", () => {
    const context = motionActionContext(body, {});
    const refused = AutoMovieMotionHumanFlight.takeoff(context, {
      phases: clock(context, [
        { name: "push", length: PUSH, event: false },
        { name: "air", length: AIR },
      ]),
      start: "push",
      time: "air",
      feet: "left",
      launch: { type: "course", start: "support", apex: APEX },
    });
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "takeoff.feet");
  });
});
