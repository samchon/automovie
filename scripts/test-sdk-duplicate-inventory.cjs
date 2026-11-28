"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");

const { readSdkDuplicateInventory } = require("./sdk-duplicate-inventory.cjs");

const ENGINE = "packages/engine/src/index.ts";
const RECOVERY = "packages/recovery/src/index.ts";
const ENGINE_ADJUST = "packages/engine/src/adjust.ts";
const RECOVERY_ADJUST = "packages/recovery/src/adjust.ts";

const sources = {
  [ENGINE]: [
    'import { adjust } from "./adjust";',
    "export namespace Travel {",
    "  export function exact(value: number): number {",
    "    const pivot: number = value + 7;",
    "    if (pivot < 3) return 11;",
    "    return pivot;",
    "  }",
    "  export function window(value: number): number {",
    "    if (value < -1) return 100;",
    "    const pivot: number = value + 7;",
    "    if (pivot < 3) return 11;",
    "    return pivot;",
    "  }",
    "}",
    "export function captured(value: number): number { return adjust(value); }",
    "export function firstLabel(value: number): object { return { value }; }",
    "export interface ITravel { readonly length: number; caption?: string; }",
  ].join("\n"),
  [RECOVERY]: [
    'import { adjust } from "./adjust";',
    'import type { Travel } from "@automovie/engine";',
    "export function exact(value: number): number {",
    "  const pivot: number = value + 7;",
    "  if (pivot < 3) return 11;",
    "  return pivot;",
    "}",
    "export function renamed(amount: number): number {",
    "  const middle: number = amount + 7;",
    "  if (middle < 3) return 11;",
    "  return middle;",
    "}",
    "export function shape(amount: number): number {",
    "  const middle: number = amount + 6;",
    "  if (middle < 2) return 10;",
    "  return middle;",
    "}",
    "export function changedOperator(amount: number): number {",
    "  const middle: number = amount - 7;",
    "  if (middle < 3) return 11;",
    "  return middle;",
    "}",
    "export function otherCapture(value: number): number { return adjust(value); }",
    "export function otherLabel(amount: number): object { return { amount }; }",
    "export type ITravel = { caption?: string; readonly length: number; };",
    "export interface IEncodedTravel { readonly length: string; caption?: string; }",
    "export interface IRequiredCaption { readonly length: number; caption: string; }",
    "export declare const travels: typeof Travel;",
  ].join("\n"),
  [ENGINE_ADJUST]: "export function adjust(value: number): number { return value * 2; }\n",
  [RECOVERY_ADJUST]: "export function adjust(value: number): number { return value * 3; }\n",
  "packages/engine/src/build.generated.ts": "export const generated: number = 0;\n",
  "packages/engine/lib/export.ts": "export const output: number = 0;\n",
  "test/src/features/alias.ts": "export const fixture: number = 0;\n",
};

/*
 * Pins independent synthetic body, statement and declaration changes.
 *
 * Scenarios:
 * 1. Exact, binder-local and literal-shape groups preserve operators, public
 *    shorthand keys and independently bound imports. A three-statement window
 *    belongs to its containing declaration and exact source span.
 * 2. Named record fingerprints retain optional and readonly members, while
 *    same member outlines can suggest distinct payloads for review.
 * 3. Source/owner pairs, inputs and claim dispositions replay in fixed order.
 *    Completed child receipts and a changed candidate's prior judgment survive.
 */
test("SDK duplicate inventory retains syntax and review evidence", testSdkDuplicateInventory);

function testSdkDuplicateInventory() {
  const inventory = readSdkDuplicateInventory({ sources });
  assert.equal(inventory.statementCount, 3);
  assert.deepEqual(inventory.files.map(({ file }) => file), [
    ENGINE_ADJUST, ENGINE, RECOVERY_ADJUST, RECOVERY,
  ]);
  assert.deepEqual(inventory.files.find(({ file }) => file === ENGINE).consumers, [RECOVERY]);

  const exact = containing(inventory, "exact-body", ["Travel.exact", "exact"]);
  assert.equal(exact.scope, "cross-package");
  assert.deepEqual(
    exact.occurrences.map(({ file, owner, line }) => ({ file, owner, line })),
    [
      { file: ENGINE, owner: "Travel.exact", line: 3 },
      { file: RECOVERY, owner: "exact", line: 3 },
    ],
  );
  assert(containing(inventory, "local-rename-body", ["Travel.exact", "renamed"]));
  assert(containing(inventory, "body-shape", ["Travel.exact", "renamed", "shape"]));
  assert.equal(containing(inventory, "body-shape", ["Travel.exact", "changedOperator"]), undefined);
  const captured = containing(inventory, "exact-body", ["captured", "otherCapture"]);
  assert.deepEqual(captured.occurrences.map(({ references }) => references), [
    [ENGINE_ADJUST + "#adjust"],
    [RECOVERY_ADJUST + "#adjust"],
  ]);
  assert.equal(containing(inventory, "local-rename-body", ["captured", "otherCapture"]), undefined);
  assert.equal(containing(inventory, "body-shape", ["captured", "otherCapture"]), undefined);
  assert.equal(containing(inventory, "local-rename-body", ["firstLabel", "otherLabel"]), undefined);

  const statementWindow = containing(inventory, "statement-window", [
    "Travel.exact", "Travel.window", "exact",
  ]);
  assert.deepEqual(
    statementWindow.occurrences.map(({ owner, line, endLine }) => ({ owner, line, endLine })),
    [
      { owner: "Travel.exact", line: 4, endLine: 6 },
      { owner: "Travel.window", line: 10, endLine: 12 },
      { owner: "exact", line: 4, endLine: 6 },
    ],
  );
  const contracts = inventory.candidateGroups.find(({ kind, occurrences }) =>
    kind === "named-contract" &&
    occurrences.some(({ file, owner }) => file === ENGINE && owner === "ITravel") &&
    occurrences.some(({ file, owner }) => file === RECOVERY && owner === "ITravel"));
  assert(contracts);
  const payloads = containing(inventory, "named-contract-member-shape", [
    "ITravel", "IEncodedTravel",
  ]);
  assert(payloads);
  assert.equal(containing(inventory, "named-contract-member-shape", [
    "ITravel", "IRequiredCaption",
  ]), undefined);

  const checkpoint = {
    issues: [
      { issue: 4232, parent: 4222, sourceDisposition: "verified-source" },
      { issue: 4182, parent: 4165, sourceDisposition: "verified-source" },
      { issue: 4223, parent: 4222, testSourceDisposition: "drafted" },
    ],
  };
  const linked = {
    type: "linked-issue",
    candidate: exact.id,
    issue: 4232,
    owner: ENGINE + "#Travel.exact",
    witness: "testSdkDuplicateInventory",
    reason: "The exact statements have the same fixture seam.",
  };
  const distinct = {
    type: "intentional-difference",
    candidate: payloads.id,
    reason: "One length is a numeric measure and the other is encoded text.",
  };
  const obsolete = {
    type: "intentional-difference",
    candidate: "retired-candidate",
    reason: "The former declaration moved to its canonical file.",
  };
  const reviews = [obsolete, distinct, linked];
  const annotated = readSdkDuplicateInventory({ sources, checkpoint, reviews });
  assert.deepEqual(annotated.reviews.matched, [linked, distinct]);
  assert.deepEqual(annotated.reviews.unmatched, [obsolete]);
  assert(!annotated.reviews.pending.includes(linked.candidate));
  assert(annotated.reviews.pending.includes(statementWindow.id));
  assert.deepEqual(annotated.childReceipts, [checkpoint.issues[2], checkpoint.issues[0]]);
  assert.deepEqual(
    annotated,
    readSdkDuplicateInventory({
      sources: Object.fromEntries(Object.entries(sources).reverse()),
      checkpoint,
      reviews: [...reviews].reverse(),
    }),
  );
}

function containing(inventory, kind, owners) {
  return inventory.candidateGroups.find((group) =>
    group.kind === kind &&
    owners.every((owner) => group.occurrences.some((occurrence) => occurrence.owner === owner)),
  );
}
