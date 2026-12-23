import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSpacingPace,
  IAutoMovieMotionSpacingWalker,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanChain as Chain,
  AutoMovieMotionHumanGroup as Group,
  AutoMovieMotionHumanVariation as Variation,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { satDown } from "../../../../executable/cases/internal/satDown";
import { socialActCase } from "../../../../executable/cases/internal/socialActCase";
import { here } from "../../../../internal/test/here";
import { playPlacedMovement } from "../../../../internal/test/motions/entity/playMovement";
import { heldPose, humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { UNLIKE_PEOPLE } from "../../../../internal/test/people/UNLIKE_PEOPLE";

const location = here();

const FORMATION: IAutoMovieMotionHumanFormation = {
  blocks: [{
    layout: { kind: "line", ranks: 1, files: 2, spacing: { lateral: 1, depth: 1 } },
    count: 2,
  }],
  frame: { kind: "fixed", at: { x: 0, y: 0, z: 0 }, heading: 0 },
};

const PACE: IAutoMovieMotionSpacingPace = { froude: 0.25, seed: "pace" };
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

  test("a crowd brings two people who head for one another's place to their goals without a collision, and two who go together keep their offset", () => {
    const walk = (goals: readonly IAutoMovieVector3[], together?: readonly (readonly string[])[]) => {
      const [first] = Group.crowd({
        members: WALKERS.map((walker, i) => ({ ...walker, goals: [goals[i]!] })),
        pace: PACE, start: 0, end: 12,
        ...(together === undefined ? {} : { together }),
      });
      const moved = playPlacedMovement(first!.group, {
        performance: {
          type: "performance", id: "crowd", location,
          performers: [
            humanPerformer(location, "team.0", [heldPose("stand", 12)]),
            humanPerformer(location, "team.1", [heldPose("stand", 12)], {
              position: { x: 0.3, y: 0, z: 6 }, rotation: { x: 0, y: 1, z: 0, w: 0 },
            }),
          ],
        },
      });
      if (!moved.success) assert.fail(JSON.stringify(moved.errors));
      const { bodies } = moved.value;
      return Array.from({ length: 12 * 24 + 1 }, (_, i) => bodies.map((body) => body.pose(i / 24).root.position));
    };
    const crossing = [{ x: 0.3, y: 0, z: 6 }, { x: 0, y: 0, z: 0 }];
    const crossed = walk(crossing);
    crossing.forEach((goal, i) => {
      const last = crossed.at(-1)![i]!;
      assert.ok(Math.hypot(last.x - goal.x, last.z - goal.z) < 0.3, `member ${i} ends at ${JSON.stringify(last)}`);
    });
    // Neither body goes through the other: they never come nearer than half a shoulder's breadth each.
    assert.ok(crossed.every(([a, b]) => Math.hypot(a!.x - b!.x, a!.z - b!.z) > 0.35));
    const joined = walk([{ x: 0, y: 0, z: -4 }, { x: 5, y: 0, z: 5 }], [["team.0", "team.1"]]);
    assert.ok(joined.every(([a, b]) => Math.abs(b!.x - a!.x - 0.3) < 1e-9 && Math.abs(b!.z - a!.z - 6) < 1e-9));
    assert.ok(joined.at(-1)![0]!.z < -3.7);
  });

  test("reactToCue answers after its latency with the eyes on the cue, and turns the head only when it may join", () => {
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body) => [
      watching(body, "eyes", 12, 0.2, [{ minimum: 10 }]),
      watching(body, "head", 40, 0.35, [{ maximum: 32 }, { minimum: 36 }]),
    ]));
  });

  test("bearing and borne lift one person onto another's back, hold them off the floor and set them down", () => {
    playHumanOperand.keeps(([["m-long-armed", "f-small"], ["m-broad", "f-long-legged"]] as const).map(([bearer, borne]) =>
      onBack(bearer, borne)));
  });

  test("assistedTransfer brings a person from one seat to the next over both feet, the leading foot first, each phase as long as it says", () => {
    playHumanOperand.keeps(UNLIKE_PEOPLE.flatMap((body) => (["left", "right"] as const).map((lead) => transferred(body, lead))));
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
      performers: [
        humanPerformer(location, "s0", []),
        humanPerformer(location, "s1", [], { position: { x: 6, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
      ],
      cues: {
        wave: raised[0]!.passing, farther: raised[1]!.passing,
        claps: claps[0]!.claps, others: claps[1]!.claps,
      },
    };
    const first = motionSession().motion.author.prepare(performance);
    const second = motionSession().motion.author.prepare(performance);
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
    // The front needs half a second for the six metres to the second member.
    assert.deepEqual(
      first.value.cues.filter((cue) => cue.track === "farther").map(({ event, filmSecond }) => ({ event, filmSecond })),
      waveCues.map(({ event, filmSecond }) => ({ event, filmSecond: filmSecond + 0.5 })),
    );
    const clapCues = first.value.cues.filter((cue) => cue.track === "claps");
    const others = first.value.cues.filter((cue) => cue.track === "others").map(({ filmSecond }) => filmSecond);
    assert.ok(others.length > 0);
    assert.notDeepEqual(others, clapCues.map(({ filmSecond }) => filmSecond));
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
        clasp: BETWEEN,
        seconds: SECONDS,
        hand: "right",
        lead,
        upright: { trunk: { pitch: 5 } },
        seated: { trunk: { pitch: 10 } },
      };
      const pair = Group.assistedTransfer(params, { helper: "ada", helped: "a" });
      assert.deepEqual(Object.keys(pair).sort(), ["helped", "helper"]);
      assert.equal(pair.helper.name, "assistedTransfer");
      assert.equal(pair.helped.name, "assistedTransfer");
      assert.deepEqual(pair.helper.binding?.timing, pair.helped.binding?.timing);
      const grip = pair.helper.binding?.groups?.clasp?.[0];
      assert.ok(grip?.type === "gripOn");
      assert.deepEqual(grip.props.target, { type: "site", entity: "a", site: "palmRight" });
      const contact = pair.helped.binding?.groups?.clasp?.[1];
      assert.ok(contact?.type === "contact");
      assert.deepEqual(contact.props.support, {
        type: "region", subject: "ada", kind: "person", region: "palmRight",
      });
      const reach = pair.helped.binding?.groups?.clasp?.[0];
      assert.ok(reach?.type === "reachArm");
      const [met] = reach.props.stages;
      assert.ok(met?.type === "goal");
      assert.deepEqual(met.goal.target, BETWEEN);
      const base = pair.helped.binding?.operands?.support;
      assert.ok(base?.type === "support");
      assert.deepEqual(base.props.contacts?.[1]?.effector, { type: "foot", side: lead });
      assert.deepEqual(base.props.keys?.[1]?.posture, params.upright);
      assert.deepEqual(base.props.keys?.[4]?.posture, params.seated);

      for (const [id, play] of [["ada", pair.helper], ["a", pair.helped]] as const) {
        const [action] = humanPerformer(location, id, [play]).actions;
        assert.ok(action?.program.type === "program");
        const compiled = motionSession().motion.author.program(action.program);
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
      const compiled = motionSession().motion.author.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    }
  });
});

/** Where the helper's and the helped person's hands meet: halfway between their trunks. */
const BETWEEN: IAutoMovieMotionFrameTarget = {
  type: "between", axes: "world",
  a: { type: "site", entity: "a", site: "solarPlexus" },
  b: { type: "site", entity: "ada", site: "solarPlexus" },
};

const SECONDS: Group.ITransferSeconds = {
  settle: 0.3, clasp: 0.6, stand: 0.9, lead: 0.6, follow: 0.6, sit: 1, release: 0.5,
};

function own(subject: string, event: string, action: string = "act"): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action };
}

/**
 * A person who looks ahead reacts to a point these degrees to the left, at eye
 * height three metres away. `off` bounds how far the head and, when it is given, the chest face
 * away from the point at the end.
 */
function watching(
  body: string, recruit: "eyes" | "head", degrees: number, latency: number,
  off: readonly IMotionFeaturePromise.IRange[],
): IMotionFeatureCase {
  const angle: number = (degrees * Math.PI) / 180;
  const at: IAutoMovieVector3 = { x: 3 * Math.sin(angle), y: 1.5, z: 3 * Math.cos(angle) };
  const point = { type: "world", point: at } as const;
  const during = { type: "at", instants: [own("a", "reactionSettled")] } as const;
  return {
    name: `group-react-${recruit}-${body}`, location,
    performers: [{ subject: "a", body }],
    composition: Chain.subject("a").play({
      id: "act", location,
      ...Group.reactToCue({
        target: { kind: "point", at, frame: "world" }, reaction: "startle", recruit, operations: [], latency,
        clock: { phases: [{ name: "prepare", length: 0.4, fixed: true }, { name: "settle", length: 0.8, fixed: true }] },
      }),
    }),
    promises: [
      { type: "last", from: own("a", "start"), to: own("a", "reaction"), minimum: latency, maximum: latency },
      { type: "aim", bone: "leftEye", at: point, during, maximum: 5 },
      ...off.map((range, i): IMotionFeaturePromise => ({
        type: "aim", bone: (["head", "upperChest"] as const)[i]!, at: point, during, ...range,
      })),
    ],
  };
}

/** One person takes another up on the back, holds the thighs and sets them down again. */
function onBack(bearer: string, borne: string): IMotionFeatureCase {
  const carry: Group.ICarry = {
    partners: { bearer: "bearer", borne: "borne" },
    key: {
      rests: "abdomen", on: "upperBack", turn: 0, pitch: 20, legs: [70, 90, 20], straddles: true,
      clings: ["shoulderLeft", "shoulderRight"],
      holds: [
        { grips: { type: "borne", region: "thighFrontLeft" } },
        { grips: { type: "borne", region: "thighFrontRight" } },
      ],
    },
    lift: 1, hold: 1.5, setDown: 1,
  };
  const held = { type: "between", from: own("borne", "held"), to: own("borne", "setDown") } as const;
  return {
    name: `group-carry-${bearer}-${borne}`, location,
    performers: [
      { subject: "bearer", body: bearer },
      { subject: "borne", body: borne, at: { x: 0, y: 0, z: -0.45 } },
    ],
    composition: [
      Chain.subject("bearer").play({ id: "stand", location, ...heldPose("stand", 3.5) })
        .over({ id: "act", location, ...Group.bearing(carry, "bearer") }),
      Chain.subject("borne").play({ id: "act", location, ...Group.borne(carry) }),
    ],
    promises: [
      {
        type: "meet", during: held,
        a: { type: "region", subject: "borne", region: "abdomen" },
        b: { type: "region", subject: "bearer", region: "upperBack" },
      },
      { type: "height", subject: "borne", bones: ["leftFoot", "rightFoot"], minimum: 0, during: held },
      { type: "contact", subject: "bearer", part: "leftHand", with: "borne", open: true, during: held },
      { type: "contact", subject: "bearer", part: "leftHand", with: "borne", open: false, during: { type: "at", instants: [own("borne", "start")] } },
    ],
  };
}

/** A helped person `a` goes from a chair to one like it beside, on the side of the leading foot, before a helper `ada`. */
function transferred(body: string, lead: AutoMovieHumanSide): IMotionFeatureCase {
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const ball = (side: AutoMovieHumanSide) =>
    ({ type: "socket", subject: "a", socket: side === "left" ? "ballLeft" : "ballRight" }) as const;
  const moves = (side: AutoMovieHumanSide, from: string, to: string, range: IMotionFeaturePromise.IRange): IMotionFeaturePromise =>
    ({ type: "travel", point: ball(side), from: own("a", from), to: own("a", to), measure: "floor", ...range });
  const seat = (prop: string, open: boolean, event: string): IMotionFeaturePromise =>
    ({ type: "contact", subject: "a", part: "seat", with: prop, open, during: { type: "at", instants: [own("a", event)] } });
  return {
    name: `group-transfer-${lead}-${body}`, location,
    performers: [
      { subject: "a", body },
      { subject: "ada", body: "m-average", spaced: { z: { shares: { thigh: 1 }, metres: 0.35 } }, yaw: 180 },
    ],
    fitted: (measure) => {
      const { chain, props: [first] } = satDown(measure);
      const depth: number = 0.9 * measure.thigh;
      const plays = Group.assistedTransfer({
        from: { prop: "chair", point: "seat" }, to: { prop: "next", point: "seat" },
        clasp: BETWEEN, seconds: SECONDS, hand: "right", lead, footLift: 0.05,
        upright: "entered", seated: "entered",
      }, { helper: "ada", helped: "a" });
      return {
        props: [first!, socialActCase.fixture("next", AutoMovieArchetypeSeat.create({
          location, id: "next", kind: "dining", mass: 5, seatHeight: satDown.kneePit(measure), seatDepth: depth,
        }, 1), socialActCase.at(lead === "left" ? 0.55 : -0.55, 0, -measure.heel - depth / 2))],
        composition: Chain.together([
          { chain, playing: { id: "act", location, ...plays.helped } },
          { chain: Chain.subject("ada").play({ id: "stand", location, ...heldPose("stand", 0.5) }), playing: { id: "act", location, ...plays.helper } },
        ]),
      };
    },
    promises: [
      seat("chair", true, "start"), seat("chair", false, "standingTogether"), seat("next", true, "destinationSupported"),
      moves(lead, "standingTogether", "leadingFoot", { minimum: 0.3 }), moves(trail, "standingTogether", "leadingFoot", { maximum: 0.01 }),
      moves(trail, "leadingFoot", "destinationFeet", { minimum: 0.3 }), moves(lead, "leadingFoot", "destinationFeet", { maximum: 0.01 }),
      { type: "last", from: own("a", "destinationFeet"), to: own("a", "destinationSupported"), minimum: SECONDS.sit, maximum: SECONDS.sit },
      {
        type: "meet", during: { type: "between", from: own("a", "clasped"), to: own("a", "destinationSupported") },
        a: { type: "socket", subject: "a", socket: "palmRight" }, b: { type: "socket", subject: "ada", socket: "palmRight" },
      },
      { type: "end", subject: "a", base: "seated" },
    ],
  };
}
