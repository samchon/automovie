import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { admitHumanInputs } from "./admitHumanInputs";
import { joinHumanParts } from "./joinHumanParts";
import { orderHumanTracks } from "./orderHumanTracks";
import { prepareHumanAuthoring } from "./prepareHumanAuthoring";

test("orders the three track ranks and binds first authored references", () => {
  const trunk = {
    start: 0,
    end: 1,
    type: "joint",
    bone: "neck",
    angles: { times: [0, 1], width: 3, degree: 0, coefficients: [0, 0, 0] },
    blend: "add",
  } satisfies IAutoMovieMotionHumanPreparedTrack;
  const arm = {
    ...trunk,
    bone: "leftLowerArm",
  } satisfies IAutoMovieMotionHumanPreparedTrack;
  const entered = {
    ...arm,
    entered: true,
  } satisfies IAutoMovieMotionHumanPreparedTrack;
  const stage = posture("opening", true);
  const base = posture("opening", false);
  const closing = posture("closing", false);
  const goal = {
    start: 0,
    end: 1,
    type: "goals",
    of: "closing",
    slot: 42,
  } satisfies IAutoMovieMotionHumanPreparedTrack;
  const unknown = { ...goal, of: "missing" };
  const root = {
    start: 0,
    end: 1,
    type: "root",
    input: "partner",
    position: trunk.angles,
    rotation: {
      times: [0, 1],
      width: 4,
      degree: 0,
      coefficients: [0, 0, 0],
      origins: [0, 0, 0, 1],
    },
  } satisfies IAutoMovieMotionHumanPreparedTrack;
  const detached = { ...root, input: "missing" };
  const ordered = orderHumanTracks(
    [goal, stage, arm, root, trunk, base, unknown, entered, closing, detached],
    [input("pallet"), input("partner"), input("partner", "other")],
  );
  assert.deepEqual(ordered, [
    { ...root, source: 1 },
    { ...base, slot: 0 },
    entered,
    { ...closing, slot: 2 },
    { ...detached, source: -1 },
    { ...stage, slot: 0 },
    trunk,
    { ...goal, slot: 2 },
    arm,
    { ...unknown, slot: -1 },
  ]);
  assert.equal(ordered[8], arm);
  assert.equal(stage.slot, 42);
  assert.equal(goal.slot, 42);
});

test("keeps the first record when separately authored parts share one of 32 input names", () => {
  const first = Array.from({ length: 32 }, (_, index) => input(`mark-${index}`));
  const repeated = {
    name: first[25]!.name,
    delay: 0,
    target: { entity: "partner", type: "root" },
  } satisfies IAutoMovieMotionHumanPreparedInput;
  const base = prepareHumanPart({ inputs: first.slice(0, 28) });
  const added = prepareHumanPart({
    inputs: [repeated, repeated, ...first.slice(28)],
  });
  assert.doesNotThrow(() => admitHumanInputs("parts[0]", added, [base]));

  const joined = joinHumanParts([base, added]);
  assert.deepEqual(joined.inputs, first);
  assert.equal(joined.inputs[25], first[25]);
});

test("keeps phase, base and added data in their authored order", () => {
  const phase = { name: "startMoving", time: 0.125 };
  const baseEvent = { name: "baseSet", time: 0.25 };
  const added = { name: "startMoving", time: 0.75 };
  const tools = { prop: "hammer", side: "left", tip: "face" } as const;
  const early = { entity: "z", name: "grab", time: 0.25 };
  const tieA = { entity: "a", name: "gaze", time: 0.75 };
  const tieB = { ...tieA };
  const sameEntity = { entity: "a", name: "step", time: 0.75 };
  const nextEntity = { entity: "z", name: "gaze", time: 0.75 };
  const variations = [variation("base"), variation("clock"), variation("part")];
  const contact = {
    part: "leftFoot",
    kind: "plant",
    start: 0,
    end: 1,
    support: { kind: "ground" },
  } as const;
  const laterContact = { ...contact, part: "rightFoot" } as const;
  const base = prepareHumanPart({
    tracks: [posture("base", false)],
    events: [{ name: phase.name, time: 0 }, baseEvent],
    cues: [nextEntity, tieA],
    contacts: [contact],
    variations: [variations[0]!],
  });
  const part = prepareHumanPart({
    tracks: [
      { ...posture("close", true), start: 0.5, end: 1.5, driven: ["leftLeg"] },
    ],
    events: [added],
    cues: [sameEntity, tieB, early],
    contacts: [laterContact],
    variations: [variations[2]!],
    ends: { kind: "standing" },
    wields: tools,
  });
  const motion = prepareHumanAuthoring(
    { subject: "actor" },
    {
      phases: { end: 2, events: () => [phase], uses: [variations[1]!] },
      base,
      parts: [part],
      decisive: phase.name,
    },
  );
  assert.deepEqual(motion.events, [phase, baseEvent, added]);
  assert.deepEqual(motion.contacts, [
    { ...contact, end: 0.25 },
    { ...contact, start: 0.75 },
    laterContact,
  ]);
  assert.deepEqual(motion.variations, variations);
  assert.deepEqual(motion.cues, [early, tieA, tieB, sameEntity, nextEntity]);
  assert.equal(motion.cues[1], tieA);
  assert.equal(motion.cues[2], tieB);
  assert.equal(motion.wields, tools);
  assert.deepEqual(motion.ends, { kind: "standing" });
  assert.equal(motion.decisive, phase.name);
});

test("refuses the first conflicting input before that part's force or decisive event", () => {
  const phases = { end: 2, events: () => [{ name: "act", time: 0 }] };
  const base = prepareHumanPart({ inputs: [input("partner"), input("prop")] });
  const equivalent = { ...input("partner"), delay: 0 };
  const conflict = { ...input("prop"), delay: 0.25 };
  const valid = prepareHumanPart({ inputs: [equivalent] });
  const invalid = prepareHumanPart({
    inputs: [equivalent, conflict, input("partner", "other")],
    forces: [
      {
        kind: "sustained",
        subject: "actor",
        at: { bone: "hips", point: { x: 0, y: 0, z: 0 } },
        start: 0,
        end: 3,
        force: { x: 1, y: 0, z: 0 },
      },
    ],
  });
  assert.throws(
    () =>
      prepareHumanAuthoring(
        { subject: "actor" },
        { phases, base, parts: [valid, invalid], decisive: "missing" },
      ),
    {
      name: "HumanRefusal",
      kind: "parameter",
      axis: "parts[1].inputs[1].name",
      value: "prop",
    },
  );
  assert.throws(
    () =>
      admitHumanInputs(
        "base",
        prepareHumanPart({ inputs: [equivalent, input("partner", "other")] }),
        [],
      ),
    {
      name: "HumanRefusal",
      kind: "parameter",
      axis: "base.inputs[1].name",
      value: "partner",
    },
  );
  assert.throws(
    () =>
      prepareHumanAuthoring(
        { subject: "actor" },
        { phases, base, parts: [valid], decisive: "missing" },
      ),
    {
      name: "HumanRefusal",
      kind: "parameter",
      axis: "decisive",
      value: "missing",
      feasible: { kind: "alternatives", values: ["act"] },
    },
  );
});

test("inherits each window from the first base posture that supplies it", () => {
  const balance = {
    by: "hips",
    start: 0.2,
    end: 0.8,
    weight: 0.5,
    ramp: { in: 0.1, out: 0.2 },
  } as const;
  const physical = { start: 0.4, end: 1.4 };
  const phases = { end: 2, events: () => [] };
  const context = { subject: "actor" };
  const part = prepareHumanPart({
    tracks: [
      {
        ...posture("added", false),
        balanceWindow: { ...balance, weight: 1 },
        physicalWindow: { start: 0.75, end: 1.75 },
      },
    ],
  });
  const base = prepareHumanPart({
    tracks: [
      { ...posture("overlay", true), balanceWindow: null, physicalWindow: null },
      { ...posture("first", false), balanceWindow: balance },
      {
        ...posture("second", false),
        balanceWindow: { ...balance, by: "trunk" },
        physicalWindow: physical,
      },
    ],
  });
  const props = { phases, base, parts: [part] };

  const inherited = prepareHumanAuthoring(context, props);
  assert.equal(inherited.balanceWindow, balance);
  assert.equal(inherited.physicalWindow, physical);

  const disabled = prepareHumanAuthoring(context, {
    ...props,
    balanceWindow: null,
    physicalWindow: null,
  });
  assert.equal(disabled.balanceWindow, null);
  assert.equal(disabled.physicalWindow, null);

  const addedOnly = prepareHumanAuthoring(context, {
    ...props,
    base: prepareHumanPart({}),
  });
  assert.equal("balanceWindow" in addedOnly, false);
  assert.equal("physicalWindow" in addedOnly, false);
});

function input(
  name: string,
  entity = "partner",
): IAutoMovieMotionHumanPreparedInput {
  return { name, target: { type: "root", entity } };
}

function posture(
  name: string,
  over: boolean,
): IAutoMovieMotionHumanPreparedPosture {
  return {
    start: 0,
    end: 2,
    type: "posture",
    name,
    slot: 42,
    over,
    channels: [],
    driven: [],
    read: () => ({
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }),
  };
}

function variation(key: string): IAutoMovieMotionHumanVariation.IUse {
  return {
    key,
    value: 0,
    source: { type: "provisional", missing: "sample" },
  };
}
