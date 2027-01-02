import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";
import { INSPECTOR_REPORTS } from "./INSPECTOR_REPORTS";
import { INSPECTOR_INCIDENT_COUNT } from "./INSPECTOR_INCIDENT_COUNT";
import { INSPECTOR_INCIDENT_GROUPS } from "./INSPECTOR_INCIDENT_GROUPS";
import { INSPECTOR_PANELS } from "../inspection-ui/INSPECTOR_PANELS";
import { readInspectorHeading } from "../inspection-ui/readInspectorHeading";
import { createPanelContext } from "../test/viewer/createPanelContext";
import { createInspectorReportStore } from "./createInspectorReportStore";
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
  for (const count of [1000, 2000])
    test(`the diagnostics heading and grouped subscriber consume ${count} individual appends without copying raw prefixes`, () => {
      const store = createInspectorReportStore();
      const panel = INSPECTOR_PANELS.find(({ id }) => id === "diagnostics")!;
      const context = createPanelContext(store);
      const heading = () => readInspectorHeading(panel, context);
      assert.deepEqual(heading().reads, [{ kind: INSPECTOR_INCIDENT_COUNT, value: 0 }]);
      let headings = 0;
      let draws = 0;
      const stopHeading = store.subscribe(heading().reads[0]!.kind, () => {
        ++headings;
        assert.equal(heading().note, `${headings} reported`);
      });
      const stopGroups = store.subscribe(INSPECTOR_INCIDENT_GROUPS, () => {
        ++draws;
        const groups = store.read(INSPECTOR_INCIDENT_GROUPS)!;
        assert.equal(store.read(INSPECTOR_INCIDENT_GROUPS), groups);
        assert.equal(groups[0]!.visits[0]!.order, Math.min(count, draws) - 1);
      });
      const items = Array.from({ length: count }, (_, index) => tracked(first(observed("hand", index))));
      for (const item of items) store.appendIncident(item.incident);
      assert.equal(items.reduce((sum, item) => sum + item.reads(), 0), 4 * count);
      const before = store.read(INSPECTOR_INCIDENT_GROUPS)!;
      const raw = store.read(INSPECTOR_REPORTS.incidents);
      assert.equal(readInspectorIncidentAppendToken(raw)?.depth, 1);
      const last = raw.at(-1)!;
      assert.ok(last.kind === "first");
      store.appendIncident(episode(last.observation));
      assert.equal(draws, count + 1);
      assert.equal(headings, count);
      assert.equal(before[0]!.visits[0]!.incident.kind, "first");
      assert.equal(store.read(INSPECTOR_INCIDENT_GROUPS)![0]!.visits[0]!.incident.kind, "episode");
      assert.equal(raw.length, count);
      stopHeading();
      stopGroups();
      store.publish(INSPECTOR_REPORTS.incidents, [first(observed("foot", 3))]);
      assert.equal(heading().note, "1 reported");
      assert.equal(store.read(INSPECTOR_INCIDENT_GROUPS)![0]!.finding.key, "foot");
      store.clear();
      assert.deepEqual(store.read(INSPECTOR_INCIDENT_GROUPS), []);
      assert.equal(heading().note, "none reported");
    });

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

  test("retains the latest finding and reuses only unchanged group snapshots", () => {
    const state = createInspectorIncidentAccumulator();
    const hand = observed("hand", 1);
    const foot = observed("foot", 2);
    const latest = { time: { filmTime: 3 }, finding: { ...hand.finding, message: "Later", witness: { rank: 7 } } };
    const initial = [first(hand), first(foot)];
    accumulateInspectorIncidents(state, initial);
    const previous = readInspectorIncidentGroups(state);
    accumulateInspectorIncidents(state, [...initial, first(latest)]);
    const current = readInspectorIncidentGroups(state);
    assert.equal(current[1], previous[0]);
    assert.notEqual(current[0], previous[1]);
    assert.equal(current[0]!.finding, latest.finding);
    assert.deepEqual(current[0]!.visits.map(({ order }) => order), [2, 0]);
    assert.equal(previous[1]!.finding, hand.finding);
    assert.deepEqual(previous[1]!.visits.map(({ order }) => order), [0]);
  });

  for (const count of [1000, 2000])
    for (const subscribed of [false, true])
      test(`materializes ${count} queued incidents only on demand with subscriber ${subscribed}`, () => {
        const store = createInspectorReportStore();
        const kind = INSPECTOR_REPORTS.incidents;
        const items = Array.from({ length: count }, (_, index) => tracked(first(observed("hand", index))));
        let notifications = 0;
        const unsubscribe = subscribed ? store.subscribe(kind, () => { ++notifications; }) : undefined;
        for (const item of items) store.appendIncident(item.incident);
        assert.equal(notifications, subscribed ? count : 0);
        assert.equal(items.reduce((sum, item) => sum + item.reads(), 0), 2 * count);
        const published = store.read(kind);
        assert.equal(readInspectorIncidentAppendToken(published)?.depth, 1);
        assert.equal(readInspectorIncidentAppendToken(published)?.visits, count);
        assert.equal(store.read(kind), published);
        for (const item of items) item.reset();
        const state = createInspectorIncidentAccumulator();
        accumulateInspectorIncidents(state, published);
        const groups = readInspectorIncidentGroups(state);
        assert.equal(groups.length, 1);
        assert.equal(groups[0]!.visits.length, count);
        assert.equal(groups[0]!.visits[0]!.order, count - 1);
        assert.equal(items.reduce((sum, item) => sum + item.reads(), 0), 2 * count);
        unsubscribe?.();
        store.clear();
        assert.equal(store.read(kind), kind.initial);
        assert.equal(published.length, count);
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
