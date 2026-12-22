import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSpacingPace,
  IAutoMovieMotionSpacingWalker,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanGroup as Group,
  AutoMovieMotionHumanVariation as Variation,
} from "../../../../index";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts",
  line: 16,
  column: 3,
};

const FORMATION: IAutoMovieMotionHumanFormation = {
  blocks: [{
    layout: { kind: "line", ranks: 1, files: 2, spacing: { lateral: 1, depth: 1 } },
    count: 2,
  }],
  frame: { kind: "fixed", at: { x: 0, y: 0, z: 0 }, heading: 0 },
};

const PACE: IAutoMovieMotionSpacingPace = { gait: "walk", seed: "pace" };
const WALKERS: readonly IAutoMovieMotionSpacingWalker[] = [
  { subject: "team.0" },
  { subject: "team.1" },
];

describe("AutoMovieMotionHumanGroup", () => {
  test("station returns a detached copy of the declared formation slot", () => {
    const input: IAutoMovieMotionHumanFormation.IStation = {
      formation: FORMATION,
      slot: 1,
      end: 4,
    };
    const declared = Group.station(input);
    assert.deepEqual(declared, input);
    assert.notStrictEqual(declared, input);
  });

  test("queue, crowd and manoeuvre share one spacing group across every member frame", () => {
    const exit: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
    const queued = Group.queue({
      members: WALKERS,
      exit,
      pace: PACE,
      start: 1,
      delay: 2,
    });
    assert.deepEqual(queued.map(({ subject }) => subject), ["team.0", "team.1"]);
    assert.deepEqual(queued[0]!.group, queued[1]!.group);
    assert.equal(queued[0]!.group.spacing.type, "advancing");
    assert.equal(queued[0]!.group.spacing.delay, 2);

    const crowded = Group.crowd({
      members: WALKERS.map((walker, index) => ({
        ...walker,
        goals: [index === 0 ? { x: 0, y: 0, z: 4 } : { x: 0.2, y: 0, z: 0 }],
      })),
      pace: PACE,
      start: 0,
      end: 8,
      together: [["team.0", "team.1"]],
    });
    assert.deepEqual(crowded.map(({ subject }) => subject), ["team.0", "team.1"]);
    assert.equal(crowded[0]!.group.spacing.type, "avoiding");
    assert.deepEqual(crowded[0]!.group.spacing.pace, { seed: PACE.seed, froude: 0.25 });

    const wide: IAutoMovieMotionHumanFormation = {
      ...FORMATION,
      blocks: [{ layout: { kind: "line", ranks: 1, files: 2, spacing: { lateral: 2, depth: 1 } }, count: 2 }],
    };
    const parts = Group.manoeuvre({
      members: WALKERS,
      from: FORMATION,
      to: wide,
      rule: { assign: "order", path: "straight", order: "together", arrive: { rear: "kneel" } },
      gait: "walk",
      start: 1,
      interval: 0.2,
      wheel: { pivot: "left", outward: 0.8, ordinary: 0.7 },
      room: 2,
      seed: "drill",
    });
    assert.deepEqual(parts.map(({ member, frame, arrive }) => ({ member, subject: frame.subject, arrive })), [
      { member: 0, subject: "team.0", arrive: { rear: "kneel" } },
      { member: 1, subject: "team.1", arrive: { rear: "kneel" } },
    ]);
    assert.equal(parts[0]!.frame.group.spacing.type, "reforming");
  });

  test("wave and applause build per-subject cue tracks that bind to passing and pulse cues on prepare", () => {
    const raised = Group.wave({
      subjects: ["s0", "s1"],
      from: { x: 0, y: 0, z: 0 },
      direction: { x: 1, y: 0, z: 0 },
      time: 1,
      speed: 12,
      width: 9,
    });
    assert.deepEqual(
      raised.map(({ member, passing }) => ({ member, type: passing.type, at: passing.at })),
      [
        { member: 0, type: "passing", at: { type: "root", entity: "s0" } },
        { member: 1, type: "passing", at: { type: "root", entity: "s1" } },
      ],
    );

    const claps = Group.applause({
      subjects: ["s0", "s1"],
      start: 0,
      end: 3,
      seed: "applause",
      own: { minimum: 2, maximum: 3 },
      shared: { rate: 2.5, chance: 0.5 },
    });
    assert.deepEqual(
      claps.map(({ member, claps: track }) => ({ member, type: track.type, key: track.key, staggered: track.staggered })),
      [
        { member: 0, type: "pulse", key: "s0", staggered: false },
        { member: 1, type: "pulse", key: "s1", staggered: true },
      ],
    );

    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "group-cues",
      location,
      performers: [humanPerformer(location, "s0", [])],
      cues: { wave: raised[0]!.passing, claps: claps[0]!.claps },
    };
    const first = motionSession().motion.prepare(performance);
    const second = motionSession().motion.prepare(performance);
    if (!first.success) assert.fail(JSON.stringify(first.errors));
    if (!second.success) assert.fail(JSON.stringify(second.errors));
    const waveCues = first.value.cues.filter((cue) => cue.track === "wave");
    assert.deepEqual(
      waveCues.map(({ event, index, filmSecond }) => ({ event, index, filmSecond })),
      [
        { event: "rise", index: 0, filmSecond: 1 },
        { event: "peak", index: 0, filmSecond: 1.375 },
        { event: "down", index: 0, filmSecond: 1.75 },
      ],
    );
    const clapCues = first.value.cues.filter((cue) => cue.track === "claps");
    assert.ok(clapCues.length > 0);
    assert.ok(clapCues.every((cue, index) =>
      cue.event === "beat" && cue.index === index && cue.filmSecond >= 0 && cue.filmSecond < 3 &&
      (index === 0 || cue.filmSecond > clapCues[index - 1]!.filmSecond),
    ));
    assert.deepEqual(second.value.cues, first.value.cues);
  });

  test("assistedTransfer and assistedTransferBody declare paired helper and helped plays that admit in programs", () => {
    for (const lead of ["left", "right"] as const) {
      const params: Group.ITransfer = {
        from: { prop: "bed", point: "seat" },
        to: { prop: "chair", point: "seat" },
        clasp: { x: 0, y: 1, z: 0 },
        duration: 0.2,
        hand: "right",
        lead,
        upright: { trunk: { pitch: 5 } },
        seated: { trunk: { pitch: 10 } },
      };
      const pair = Group.assistedTransfer(params, { helper: "ada", helped: "ben" });
      assert.deepEqual(Object.keys(pair).sort(), ["helped", "helper"]);
      assert.equal(pair.helper.name, "assistedTransfer");
      assert.equal(pair.helped.name, "assistedTransfer");
      assert.deepEqual(pair.helper.binding?.timing, pair.helped.binding?.timing);
      const grip = pair.helper.binding?.groups?.clasp?.[0];
      assert.ok(grip?.type === "gripOn");
      assert.deepEqual(grip.props.target, { type: "site", entity: "ben", site: "palmRight" });
      const contact = pair.helped.binding?.groups?.clasp?.[1];
      assert.ok(contact?.type === "contact");
      assert.deepEqual(contact.props.support, {
        type: "region", subject: "ada", kind: "person", region: "palmRight",
      });
      const base = pair.helped.binding?.operands?.support;
      assert.ok(base?.type === "support");
      assert.deepEqual(base.props.contacts?.[1]?.effector, { type: "foot", side: lead });
      assert.deepEqual(base.props.keys?.[1]?.posture, params.upright);
      assert.deepEqual(base.props.keys?.[4]?.posture, params.seated);

      for (const [id, play] of [["ada", pair.helper], ["ben", pair.helped]] as const) {
        const [action] = humanPerformer(location, id, [play]).actions;
        assert.ok(action?.program.type === "program");
        const compiled = motionSession().motion.program(action.program);
        if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
      }
    }
  });

  test("bearPerson, borne, bearing and reactToCue declare valid human action programs", () => {
    const couple = {
      partners: { bearer: "bearer", borne: "borne" },
      key: {
        rests: "abdomen" as const,
        on: "upperBack" as const,
        turn: 0,
        pitch: 20,
        legs: [70, 90, 20] as const,
        straddles: true,
        clings: ["shoulderLeft", "shoulderRight"] as const,
        holds: [
          { grips: { type: "borne" as const, region: "thighFrontLeft" as const } },
          { grips: { type: "borne" as const, region: "thighFrontRight" as const } },
        ] as const,
      },
    };
    const weight = Group.bearPerson<string>({
      ...couple,
      role: "borne",
      start: "held",
      end: "setDown",
      reach: "start",
      back: "end",
    });
    assert.equal(weight.type, "bearPerson");

    const borne = Group.borne({ ...couple, lift: 0.5, hold: 2, setDown: 0.5 });
    assert.deepEqual(borne.law.policy?.yields, ["head"]);
    assert.equal(borne.binding?.operands?.weight?.type, "bearPerson");

    const bearing = Group.bearing({ ...couple, lift: 0, hold: 2, setDown: 0 }, "bearer");
    assert.equal(bearing.law.policy?.overlay, true);
    const bearingWeight = bearing.binding?.operands?.weight;
    assert.ok(bearingWeight?.type === "bearPerson");
    assert.equal(bearingWeight.props.reach, undefined);
    assert.equal(bearingWeight.props.back, undefined);

    const reaction = Group.reactToCue({
      target: { kind: "point", at: { x: 0, y: 1.6, z: 4 }, frame: "world" },
      reaction: "deject",
      recruit: "head",
      clock: { phases: [{ name: "prepare", length: 0.3, fixed: true }, { name: "settle", length: 0.4, fixed: true }] },
      operations: [],
      latency: Variation.reaction({ sense: "seen", stimulus: "cue" }),
    });
    assert.equal(reaction.name, "deject");
    assert.equal(reaction.binding?.timing?.phases[0]?.name, "waiting");
    const look = reaction.binding?.groups?.response?.[0];
    assert.ok(look?.type === "lookAt");
    assert.equal(look.props.recruit, "head");

    const plainReaction = Group.reactToCue({
      target: { kind: "point", at: { x: 0, y: 1.6, z: 4 }, frame: "world" },
      reaction: "deject",
      clock: { phases: [{ name: "prepare", length: 0.3, fixed: true }, { name: "settle", length: 0.4, fixed: true }] },
      operations: [],
      latency: Variation.reaction({ sense: "seen", stimulus: "cue" }),
    });
    const plainLook = plainReaction.binding?.groups?.response?.[0];
    assert.ok(plainLook?.type === "lookAt");
    assert.equal(plainLook.props.recruit, undefined);

    for (const play of [borne, bearing, reaction]) {
      const [action] = humanPerformer(location, "a", [play]).actions;
      assert.ok(action?.program.type === "program");
      const compiled = motionSession().motion.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    }
  });
});
