import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHand } from "./AutoMovieMotionHumanHand";

type Params<Fn extends (...args: never[]) => unknown> = Parameters<Fn>[0];
const call = <T extends { type: string }>(value: unknown): T => value as T;
const point = { type: "world" as const, transform: { position: { x: 0, y: 1, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };

/** close declares the closed hand, site, grip kind and its interval. */
test("hand close keeps the site, grip kind and closing interval", (): void => {
  const props = {
    side: "right",
    target: { type: "site", entity: "cup", site: "handle" },
    grip: "power",
    start: "start",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanHand.close>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanHand.close(props),
  );
  assert.equal(operation.type, "handClose");
  assert.equal(operation.props.grip, "power");
  assert.equal(operation.props.side, "right");
});

/** sequence declares the ordered hand poses and their contacts. */
test("hand sequence keeps the ordered poses and contact times", (): void => {
  const props = {
    side: "left",
    keys: [
      { time: "a", pose: {} },
      { time: "b", pose: {} },
    ],
    start: "a",
    end: "b",
  } as unknown as Params<typeof AutoMovieMotionHumanHand.sequence>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanHand.sequence(props),
  );
  assert.equal(operation.type, "handSequence");
  assert.equal(operation.props.keys.length, 2);
  assert.equal(operation.props.side, "left");
});

/** driveHeld declares the held prop joint, digit, and reach/hold/return times. */
test("hand driveHeld keeps the held prop, digit joint and interval", (): void => {
  const props = {
    prop: "pistol",
    side: "right",
    by: { digit: "index", site: "trigger" },
    start: "start",
    time: "fire",
    holdEnd: "hold",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanHand.driveHeld>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanHand.driveHeld(props),
  );
  assert.equal(operation.type, "handDriveHeld");
  assert.equal(operation.props.prop, "pistol");
  assert.equal(operation.props.by.digit, "index");
});

/** separatingZip declares both sliders, the retainer's sites and the direction. */
test("hand separatingZip keeps the two sliders and retainer sites", (): void => {
  const props = {
    side: "right",
    sliders: ["pin", "pull"],
    retainer: { entity: "jacket", sites: ["left", "right"] },
    start: "start",
    time: "pinch",
    holdEnd: "dock",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanHand.separatingZip>;
  const operation = call<{ type: string; props: Record<string, unknown> }>(
    AutoMovieMotionHumanHand.separatingZip(props),
  );
  assert.equal(operation.type, "handSeparatingZip");
  assert.deepEqual(operation.props.sliders, ["pin", "pull"]);
});

/** pressSites declares the ordered press contacts and whether the arms carry them. */
test("hand pressSites keeps the press contacts and arm mode", (): void => {
  const props = {
    side: "right",
    arms: "kept",
    start: "start",
    contacts: [{ digit: "index", target: point, touch: "start", time: "press" }],
  } as unknown as Params<typeof AutoMovieMotionHumanHand.pressSites>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanHand.pressSites(props),
  );
  assert.equal(operation.type, "pressSites");
  assert.equal(operation.props.contacts.length, 1);
  assert.equal(operation.props.arms, "kept");
});

/** press turns one digit's target and travel into one kept-arm press contact. */
test("hand press builds one press contact with its touch, hold and rest", (): void => {
  const props = {
    side: "right",
    digit: "index",
    target: point,
    travel: 0.004,
    start: "start",
    time: "press",
    holdEnd: "hold",
    end: "end",
  } as unknown as Omit<Params<typeof AutoMovieMotionHumanHand.press>, "phases">;
  const operation = call<{
    type: string;
    props: { contacts: readonly { digit: string; travel: number; touch: string; time: string; hold?: string; rest?: string }[] };
  }>(AutoMovieMotionHumanHand.press(props));
  assert.equal(operation.type, "pressSites");
  assert.equal(operation.props.contacts.length, 1);
  assert.equal(operation.props.contacts[0]!.digit, "index");
  assert.equal(operation.props.contacts[0]!.travel, 0.004);
  assert.equal(operation.props.contacts[0]!.touch, "start");
  assert.equal(operation.props.contacts[0]!.hold, "hold");
  assert.equal(operation.props.contacts[0]!.rest, "end");
});

/** chord turns every key into a simultaneous press contact of the one hand. */
test("hand chord builds one press contact per key", (): void => {
  const props = {
    side: "left",
    keys: [
      { digit: "index", target: point, travel: 0.002 },
      { digit: "middle", target: point, travel: 0.003 },
    ],
    start: "start",
    time: "press",
    end: "end",
  } as unknown as Omit<Params<typeof AutoMovieMotionHumanHand.chord>, "phases">;
  const operation = call<{ type: string; props: { contacts: readonly { digit: string; travel: number }[] } }>(
    AutoMovieMotionHumanHand.chord(props),
  );
  assert.equal(operation.type, "pressSites");
  assert.deepEqual(
    operation.props.contacts.map(({ digit, travel }) => [digit, travel]),
    [["index", 0.002], ["middle", 0.003]],
  );
});

/** pressFacing aims the target's press point at one point above it. */
test("hand pressFacing builds an aimed press frame with the authored offset", (): void => {
  const facing = AutoMovieMotionHumanHand.pressFacing({
    target: point,
    subject: "panel",
  });
  assert.equal(facing.type, "aimed");
  assert.deepEqual(facing.at, point);
  assert.equal(facing.toward.type, "offset");
  if (facing.toward.type === "offset") {
    assert.deepEqual(facing.toward.of, point);
    assert.deepEqual(facing.toward.transform.position, { x: 0, y: 1, z: 0 });
  }
});

/** type places each character on the keyboard site and its touch-typing digit. */
test("hand type maps every character to its keyboard site and finger", (): void => {
  const props = {
    keyboard: "kb",
    text: "Ab",
    start: 0,
    time: 1,
    end: 2,
  } as unknown as Omit<Params<typeof AutoMovieMotionHumanHand.type>, "phases">;
  const operation = call<{
    type: string;
    props: { contacts: readonly { target: { entity?: string; site: string }; side?: string; digit?: string }[] };
  }>(AutoMovieMotionHumanHand.type(props));
  assert.equal(operation.type, "pressSites");
  assert.deepEqual(
    operation.props.contacts.map(({ target: { entity, site } }) => [entity, site]),
    [["kb", "a"], ["kb", "b"]],
  );
  assert.ok(operation.props.contacts[0]!.side === "left" && operation.props.contacts[0]!.digit !== undefined);
});

/** voice places each note on the instrument's key or string site with its duration. */
test("hand voice maps each note to its instrument site and hold", (): void => {
  const props = {
    start: 0,
    time: 2,
    end: 2,
    instrument: { type: "keys", prop: "piano", travel: 0.01, zero: 60 },
    notes: [{ pitch: 60, time: 0, duration: 0.5 }],
  } as unknown as Omit<Params<typeof AutoMovieMotionHumanHand.voice>, "phases">;
  const operation = call<{
    type: string;
    props: { contacts: readonly { target: { entity?: string; site: string }; time: number; hold: number }[] };
  }>(AutoMovieMotionHumanHand.voice(props));
  assert.equal(operation.type, "pressSites");
  assert.equal(operation.props.contacts.length, 1);
  assert.equal(operation.props.contacts[0]!.target.entity, "piano");
  assert.equal(operation.props.contacts[0]!.target.site, "key0");
  assert.equal(operation.props.contacts[0]!.hold, 0.5);
});

/** fasten declares the pinching hand, fastener, direction and instants. */
test("hand fasten keeps the hand, fastener, direction and instants", (): void => {
  const props = {
    side: "right",
    fastener: { type: "button", entity: "shirt", button: "top", opening: "hole" },
    direction: "close",
    start: "start",
    time: "pinch",
    holdEnd: "fastened",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanHand.fasten>;
  const operation = call<{ type: string; props: Record<string, unknown> }>(
    AutoMovieMotionHumanHand.fasten(props),
  );
  assert.equal(operation.type, "handFasten");
  assert.equal(operation.props.side, "right");
  assert.equal(operation.props.direction, "close");
  assert.equal(operation.props.holdEnd, "fastened");
});

/** shape declares the hand's finger shape, curl and interval. */
test("hand shape keeps the hand, shape, curl and window", (): void => {
  const props = {
    side: "left",
    shape: "open",
    curl: 12,
    start: "start",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanHand.shape>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanHand.shape(props),
  );
  assert.equal(operation.type, "handShape");
  assert.equal(operation.props.side, "left");
  assert.equal(operation.props.shape, "open");
  assert.equal(operation.props.curl, 12);
  assert.equal(operation.props.end, "end");
});
