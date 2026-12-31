import assert from "node:assert/strict";
import { describe, expectTypeOf, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { gripOpening } from "../../../internal/test/staging/gripOpening";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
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
    cut: ["open", "closed", "rightIndexTip"],
    act: (who, { closes }, stop) => [AutoMovieMotionClosing.close({
      ...AutoMovieMotionGrip.closes({
        ...AutoMovieMotionGrip.CUPPED, body: who, side: who === "named" ? "right" : "left", on: who + " handle", digits: ["Index"],
        open: "flat", closed: "fist", depth: 0, spread: 0.001, parts: null,
      }),
      ...stop, id: checkVaried.actOf(who), from: STAGE_START, arrives: 0.5, closes, lasts: null,
    })],
    holds: (played, who) => {
      const side = who === "named" ? "right" : "left";
      const open = checkVaried.secondOf(played, who, "open");
      const closed = checkVaried.secondOf(played, who, "closed");
      const id = checkVaried.actOf(who);
      assertActJoins(played, who, [side + "IndexTip", side + "MiddleTip"], [id + "/open", id + "/closed"]);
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
          ...AutoMovieMotionGrip.CUPPED, body: "a", side: "right", on: "handle", digits: ["Index"],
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

test.each([0.4, 0.8])("only the selected index opens over the last %d seconds of a finite grip", (begins) => {
  const played = playActs({
    seconds: 2.5, gravity: 0,
    bodies: [
      placeGesturer("a"),
      placeBox({ id: "handle", half: { x: 0.01, y: 0.06, z: 0.01 }, at: { x: 0, y: 1, z: 0.5 }, mass: null }),
    ],
    statements: [
      AutoMovieMotionPosture.show({
        id: "keeps", from: STAGE_START, arrives: 0.4, lasts: null,
        bends: [{ coordinate: { body: "a", of: "rightMiddleIntermediate", axis: "flexion" }, value: 30 }],
      }),
      AutoMovieMotionClosing.close({
        ...AutoMovieMotionGrip.closes({
          ...AutoMovieMotionGrip.CUPPED, body: "a", side: "right", on: "handle", digits: ["Index"],
          open: "flat", closed: "fist", depth: 0, spread: 0.001, parts: { begins, solid: 0 },
        }),
        id: "holds", from: STAGE_START, arrives: 0.5, closes: 0.7, lasts: 1,
      }),
    ],
  });
  assertActJoins(played, "a", ["rightIndexTip", "rightMiddleTip"], ["holds/open", "holds/closed", "holds/end"]);
  assertNear(played.second("holds/closed"), 1.2, "closed");
  assertNear(played.second("holds/end"), 2.2, "released");
  const parts = 2.2 - begins;
  for (const [part, degrees] of [["Proximal", 85], ["Intermediate", 95], ["Distal", 60]] as const) {
    const bend = (second: number, side: "left" | "right" = "right") => played.value("a", "rightIndex" + part, second, "flexion", side);
    assertNear(bend(0.5), 0, "index straight at entry", 0.5);
    for (const side of ["left", "right"] as const) {
      for (const second of [1.2, parts]) assertNear(bend(second, side), degrees, part + " held from the " + side, 0.5);
      assertNear(bend(played.second("holds/end"), side), 0, part + " released from the " + side, 0.5);
    }
    const atShortOpening = bend(1.8);
    if (begins === 0.8) assert.ok(atShortOpening > 0.5 && atShortOpening < degrees - 0.5, part + " already opening");
    else assertNear(atShortOpening, degrees, part + " still closed", 0.5);
    assertNear(bend(2.2), 0, part + " released", 0.5);
  }
  for (const second of [0.5, 1.2, parts, 1.8, 2.2, 2.5])
    for (const side of ["left", "right"] as const)
      assertNear(played.value("a", "rightMiddleIntermediate", second, "flexion", side), 30, "independent middle finger from the " + side, 0.5);
});

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;
const TOUCH = { ...AutoMovieMotionGrip.CUPPED, depth: 0.003, spread: 0.012, parts: { begins: 0.2, solid: 0.04 } } as const;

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
    const { members } = AutoMovieMotionGrip.closes({ ...TOUCH, body: "a", side: "right", on: "grip", digits: ["Thumb", "Middle"], later: { ...TOUCH.later, Thumb: 0.1 } });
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
    const cup = gripOpening(side, "cupped");
    const asked = { ...TOUCH, ...hand, on: "bar", digits: ["Thumb", "Middle"] as const };
    for (const close of [AutoMovieMotionGrip.closes(asked), AutoMovieMotionGrip.closes({ ...asked, closed: "fist" })]) {
      assert.deepEqual(close.opens, cup.filter(({ coordinate }) => /Thumb|Middle/.test(coordinate.of)));
      assert.deepEqual(close.parts?.bends, close.opens);
    }
    const flat = { ...asked, open: "flat", opening: "digits" } as const;
    const selected = AutoMovieMotionGrip.closes(flat);
    assert.deepEqual(selected.opens, gripOpening(side, "flat").filter(({ coordinate }) => /Thumb|Middle/.test(coordinate.of)));
    assert.deepEqual(selected.parts?.bends, selected.opens);
    assert.deepEqual(AutoMovieMotionGrip.closes({ ...flat, opening: "hand" }).opens, gripOpening(side, "flat"));
    const pistol = AutoMovieMotionGrip.closes({ ...TOUCH, ...hand, on: "gun", digits: ["Thumb", "Middle", "Ring", "Little"] });
    assert.deepEqual(pistol.opens, cup.filter(({ coordinate }) => !coordinate.of.includes("Index")));
    const promise = AutoMovieMotionGrip.closes({ ...TOUCH, ...hand, on: "b", digits: ["Little"], open: "horns", opening: "hand" });
    assert.deepEqual(promise.opens, gripOpening(side, "horns"));
    assert.deepEqual(promise.parts?.bends, promise.opens);
    assert.equal(promise.members.length, 2);
  });

  test("a ring keeps the index free for contact after opening both named digits", () => {
    expectTypeOf<"ring">().not.toExtend<AutoMovieMotionGrip.ICloses["open"]>();
    expectTypeOf<readonly []>().not.toExtend<AutoMovieMotionGrip.ICloses["digits"]>();
    const hand = {
      ...TOUCH, side: "right", on: "handle", open: "flat", digits: ["Index", "Middle"],
      body: { id: "robot", names: { rightIndexIntermediate: "hook", rightMiddleDistal: "pad" } },
    } as const;
    const touch = AutoMovieMotionGrip.closes(hand);
    const ring = AutoMovieMotionGrip.closes({ ...hand, closed: "ring" });
    assert.deepEqual(touch.members.map(({ solid }) => solid.part), ["hook", "rightIndexDistal", "rightMiddleIntermediate", "pad"]);
    assert.deepEqual(touch.members[1]!.by.map(({ of }) => of), ["hook", "rightIndexDistal"]);
    assert.deepEqual(ring.members, []);
    assert.deepEqual(ring.opens, touch.opens);
    assert.deepEqual(ring.parts?.bends, ring.opens);
    assert.deepEqual(ring.opens.map(({ coordinate }) => [coordinate.body, coordinate.of]), [
      ["robot", "rightIndexProximal"], ["robot", "hook"], ["robot", "rightIndexDistal"],
      ["robot", "rightMiddleProximal"], ["robot", "rightMiddleIntermediate"], ["robot", "pad"],
    ]);
    assert.deepEqual(ring.stands?.map(({ coordinate, value }) => [coordinate.of, value]), [
      ["rightMiddleProximal", 0], ["rightMiddleIntermediate", 0], ["pad", 0],
    ]);
  });

  test("opens in the asked shape before it closes", (): void => {
    const { opens, parts } = AutoMovieMotionGrip.closes({ ...TOUCH, body: "a", side: "right", on: "ball", open: "flat" });
    assert.deepEqual(parts?.bends, opens);
    const straight = opens.filter(({ coordinate }) => coordinate.of !== "rightThumbProximal");
    assert.ok(straight.length > 0 && straight.every(({ value }) => value === 0), "a flat hand has straight fingers");
  });
});
