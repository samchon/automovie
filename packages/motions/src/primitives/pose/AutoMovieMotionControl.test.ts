import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMoviePartAttachment,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { during } from "../../internal/statement/during";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { compileActs } from "../../internal/test/staging/compileActs";
import { drawActs } from "../../internal/test/staging/drawActs";
import { placeBox } from "../../internal/test/staging/placeBox";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { statesOutcome } from "../../internal/test/staging/statesOutcome";
import { controlCases } from "../../executable/cases/staged/controlCases";
import { AutoMovieMotionVariation } from "../variation/AutoMovieMotionVariation";
import { AutoMovieMotionControl } from "./AutoMovieMotionControl";

useStageCompiler();

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

/** Fixed panel body exposing two independent rotary controls (`lhs`, `rhs`) over `[-120, 120]` degrees. */
function dualControlPanel(id: string): IAutoMovieStagingBody {
  const axis = (name: string): IAutoMovieRigAxis => ({
    id: name,
    motion: "turn",
    direction: { x: 0, y: 1, z: 0 },
    range: { least: -120, most: 120 },
    rest: 0,
    speed: 720,
    acceleration: 7200,
  });
  const dialLink = (name: string): IAutoMovieRigLink => ({
    id: name,
    mass: { mass: 0.2, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN },
    solids: [{
      kind: "box",
      id: `${name}Solid`,
      material: "steel",
      halfExtents: { x: 0.06, y: 0.005, z: 0.01 },
      transform: { position: ORIGIN, rotation: IDENTITY_ROTATION },
    }],
  });
  const hinge = (name: string, child: string, position: IAutoMovieVector3): IAutoMovieRigJoint => ({
    id: name,
    parent: "panel",
    child,
    frame: { position, rotation: IDENTITY_ROTATION },
    motion: { type: "axes", axes: [axis("turn")] },
  });
  return {
    id,
    fixed: true,
    start: {
      in: { type: "world" },
      place: { position: ORIGIN, rotation: IDENTITY_ROTATION },
      values: [{ of: "lhs", value: 0 }, { of: "rhs", value: 0 }],
    },
    rig: {
      type: "rig",
      id,
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "panel",
          mass: null,
          solids: [{
            kind: "box",
            id: "panelSolid",
            material: "steel",
            halfExtents: { x: 0.3, y: 0.01, z: 0.12 },
            transform: { position: ORIGIN, rotation: IDENTITY_ROTATION },
          }],
        },
        dialLink("leftDial"),
        dialLink("rightDial"),
      ],
      joints: [
        hinge("lhs", "leftDial", { x: -0.15, y: 0.02, z: 0 }),
        hinge("rhs", "rightDial", { x: 0.15, y: 0.02, z: 0 }),
      ],
      sites: [
        { id: "leftMark", material: "steel", surface: { type: "point" }, on: { type: "link", id: "leftDial", frame: { position: { x: 0.05, y: 0.005, z: 0 }, rotation: IDENTITY_ROTATION } } },
        { id: "rightMark", material: "steel", surface: { type: "point" }, on: { type: "link", id: "rightDial", frame: { position: { x: 0.05, y: 0.005, z: 0 }, rotation: IDENTITY_ROTATION } } },
      ],
    },
  };
}

/** Fixed hub with one rotating mount port and an independent wheel body that can attach and detach. */
function hubAndWheel(): readonly [IAutoMovieStagingBody, IAutoMovieStagingBody] {
  const hub: IAutoMovieStagingBody = {
    id: "hub",
    fixed: true,
    start: {
      in: { type: "world" },
      place: { position: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY_ROTATION },
      values: [{ of: "spin", value: 0 }],
    },
    rig: {
      type: "rig",
      id: "hub",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "base", mass: null, solids: [{ kind: "box", id: "baseSolid", material: "steel", halfExtents: { x: 0.04, y: 0.01, z: 0.04 }, transform: { position: ORIGIN, rotation: IDENTITY_ROTATION } }] },
        { id: "flange", mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.002, y: 0.002, z: 0.002 }, products: ORIGIN }, solids: [{ kind: "box", id: "flangeSolid", material: "steel", halfExtents: { x: 0.05, y: 0.01, z: 0.05 }, transform: { position: ORIGIN, rotation: IDENTITY_ROTATION } }] },
      ],
      joints: [{
        id: "spin",
        parent: "base",
        child: "flange",
        frame: { position: { x: 0, y: 0.04, z: 0 }, rotation: IDENTITY_ROTATION },
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -360, most: 360 }, rest: 0, speed: 720, acceleration: 7200 }] },
      }],
      sites: [{ id: "mount", material: "steel", surface: { type: "point" }, on: { type: "link", id: "flange", frame: { position: { x: 0.05, y: 0, z: 0 }, rotation: IDENTITY_ROTATION } } }],
    },
  };
  const wheelBase = placeBox({ id: "wheel", half: { x: 0.08, y: 0.02, z: 0.08 }, mass: 2, at: { x: 0.13, y: 0.54, z: 0 } });
  assert.ok(wheelBase.rig.type === "rig");
  const wheel: IAutoMovieStagingBody = {
    ...wheelBase,
    rig: {
      ...wheelBase.rig,
      sites: [
        ...(wheelBase.rig.sites ?? []),
        { id: "seat", material: "wood", surface: { type: "point" }, on: { type: "link", id: "box", frame: { position: { x: -0.08, y: 0, z: 0 }, rotation: IDENTITY_ROTATION } } },
        { id: "mark", material: "wood", surface: { type: "point" }, on: { type: "link", id: "box", frame: { position: { x: 0.08, y: 0, z: 0 }, rotation: IDENTITY_ROTATION } } },
      ],
    },
  };
  return [hub, wheel];
}

describe("AutoMovieMotionControl", (): void => {
  test("resolves a nested turn and its generated end after changing and restoring its duration", () => {
    for (const duration of [1, 1.5, 1]) {
      const turn = AutoMovieMotionControl.turn({
        id: "opens", body: "panel", control: "lhs", start: 0, duration, from: 0, to: 90, ramp: 0.1, rampShare: 0.25,
      });
      const cue: IAutoMovieStagingGroup = { type: "group", id: "cue", statements: [turn] };
      const input = { seconds: 2, gravity: 0, bodies: [dualControlPanel("panel")] };
      const played = playActs({ ...input, statements: [cue, after("done", at("cue/opens/end"), 0)] });
      assert.equal(played.second("done"), duration);
      assert.equal(played.second("cue/opens/end"), duration);
      const rows = played.report.statements.filter(({ statement }) => statement.path.join("/") === "cue/opens/turn");
      assert.equal(rows.length, 1);
      assert.ok(rows[0]!.answers.length > 0 && rows[0]!.answers.every(({ outcome }) => outcome.type === "met"));
      for (const side of ["left", "right"] as const) {
        assertNear(played.value("panel", "lhs", duration / 2, undefined, side), 45, "midpoint", 0.001);
        assertNear(played.value("panel", "lhs", duration, undefined, side), 90, "held", 0.001);
      }
      for (const id of ["opens/end", "cue/opens/end/extra", "cue/opens/absent"]) {
        const invalid = compileActs({ ...input, statements: [cue, after("done", at(id), 0)] });
        assert.ok(!invalid.success && invalid.errors.some(({ kind }) => kind === "reference"), id);
      }
    }
  });

  test.each([
    [2, 0.1, 90], [2, 0.1, -90], [0.2, 0.1, 10], [0.2, 0.1, -10],
  ] as const)("Bound the entire control ramp by its declared speed and acceleration, %s s with %s s and %s degrees", (duration, ramp, to) => {
    const turn = AutoMovieMotionControl.turn({ id: "turn", body: "panel", control: "lhs", from: 0, to, start: 0, duration, ramp, rampShare: 0.25 });
    assert.deepEqual(turn.run, {
      id: "turn", body: "panel", of: "lhs", begin: "begin", end: "end", from: 0, to, duration, ramp: { seconds: ramp, share: 0.25 },
    });
    const play = playActs({ seconds: duration, gravity: 0, bodies: [dualControlPanel("panel")], statements: [turn] });
    const span = Math.min(ramp, duration / 4);
    const speed = to / (duration - span);
    for (const count of [8, 16]) {
      for (const end of [false, true]) {
        let previous = 0;
        for (let i = 0; i <= count; ++i) {
          const offset = span * i / count;
          const second = end ? duration - offset : offset;
          const sample = play.reader.read({ second, rates: true, side: end ? "left" : "right" }).bodies[0];
          assert.ok(sample?.type === "present" && sample.rates);
          const rate = sample.rates[0]!;
          const angle = speed * offset * offset / (2 * span);
          assertNear(play.value("panel", "lhs", second), end ? to - angle : angle, "angle", 0.001);
          assertNear(rate, speed * i / count, "rate", 0.001);
          assert.ok(Math.abs(rate) <= 720);
          if (i !== 0) {
            const acceleration = (rate - previous) * count / span;
            assertNear(acceleration, speed / span, "acceleration toward the middle", 0.001);
            assert.ok(Math.abs(acceleration) <= 7200);
          }
          previous = rate;
        }
      }
    }
  });

  test.each([90, -90])("a ramped turn of %i degrees is no faster than its cruise two thirds along each ramp", (to): void => {
    const [duration, ramp] = [2, 0.3];
    const play = playActs({
      seconds: duration, gravity: 0, bodies: [dualControlPanel("panel")],
      statements: [AutoMovieMotionControl.turn({ id: "turn", body: "panel", control: "lhs", from: 0, to, start: 0, duration, ramp, rampShare: 0.25 })],
    });
    const cruise = to / (duration - ramp);
    const rateAt = (second: number): number => {
      const sample = play.reader.read({ second, rates: true }).bodies[0];
      assert.ok(sample?.type === "present" && sample.rates);
      return sample.rates[0]!;
    };
    // A ramp that had to cover as far as the cruise does in the same time would peak at 4/3 of its speed here.
    for (const end of [false, true])
      for (const along of [2 / 3 - 0.01, 2 / 3, 2 / 3 + 0.01]) {
        const second = end ? duration - along * ramp : along * ramp;
        assertNear(rateAt(second), cruise * along, `speed at ${second}`, 0.001);
      }
    assertNear(rateAt(duration / 2), cruise, "cruise", 0.001);
    assertNear(play.value("panel", "lhs", duration, undefined, "left"), to, "whole turn", 0.001);
  });

  test("a seeded start and duration move the named turn and wheel release together", (): void => {
    const [hub, wheel] = hubAndWheel();
    const copy = (who: checkVaried.Who, body: IAutoMovieStagingBody, id: string) => {
      assert.ok(body.rig.type === "rig");
      return checkVaried.aside(who, { ...body, id, rig: { ...body.rig, id } });
    };
    checkVaried({
      seconds: 1.5, gravity: 9.80665,
      props: (["named", "beside"] as const).map((who) => copy(who, wheel, who + " wheel")),
      body: (who) => copy(who, hub, who),
      act: (who, { start, duration }) => {
        const id = checkVaried.actOf(who);
        const attachment = AutoMovieMotionControl.attach({
          support: { body: who, port: "mount" },
          base: { body: who + " wheel", port: "seat" },
          from: STAGE_START, to: at(id + "/end"),
        });
        return [
          AutoMovieMotionControl.turn({
            id, body: who, control: "spin", from: 0, to: 90, start, duration, ramp: 0.1, rampShare: 0.25,
          }),
          {
            type: "relation", id: who + " holds", during: attachment.during,
            a: onPart(attachment.support.body, attachment.support.port),
            b: onPart(attachment.base.body, attachment.base.port),
            meet: "frames", lead: 1,
          },
        ];
      },
      numbers: {
        start: { mean: 0.15, spread: 0.05, error: 1e-6, per: "body", read: (play, who) => checkVaried.secondOf(play, who, "begin") },
        duration: {
          mean: 1, spread: 0.1, error: 1e-6, per: "body",
          read: (play, who) => checkVaried.secondOf(play, who, "end") - checkVaried.secondOf(play, who, "begin"),
        },
      },
      holds: (play, who) => {
        const begin = checkVaried.secondOf(play, who, "begin");
        const end = checkVaried.secondOf(play, who, "end");
        const mid = (begin + end) / 2;
        assertNear(play.value(who, "spin", mid), 45, "half turn", 0.001);
        const seat = play.frame(who + " wheel", "seat", mid).position;
        const mount = play.frame(who, "mount", mid).position;
        assert.ok(AutoMovieGeometryMath.hypot(seat.x - mount.x, seat.y - mount.y, seat.z - mount.z) <= 0.001);
        const after = play.frame(who + " wheel", "seat", 1.5).position;
        assertNear(after.y, mount.y - 9.80665 * ((1.5 - end) * (1.5 - end)) / 2, "drop from release", 0.002);
      },
    });
  });

  test("a fixed wheel cannot follow its mount and the nearest frames retain the miss", (): void => {
    const [hub, wheel] = hubAndWheel();
    const attached = AutoMovieMotionControl.attach({
      support: { body: hub.id, port: "mount" }, base: { body: wheel.id, port: "seat" },
      from: STAGE_START, to: null,
    });
    // The two fixed axes differ in height. No amount of hub rotation closes that gap.
    const start = wheel.start!;
    const raised = { ...start, place: { ...start.place, position: { ...start.place.position, y: 0.64 } } };
    const { played, errors } = drawActs({
      seconds: 1, gravity: 0, bodies: [hub, { ...wheel, start: raised, fixed: true }],
      statements: [
        AutoMovieMotionControl.turn({ id: "spin", body: hub.id, control: "spin", from: 0, to: 90, start: 0, duration: 1 }),
        {
          type: "relation", id: "blocked", during: attached.during,
          a: onPart(attached.support.body, attached.support.port), b: onPart(attached.base.body, attached.base.port),
          meet: "frames", lead: 1,
        },
      ],
    });
    assert.ok(errors.some(({ reason }) => reason.includes("blocked")), JSON.stringify(errors));
    const mount = played.frame("hub", "mount", 1).position;
    const seat = played.frame("wheel", "seat", 1).position;
    assertNear(seat.x, 0.05, "fixed seat", 0.001);
    assertNear(mount.y, 0.54, "fixed height of the rotating mount", 0.001);
    assertNear(seat.y - mount.y, 0.1, "unavoidable vertical gap", 0.001);
    assertNear(AutoMovieGeometryMath.hypot(mount.x, mount.z), 0.05, "mount radius", 0.001);
  });

  test.each([0, 1])("a manner varies a short straight turn by level %i across its full duration", (level): void => {
    const table = (low: number, high: number) => ({
      type: "table" as const, by: "skill", rows: [{ at: 0, value: low }, { at: 1, value: high }],
    });
    const play = playActs({
      seconds: 0.5, gravity: 0, bodies: [dualControlPanel("panel")],
      statements: [
        AutoMovieMotionControl.turn({
          id: "sweep", body: "panel", control: "lhs", from: table(-5, 5), to: table(15, -15),
          start: 0, duration: table(0.2, 0.3),
        }),
        AutoMovieMotionVariation.manner({
          id: "mood", body: "panel", during: during(STAGE_START, null), of: ["sweep"],
          values: [{ name: "skill", value: level }],
        }),
      ],
    });
    const duration = level === 0 ? 0.2 : 0.3;
    const sign = level === 0 ? 1 : -1;
    assertNear(play.second("sweep/end"), duration, "drawn end", 1e-9);
    for (const share of [0, 0.05, 0.5, 0.95, 1]) {
      assertNear(play.value("panel", "lhs", share * duration), sign * (-5 + 20 * share), "signed value", 0.001);
      assertNear(play.value("panel", "rhs", share * duration), 0, "sibling", 0.001);
    }
  });

  test.each([8, 16])("a turn reserves the stated ramp share at each end across %i samples", (count) => {
    const turn = { id: "turn", body: "panel", control: "lhs", from: 0, to: 30, start: 0, duration: 1, ramp: 0.4 };
    for (const rampShare of [0.4, 0.125, 0.4]) {
      const play = playActs({
        seconds: 1, gravity: 0, bodies: [dualControlPanel("panel")],
        statements: [AutoMovieMotionControl.turn({ ...turn, rampShare })],
      });
      const speed = 30 / (1 - rampShare);
      for (let i = 0; i <= count; ++i) {
        const second = i / count;
        const sample = play.reader.read({ second, side: second === 1 ? "left" : "right", rates: true }).bodies[0];
        assert.ok(sample?.type === "present" && sample.rates);
        assertNear(sample.rates[0]!, speed * Math.min(1, second / rampShare, (1 - second) / rampShare), "speed", 0.001);
      }
      assertNear(play.value("panel", "lhs", 1, undefined, "left"), 30, "end angle", 0.001);
    }
  });

  test("a ramped turn that begins at a moment joins the rest before it and the rest behind it", (): void => {
    const play = playActs({
      seconds: 1.8, gravity: 0, bodies: [dualControlPanel("panel")],
      statements: [
        after("cue", STAGE_START, 0.3),
        AutoMovieMotionControl.turn({
          id: "turn", body: "panel", control: "lhs", from: 0, to: 60, start: at("cue"), duration: 1, ramp: 0.2, rampShare: 0.25,
        }),
      ],
    });
    assertNear(play.second("turn/begin"), 0.3, "begin at the cue", 1e-9);
    assertNear(play.second("turn/end"), 1.3, "end", 1e-9);
    for (const [second, value] of [[0, 0], [0.3, 0], [0.8, 30], [1.3, 60], [1.8, 60]] as const)
      assertNear(play.value("panel", "lhs", second), value, `angle at ${second}`, 0.001);
    assertJoined(play, "panel", ["leftMark"], ["cue", "turn/begin", "turn/end"]);
  });

  test("a short turn keeps the central half straight even with a long ramp", (): void => {
    const play = playActs({
      seconds: 0.2, gravity: 0, bodies: [dualControlPanel("panel")],
      statements: [AutoMovieMotionControl.turn({
        id: "short", body: "panel", control: "lhs", from: 0, to: 10, start: 0, duration: 0.2, ramp: 0.1, rampShare: 0.25,
      })],
    });
    const cruise = 10 / 0.15;
    const advance = cruise * 0.05 / 2;
    for (const [second, value, speed] of [[0, 0, 0], [0.05, advance, cruise], [0.15, 10 - advance, cruise], [0.2, 10, 0]] as const) {
      assertNear(play.value("panel", "lhs", second), value, "angle", 0.001);
      const sample = play.reader.read({ second, rates: true, side: second === 0.2 ? "left" : "right" }).bodies[0];
      assert.ok(sample?.type === "present" && sample.rates);
      assertNear(sample.rates[0]!, speed, "speed", 0.001);
    }
  });

  test("an unrounded reversal reports the speed jump beside its played values", (): void => {
    const { played, errors } = drawActs({
      seconds: 2, gravity: 0, bodies: [dualControlPanel("panel")],
      statements: [
        AutoMovieMotionControl.turn({ id: "out", body: "panel", control: "lhs", from: 0, to: 90, start: 0, duration: 1 }),
        AutoMovieMotionControl.turn({ id: "back", body: "panel", control: "lhs", from: 90, to: 0, start: at("out/end"), duration: 1 }),
      ],
    });
    assert.ok(errors.some(({ reason }) => reason.includes("jump") && reason.includes("lhs") && reason.includes("180")), JSON.stringify(errors));
    assertNear(played.value("panel", "lhs", 1), 90, "reversal", 0.001);
  });

  test("a short ramp reports both infeasible limits and keeps its stated duration", () => {
    const { played, errors } = drawActs({
      seconds: 0.2, gravity: 0, bodies: [dualControlPanel("panel")],
      statements: [AutoMovieMotionControl.turn({
        id: "fast", body: "panel", control: "lhs", from: 0, to: 120, start: 0, duration: 0.2, ramp: 0.05, rampShare: 0.25,
      })],
    });
    for (const limit of ["speed", "acceleration"])
      assert.ok(errors.some(({ reason }) => reason.includes("lhs") && reason.includes(limit)), JSON.stringify(errors));
    assertNear(played.second("fast/end"), 0.2, "duration", 1e-9);
  });

  test("an out-of-range turn reports the named control beside the nearest motion", (): void => {
    const { played, errors } = drawActs({
      seconds: 2, gravity: 0, bodies: [dualControlPanel("panel")],
      statements: [AutoMovieMotionControl.turn({ id: "over", body: "panel", control: "lhs", from: 0, to: 150, start: 0, duration: 2 })],
    });
    assert.ok(errors.some(({ reason }) => reason.includes("lhs")), JSON.stringify(errors));
    const last = played.value("panel", "lhs", 2);
    assertNear(last, 120, "positive stop", 0.5);
    const miss = errors.find(({ kind, reason }) => kind === "missed" && reason.includes("over/turn"));
    assert.ok(miss, JSON.stringify(errors.map(({ reason }) => reason)));
    const gap = /missed by (\S+) deg/.exec(miss.reason);
    assertNear(Number(gap?.[1]), 150 - last, miss.reason, 0.5);
  });

  test.each([90, -90])("a linear turn of %i degrees follows its signed secant between the endpoints", (degrees): void => {
    const played = playActs({
      seconds: 2, gravity: 0,
      bodies: [dualControlPanel("panel")],
      statements: [AutoMovieMotionControl.turn({
        id: "sweep", body: "panel", control: "lhs", from: 0, to: degrees, start: 0, duration: 2, ramp: 0.1, rampShare: 0.25,
      })],
    });
    const cruise = degrees / 1.9;
    for (const second of [0, 0.25, 0.5, 1, 1.5, 1.75, 2]) {
      const angle = second === 0 ? 0 : second === 2 ? degrees : (second - 0.05) * cruise;
      assertNear(played.value("panel", "lhs", second), angle, `turn at ${second} s`, 0.01);
      assertNear(played.value("panel", "rhs", second), 0, `sibling at ${second} s`, 0.01);
    }
    // Each end parabola joins the straight section at its cruise speed.
    for (const [second, speed] of [[0, 0], [0.1, cruise], [1.9, cruise], [2, 0]] as const) {
      const sample = played.reader.read({ second, rates: true, side: second === 2 ? "left" : "right" }).bodies[0];
      assert.ok(sample?.type === "present" && sample.rates);
      assertNear(sample.rates[0]!, speed, `rate at ${second} s`, 0.001);
    }
  });

  test("publishes scoped turn moments and named attachment intervals", (): void => {
    const forward: IAutoMovieStagingGroup = AutoMovieMotionControl.turn({
      id: "forward",
      ramp: 0.1, rampShare: 0.25, // This panel takes 720 / 7200 seconds to reach its speed limit.
      body: "panel",
      control: "lhs",
      from: 0,
      to: 90,
      start: 0,
      duration: 1,
    });
    const back: IAutoMovieStagingGroup = AutoMovieMotionControl.turn({
      id: "back",
      ramp: 0.1, rampShare: 0.25,
      body: "panel",
      control: "lhs",
      from: 90,
      to: 0,
      start: { type: "instant", id: "forward/end" },
      duration: 1,
    });

    // Sequenced turns play through the compiler with scoped begin/end moments and untouched sibling control.
    const played = playActs({
      seconds: 2,
      gravity: 0,
      bodies: [dualControlPanel("panel")],
      statements: [forward, back],
    });
    assertNear(played.second("forward/begin"), 0, "forward/begin", 1e-9);
    assertNear(played.second("forward/end"), 1, "forward/end", 1e-9);
    assertNear(played.second("back/begin"), 1, "back/begin", 1e-9);
    assertNear(played.second("back/end"), 2, "back/end", 1e-9);
    assertNear(played.value("panel", "lhs", 0), 0, "lhs at start", 0.5);
    assertNear(played.value("panel", "lhs", 0.5), 45, "lhs at 0.5 s midpoint", 0.5);
    assertNear(played.value("panel", "lhs", 1), 90, "lhs at forward/end", 0.5);
    assertNear(played.value("panel", "lhs", 1.5), 45, "lhs at return midpoint", 0.5);
    assertNear(played.value("panel", "lhs", 2), 0, "lhs at back/end", 0.5);
    for (const side of ["left", "right"] as const) {
      const panel = played.reader.read({ second: 1, side, rates: true }).bodies[0];
      assert.ok(panel?.type === "present" && panel.rates);
      assertNear(panel.rates[0]!, 0, `no jump at the reversal from the ${side}`, 0.001);
    }
    for (const second of [0, 0.5, 1, 1.5, 2])
      assertNear(played.value("panel", "rhs", second), 0, `rhs stays at rest at ${second} s`, 0.5);

    // Serializable half-open attachment interval binds two distinct bodies over named turn moments.
    const spin: IAutoMovieStagingGroup = AutoMovieMotionControl.turn({
      id: "spin",
      ramp: 0.1, rampShare: 0.25, // The hub stops before releasing the wheel (720 / 7200).
      body: "hub",
      control: "spin",
      from: 0,
      to: 90,
      start: 0,
      duration: 1,
    });
    const attached: IAutoMoviePartAttachment = AutoMovieMotionControl.attach({
      support: { body: "hub", port: "mount" },
      base: { body: "wheel", port: "seat" },
      from: at("spin/begin"),
      to: at("spin/end"),
    });
    assert.deepEqual(JSON.parse(JSON.stringify(attached)), attached);
    assert.deepEqual(attached.during, during(at("spin/begin"), at("spin/end")));
    assert.notEqual(attached.support.body, attached.base.body);

    // Play the hub-wheel pair attached over [spin/begin, spin/end) and released at spin/end with single ownership.
    const [hub, wheel] = hubAndWheel();
    const detached = playActs({
      seconds: 1.5,
      gravity: 9.80665,
      bodies: [hub, wheel],
      statements: [
        spin,
        {
          type: "relation",
          id: "wheelOnHub",
          during: attached.during,
          a: onPart(attached.support.body, attached.support.port),
          b: onPart(attached.base.body, attached.base.port),
          meet: "frames",
          lead: 1,
        },
      ],
    });
    // While attached at 0.5 s, wheel seat tracks hub mount exactly without falling.
    const seatAtHalf = detached.frame("wheel", "seat", 0.5).position;
    const mountAtHalf = detached.frame("hub", "mount", 0.5).position;
    assertNear(seatAtHalf.x, mountAtHalf.x, "attached seat x matches mount", 0.002);
    assertNear(seatAtHalf.y, mountAtHalf.y, "attached seat y matches mount", 0.002);
    assertNear(seatAtHalf.z, mountAtHalf.z, "attached seat z matches mount", 0.002);
    // After release at spin/end (1.0 s), wheel falls freely under gravity: dy = -0.5 * g * (0.5)^2 = -1.2258 m.
    const seatAfterRelease = detached.frame("wheel", "seat", 1.5).position;
    const expectedDrop = 0.5 * 9.80665 * 0.5 * 0.5;
    assertNear(seatAfterRelease.y, mountAtHalf.y - expectedDrop, "released wheel drops under gravity without duplicate hub hold", 0.02);

    // Reject zero duration and missing body/control roles through the real compiler.
    const zeroDuration = compileActs({
      seconds: 1,
      gravity: 0,
      bodies: [dualControlPanel("panel")],
      statements: [
        AutoMovieMotionControl.turn({
          id: "instantaneous",
          body: "panel",
          control: "lhs",
          from: 0,
          to: 90,
          start: 0,
          duration: 0,
        }),
      ],
    });
    assert.ok(!zeroDuration.success && zeroDuration.errors.length > 0, "zero duration with distinct endpoints must be rejected");

    const missingControl = compileActs({
      seconds: 1,
      gravity: 0,
      bodies: [dualControlPanel("panel")],
      statements: [
        AutoMovieMotionControl.turn({
          id: "badControl",
          body: "panel",
          control: "noSuchControl",
          from: 0,
          to: 45,
          start: 0,
          duration: 1,
        }),
      ],
    });
    assert.ok(!missingControl.success && missingControl.errors.length > 0, "missing control role must be rejected");
    assert.match(JSON.stringify(missingControl.errors), /noSuchControl/);

    const missingBody = compileActs({
      seconds: 1,
      gravity: 0,
      bodies: [dualControlPanel("panel")],
      statements: [
        AutoMovieMotionControl.turn({
          id: "badBody",
          body: "noSuchBody",
          control: "lhs",
          from: 0,
          to: 45,
          start: 0,
          duration: 1,
        }),
      ],
    });
    assert.ok(!missingBody.success && missingBody.errors.length > 0, "missing body role must be rejected");
    assert.match(JSON.stringify(missingBody.errors), /noSuchBody/);
  });

  test("supports open-ended attachments with null release and relative starts from another scope", (): void => {
    const first = AutoMovieMotionControl.turn({
      id: "first",
      body: "panel",
      control: "lhs",
      from: -30,
      to: 30,
      start: STAGE_START,
      duration: 0.6,
    });
    const second = AutoMovieMotionControl.turn({
      id: "second",
      body: "panel",
      control: "rhs",
      from: 0,
      to: -60,
      start: at("first/end"),
      duration: 0.4,
    });
    const openAttach = AutoMovieMotionControl.attach({
      support: { body: "hub", port: "mount" },
      base: { body: "wheel", port: "seat" },
      from: at("first/begin"),
      to: null,
    });
    assert.equal(openAttach.during.to, null);

    const played = playActs({
      seconds: 1.2,
      gravity: 0,
      bodies: [dualControlPanel("panel")],
      statements: [first, second],
    });
    assertNear(played.second("first/end"), 0.6, "first/end from STAGE_START", 1e-9);
    assertNear(played.second("second/begin"), 0.6, "second/begin follows first/end", 1e-9);
    assertNear(played.second("second/end"), 1.0, "second/end", 1e-9);
    assertNear(played.value("panel", "lhs", 0.6), 30, "lhs reaches 30 degrees", 0.5);
    assertNear(played.value("panel", "rhs", 0.8), -30, "rhs reaches -30 degrees at midpoint", 0.5);
    assertNear(played.value("panel", "rhs", 1.0), -60, "rhs reaches -60 degrees at end", 0.5);
  });

  test("staged control cases state outcomes and play cleanly", (): void => {
    const cases = controlCases();
    assert.ok(cases.length >= 2);
    for (const one of cases) {
      const stage = one.stage("f-average");
      assert.ok(statesOutcome(stage.statements), `${one.name} states an outcome`);
      playActs({ ...stage, gravity: 0 });
    }
  });
});

test("a cut in either ramp preserves the angle and speed on approach", () => {
  const turn = AutoMovieMotionControl.turn({
    id: "turn", body: "panel", control: "lhs", start: 0, duration: 1, from: 0, to: 60, ramp: 0.25, rampShare: 0.25,
  });
  for (const [cut, angle] of [[0.125, 2.5], [0.875, 57.5]] as const) {
    const played = playActs({
      seconds: 1.25, gravity: 0, bodies: [dualControlPanel("panel")],
      statements: [{ type: "group", id: "act", until: at("start", cut), statements: [turn] }],
    });
    // A quarter second of linear acceleration reaches 80 deg/s. Both cuts are at half speed.
    const state = played.reader.read({ second: cut, side: "left", rates: true }).bodies[0];
    assert.ok(state?.type === "present" && state.rates);
    assertNear(state.values[0]!, angle, "angle before the cut", 0.001);
    assertNear(state.rates[0]!, 40, "rate before the cut", 0.001);
    assertNear(played.value("panel", "lhs", cut), angle, "angle after the cut", 0.001);
  }
});
