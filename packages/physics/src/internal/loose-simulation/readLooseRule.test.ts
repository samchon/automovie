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

  test("the later statement counts, also one that says no more than that they meet", (): void => {
    const during = { start: 0, end: 1 };
    const both = { a: [A], b: [B], during, resists: null, breaks: null };
    const contacts: readonly IContact[] = [{ ...both, statement: 1, response: "passes" }, { ...both, statement: 2, response: { type: "meets" } }];
    assert.deepEqual([contacts, [...contacts].reverse()].map((all) => readLooseRule(all, A, B, WOOD, WOOD, 0.5).kind), ["meets", "passes"]);
  });
});
