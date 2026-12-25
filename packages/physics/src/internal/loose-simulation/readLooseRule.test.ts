import type { IAutoMovieRigMaterial } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseRule } from "./ILooseRule";
import { readLooseRule } from "./readLooseRule";

type IContact = AutoMoviePhysicsLooseSimulation.IContact;

const A: AutoMoviePhysicsLooseSimulation.IPart = { body: 0, link: 0, loose: null };
const B: AutoMoviePhysicsLooseSimulation.IPart = { body: 1, link: null, loose: 0 };
const WOOD: IAutoMovieRigMaterial = { id: "wood", friction: 0.4, sliding: 0.3, restitution: 0.5, compliance: 0, damping: 0.02 };

function rule(response: IContact["response"], statement: number = 7): ILooseRule {
  return readLooseRule([{ statement, a: [A], b: [B], during: { start: 0, end: 1 }, response, resists: null, breaks: null }], A, B, WOOD, WOOD, 0.5);
}

describe("What two parts do where they meet", (): void => {
  test("a statement without numbers leaves all of them to the materials", (): void => {
    const plain: ILooseRule = readLooseRule([], A, B, WOOD, WOOD, 0.5);
    assert.deepEqual(rule({ type: "meets" }), { ...plain, statement: 7 });
    assert.deepEqual([plain.friction, plain.sliding, plain.restitution, plain.guesses], [0.4, 0.3, 0.5, []]);
  });

  test("a stated friction counts for a touch that slides as well, and the rest stays that of the materials", (): void => {
    const { friction, sliding, restitution, stated, guesses } = rule({ type: "meets", friction: 0.2 });
    assert.deepEqual([friction, sliding, restitution, stated, guesses], [0.2, 0.2, 0.5, false, []]);
  });

  test("a stated rebound counts before the time in which the matter runs out", (): void => {
    const { friction, restitution, stated, sides } = rule({ type: "meets", restitution: 0.9 });
    assert.deepEqual([friction, restitution, stated], [0.4, 0.9, true]);
    assert.deepEqual(sides?.map(({ damping }) => damping), [null, null]);
  });

  test("matter that keeps a part of its depth gives back the root of the rest at most", (): void => {
    const sand = (keeps: number, more: Partial<IAutoMovieRigMaterial> = {}): IAutoMovieRigMaterial => ({ id: "sand", pressed: { area: 0.01, rows: [{ force: 100, depth: 0.02 }], greatest: 0.04, keeps }, ...more });
    const read = (one: IAutoMovieRigMaterial, other: IAutoMovieRigMaterial | null): number => readLooseRule([], A, B, one, other, 0.5).restitution;
    assert.deepEqual([read(sand(1), null), read(sand(0.75), null), read(sand(0.75, { restitution: 0.3 }), null)], [0, 0.5, 0.3]);
    // Alike layers over each other halve the share of the one that keeps something.
    assert.deepEqual([read(sand(1), sand(1)), read(sand(1), sand(0))], [0, Math.SQRT1_2]);
    const pair: IContact = { statement: 1, a: [A], b: [B], during: { start: 0, end: 1 }, response: { type: "meets", restitution: 0.9 }, resists: null, breaks: null };
    assert.equal(readLooseRule([pair], A, B, sand(1), null, 0.5).restitution, 0.9);
  });

  test("the later statement counts, also one that says no more than that they meet", (): void => {
    const during = { start: 0, end: 1 };
    const both = { a: [A], b: [B], during, resists: null, breaks: null };
    const contacts: readonly IContact[] = [{ ...both, statement: 1, response: "passes" }, { ...both, statement: 2, response: { type: "meets" } }];
    assert.deepEqual([contacts, [...contacts].reverse()].map((all) => readLooseRule(all, A, B, WOOD, WOOD, 0.5).kind), ["meets", "passes"]);
  });

  test("the side that goes on as it did is the same one in whichever order both are asked for", (): void => {
    const both = { statement: 1, a: [A], b: [B], during: { start: 0, end: 1 }, resists: null, breaks: null, response: { type: "meets" } } as const;
    const stillOf = (moves: "a" | "b"): readonly (number | null)[] =>
      [[A, B], [B, A]].map(([one, other]) => readLooseRule([{ ...both, moves }], one, other, WOOD, WOOD, 0.5).still);
    assert.deepEqual([stillOf("a"), stillOf("b"), readLooseRule([both], A, B, WOOD, WOOD, 0.5).still], [[1, 0], [0, 1], null]);
  });

  test("a statement about one solid of a link counts for no other one, and not for the whole link", (): void => {
    const passes: IContact = { statement: 1, a: [{ ...A, solids: ["edge"] }], b: [B], during: { start: 0, end: 1 }, resists: null, breaks: null, response: "passes" };
    const kinds: readonly string[] = [{ ...A, solids: ["edge"] }, { ...A, solids: ["hilt"] }, A].map((one) => readLooseRule([passes], one, B, WOOD, WOOD, 0.5).kind);
    assert.deepEqual(kinds, ["passes", "meets", "meets"]);
  });
});
