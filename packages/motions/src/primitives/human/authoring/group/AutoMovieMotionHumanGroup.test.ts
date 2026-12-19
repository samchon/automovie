import type {
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCueTrack,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieScheduleCue,
  IAutoMovieSteerCrowd,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGroup,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVariation,
} from "../../../../index";

let body: Awaited<ReturnType<typeof humanFixtureBody>>;

beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

const FORMATION: IAutoMovieMotionHumanFormation = {
  blocks: [{
    layout: {
      kind: "line",
      ranks: 1,
      files: 2,
      spacing: { lateral: 1, depth: 1 },
    },
    count: 2,
  }],
  frame: { kind: "fixed", at: { x: 0, y: 0, z: 0 }, heading: 0 },
};

function ensemble(count: number = 2, seed: string = "group"): IAutoMovieMotionHumanEnsemble.IInput {
  return { id: "team", seed, count, bodies: [body], formation: FORMATION };
}

function standPerformance(
  subjects: readonly string[],
  entries: Readonly<Record<string, readonly IAutoMovieMotionHumanCueTrack[]>>,
): AutoMovieMotionHumanPerformance {
  const cues: Record<
    string,
    readonly IAutoMovieScheduleCue[] | IAutoMovieMotionHumanCueTrack
  > = {};
  for (const [name, tracks] of Object.entries(entries))
    tracks.forEach((track, index) => {
      cues[`${name}.${index}`] = track;
    });
  return new AutoMovieMotionHumanPerformance({
    seed: "standing-ensemble",
    performers: subjects.map((subject, index) => ({
      subject,
      body,
      at: { x: index, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" } as const,
    })),
    cues,
    composition: {
      type: "parallel",
      parts: subjects.map((subject) =>
        AutoMovieMotionHumanChain.subject(subject).play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 3, sway: 0 },
        }).node,
      ),
    },
  });
}

function cueTime(
  performance: AutoMovieMotionHumanPerformance,
  track: string,
  event: string,
  index: number,
): number {
  return requireMotionValue(
    performance.time({ type: "reference", of: track, event, index }),
  );
}

describe("AutoMovieMotionHumanGroup", () => {
  test("names a member's station or refuses a group with no formation", () => {
    const noFormation = AutoMovieMotionHumanGroup.station({
      ensemble: { id: "team", seed: "s", count: 1, bodies: [body] },
      member: 0,
    });
    assert.ok(!noFormation.success);
    assert.equal(readMotionFinding(noFormation).path, "formation");
    assert.equal(noFormation.value, null);
    const station = requireMotionValue(AutoMovieMotionHumanGroup.station({
      ensemble: ensemble(),
      member: 1,
      end: 4,
    }));
    assert.equal(station.formation, FORMATION);
    assert.equal(station.slot, 1);
    assert.equal(station.end, 4);
    const dressBound = station.dress?.bound;
    assert.ok(dressBound !== undefined && typeof dressBound === "object");
    if (typeof dressBound === "object") {
      assert.equal(dressBound.type, "range");
      const bound = dressBound.range;
      assert.ok(bound.novice > bound.elite && bound.elite > 0);
      assert.equal(bound.unit, "m");
    }
    const override: IAutoMovieMotionHumanFormation = {
      blocks: [{
        layout: { kind: "line", ranks: 2, files: 1, spacing: { lateral: 1, depth: 1 } },
        count: 2,
      }],
      frame: { kind: "fixed", at: { x: 1, y: 0, z: 0 }, heading: 0 },
    };
    const selected = requireMotionValue(AutoMovieMotionHumanGroup.station({
      ensemble: ensemble(),
      member: 0,
      formation: override,
    }));
    assert.equal(selected.formation, override);
    assert.equal(selected.end, undefined);
  });

  test("declares the queue's exit, start, delay and walker order for every member", () => {
    const exit = { x: 2, y: 0, z: 3 };
    const on = { of: "door", event: "release", index: 1 };
    const frames = AutoMovieMotionHumanGroup.queue({
      ensemble: ensemble(3),
      exit,
      time: on,
      delay: 0.4,
    });
    assert.deepEqual(frames.map(({ subject }) => subject), ["team.0", "team.1", "team.2"]);
    assert.ok(frames.every(({ kind }) => kind === "member"));
    for (const frame of frames) {
      assert.equal(frame.group, frames[0]!.group);
      assert.equal(frame.group.type, "group");
      const spacing = frame.group.spacing;
      assert.equal(spacing.type, "advancing");
      assert.deepEqual(spacing.members.map(({ subject }) => subject), ["team.0", "team.1", "team.2"]);
      assert.deepEqual(spacing.exit, exit);
      assert.deepEqual(spacing.start, on);
      assert.equal(spacing.delay, 0.4);
      assert.equal(spacing.pace.gait, "walk");
      assert.equal(spacing.pace.seed, "group");
      assert.equal(spacing.delay, 0.4);
    }
    assert.deepEqual(
      AutoMovieMotionHumanGroup.queue({ ensemble: ensemble(3), exit, time: 1 }),
      AutoMovieMotionHumanGroup.queue({ ensemble: ensemble(3), exit, time: 1 }),
    );
    const noDelay = AutoMovieMotionHumanGroup.queue({ ensemble: ensemble(2), exit, time: 1 });
    const spacing = noDelay[0]!.group.spacing;
    assert.equal(spacing.type, "advancing");
    if (spacing.type === "advancing") assert.equal(spacing.delay, undefined);
  });

  test("declares each crowd member's goals, gait, window, latency, obstacles, panic and together groups", () => {
    const goals = [
      [{ x: 1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }],
      [{ x: 1, y: 0, z: 1 }],
    ];
    const obstacle: IAutoMovieMotionHumanObstacle = {
      subject: "wall",
      footprint: [
        { x: 4, y: 0, z: -1 },
        { x: 5, y: 0, z: -1 },
        { x: 5, y: 0, z: 1 },
        { x: 4, y: 0, z: 1 },
      ],
      bottom: 0,
      top: 2,
    };
    const panic: IAutoMovieSteerCrowd.IPanic = {
      body: 1,
      friction: 0.5,
      speed: 1.5,
    };
    const frames = AutoMovieMotionHumanGroup.crowd({
      ensemble: ensemble(),
      goals,
      gait: "run",
      start: 1,
      end: 4,
      latency: { mean: 0.2, spread: 0.05 },
      obstacles: [obstacle],
      panic,
      groups: [{ index: 0, members: [0, 1] }],
    });
    assert.deepEqual(frames.map(({ subject }) => subject), ["team.0", "team.1"]);
    assert.equal(frames[0]!.group, frames[1]!.group);
    const spacing = frames[0]!.group.spacing;
    assert.equal(spacing.type, "avoiding");
    assert.deepEqual(spacing.members.map(({ subject, goals: memberGoals }) => ({ subject, goals: memberGoals })), [
      { subject: "team.0", goals: goals[0] },
      { subject: "team.1", goals: goals[1] },
    ]);
    assert.equal(spacing.pace.gait, "run");
    assert.equal(spacing.start, 1);
    assert.equal(spacing.end, 4);
    assert.deepEqual(spacing.latency, { mean: 0.2, spread: 0.05 });
    assert.deepEqual(spacing.obstacles, [obstacle]);
    assert.deepEqual(spacing.flight, panic);
    assert.deepEqual(spacing.together, [["team.0", "team.1"]]);
    const defaulted = AutoMovieMotionHumanGroup.crowd({
      ensemble: ensemble(1),
      goals: [[{ x: 0, y: 0, z: 0 }]],
      gait: "walk",
      start: 0,
      end: 2,
    });
    const defaultSpacing = defaulted[0]!.group.spacing;
    assert.equal(defaultSpacing.type, "avoiding");
    if (defaultSpacing.type === "avoiding") {
      assert.equal(defaultSpacing.latency, "reaction");
      assert.equal(defaultSpacing.obstacles, undefined);
      assert.equal(defaultSpacing.flight, undefined);
      assert.equal(defaultSpacing.together, undefined);
    }
  });

  test("declares a manoeuvre per member with its named or authored drill, gait, pivot and arrival rule", () => {
    const word = { type: "event" as const, event: "march" };
    const square = AutoMovieMotionHumanGroup.manoeuvre(ensemble(), {
      from: FORMATION,
      to: FORMATION,
      rule: "square",
      on: word,
      time: 2,
    });
    assert.deepEqual(square.map(({ member }) => member), [0, 1]);
    for (const part of square) {
      assert.equal(part.frame.kind, "member");
      assert.equal(part.frame.group, square[0]!.frame.group);
      assert.deepEqual(part.arrive, { front: "kneel", all: "stand" });
      const spacing = part.frame.group.spacing;
      assert.equal(spacing.type, "reforming");
      assert.equal(spacing.from, FORMATION);
      assert.equal(spacing.to, FORMATION);
      assert.deepEqual(spacing.rule, {
        assign: "order",
        path: "straight",
        order: "together",
        arrive: { front: "kneel", all: "stand" },
      });
      assert.equal(spacing.gait, "march");
      assert.equal(spacing.start, 2);
      assert.equal(spacing.interval, 0.5);
      assert.deepEqual(spacing.wheel, { pivot: "left", outward: 33, ordinary: 30 });
      assert.equal(spacing.room, 3);
      assert.equal(spacing.seed, "group");
      assert.deepEqual(spacing.members.map(({ subject }) => subject), ["team.0", "team.1"]);
    }
    const custom = AutoMovieMotionHumanGroup.manoeuvre(ensemble(1), {
      from: FORMATION,
      to: FORMATION,
      rule: {
        assign: "nearest",
        path: "steered",
        order: "farFirst",
        arrive: { rear: "kneel" },
      },
      on: word,
      time: 0.5,
      gait: "run",
      pivot: "right",
    });
    const stage = custom[0]!.frame.group.spacing;
    assert.equal(stage.type, "reforming");
    if (stage.type === "reforming") {
      assert.equal(stage.gait, "run");
      assert.equal(stage.wheel.pivot, "right");
      assert.deepEqual(stage.rule, {
        assign: "nearest",
        path: "steered",
        order: "farFirst",
        arrive: { rear: "kneel" },
      });
    }
    assert.deepEqual(custom[0]!.arrive, { rear: "kneel" });
  });

  test("places each member's wave rise, peak and down time from the front, direction, start, speed and width", () => {
    const wave = AutoMovieMotionHumanGroup.wave({
      ensemble: ensemble(2),
      from: { x: 0, y: 0, z: 0 },
      direction: { x: 0, y: 0, z: 1 },
      time: 1,
    });
    assert.deepEqual(wave.map(({ member }) => member), [0, 1]);
    const performance = standPerformance(
      ["team.0", "team.1"],
      { wave: wave.map(({ passing }) => passing) },
    );
    assert.deepEqual(
      [0, 1].map((member) => [
        cueTime(performance, `wave.${member}`, "rise", 0),
        cueTime(performance, `wave.${member}`, "peak", 0),
        cueTime(performance, `wave.${member}`, "down", 0),
      ]),
      [[1, 1.375, 1.75], [1, 1.375, 1.75]],
    );
    const customized = AutoMovieMotionHumanGroup.wave({
      ensemble: ensemble(1),
      from: { x: 0, y: 0, z: 0 },
      direction: { x: 1, y: 0, z: 0 },
      time: 2,
      speed: 2,
      width: 4,
    });
    assert.equal(customized[0]!.passing.speed, 2);
    assert.equal(customized[0]!.passing.width, 4);
    const timed = standPerformance(["team.0"], { wave: [customized[0]!.passing] });
    assert.equal(cueTime(timed, "wave.0", "rise", 0), 2);
    assert.equal(cueTime(timed, "wave.0", "peak", 0), 3);
    assert.equal(cueTime(timed, "wave.0", "down", 0), 4);
  });

  test("places each member's applause pulses in the shared beat, in their own rate or at their start", () => {
    const tracks = AutoMovieMotionHumanGroup.applause({
      ensemble: ensemble(2, "clap"),
      start: 0.5,
      end: 2,
      sync: 0,
    });
    assert.deepEqual(tracks.map(({ member }) => member), [0, 1]);
    const own = standPerformance(
      ["team.0", "team.1"],
      { applause: tracks.map(({ claps }) => claps) },
    );
    const firstZero = cueTime(own, "applause.0", "beat", 0);
    assert.equal(firstZero, 0.5);
    const secondZero = cueTime(own, "applause.0", "beat", 1);
    assert.ok(secondZero > 0.5 && secondZero < 2);
    const periodZero = secondZero - firstZero;
    assert.ok(periodZero >= 1 / 4.4 - 1e-9 && periodZero <= 1 / 3.6 + 1e-9);
    const firstOne = cueTime(own, "applause.1", "beat", 0);
    assert.ok(firstOne >= 0.5 && firstOne < 0.5 + 1 / 3.6 + 1e-9);
    assert.ok(secondZero < 2);
    const shared = standPerformance(
      ["team.0", "team.1"],
      { applause: AutoMovieMotionHumanGroup.applause({
        ensemble: ensemble(2, "clap"),
        start: 0.5,
        end: 2,
        sync: 1,
      }).map(({ claps }) => claps) },
    );
    for (const member of [0, 1] as const) {
      assert.equal(cueTime(shared, `applause.${member}`, "beat", 0), 0.5);
      assert.equal(cueTime(shared, `applause.${member}`, "beat", 1), 1);
      assert.ok(cueTime(shared, `applause.${member}`, "beat", 2) < 2);
    }
  });

  test("assigns the helper and helped roles to each other's partner on one shared action", () => {
    const mutual = AutoMovieMotionHumanGroup.assistedTransfer();
    assert.equal(mutual.name, "assistedTransfer");
    assert.deepEqual([...mutual.roles], ["helper", "helped"]);
    const params = {
      from: { prop: "bed", point: "seat" },
      to: { prop: "chair", point: "seat" },
      clasp: { x: 0, y: 1, z: 0 },
      duration: 0.2,
    };
    const helper = mutual.act("helper", params, { helper: "ada", helped: "ben" });
    assert.equal(helper.name, "assistedTransferBody");
    const helperParams = helper.params as { role: string; partner: string };
    assert.equal(helperParams.role, "helper");
    assert.equal(helperParams.partner, "ben");
    const helped = mutual.act("helped", params, { helper: "ada", helped: "ben" });
    assert.equal(helped.name, "assistedTransferBody");
    const helpedParams = helped.params as { role: string; partner: string };
    assert.equal(helpedParams.role, "helped");
    assert.equal(helpedParams.partner, "ada");
    assert.notEqual(mutual, AutoMovieMotionHumanGroup.assistedTransfer());
  });

  test("prepares the assisted transfer helper on the shared transfer clock", () => {
    const partner = motionActionContext(body, {}, { subject: "partner" });
    const partnerPlan = {
      end: 6,
      events: [],
      contacts: [],
      posture: () => partner.entry.posture,
      base: { kind: "standing" as const },
    };
    const helper = motionActionContext<IAutoMovieMotionHumanAssistedTransfer.IRoleParams>(
      body,
      {
        from: { prop: "bed", point: "seat" },
        to: { prop: "chair", point: "seat" },
        clasp: { x: 0, y: 1, z: 0.4 },
        role: "helper",
        partner: "partner",
        duration: 0.2,
      },
      { partners: [{ subject: "partner", body, plan: partnerPlan }] },
    );
    const preparedHelper = requireMotionValue(AutoMovieMotionHumanGroup.assistedTransferBody(helper));
    assert.ok(Math.abs(preparedHelper.end - 1.4) < 1e-9);
    assert.ok(preparedHelper.events.some(({ name }) => name === "clasped"));
    assert.ok(preparedHelper.contacts.length > 0);
    assert.deepEqual(
      AutoMovieMotionHumanGroup.assistedTransferBody(helper),
      { success: true, value: preparedHelper },
    );
  });

  test("prepares the carried role on the shared bearer clock", () => {
    const partner = motionActionContext(body, {}, { subject: "partner" });
    const partnerPlan = {
      end: 6,
      events: [],
      contacts: [],
      posture: () => partner.entry.posture,
      base: { kind: "standing" as const },
    };
    const borneContext = motionActionContext<IAutoMovieMotionHumanCarried.IBorne>(
      body,
      { partner: "partner", hold: 2, carry: "piggyback" },
      { partners: [{ subject: "partner", body, plan: partnerPlan }] },
    );
    const borne = AutoMovieMotionHumanGroup.borne(borneContext);
    assert.ok(borne.success, borne.success ? "" : JSON.stringify(borne.errors));
    assert.ok(borne.value !== null);
    assert.ok(borne.value!.end > 0);
  });

  test("prepares the bearing role on the shared bearer clock", () => {
    const partner = motionActionContext(body, {}, { subject: "partner" });
    const partnerPlan = {
      end: 6,
      events: [],
      contacts: [],
      posture: () => partner.entry.posture,
      base: { kind: "standing" as const },
    };
    const bearingContext = motionActionContext<IAutoMovieMotionHumanCarried.IBearing>(
      body,
      { of: "partner", hold: 2, carry: "piggyback" },
      { partners: [{ subject: "partner", body, plan: partnerPlan }] },
    );
    const bearing = AutoMovieMotionHumanGroup.bearing(bearingContext);
    assert.ok(bearing.success, bearing.success ? "" : JSON.stringify(bearing.errors));
    assert.ok(bearing.value !== null);
    assert.ok(bearing.value!.end > 0);
  });

  test("reactToCue waits each performer's own simple reaction time to the seen cue before the reaction, so one group staggers", () => {
    const seen = AutoMovieMotionHumanVariation.mechanisms().reaction.seen;
    const reacted = (seed: string) =>
      requireMotionValue(AutoMovieMotionHumanGroup.reactToCue(motionActionContext(body, {
        target: { kind: "point", at: { x: 0, y: 1.6, z: 4 }, frame: "world" },
        reaction: "startle",
      }, { seed })));
    const first = reacted("first");
    // The wait is the measured reaction band, reported with the plan, and
    // no default stands in for it.
    assert.ok(first.variations.some(({ key }) => key === seen.key), JSON.stringify(first.variations.map(({ key }) => key)));
    assert.ok(!first.variations.some(({ key }) => key === "groupReaction.delay"));
    const at = (motion: typeof first): number => motion.events.find(({ name }) => name === "reaction")!.time;
    assert.equal(at(reacted("first")), at(first), "the same performer reacts at the same instant");
    assert.notEqual(at(reacted("second")), at(first), "another performer reacts at an instant of their own");
  });
});
