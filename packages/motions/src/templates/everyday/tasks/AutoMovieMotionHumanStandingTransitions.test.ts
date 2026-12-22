import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  humanPerformer, motionSession, readPerformance,
} from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanGait } from "../../locomotion/walking/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanStandingTransitions as Standing } from "./AutoMovieMotionHumanStandingTransitions";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts",
  line: 43, column: 10,
};

function second(action: IAutoMoviePerformanceReader.IAction, name: string): number {
  const event = action.instants.find((candidate) => candidate.name === name);
  assert.ok(event, name);
  return event.filmSecond;
}

function actor(
  play: IAutoMovieMotionHumanPlay,
  next?: IAutoMovieMotionHumanPlay,
  cut?: IAutoMovieMotionPerformance.IAction["until"],
) {
  if (!next || !cut) return humanPerformer(location, "a", next ? [play, next] : [play]);
  // The scene that cuts an act says in how many seconds its movement dies away.
  const performer = humanPerformer(location, "a", [AutoMovieMotionHumanChain.modify(play, { release: 0.2 }), next]);
  const [first, second] = performer.actions;
  assert.ok(first && second);
  return {
    ...performer,
    actions: [{ ...first, until: cut, interruptedBy: { performer: "a", action: second.id } }, second],
  };
}

function perform(performer: IAutoMovieMotionPerformance.IPerformer, props: IAutoMovieMotionPerformance.IProp[] = []) {
  return motionSession().motion.author.prepare({
    type: "performance", id: "standing", location, props, performers: [performer],
  }, {
    frames: ["leftFoot", "rightFoot", "leftLowerLeg", "leftUpperLeg"].map((bone) => ({
      type: "joint" as const, performer: "a", path: [bone] as const,
    })),
  });
}

function success(result: ReturnType<typeof perform>): IAutoMoviePerformanceReader {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

const oneKnee = {
  kind: "one", knee: "right", step: 0.5, lower: 0.5, settle: 0.5,
  posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
} as const;

test("the kneeling rows keep their own support, hold and exit", () => {
  for (const play of [
    Standing.takeAKnee({ ...oneKnee, hold: 3 }),
    Standing.kneelBriefly({ ...oneKnee, hold: 1 }),
    Standing.kneelSit({ knee: "right", step: 0.5, lower: 0.5, settle: 0.5, hold: 3, posture: {} }),
  ]) {
    const reader = success(perform(actor(play)));
    const action = reader.actions[0]!;
    const settled = second(action, "settled");
    const sitting = play.name === "kneelSit";
    assert.ok(second(action, sitting ? "seatOnHeels" : "kneeContact") <= settled);
    for (const region of sitting ? ["kneeRight", "kneeLeft"] : ["kneeRight"])
      assert.ok(reader.contacts.some((c) =>
        c.part === (region === "kneeRight" ? "rightLowerLeg" : "leftLowerLeg") &&
        c.region === region && c.kind === "bear" && c.support.kind === "ground" &&
        c.start <= settled && c.end >= settled,
      ));
    if (play.name === "kneelBriefly") {
      assert.equal(action.exitBase, "standing");
      const off = second(action, "kneeOff");
      assert.ok(off >= settled + 1 - 1e-9);
      assert.ok(second(action, "stood") > off);
    } else {
      assert.equal(action.exitBase, "kneeling");
      assert.ok(nclose(action.interval.end - settled, 3));
      assert.ok(!action.instants.some(({ name }) => name === "stood"));
    }
  }
});

test("the brief kneel finishes on both feet at every tested proficiency", () => {
  for (const p of [0, 2 / 3, 1]) {
    const reader = success(perform({
      ...actor(Standing.kneelBriefly({ ...oneKnee, hold: 1 })), seed: "unit",
      profile: { proficiency: { type: "continuous", p } },
    }));
    const end = reader.actions[0]!.interval.end;
    for (const part of ["leftFoot", "rightFoot"])
      assert.ok(reader.contacts.some((c) => c.part === part && c.kind === "plant" && c.end >= end - 1e-9));
  }
});

const brace = { prepare: 0.5, hold: 1.5 };

test("impact bracing keeps the front ankle fixed and draws the rear stagger in leg lengths", () => {
  const reader = success(perform(actor(Standing.braceForImpact(brace))));
  const impact = success(perform(actor(AutoMovieMotionHumanEveryday.brace({ ...brace, kind: "impact" }))));
  const action = reader.actions[0]!;
  const set = second(action, "set");
  assert.ok(nclose(set, second(impact.actions[0]!, "set")));
  assert.ok(nclose(set, 0.5));
  assert.ok(nclose(action.interval.end, 1.5));
  const bearing = (at: number) => reader.contacts.filter(({ kind, support, start, end }) =>
    kind === "plant" && support.kind === "ground" && start <= at && at <= end,
  ).map(({ part }) => part).sort();
  const swing = bearing(set / 2);
  assert.equal(swing.length, 1);
  const front = swing[0] === "leftFoot" ? 0 : 1;
  const rear = 1 - front;
  assert.deepEqual(swing, [front === 0 ? "leftFoot" : "rightFoot"]);
  assert.deepEqual(bearing(set), ["leftFoot", "rightFoot"]);
  const joints = (at: number) =>
    readPerformance(reader, at).performers[0]!.frames.map((joint) => joint.world.translation);
  const from = joints(0);
  const to = joints(set);
  const tolerance = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
  assert.ok(vclose(to[front]!, from[front]!, tolerance));
  const stagger = action.variations.find(({ key }) => key === "brace.stagger")?.value;
  assert.ok(stagger !== undefined);
  const leg = AutoMovieGeometryVector3.distance(from[3]!, from[2]!) +
    AutoMovieGeometryVector3.distance(from[2]!, from[0]!);
  assert.ok(nclose(from[rear]!.z - to[rear]!.z, stagger * leg, tolerance));
});

test("a brace can return to standing during preparation or in the set stance", () => {
  for (const ratio of [0, 1 / 2, 1]) {
    const reader = success(perform(actor(Standing.braceForImpact(brace),
      AutoMovieMotionHumanEveryday.stand({ hold: 1 }), { type: "share", ratio })));
    assert.ok(nclose(reader.actions[1]!.entry, 1.5 * ratio));
  }
});

function kerb(z: number = 0.405): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "kerb", location, fixed: true,
    subject: AutoMovieArchetypeKerb.create({ location, id: "kerb-model", kind: "kerb", height: 0.1 }),
    frame: { position: { x: 0, y: 0, z }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
  });
}

// Synthetic two-second standing crossing shared with the step compiler fixtures.
const crossingInput: Standing.IStepOver = {
  obstacle: "kerb", advance: 0.625,
  timing: { prepare: 0.25, leadSwing: 0.625, transfer: 0.125, trailSwing: 0.75, settle: 0.25 },
};

test("each lead crosses the fixed kerb while the other foot bears", () => {
  for (const lead of [undefined, "left", "right"] as const) {
    const reader = success(perform(actor(Standing.stepOver({
      ...crossingInput, ...(lead === undefined ? {} : { lead }),
    })), [kerb()]));
    const action = reader.actions[0]!;
    const off = second(action, "leadToeOff");
    const land = second(action, "leadContact");
    const trail = second(action, "trailToeOff");
    const finish = second(action, "trailContact");
    assert.ok(off < land && land <= trail && trail < finish);
    assert.deepEqual([off, land, trail, finish, action.interval.end], [0.25, 0.875, 1, 1.75, 2]);
    const end = readPerformance(reader, action.interval.end).performers[0]!;
    assert.ok(nclose(end.root.position.z, crossingInput.advance, AutoMovieGeometryFilmToleranceOperations.FILM_SITE));
    assert.equal(action.exitBase, "standing");
    assert.equal(action.decisive, finish);
    const mid = (off + land) / 2;
    const planted = reader.contacts.filter(({ kind, support, start, end }) =>
      kind === "plant" && support.kind === "ground" && start <= mid && mid <= end,
    ).map(({ part }) => part);
    assert.ok(planted.includes(lead === "left" ? "rightFoot" : "leftFoot"));
    assert.ok(!planted.includes(lead === "left" ? "leftFoot" : "rightFoot"));
  }
  const distant = perform(actor(Standing.stepOver(crossingInput)), [kerb(1.8)]);
  assert.equal(distant.success, false);
  assert.ok(distant.errors.some((error) => error.kind === "reach"));
});

for (const next of [
  AutoMovieMotionHumanEveryday.stand({ hold: 1 }),
  AutoMovieMotionHumanGait.walk({
    to: { x: 0, y: 0, z: 2 },
    steps: { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04 },
  }),
]) {
  function interrupt(name: "trailToeOff" | "trailContact") {
    return perform(actor(Standing.stepOver(crossingInput), next, {
      type: "instant", performer: "a", anchor: "stepOver", calls: [], iterations: [], name,
    }), [kerb()]);
  }

  test(`stepOver refuses ${next.name} before the trailing foot lands`, () => {
    const result = interrupt("trailToeOff");
    assert.equal(result.success, false);
    assert.ok(result.errors.some((error) => error.kind !== "service" &&
      error.segments.includes("interruptedBy")), JSON.stringify(result.errors));
  });

  test(`stepOver admits ${next.name} exactly at trailing foot contact`, () => {
    const reader = success(interrupt("trailContact"));
    const [crossing, successor] = reader.actions;
    assert.ok(crossing && successor);
    const contact = second(crossing, "trailContact");
    assert.equal(crossing.interval.end, contact);
    assert.equal(successor.entry, contact);
    assert.equal(successor.action, next.name);
    const complete = success(perform(actor(Standing.stepOver(crossingInput)), [kerb()]));
    assert.ok(vclose(
      readPerformance(reader, contact).performers[0]!.root.position,
      readPerformance(complete, contact).performers[0]!.root.position,
      AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    ));
    readPerformance(reader, successor.interval.end);
  });
}
