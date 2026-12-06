import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticEpisode } from "./IInspectorDiagnosticEpisode";
import { completeInspectorDiagnosticEpisode } from "./completeInspectorDiagnosticEpisode";

describe("completeInspectorDiagnosticEpisode", (): void => {
  const finding: IAutoMovieInspectionDiagnostics.IFinding = {
    check: "contact",
    key: "hand",
    code: "penetration",
    paths: ["hero/hand"],
    category: "error",
    confidence: "confirmed",
    message: "The hand enters the table.",
    witness: { rank: 2 },
  };
  const episode: IInspectorDiagnosticEpisode = {
    scope: "film",
    basis: "frames",
    first: { time: { filmTime: 1, outputFrame: 30 }, finding },
    firstSample: { filmTime: 1, outputFrame: 30 },
    worst: { time: { filmTime: 1.03, outputFrame: 31 }, finding },
    last: { filmTime: 1.07, outputFrame: 32 },
    samples: 3,
    checked: true,
    fresh: true,
  };

  function complete(
    of: IInspectorDiagnosticEpisode,
  ): IAutoMovieViewerInspectorScene.IIncident[] {
    const incidents: IAutoMovieViewerInspectorScene.IIncident[] = [];
    completeInspectorDiagnosticEpisode(
      { diagnosticIncident: (entry) => incidents.push(entry) },
      of,
    );
    return incidents;
  }

  test("reports a fresh span of several samples as an episode", (): void => {
    assert.deepEqual(complete(episode), [
      {
        kind: "episode",
        basis: "frames",
        episode: {
          scope: "film",
          first: episode.first,
          worst: episode.worst,
          last: episode.last,
          samples: 3,
        },
        firstSample: episode.firstSample,
      },
    ]);
  });

  test("keeps single samples and replayed spans quiet", (): void => {
    assert.deepEqual(complete({ ...episode, samples: 1 }), []);
    assert.deepEqual(complete({ ...episode, fresh: false }), []);
  });

  test("tolerates a report without incidents", (): void => {
    completeInspectorDiagnosticEpisode({}, episode);
  });
});
