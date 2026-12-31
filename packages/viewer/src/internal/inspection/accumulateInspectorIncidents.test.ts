import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorIncidentGroup } from "./IInspectorIncidentGroup";
import {
  accumulateInspectorIncidents,
  createInspectorIncidentAccumulator,
  readInspectorIncidentGroups,
} from "./accumulateInspectorIncidents";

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

describe("accumulateInspectorIncidents", (): void => {
  test("folds only appended incidents and preserves group and visit order", (): void => {
    const state = createInspectorIncidentAccumulator();
    const hand = observed("hand", 1);
    const foot = observed("foot", 2);
    const wheel = observed("wheel", 3);
    const incidents: IAutoMovieViewerInspectorScene.IIncident[] = [
      first(hand),
      first(foot),
    ];
    assert.equal(accumulateInspectorIncidents(state, incidents), 2);
    assert.equal(accumulateInspectorIncidents(state, incidents), 0);
    incidents.push(first(wheel));
    assert.equal(accumulateInspectorIncidents(state, incidents), 1);
    incidents.push(first(observed("hand", 4)));
    assert.equal(accumulateInspectorIncidents(state, incidents), 1);
    assert.equal(accumulateInspectorIncidents(state, incidents), 0);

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
    assert.equal(accumulateInspectorIncidents(state, incidents), 4);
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
    // The first incident slot keeps its original order while the episode replaces its visit.
    assert.equal(readInspectorIncidentGroups(state)[1]!.visits[0]!.incident.kind, "episode");
  });

  test("resets on a replaced list and folds all incidents again", (): void => {
    const state = createInspectorIncidentAccumulator();
    const hand = observed("hand", 1);
    const foot = observed("foot", 2);
    const original: IAutoMovieViewerInspectorScene.IIncident[] = [first(hand), first(foot)];
    accumulateInspectorIncidents(state, original);
    const replacement: IAutoMovieViewerInspectorScene.IIncident[] = [
      first(observed("wheel", 3)),
      first(observed("pedal", 4)),
    ];
    assert.equal(accumulateInspectorIncidents(state, replacement), 2);
    assert.deepEqual(
      readInspectorIncidentGroups(state).map((group) => group.finding.key),
      ["pedal", "wheel"],
    );
    // A same-length replacement with matching endpoints is also reset.
    const wheel = observed("wheel", 3);
    const pedal = observed("pedal", 4);
    const matching: IAutoMovieViewerInspectorScene.IIncident[] = [first(wheel), first(pedal)];
    assert.equal(accumulateInspectorIncidents(state, matching), 2);
    const middleChanged: IAutoMovieViewerInspectorScene.IIncident[] = [
      first(wheel),
      first(observed("brake", 5)),
      first(pedal),
    ];
    accumulateInspectorIncidents(state, middleChanged);
    assert.equal(accumulateInspectorIncidents(state, middleChanged), 0);
    const replacedMiddle: IAutoMovieViewerInspectorScene.IIncident[] = [
      first(wheel),
      first(observed("clutch", 6)),
      first(pedal),
    ];
    assert.equal(accumulateInspectorIncidents(state, replacedMiddle), 3);
    assert.deepEqual(
      readInspectorIncidentGroups(state).map((group) => group.finding.key),
      ["pedal", "clutch", "wheel"],
    );
  });

  test("keeps a thousand findings and matches one-shot grouping", (): void => {
    const state = createInspectorIncidentAccumulator();
    const incidents: IAutoMovieViewerInspectorScene.IIncident[] = Array.from(
      { length: 1000 },
      (_, index): IAutoMovieViewerInspectorScene.IIncident =>
        first(observed(`part ${index}`, index)),
    );
    let folded: number = 0;
    for (let count = 1; count <= incidents.length; ++count) {
      folded += accumulateInspectorIncidents(state, incidents.slice(0, count));
    }
    assert.equal(folded, 1000);
    const groups: IInspectorIncidentGroup[] = readInspectorIncidentGroups(state);
    assert.equal(groups.length, 1000);
    assert.equal(groups[0]!.finding.key, "part 999");
    assert.equal(groups.at(-1)!.finding.key, "part 0");
    assert.equal(groups[0]!.visits[0]!.order, 999);
  });
});
