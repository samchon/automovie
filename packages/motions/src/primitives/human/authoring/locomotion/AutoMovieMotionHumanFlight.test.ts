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
        { phases, start: "air", end: "end", launch, landing: "feet", turns: { somersaults: 1 }, shape: "tuck" },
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

  test("a velocity-stated push, arc and rotation prepare what their launches declare", () => {
    const context = motionActionContext(body, {});
    const phases = clock(context, [
      { name: "push", length: PUSH, event: false },
      { name: "air", length: AIR },
    ]);
    const velocity = { x: 0, y: Math.sqrt(2 * AutoMovieCoreGravity.STANDARD * APEX), z: 0.5 };
    // The same prepared motion: the same findings, or the same events and root.
    const same = (
      a: ReturnType<typeof AutoMovieMotionHumanFlight.arc>,
      b: ReturnType<typeof AutoMovieMotionHumanFlight.arc>,
    ): void => {
      if (!a.success) {
        if (b.success) assert.fail("only the first was refused");
        assert.deepEqual(a.errors, b.errors);
        return;
      }
      if (!b.success) assert.fail("only the second was refused");
      assert.deepEqual(a.value.events, b.value.events);
      for (const t of [0, PUSH, PUSH + AIR / 2, PUSH + AIR]) {
        const root = (part: IAutoMovieMotionHumanPreparedPart) =>
          evaluatorPrepareRead(body, { ...preparedMotion.of(part.tracks), end: PUSH + AIR })(
            t,
            [],
            undefined,
            context.entry.posture,
          ).root;
        assert.deepEqual(root(a.value), root(b.value), `root at ${t} s`);
      }
    };
    const push = { phases, start: "push", time: "air", feet: "both" } as const;
    const pushed = AutoMovieMotionHumanFlight.takeoff(context, { ...push, velocity });
    same(pushed, AutoMovieMotionHumanFlight.takeoff(context, { ...push, launch: velocity }));
    const beneath = { ...context, beneath: [requireMotionValue(pushed)] };
    const land = { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;
    same(
      AutoMovieMotionHumanFlight.arc(beneath, { phases, start: "air", end: "end", velocity, land }),
      AutoMovieMotionHumanFlight.arc(beneath, {
        phases, start: "air", end: "end", launch: velocity, land, landing: "point", landingPlacement: "height",
      }),
    );
    const caught = AutoMovieMotionHumanFlight.arc(beneath, { phases, start: "air", end: "end", velocity });
    if (caught.success) assert.fail("an arc with no landing was not refused");
    assert.equal(caught.errors[0]!.axis, "arc.landing");
    same(
      AutoMovieMotionHumanFlight.rotate(beneath, {
        phases, start: "air", end: "end", somersaults: 1, twists: 0.5, shape: "tuck", velocity, land,
      }),
      AutoMovieMotionHumanFlight.rotate(beneath, {
        phases, start: "air", end: "end", turns: { somersaults: 1, twists: 0.5 }, shape: "tuck", launch: velocity, land,
      }),
    );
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
