import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";
import { accumulateInspectorIncidents } from "./accumulateInspectorIncidents";
import { createInspectorIncidentAccumulator } from "./createInspectorIncidentAccumulator";
import { readInspectorIncidentAppendToken } from "./readInspectorIncidentAppendToken";
import { readInspectorIncidentGroups } from "./readInspectorIncidentGroups";
import { recordInspectorIncidentAppend } from "./recordInspectorIncidentAppend";

function observed(
  key: string,
  filmTime: number,
): IAutoMovieInspectionDiagnostics.IObservation {
  return {
    time: { filmTime },
    finding: {
      check: "contact",
      key,
      code: "penetration",
      paths: [key],
      category: "error",
      confidence: "confirmed",
      message: "It enters.",
      witness: {},
    },
  };
}

function first(
  observation: IAutoMovieInspectionDiagnostics.IObservation,
): IAutoMovieViewerInspectorScene.IIncident {
  return { kind: "first", observation };
}

function episode(
  observation: IAutoMovieInspectionDiagnostics.IObservation,
  samples: number = 2,
): IAutoMovieViewerInspectorScene.IIncident {
  return {
    kind: "episode",
    basis: "frames",
    episode: {
      scope: "film",
      first: observation,
      worst: observed(observation.finding.key, observation.time.filmTime + 0.1),
      last: { filmTime: observation.time.filmTime + samples - 1 },
      samples,
    },
    firstSample: observation.time,
  };
}

function tracked(
  incident: IAutoMovieViewerInspectorScene.IIncident,
): {
  readonly incident: IAutoMovieViewerInspectorScene.IIncident;
  readonly reads: () => number;
  reset: () => void;
} {
  let reads: number = 0;
  const wrapped: IAutoMovieViewerInspectorScene.IIncident = new Proxy(incident, {
    get: (target, property): unknown => {
      ++reads;
      return Reflect.get(target, property, target);
    },
  });
  return {
    incident: wrapped,
    reads: (): number => reads,
    reset: (): void => {
      reads = 0;
    },
  };
}

describe("accumulateInspectorIncidents", (): void => {
  test("folds only appended incidents and preserves group and visit order", (): void => {
    const state = createInspectorIncidentAccumulator();
    const hand = tracked(first(observed("hand", 1)));
    const foot = tracked(first(observed("foot", 2)));
    const wheel = tracked(first(observed("wheel", 3)));
    const handAgain = tracked(first(observed("hand", 4)));
    const incidents: IAutoMovieViewerInspectorScene.IIncident[] = [
      hand.incident,
      foot.incident,
    ];
    accumulateInspectorIncidents(state, incidents);
    assert.ok(hand.reads() > 0 && foot.reads() > 0);
    hand.reset();
    foot.reset();
    accumulateInspectorIncidents(state, incidents);
    assert.deepEqual([hand.reads(), foot.reads()], [0, 0]);
    incidents.push(wheel.incident);
    accumulateInspectorIncidents(state, incidents);
    assert.ok(wheel.reads() > 0);
    assert.deepEqual([hand.reads(), foot.reads()], [0, 0]);
    wheel.reset();
    incidents.push(handAgain.incident);
    accumulateInspectorIncidents(state, incidents);
    assert.ok(handAgain.reads() > 0);
    assert.deepEqual([hand.reads(), foot.reads(), wheel.reads()], [0, 0, 0]);

    // Hand-authored expected groups: last reported finding first, visits newest first.
    assert.deepEqual(
      readInspectorIncidentGroups(state).map((group): [string, number[]] => [
        group.finding.key,
        group.visits.map(({ order }) => order),
      ]),
      [
        ["hand", [3, 0]],
        ["wheel", [2]],
        ["foot", [1]],
      ],
    );
  });

  test("merges a first visit with its closing episode into one ordered incident", (): void => {
    const state = createInspectorIncidentAccumulator();
    const hand = observed("hand", 1);
    const foot = observed("foot", 1);
    const incidents: IAutoMovieViewerInspectorScene.IIncident[] = [
      first(hand),
      first(foot),
      episode(foot),
      episode(hand),
    ];
    accumulateInspectorIncidents(state, incidents);
    assert.deepEqual(
      readInspectorIncidentGroups(state).map((group): [string, string[], number[]] => [
        group.finding.key,
        group.visits.map(({ incident }) => incident.kind),
        group.visits.map(({ order }) => order),
      ]),
      [
        ["hand", ["episode"], [0]],
        ["foot", ["episode"], [1]],
      ],
    );
    assert.equal(readInspectorIncidentGroups(state)[1]!.visits[0]!.incident.kind, "episode");
  });

  test("resets on any changed folded incident including replacement with growth", (): void => {
    const state = createInspectorIncidentAccumulator();
    const a = first(observed("a", 1));
    const b = first(observed("b", 2));
    const c = first(observed("c", 3));
    const x = first(observed("x", 4));
    const d = first(observed("d", 5));
    accumulateInspectorIncidents(state, [a, b, c]);
    // Replacement plus growth with the same endpoints must refold every incident.
    accumulateInspectorIncidents(state, [a, x, c, d]);
    assert.deepEqual(
      readInspectorIncidentGroups(state).map((group) => group.finding.key),
      ["d", "c", "x", "a"],
    );
    // Same-length replacement keeping the endpoints must also refold.
    accumulateInspectorIncidents(state, [a, b, c, d]);
    assert.deepEqual(
      readInspectorIncidentGroups(state).map((group) => group.finding.key),
      ["d", "c", "b", "a"],
    );
  });

  test("validates same-array replacement at equal length and with growth", (): void => {
    const state = createInspectorIncidentAccumulator();
    const a = first(observed("a", 1));
    const b = first(observed("b", 2));
    const c = first(observed("c", 3));
    const d = first(observed("d", 4));
    const e = first(observed("e", 5));
    const incidents = [a, b, c];
    accumulateInspectorIncidents(state, incidents);
    incidents[1] = d;
    accumulateInspectorIncidents(state, incidents);
    assert.deepEqual(
      readInspectorIncidentGroups(state).map((group) => group.finding.key),
      ["c", "d", "a"],
    );
    const grown = [a, b, c];
    const grownState = createInspectorIncidentAccumulator();
    accumulateInspectorIncidents(grownState, grown);
    grown[1] = d;
    grown.push(e);
    accumulateInspectorIncidents(grownState, grown);
    assert.deepEqual(
      readInspectorIncidentGroups(grownState).map((group) => group.finding.key),
      ["e", "c", "d", "a"],
    );
  });

  test("handles skipped publications and branching with lightweight tokens", (): void => {
    const state = createInspectorIncidentAccumulator();
    const a = first(observed("a", 1));
    const b = first(observed("b", 2));
    const c = first(observed("c", 3));
    const d = first(observed("d", 4));
    const base = [a];
    const second = [a, b];
    const third = [a, b, c];
    recordInspectorIncidentAppend(base, []);
    recordInspectorIncidentAppend(second, base);
    recordInspectorIncidentAppend(third, second);
    accumulateInspectorIncidents(state, base);
    accumulateInspectorIncidents(state, third);
    assert.deepEqual(
      readInspectorIncidentGroups(state).map((group) => group.finding.key),
      ["c", "b", "a"],
    );
    const token = readInspectorIncidentAppendToken(third);
    assert.ok(token !== undefined);
    assert.equal(token.depth, 3);
    assert.equal(Object.values(token).some((value) => Array.isArray(value)), false);
    // Branching from an earlier token falls back to validation and replaces the fold.
    const branchA = [a, b, d];
    const branchB = [a, c];
    recordInspectorIncidentAppend(branchA, base);
    recordInspectorIncidentAppend(branchB, base);
    accumulateInspectorIncidents(state, branchA);
    accumulateInspectorIncidents(state, branchB);
    assert.deepEqual(
      readInspectorIncidentGroups(state).map((group) => group.finding.key),
      ["c", "a"],
    );
  });

  test("folds a thousand producer-appended incidents with linear input array reads", (): void => {
    const state = createInspectorIncidentAccumulator();
    let numericReads: number = 0;
    const wrap = (
      values: readonly IAutoMovieViewerInspectorScene.IIncident[],
    ): readonly IAutoMovieViewerInspectorScene.IIncident[] =>
      new Proxy(values, {
        get: (target, property): unknown => {
          if (typeof property === "string" && /^\d+$/u.test(property))
            ++numericReads;
          return Reflect.get(target, property, target);
        },
      });
    const raw: IAutoMovieViewerInspectorScene.IIncident[] = [];
    let previousProxy = wrap(raw);
    accumulateInspectorIncidents(state, previousProxy);
    for (let index = 0; index < 1000; ++index) {
      raw.push(first(observed(`part ${index}`, index)));
      const next = wrap([...raw]);
      recordInspectorIncidentAppend(next, previousProxy);
      const before: number = numericReads;
      accumulateInspectorIncidents(state, next);
      assert.ok(numericReads - before <= 1, `reads=${numericReads - before}`);
      previousProxy = next;
    }
    assert.ok(numericReads <= 1000, `numericReads=${numericReads}`);
    const beforeRows: number = numericReads;
    const groups: IInspectorIncidentGroup[] = readInspectorIncidentGroups(state);
    assert.equal(numericReads, beforeRows);
    assert.equal(groups.length, 1000);
    assert.equal(groups[0]!.finding.key, "part 999");
    assert.equal(groups.at(-1)!.finding.key, "part 0");
    assert.equal(groups[0]!.visits[0]!.order, 999);
  });
});
