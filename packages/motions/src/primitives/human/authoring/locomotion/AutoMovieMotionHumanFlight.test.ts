import { AutoMovieCoreFilmTolerance, AutoMovieCoreGravity, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { evaluatorPrepareRead } from "../../../../internal/evaluator/evaluatorPrepareRead";
import { toHumanMotionError } from "../../../../internal/human-refusal-diagnostics/toHumanMotionError";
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

  test("a measured and placed fall is the fall that the context form prepares", () => {
    const context = motionActionContext(body, {}, { at: { x: 0, y: 6, z: 0 } });
    const physics = { drag: 0.5, velocity: { x: 1, y: 0, z: 0 } };
    const measured = requireMotionValue(AutoMovieMotionHumanFlight.measureFall(context, physics));
    const phases = clock(context, [{ name: "drop", length: measured.land, event: false }]);
    const fell = requireMotionValue(
      AutoMovieMotionHumanFlight.fall(context, { ...physics, phases, start: "drop", end: "end" }),
    );
    assert.equal(fell.events.find(({ name }) => name === "touchdown")?.time, measured.land);
    const prepared = requireMotionValue(AutoMovieMotionHumanFlight.prepareFall(context, physics));
    assert.deepEqual(prepared.measure, measured);
    assert.equal(prepared.inflatedDuration, 0);
    const placed = requireMotionValue(prepared.place({ phases, end: "end" }));
    assert.deepEqual(placed.events, fell.events);
    for (const t of [0, measured.land / 2, measured.land]) {
      const root = (part: IAutoMovieMotionHumanPreparedPart) =>
        evaluatorPrepareRead(body, { ...preparedMotion.of(part.tracks), end: measured.land })(
          t,
          [],
          undefined,
          context.entry.posture,
        ).root;
      assert.deepEqual(root(placed), root(fell), `root at ${t} s`);
    }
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
      AutoMovieMotionHumanFlight.rotate(beneath, {
        phases, start: "air", end: "end", somersaults: 1, twists: 0.5, shape: "tuck", velocity, land,
      }),
      AutoMovieMotionHumanFlight.rotate(beneath, {
        phases, start: "air", end: "end", turns: { somersaults: 1, twists: 0.5 }, shape: "tuck", launch: velocity, land,
      }),
    );
  });

  test("a velocity-stated arc ends airborne over its whole clock and lands only on its height", () => {
    const context = motionActionContext(body, {});
    const phases = clock(context, [{ name: "air", length: AIR, event: false }]);
    const velocity = { x: 0, y: Math.sqrt(2 * AutoMovieCoreGravity.STANDARD * APEX), z: 0.5 };
    const flown = requireMotionValue(
      AutoMovieMotionHumanFlight.arc(context, { phases, start: "start", end: "end", velocity }),
    );
    assert.equal(flown.ends?.kind, "airborne");
    assert.deepEqual(flown.events, []);
    const root = evaluatorPrepareRead(body, { ...preparedMotion.of(flown.tracks), end: AIR })(
      AIR,
      [],
      undefined,
      context.entry.posture,
    ).root;
    const fallen: number = velocity.y * AIR - (AutoMovieCoreGravity.STANDARD * AIR * AIR) / 2;
    assert.ok(Math.abs(root.y - context.entry.posture.root.y - fallen) < 1e-9, `${root.y} m`);
    const at = (y: number) => ({
      type: "world",
      transform: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }) as const;
    const landed = requireMotionValue(
      AutoMovieMotionHumanFlight.arc(context, { phases, start: "start", end: "end", velocity, land: at(root.y) }),
    );
    assert.deepEqual(landed.events, [{ name: "land", time: AIR }]);
    assert.equal(landed.ends, undefined);
    const missed = AutoMovieMotionHumanFlight.arc(context, {
      phases, start: "start", end: "end", velocity, land: at(root.y + 0.1),
    });
    if (missed.success) assert.fail("an arc that comes down off its landing was not refused");
    assert.equal(missed.errors[0]!.axis, "land");
  });

  test("an impact flies one ballistic arc from its delayed launch and lands both feet on its cue", () => {
    const g: number = AutoMovieCoreGravity.STANDARD;
    const speed: number = 0.8;
    const context = motionActionContext(body, {}, { offset: 7 });
    const cue = clock(context, [
      { name: "before", length: 0.2, event: false },
      { name: "flight", length: (2 * speed) / g, event: false },
      { name: "land", length: 1, event: false },
    ]);
    const input = {
      phases: cue,
      launch: { type: "velocity", velocity: { x: 0, y: speed, z: 0 } },
      land: "feet",
      start: "flight",
      time: "land",
      end: "end",
    } as const;
    const impact = requireMotionValue(AutoMovieMotionHumanFlight.impact(context, input));
    const read = evaluatorPrepareRead(body, { ...preparedMotion.of(impact.tracks), end: cue.end });
    const rootAt = (t: number) => read(t, [], undefined, context.entry.posture).root;
    const start: number = cue.time("flight");
    const touch: number = cue.time("land");
    const rise: number = rootAt(start + speed / g).y - rootAt(start).y;
    assert.ok(Math.abs(rise - speed ** 2 / (2 * g)) < 1e-10, `${rise} m`);
    assert.ok(Math.abs(rootAt(touch).y - rootAt(start).y) < 1e-10, `${rootAt(touch).y} m`);
    assert.deepEqual(names(impact), ["launched", "landed"]);
    assert.equal(impact.events[1]!.time, touch);
    assert.equal(impact.ends?.kind, "standing");
    const back = AutoMovieMotionHumanFlight.impact(context, { ...input, land: "back" });
    if (back.success) assert.fail("an impact on the back was not refused");
    assert.equal(back.errors[0]!.axis, "land");
  });

  test("a solved flight carries the flying point onto its target by its apex or its time", () => {
    const context = motionActionContext(body, {});
    const g: number = AutoMovieCoreGravity.STANDARD;
    const point = (x: number, y: number, z: number) => ({
      type: "world",
      transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }) as const;
    const start = point(0, 1, 0);
    const end = point(0.6, 1.2, 1.5);
    const lands = (solved: { velocity: { x: number; y: number; z: number }; duration: number }): void => {
      const t: number = solved.duration;
      assert.ok(Math.abs(solved.velocity.x * t - 0.6) < 1e-12);
      assert.ok(Math.abs(solved.velocity.z * t - 1.5) < 1e-12);
      assert.ok(Math.abs(1 + solved.velocity.y * t - (g * t * t) / 2 - 1.2) < 1e-12);
    };
    const byApex = requireMotionValue(AutoMovieMotionHumanFlight.solve(context, { start, end, apex: APEX }));
    assert.ok(Math.abs(byApex.velocity.y - Math.sqrt(2 * g * APEX)) < 1e-12);
    lands(byApex);
    lands(requireMotionValue(AutoMovieMotionHumanFlight.solve(context, { start, end, duration: 0.7 })));
    const both = AutoMovieMotionHumanFlight.solve(context, { start, end, apex: APEX, duration: 0.7 });
    if (both.success) assert.fail("a flight with both an apex and a time was not refused");
    assert.equal(both.errors[0]!.axis, "apex");
    const low = AutoMovieMotionHumanFlight.solve(context, { start, end, apex: 0.1 });
    if (low.success) assert.fail("an apex below the rise was not refused");
    assert.equal(low.errors[0]!.kind, "reach");
    const pushed = requireMotionValue(AutoMovieMotionHumanFlight.velocityFromPush(byApex, PUSH));
    assert.equal(pushed.y, byApex.velocity.y);
    assert.ok(Math.abs(pushed.z) < Math.abs(byApex.velocity.z));
  });

  test("a trampoline bout reaches each measured apex over a bed that rides under the feet", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const context = motionActionContext(body, {}, {
      props: [{ subject: "bed", frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity }, points: {} }],
    });
    const bed = {
      bed: { type: "root", entity: "bed" },
      keep: 0.5,
      push: 0.6,
      apex: 1,
      count: 2,
      stiffness: { linear: 20000, cubic: 0 },
    } as const;
    const timing = requireMotionValue(AutoMovieMotionHumanFlight.bounced(context, bed));
    const phases = clock(context, [{ name: "bout", length: timing.duration, event: false }]);
    const bout = requireMotionValue(
      AutoMovieMotionHumanFlight.bounce(context, { ...bed, phases, start: "start", end: "end" }),
    );
    assert.deepEqual(names(bout), ["takeoff0", "apex0", "touchdown0", "takeoff1", "apex1", "touchdown1"]);
    assert.equal(bout.ends?.kind, "standing");
    assert.equal(bout.flights, 2);
    const read = evaluatorPrepareRead(body, { ...preparedMotion.of(bout.tracks), end: timing.duration });
    const root = (t: number) => read(t, [], undefined, context.entry.posture).root.y;
    timing.heights.forEach((height: number, k: number): void => {
      const rise: number = root(timing.apexes[k]!) - root(timing.takeoffs[k]!);
      assert.ok(Math.abs(rise - height) < 1e-9, `flight ${k} rises ${rise} m, not ${height} m`);
    });
    const short = AutoMovieMotionHumanFlight.bounce(context, {
      ...bed, phases, start: "start", end: "start",
    });
    if (short.success) assert.fail("a bout with no window was not refused");
  });

  test("a cord catches the fall at its slack length and turns it at the energy's depth", () => {
    // aae68a6b2c checkTether: a ballistic drop and the undamped oscillator at the named cue.
    const context = motionActionContext(body, {}, { at: { x: 1, y: 3, z: 2 }, offset: 15 });
    const origin = context.entry.pose.root!.translation;
    const slack: number = 0.3;
    const length: number = 1;
    const omega: number = 7;
    const g: number = AutoMovieCoreGravity.STANDARD;
    const anchor = { ...origin, y: origin.y + length - slack };
    const world = (position: { x: number; y: number; z: number }) => ({
      type: "world",
      transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }) as const;
    const props = {
      anchor: world(anchor),
      length,
      stiffness: body.massModel.mass * omega ** 2,
      damping: 0,
    };
    const measure = requireMotionValue(AutoMovieMotionHumanFlight.measureTether(context, props));
    const taut: number = Math.sqrt((2 * slack) / g);
    const equilibrium: number = g / omega ** 2;
    const extension: number = equilibrium + Math.hypot(equilibrium, (g * taut) / omega);
    const turn: number = Math.atan2(g * taut, -omega * equilibrium) / omega;
    assert.ok(Math.abs(measure.taut - taut) < 1e-12);
    assert.ok(Math.abs(measure.lowest - (taut + turn)) < 1e-12);
    assert.ok(Math.abs(measure.drop - (length + extension)) < 1e-12);
    const phases = clock(context, [
      { name: "wait", length: 0.4, event: false },
      { name: "cord", length: 2, event: false },
    ]);
    const part = requireMotionValue(
      AutoMovieMotionHumanFlight.tether(context, { ...props, phases, start: "cord", end: "end" }),
    );
    const read = evaluatorPrepareRead(body, { ...preparedMotion.of(part.tracks), end: phases.end });
    const root = (t: number) => read(t, [], undefined, context.entry.posture).root;
    const start: number = phases.time("cord");
    assert.ok(Math.abs(root(start + taut / 2).y - (origin.y - slack / 4)) < 1e-10);
    assert.ok(Math.abs(root(start + measure.lowest).y - (origin.y - slack - extension)) < 1e-10);
    assert.ok(root(start + measure.lowest + 0.1).y > root(start + measure.lowest).y);
    assert.deepEqual(
      [names(part), part.contacts.length, part.ends?.kind],
      [["taut", "lowest", "rebound"], 0, "airborne"],
    );
    const offAxis = AutoMovieMotionHumanFlight.measureTether(context, {
      ...props, anchor: world({ ...anchor, x: origin.x + 0.1 }),
    });
    const below = AutoMovieMotionHumanFlight.measureTether(context, { ...props, stiffness: props.stiffness / 100 });
    if (offAxis.success || below.success) assert.fail("an anchor off the axis or a path through the floor was not refused");
    assert.equal(offAxis.errors[0]!.axis, "anchor");
    assert.equal(below.errors[0]!.axis, "anchor");
  });

  test("a leap from a moving seat inherits its velocity and lands on the measured cue", () => {
    // aae68a6b2c checkLeap: the seat read in film seconds, the measured touchdown, the support checks.
    const offset: number = 9;
    const drift: number = 0.9;
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const at = (x: number): IAutoMovieRigidTransform => ({ position: { x, y: 0.5, z: 0 }, rotation: identity });
    const fixture: IAutoMovieMotionHumanProp = {
      subject: "seat",
      frame: at(0),
      points: { seat: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
      motion: (t: number): IAutoMovieRigidTransform => at(drift * (t - offset)),
    };
    const context = motionActionContext(body, {}, {
      at: { x: 0, y: 0.5, z: 0 },
      offset,
      props: [fixture],
      base: { kind: "seated" },
      supports: [{ part: "seat", kind: "seat", support: { kind: "prop", subject: "seat", point: "seat" } }],
    });
    const seat = { type: "site", entity: "seat", site: "seat" } as const;
    const push = { x: 0.1, y: 0, z: 0 };
    const start: number = 0.2;
    const detached: IAutoMovieMotionError = toHumanMotionError({
      kind: "affordance", axis: "seat", value: seat,
      reason: "the carrier lost its seat", fix: "release before detachment",
    }, offset + start);
    type SiteReader = ReturnType<NonNullable<IAutoMovieMotionHumanPropReader["prepareSite"]>>;
    const carrier: IAutoMovieMotionHumanPropReader = {
      ...context.prop("seat")!,
      prepareSite: (): SiteReader => (): ReturnType<SiteReader> =>
        ({ success: false, value: null, errors: [detached] }),
    };
    const unavailable = AutoMovieMotionHumanFlight.measureLeap(
      { ...context, prop: (): IAutoMovieMotionHumanPropReader => carrier },
      { seat, push, time: start },
    );
    if (unavailable.success) assert.fail("a detached seat was not refused");
    assert.equal(unavailable.value, null);
    assert.equal(unavailable.errors[0], detached);
    const measured = requireMotionValue(AutoMovieMotionHumanFlight.measureLeap(context, { seat, push, time: start }));
    assert.ok(Math.abs(measured.velocity.x - 1) < 1e-7 && Math.abs(measured.velocity.y) < 1e-7);
    const phases = clock(context, [
      { name: "hold", length: start, event: false },
      { name: "leave", length: measured.duration, event: false },
      { name: "touch", length: 1, event: false },
    ]);
    const props = { phases, start: "leave", time: "touch", end: "end", seat, push } as const;
    const part = requireMotionValue(AutoMovieMotionHumanFlight.leap(context, props));
    const read = evaluatorPrepareRead(body, { ...preparedMotion.of(part.tracks), end: phases.end });
    const root = (t: number) => read(t, [], undefined, context.entry.posture).root;
    const origin = context.entry.pose.root!.translation;
    const mid = root(start + measured.duration / 2);
    assert.ok(Math.abs(root(start / 2).x - (origin.x + (drift * start) / 2)) < 1e-7);
    assert.ok(Math.abs(mid.x - (origin.x + drift * start + measured.duration / 2)) < 1e-7);
    assert.ok(Math.abs(mid.y - (origin.y - (AutoMovieCoreGravity.STANDARD * measured.duration ** 2) / 8)) < 1e-7);
    assert.deepEqual(names(part), ["left", "touchdown", "stood"]);
    const other = AutoMovieMotionHumanFlight.measureLeap(context, { seat: { ...seat, site: "wrong" }, time: start });
    const timing = AutoMovieMotionHumanFlight.leap(context, { ...props, start: "hold" });
    if (other.success || timing.success) assert.fail("a wrong seat or a mistimed touchdown was not refused");
    assert.equal(other.errors[0]!.axis, "seat");
    assert.equal(timing.errors[0]!.axis, "time");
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
