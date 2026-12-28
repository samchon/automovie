import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { graspOf } from "../../../executable/cases/staged/graspOf";
import { grip } from "../../../internal/handling/grip";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionGrip } from "./AutoMovieMotionGrip";

useStageCompiler();

test("a manner changes when one grip closes and keeps the selected finger shape on both hands", () => {
  checkVaried({
    seconds: 2, gravity: 0,
    props: ["named", "beside"].map((id, index) => placeBox({
      id: id + " handle", half: { x: 0.01, y: 0.06, z: 0.01 }, at: { x: 4 * index, y: 1, z: 0.5 }, mass: null,
    })),
    body: (id) => checkVaried.aside(id, placeGesturer(id)),
    numbers: { closes: checkVaried.span(0.7, "open", "closed") },
    act: (who, { closes }) => [AutoMovieMotionClosing.close({
      ...AutoMovieMotionGrip.closes({
        body: who, side: who === "named" ? "right" : "left", on: who + " handle", digits: ["Index"],
        open: "flat", closed: "fist", depth: 0, spread: 0.001, parts: null,
      }),
      id: checkVaried.actOf(who), from: STAGE_START, arrives: 0.5, closes, lasts: null,
    })],
    holds: (played, who) => {
      const side = who === "named" ? "right" : "left";
      const open = checkVaried.secondOf(played, who, "open");
      const closed = checkVaried.secondOf(played, who, "closed");
      for (const [part, degrees] of [["Proximal", 85], ["Intermediate", 95], ["Distal", 60]] as const) {
        const name = side + "Index" + part;
        assertNear(played.value(who, name, open, "flexion"), 0, "opens flat", 0.5);
        for (const second of [closed, 1.8]) {
          assertNear(played.value(who, name, second, "flexion"), degrees, "index bends", 0.5);
          assertNear(played.value(who, side + "Middle" + part, second, "flexion"), 0, "middle remains open", 0.5);
        }
      }
    },
  });
});

test("changing only the closed shape bends the selected finger at the same times", () => {
  const bodies = [
    placeGesturer("a"),
    placeBox({ id: "handle", half: { x: 0.01, y: 0.06, z: 0.01 }, at: { x: 0, y: 1, z: 0.5 }, mass: null }),
  ];
  for (const closed of ["fist", "rounded"] as const) {
    const played = playActs({
      seconds: 2, gravity: 0, bodies,
      statements: [AutoMovieMotionClosing.close({
        ...AutoMovieMotionGrip.closes({
          body: "a", side: "right", on: "handle", digits: ["Index"],
          open: "flat", closed, depth: 0, spread: 0.001, parts: null,
        }),
        id: "holds", from: STAGE_START, arrives: 0.5, closes: 0.7, lasts: null,
      })],
    });
    assertNear(played.second("holds/open"), 0.5, "opens");
    assertNear(played.second("holds/closed"), 1.2, "closes");
    for (const [part, fist, rounded] of [["Proximal", 85, 35], ["Intermediate", 95, 50], ["Distal", 60, 30]] as const) {
      assertNear(played.value("a", "rightIndex" + part, 0.5, "flexion"), 0, "starts flat", 0.5);
      for (const second of [1.2, 1.8]) {
        assertNear(played.value("a", "rightIndex" + part, second, "flexion"), closed === "fist" ? fist : rounded, closed, 0.5);
        assertNear(played.value("a", "rightMiddle" + part, second, "flexion"), 0, "middle remains open", 0.5);
      }
    }
  }
});

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;
const TOUCH = { depth: 0.003, spread: 0.012, parts: { begins: 0.2, solid: 0.04 } } as const;

/** Joints by which the middle phalanx and the tip of each digit come to a thing, by the bones of a hand: a thumb has one joint between its phalanges, a finger two. */
const joints = (side: "left" | "right"): ReadonlyMap<string, readonly string[]> => new Map<string, readonly string[]>([
  [`${side}ThumbProximal`, ["ThumbMetacarpal", "ThumbProximal"]],
  [`${side}ThumbDistal`, ["ThumbDistal"]],
  ...FINGERS.flatMap((digit): readonly (readonly [string, readonly string[]])[] => [
    [`${side}${digit}Intermediate`, [`${digit}Proximal`, `${digit}Intermediate`]],
    [`${side}${digit}Distal`, [`${digit}Intermediate`, `${digit}Distal`]],
  ]),
]);

describe("A hand that closes on a thing in its palm", (): void => {
  test.each(["left", "right"] as const)("the %s thumb swings across the palm where the author says so or the opening spreads it", (side) => {
    const hand = { ...TOUCH, body: "a", side, on: "ball" };
    const lateral = { body: "a", of: side + "ThumbMetacarpal", axis: "abduction" };
    const plain = AutoMovieMotionGrip.closes(hand);
    const opposed = AutoMovieMotionGrip.closes({ ...hand, opposes: true });
    assert.deepEqual(opposed.opens, plain.opens);
    assert.deepEqual(opposed.members.slice(1), plain.members.slice(1));
    assert.deepEqual(opposed.members[0]!.by, [...plain.members[0]!.by, lateral]);
    assert.deepEqual(AutoMovieMotionGrip.closes({ ...hand, closed: "fist", opposes: true }), AutoMovieMotionGrip.closes({ ...hand, closed: "fist" }));
    // The digits stand still there, so no joint of them closes on a touch.
    assert.deepEqual(AutoMovieMotionGrip.closes({ ...hand, closed: "fist" }).members, []);
  });

  test("presses in, counts as closed and opens as the author states", (): void => {
    const hand = { body: "a", side: "right", on: "ball" } as const;
    const close = AutoMovieMotionGrip.closes({ ...hand, ...TOUCH });
    assert.equal(close.depth, 0.003);
    assert.deepEqual(close.members.map(({ spread }) => spread), Array.from({ length: 10 }, () => 0.012));
    assert.deepEqual(close.parts, { bends: close.opens, begins: 0.2, solid: 0.04 });
    assert.equal(AutoMovieMotionGrip.closes({ ...hand, ...TOUCH, parts: null }).parts, null);
  });

  test.each(["left", "right"] as const)("every digit of the %s hand comes to it by the joints between its bones", (side): void => {
    const { on, members } = AutoMovieMotionGrip.closes({ ...TOUCH, body: "a", side, on: "ball" });
    assert.deepEqual(on, { bodies: ["ball"] });
    const bent = members.map(({ solid, by }) => [solid.part, by.filter(({ axis }) => axis === "flexion").map(({ of }) => of)] as const);
    assert.deepEqual(new Map(bent), new Map([...joints(side)].map(([part, names]) => [part, names.map((name) => side + name)])));
    for (const { by } of members) for (const { body, axis, of } of by) {
      assert.equal(body, "a");
      // Only the first joint of a digit moves sideways.
      if (axis !== "flexion") assert.ok(axis === "abduction" && /(Metacarpal|Proximal)$/.test(of), `${of} ${axis}`);
    }
  });

  test("leaves a digit alone that holds something else, and lets a named one come later", (): void => {
    const { members } = AutoMovieMotionGrip.closes({ ...TOUCH, body: "a", side: "right", on: "grip", digits: ["Thumb", "Middle"], later: { Thumb: 0.1 } });
    assert.deepEqual(members.map(({ solid, later }) => [solid.part, later]), [
      ["rightThumbProximal", 0.1], ["rightThumbDistal", 0.1], ["rightMiddleIntermediate", 0], ["rightMiddleDistal", 0],
    ]);
  });

  test("stands closed in the asked shape and looks for no touch, but for the digits that hold something else", (): void => {
    const { members, stands = [] } = AutoMovieMotionGrip.closes({ ...TOUCH, body: "a", side: "left", on: "bar", digits: ["Thumb", "Middle"], closed: "fist" });
    assert.deepEqual(members, []);
    assert.deepEqual(new Set(stands.map(({ coordinate }) => coordinate.of)), new Set([...joints("left")].filter(([part]) => /Thumb|Middle/.test(part)).flatMap(([, names]) => names.map((name) => `left${name}`))));
    // A fist has every finger folded far over.
    assert.ok(stands.filter(({ coordinate }) => coordinate.of.startsWith("leftMiddle")).every(({ value }) => typeof value === "number" && value > 45));
  });

  test.each(["left", "right"] as const)("a selected grip leaves other digits available on the %s hand", (side): void => {
    const hand = { body: "a", side };
    const cup = grip.shape(hand, "cupped");
    const asked = { ...TOUCH, ...hand, on: "bar", digits: ["Thumb", "Middle"] as const };
    for (const close of [AutoMovieMotionGrip.closes(asked), AutoMovieMotionGrip.closes({ ...asked, closed: "fist" })]) {
      assert.deepEqual(close.opens, cup.filter(({ coordinate }) => /Thumb|Middle/.test(coordinate.of)));
      assert.deepEqual(close.parts?.bends, close.opens);
    }
    const pistol = AutoMovieMotionGrip.closes({ ...TOUCH, ...hand, on: "gun", digits: ["Thumb", "Middle", "Ring", "Little"] });
    assert.deepEqual(pistol.opens, cup.filter(({ coordinate }) => !coordinate.of.includes("Index")));
    const promise = AutoMovieMotionGrip.closes({ ...TOUCH, ...hand, on: "b", digits: ["Little"], open: "horns" });
    assert.deepEqual(promise.opens, grip.shape(hand, "horns"));
    assert.deepEqual(promise.parts?.bends, promise.opens);
    assert.equal(promise.members.length, 2);
  });

  test.each(["left", "right"] as const)("the %s hand searches for contact outside the fitted bar sizes", (side): void => {
    for (const [radius, name] of [[0.005, "gripped"], [0.01, "gripped"], [0.0125, "grippedThick"], [0.015, "grippedThick"], [0.02, "grippedWide"]] as const) {
      const close = graspOf({ on: "bar", side, radius });
      assert.deepEqual(close.stands, grip.shape({ body: "a", side }, name));
      assert.deepEqual(close.members, []);
    }
    const contact = graspOf({ on: "bar", side });
    assert.equal(contact.members.length, 10);
    for (const radius of [0.0049, 0.0201, 0.022, 0.0254])
      assert.deepEqual(graspOf({ on: "bar", side, radius }), contact);
  });

  test("opens in the asked shape before it closes", (): void => {
    const { opens, parts } = AutoMovieMotionGrip.closes({ ...TOUCH, body: "a", side: "right", on: "ball", open: "flat" });
    assert.deepEqual(parts?.bends, opens);
    const straight = opens.filter(({ coordinate }) => coordinate.of !== "rightThumbProximal");
    assert.ok(straight.length > 0 && straight.every(({ value }) => value === 0), "a flat hand has straight fingers");
  });
});
