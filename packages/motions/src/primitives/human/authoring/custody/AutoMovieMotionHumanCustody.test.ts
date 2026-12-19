import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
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
