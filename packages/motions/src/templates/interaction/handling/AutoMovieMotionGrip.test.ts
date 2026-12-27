import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { graspOf } from "../../../executable/cases/staged/graspOf";
import { grip } from "../../../internal/handling/grip";

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;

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
  test.each(["left", "right"] as const)("every digit of the %s hand comes to it by the joints between its bones", (side): void => {
    const { on, members } = grip.closes({ body: "a", side, on: "ball" });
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
    const { members } = grip.closes({ body: "a", side: "right", on: "grip", digits: ["Thumb", "Middle"], later: { Thumb: 0.1 } });
    assert.deepEqual(members.map(({ solid, later }) => [solid.part, later]), [
      ["rightThumbProximal", 0.1], ["rightThumbDistal", 0.1], ["rightMiddleIntermediate", 0], ["rightMiddleDistal", 0],
    ]);
  });

  test("stands closed in the asked shape and looks for no touch, but for the digits that hold something else", (): void => {
    const { members, stands = [] } = grip.closes({ body: "a", side: "left", on: "bar", digits: ["Thumb", "Middle"], closed: "fist" });
    assert.deepEqual(members, []);
    assert.deepEqual(new Set(stands.map(({ coordinate }) => coordinate.of)), new Set([...joints("left")].filter(([part]) => /Thumb|Middle/.test(part)).flatMap(([, names]) => names.map((name) => `left${name}`))));
    // A fist has every finger folded far over.
    assert.ok(stands.filter(({ coordinate }) => coordinate.of.startsWith("leftMiddle")).every(({ value }) => typeof value === "number" && value > 45));
  });

  test.each(["left", "right"] as const)("a selected grip leaves other digits available on the %s hand", (side): void => {
    const hand = { body: "a", side };
    const cup = grip.shape(hand, "cupped");
    const asked = { ...hand, on: "bar", digits: ["Thumb", "Middle"] as const };
    for (const close of [grip.closes(asked), grip.closes({ ...asked, closed: "fist" })]) {
      assert.deepEqual(close.opens, cup.filter(({ coordinate }) => /Thumb|Middle/.test(coordinate.of)));
      assert.deepEqual(close.parts?.bends, close.opens);
    }
    const pistol = grip.closes({ ...hand, on: "gun", digits: ["Thumb", "Middle", "Ring", "Little"] });
    assert.deepEqual(pistol.opens, cup.filter(({ coordinate }) => !coordinate.of.includes("Index")));
    const promise = grip.closes({ ...hand, on: "b", digits: ["Little"], open: "horns" });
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
    const { opens, parts } = grip.closes({ body: "a", side: "right", on: "ball", open: "flat" });
    assert.deepEqual(parts?.bends, opens);
    const straight = opens.filter(({ coordinate }) => coordinate.of !== "rightThumbProximal");
    assert.ok(straight.length > 0 && straight.every(({ value }) => value === 0), "a flat hand has straight fingers");
  });
});
