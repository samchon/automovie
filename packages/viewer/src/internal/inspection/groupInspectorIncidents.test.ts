import assert from "node:assert/strict";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { groupInspectorIncidents } from "./groupInspectorIncidents";

describe("groupInspectorIncidents", (): void => {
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
        message: "It enters the ground.",
        witness: {},
      },
    };
  }

  function first(
    observation: IAutoMovieInspectionDiagnostics.IObservation,
  ): IAutoMovieViewerInspectorScene.IIncident {
    return { kind: "first", observation };
  }

  test("counts every separate incident of a finding, the finding reported last first", (): void => {
    const groups = groupInspectorIncidents([
      first(observed("hoof", 1)),
      first(observed("wheel", 2)),
      first(observed("hoof", 3)),
    ]);
    assert.deepEqual(
      groups.map(({ finding, visits }) => [
        finding.key,
        visits.map(({ order }) => order),
      ]),
      [
        ["hoof", [2, 0]],
        ["wheel", [1]],
      ],
    );
  });

  test("tells a first visit and the span over it as one incident", (): void => {
    const observation = observed("hoof", 1);
    const [group] = groupInspectorIncidents([
      first(observation),
      {
        kind: "episode",
        basis: "frames",
        episode: {
          scope: "film",
          first: observation,
          worst: observed("hoof", 1.5),
          last: { filmTime: 2 },
          samples: 3,
        },
        firstSample: { filmTime: 1 },
      },
    ]);
    assert.equal(group?.visits.length, 1);
    assert.equal(group?.visits[0]?.order, 0);
    assert.equal(group?.visits[0]?.incident.kind, "episode");
  });

  test("forgets none of a thousand findings", (): void => {
    const groups = groupInspectorIncidents(
      Array.from({ length: 1000 }, (_: unknown, index: number) =>
        first(observed(`part ${index}`, index)),
      ),
    );
    assert.equal(groups.length, 1000);
    assert.equal(groups.at(-1)?.finding.key, "part 0");
  });
});
