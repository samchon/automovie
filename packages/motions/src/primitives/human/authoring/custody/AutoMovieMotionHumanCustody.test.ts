import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCustody } from "./AutoMovieMotionHumanCustody";

type Params<Fn extends (...args: never[]) => unknown> = Parameters<Fn>[0];
const phases = { names: {}, sequence: [] } as unknown as IAutoMovieMotionHumanPhases<string>;
const call = <T>(value: unknown): T => value as T;

/** place declares the destination, placed hand and instants of the held prop. */
test("custody place keeps prop, hand, destination and instants", (): void => {
  const props = {
    phases,
    prop: "cup",
    side: "right",
    target: { type: "rest" },
    start: "start",
    time: "home",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.place>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.place(props),
  );
  assert.equal(operation.type, "custodyPlace");
  assert.equal(operation.props.prop, "cup");
  assert.equal(operation.props.side, "right");
  assert.deepEqual(operation.props.target, { type: "rest" });
  const later = call<{ props: typeof props }>(
    AutoMovieMotionHumanCustody.place({
      ...props,
      time: "later",
    } as typeof props),
  );
  assert.notEqual(later.props.time, operation.props.time);
});

/** give declares the giving hand, shared meeting and hand-over ending. */
test("custody give keeps the prop, giving hand and meeting", (): void => {
  const meeting = { kind: "handshake" };
  const props = {
    phases,
    prop: "mallet",
    side: "left",
    meeting,
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.give>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.give(props),
  );
  assert.equal(operation.type, "custodyGive");
  assert.equal(operation.props.prop, "mallet");
  assert.equal(operation.props.side, "left");
  assert.equal(operation.props.meeting, meeting);
});

/** receive declares the receiving site, hand and shared meeting. */
test("custody receive keeps the receiving site and meeting", (): void => {
  const meeting = { kind: "handshake" };
  const props = {
    phases,
    site: "gripLeft",
    side: "left",
    meeting,
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.receive>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.receive(props),
  );
  assert.equal(operation.type, "custodyReceive");
  assert.equal(operation.props.site, "gripLeft");
  assert.equal(operation.props.meeting, meeting);
});

/** regrip declares the prop, hand, new grip move and interval. */
test("custody regrip keeps the hand and regrip move", (): void => {
  const move = { type: "shift", distance: 0.05 };
  const props = {
    phases,
    prop: "baton",
    side: "right",
    move,
    start: "start",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.regrip>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.regrip(props),
  );
  assert.equal(operation.type, "custodyRegrip");
  assert.equal(operation.props.prop, "baton");
  assert.equal(operation.props.move, move);
});

/** share declares the common holders and the prop's independent path. */
test("custody share keeps the holders and the shared path", (): void => {
  const props = {
    phases,
    prop: "table",
    frame: { type: "world" },
    path: [],
    holders: [],
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.share>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.share(props),
  );
  assert.equal(operation.type, "custodyShare");
  assert.equal(operation.props.prop, "table");
  assert.equal(operation.props.holders.length, 0);
});

/** push declares the carrier, handles, movement and resistance. */
test("custody push keeps the carrier and pushing configuration", (): void => {
  const props = {
    phases,
    carrier: "cart",
    hands: [],
    start: "start",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.push>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.push(props),
  );
  assert.equal(operation.type, "custodyPush");
  assert.equal(operation.props.carrier, "cart");
  assert.equal(operation.props.start, "start");
});

/** cradle declares the carried body, arm and sway window. */
test("custody cradle keeps the carried body and supporting arm", (): void => {
  const props = {
    phases,
    prop: "child",
    side: "left",
    start: "start",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.cradle>;
  const operation = call<{ type: string; props: Record<string, unknown> }>(
    AutoMovieMotionHumanCustody.cradle(props),
  );
  assert.equal(operation.type, "custodyCradle");
  assert.equal(operation.props.prop, "child");
  assert.equal(operation.props.side, "left");
});

/** strike declares the struck prop, striking surface and flight aim. */
test("custody strike keeps the struck prop and impact metadata", (): void => {
  const props = {
    phases,
    prop: "ball",
    surface: { type: "hand", side: "right" },
    start: "start",
    time: "impact",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.strike>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.strike(props),
  );
  assert.equal(operation.type, "custodyStrike");
  assert.equal(operation.props.prop, "ball");
  assert.equal(operation.props.time, "impact");
});

/** tool declares the wielded prop, holding hand and working point. */
test("custody tool keeps the prop, hand and working point", (): void => {
  const props = {
    prop: "chisel",
    hand: "right",
    point: "edge",
    sites: {},
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.tool>;
  const operation = call<{ type: string; props: Record<string, unknown> }>(
    AutoMovieMotionHumanCustody.tool(props),
  );
  assert.equal(operation.type, "custodyTool");
  assert.equal(operation.props.prop, "chisel");
  assert.equal(operation.props.point, "edge");
});

/** prepareCarry declares a prop carried by its holding hands for the interval. */
test("custody prepareCarry keeps the prop, holding sides and interval", (): void => {
  const props = {
    phases,
    prop: "tray",
    sides: ["left", "right"],
    orientation: "upright",
    start: "start",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.prepareCarry>;
  const operation = call<{ type: string; props: Record<string, unknown> }>(
    AutoMovieMotionHumanCustody.prepareCarry(props),
  );
  assert.equal(operation.type, "custodyCarry");
  assert.equal(operation.props.prop, "tray");
  assert.deepEqual(operation.props.sides, ["left", "right"]);
  assert.equal(operation.props.orientation, "upright");
});

/** transfer hands a prop to another holder at one instant without moving a body. */
test("custody transfer keeps the prop, new holder and instant", (): void => {
  const to = { type: "hand", subject: "ben", side: "left" };
  const props = { prop: "cup", to, time: "handover" } as unknown as Params<
    typeof AutoMovieMotionHumanCustody.transfer
  >;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.transfer(props),
  );
  assert.equal(operation.type, "custodyTransfer");
  assert.equal(operation.props.prop, "cup");
  assert.deepEqual(operation.props.to, to);
  assert.equal(operation.props.time, "handover");
});

/** move carries a held prop through the authored poses in their frame. */
test("custody move keeps the prop, pose path, frame and lead hand", (): void => {
  const frame = {
    type: "world",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const path = [
    { time: "start", pose: { position: { x: 0, y: 1, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    { time: "end", pose: { position: { x: 0, y: 1.2, z: 0.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  ];
  const props = { phases, prop: "cup", path, frame, lead: "right" } as unknown as Params<
    typeof AutoMovieMotionHumanCustody.move
  >;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.move(props),
  );
  assert.equal(operation.type, "custodyMove");
  assert.equal(operation.props.prop, "cup");
  assert.equal(operation.props.path.length, 2);
  assert.deepEqual(operation.props.frame, frame);
  assert.equal(operation.props.lead, "right");
});

/** prepareLaunch releases a held prop into the authored flight. */
test("custody prepareLaunch keeps the released prop, hands and flight aim", (): void => {
  const props = {
    phases,
    prop: "ball",
    holding: true,
    sides: ["right"],
    aim: { type: "velocity", velocity: { x: 0, y: 2, z: 4 } },
    start: "start",
    release: "release",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.prepareLaunch>;
  const operation = call<{ type: string; props: Record<string, unknown> }>(
    AutoMovieMotionHumanCustody.prepareLaunch(props),
  );
  assert.equal(operation.type, "custodyLaunch");
  assert.equal(operation.props.prop, "ball");
  assert.equal(operation.props.holding, true);
  assert.deepEqual(operation.props.sides, ["right"]);
});

/** loose releases a prop along its line at the authored speed. */
test("custody loose keeps the loosed prop and line speed", (): void => {
  const props = {
    prop: "arrow",
    line: { from: "start", to: "end" },
    speed: 42,
    sides: ["right"],
    time: "release",
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.loose>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanCustody.loose(props),
  );
  assert.equal(operation.type, "custodyLoose");
  assert.equal(operation.props.prop, "arrow");
  assert.equal(operation.props.speed, 42);
});

/** juggle declares the siteswap pattern, props, lead hand and throw count. */
test("custody juggle keeps the pattern, props and leading hand", (): void => {
  const props = {
    phases,
    pattern: "3",
    height: 0.5,
    dwell: 0.1,
    props: ["ball"],
    lead: "right",
    count: 3,
    start: "start",
  } as unknown as Params<typeof AutoMovieMotionHumanCustody.juggle>;
  const operation = call<{ type: string; props: Record<string, unknown> }>(
    AutoMovieMotionHumanCustody.juggle(props),
  );
  assert.equal(operation.type, "custodyJuggle");
  assert.equal(operation.props.pattern, "3");
  assert.deepEqual(operation.props.props, ["ball"]);
  assert.equal(operation.props.lead, "right");
  assert.equal(operation.props.count, 3);
});
