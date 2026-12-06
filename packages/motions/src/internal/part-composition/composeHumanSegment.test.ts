import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { composeHumanSegment } from "./composeHumanSegment";
import type { IPerson } from "./compose-human-segment/IPerson";
import type { ISegment } from "./compose-human-segment/ISegment";
import { prepareHumanAuthoring } from "./prepareHumanAuthoring";

test("joins and binds once per action, then samples independently after a real successor change", async () => {
  const body = await humanFixtureBody("m-average");
  const joins: string[] = [];
  const bindings: string[] = [];
  const input: IAutoMovieMotionHumanPreparedInput = {
    name: "pallet",
    target: { type: "root", entity: "pallet" },
  };
  const contacts: readonly IAutoMovieMotionHumanPreparedContact[] = [
    { part: "leftFoot", kind: "plant", start: 0, end: 1, support: { kind: "ground" } },
    { part: "rightFoot", kind: "plant", start: 0.25, end: 0.75, support: { kind: "ground" } },
  ];
  const early = [{ name: "lower", time: 1.5 }];
  const late = [{ name: "raise", time: 0.5 }];
  const first = segment(body, 0, 1, 10, input, contacts, bindings);
  const second = segment(body, 1, 4, 30, input, contacts, bindings);
  const layers = [layer("lower", early, joins), layer("raise", late, joins)];
  const placed: IPerson = {
    performer: {
      subject: "actor",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    },
    segments: [first],
    layers,
    overlays: [],
    holds: [],
  };

  const a = composeHumanSegment(placed, first);
  assert.equal(a.motion.end, Infinity);
  assert.deepEqual(joins, ["lower", "raise"]);
  assert.deepEqual(bindings, []);
  assertRoot(a, 1.5, 12.5);
  assertRoot(a, 1.25, 12.25);
  assertRoot(a, 1.5, 12.5);
  assert.deepEqual(joins, ["lower", "raise"]);
  assert.deepEqual(bindings, ["0:pallet"]);

  const withSuccessor = { ...placed, segments: [first, second] };
  const updated = composeHumanSegment(withSuccessor, first);
  const b = composeHumanSegment(withSuccessor, second);
  assert.equal(updated.motion.end, 4);
  assert.equal(b.motion.end, Infinity);
  assert.deepEqual(updated.motion.inputs.map(({ name }) => name), ["0:pallet"]);
  assert.deepEqual(b.motion.inputs.map(({ name }) => name), ["1:pallet"]);

  assertRoot(b, 4.75, 35.75);
  assertRoot(updated, 1.75, 12.75);
  assertRoot(b, 4.25, 35.25);
  assertRoot(a, 1.5, 12.5);
  assertRoot(updated, 1.25, 12.25);
  assertRoot(b, 4.75, 35.75);
  assert.deepEqual(joins, ["lower", "raise", "lower", "raise", "lower", "raise"]);
  assert.deepEqual(bindings, ["0:pallet", "1:pallet", "0:pallet"]);
  assert.deepEqual(updated.motion.events, [...early, ...late]);
  assert.deepEqual(b.motion.events, [...early, ...late]);
  assert.deepEqual(first.motion.contacts, contacts);
  assert.deepEqual(second.motion.contacts, contacts);
});

function assertRoot(composed: IAutoMovieMotionHumanComposed, time: number, x: number): void {
  assert.deepEqual(composed.read(time, ["root"]).posture.root, { x, y: 0, z: 0 });
}

function layer(
  name: string,
  events: readonly IAutoMovieMotionEvent[],
  joins: string[],
): IAutoMovieMotionHumanSegment.ILayered {
  return {
    layer: { name, prepare: () => prepareHumanPart({ events }) },
    start: 0,
    end: Infinity,
    fade: 0,
    part: {
      ...prepareHumanPart({}),
      get events(): readonly IAutoMovieMotionEvent[] {
        joins.push(name);
        return events;
      },
    },
  };
}

function segment(
  body: IAutoMovieMotionHumanBody,
  index: number,
  offset: number,
  origin: number,
  input: IAutoMovieMotionHumanPreparedInput,
  contacts: readonly IAutoMovieMotionHumanPreparedContact[],
  bindings: string[],
): ISegment {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const pallet: IAutoMovieMotionHumanProp = {
    subject: "pallet",
    frame: { position: { x: origin, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    motion(time) {
      return { position: { x: origin + time, y: 0, z: 0 }, rotation: this.frame.rotation };
    },
  };
  const entry = motionActionContext(body, {}, { subject: "actor", offset, posture, props: [pallet] });
  const context: IAutoMovieMotionHumanActionContext = {
    ...entry,
    prop(name) {
      bindings.push(`${index}:${name}`);
      return entry.prop(name);
    },
  };
  const motion = prepareHumanAuthoring(context, {
    phases: { end: 2, events: () => [] },
    base: prepareHumanPart({
      inputs: [input],
      tracks: [{
        type: "root",
        input: input.name,
        start: 0,
        end: 2,
        position: { times: [0, 2], width: 3, degree: 0, coefficients: [1, 0, 0] },
        rotation: { times: [0, 2], width: 4, degree: 0, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
      }],
      contacts,
    }),
    parts: [],
  });
  return {
    index,
    entry: index,
    id: `carry-${index}`,
    name: "stand",
    params: {},
    context,
    motion,
    offset,
    entryTime: offset,
    end: offset + motion.end,
    stops: [],
  };
}
