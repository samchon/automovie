import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { isHumanMotionAbort } from "../human-refusal-diagnostics/isHumanMotionAbort";
import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { findHumanPerson } from "../action-placement/findHumanPerson";
import { findHumanProp } from "../action-placement/findHumanProp";
import { HumanPerformanceState } from "./HumanPerformanceState";
import type { IHumanPerformanceState } from "./IHumanPerformanceState";

// The constructor owns the cast and the props, so it fills their index once,
// and every drive and display lookup indexes that prepared data, as ozz's
// `SamplingJob::Run` (ozz-animation src/animation/runtime/sampling_job.cc)
// reads the keys its `AnimationBuilder` prepared and never searches them.

test("indexes each declared prop at its slot, the last declaration at the first position", async () => {
  const first: IAutoMovieMotionHumanProp = prop("cup");
  const last: IAutoMovieMotionHumanProp = prop("cup");
  const { state } = await standingPerformanceState([first, prop("saucer"), last, prop("spoon")]);
  assert.deepEqual([...state.index.props], [
    ["cup", 0],
    ["saucer", 1],
    ["spoon", 2],
  ]);
  assert.equal(state.props[0]!.prop, last);
  for (const [subject, slot] of state.index.props)
    assert.equal(state.props[slot]!.prop.subject, subject);
});

test("indexes the cast at its declared slots and counts each placed action", async () => {
  const { state } = await standingPerformanceState();
  assert.deepEqual([...state.index.people], [["actor", 0]]);
  const person = state.people[0]!;
  const actions = state.index.actions.get(person)!;
  // The fixture plays its one-second stand twice.
  assert.equal(actions.occurrences.get("stand"), 2);
  assert.deepEqual(
    [...actions.segments.keys()],
    person.segments.map(({ entry }) => entry),
  );
  for (const segment of person.segments)
    assert.equal(actions.segments.get(segment.entry), segment);
  assert.equal(actions.overlays.size, 0);
});

test("reads one prepared slot per lookup, wherever the subject sits", async () => {
  const { state } = await standingPerformanceState([prop("cup"), prop("saucer"), prop("spoon")]);
  const reads = { people: 0, props: 0 };
  // A plain view, not the constructed instance: a lookup that scanned the
  // collections when it met an unindexed state reads every earlier slot here.
  const view: IHumanPerformanceState = {
    ...state,
    people: counted(state.people, reads, "people"),
    props: counted(state.props, reads, "props"),
  };
  for (const subject of ["spoon", "saucer", "cup", "spoon"])
    assert.equal(findHumanProp(view, subject)?.prop.subject, subject);
  assert.equal(findHumanProp(view, "fork"), undefined);
  assert.equal(findHumanPerson(view, "actor"), state.people[0]);
  assert.equal(findHumanPerson(view, "nobody"), undefined);
  // One slot per found subject, and an absent one reads slot -1 only.
  assert.deepEqual(reads, { people: 2, props: 5 });
});

test("rejects duplicate performer subject ids as a structural Error", async () => {
  const { state } = await standingPerformanceState();
  const duplicate = state.performers[0]!;
  assert.throws(
    (): unknown =>
      new HumanPerformanceState({
        seed: "duplicate-performer",
        performers: [duplicate, duplicate],
        composition: { type: "sequence", parts: [] },
      }),
    (error: unknown): boolean =>
      error instanceof Error &&
      isHumanMotionAbort(error) &&
      error.structural &&
      error.kind === "participant" &&
      error.performer === duplicate.subject &&
      error.axis === "performers" &&
      error.value === duplicate.subject,
  );
});

function counted<T>(
  items: readonly T[],
  reads: Record<"people" | "props", number>,
  key: "people" | "props",
): readonly T[] {
  return new Proxy(items, {
    get(target: readonly T[], property: string | symbol, receiver: unknown): unknown {
      if (typeof property === "string" && /^-?\d+$/.test(property)) ++reads[key];
      return Reflect.get(target, property, receiver);
    },
  });
}

function prop(subject: string): IAutoMovieMotionHumanProp {
  return {
    subject,
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
}
