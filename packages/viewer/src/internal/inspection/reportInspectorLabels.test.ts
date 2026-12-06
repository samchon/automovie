import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionLabelPlacement,
  IAutoMovieInspectionLegendEntry,
} from "@automovie/interface";
import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { reportInspectorLabels } from "./reportInspectorLabels";

describe("reportInspectorLabels", (): void => {
  const inspected: IAutoMovieInspectionLegendEntry = { label: "hero", color: 0xff0000, count: 1 };
  const witness: IAutoMovieInspectionLegendEntry = { label: "contact", color: 0x00ff00, count: 2 };

  /** A mount whose inspection places one label, and a report that keeps each event. */
  interface IReported {
    now: {
      inspection: Pick<IAutoMovieRenderInspectionHandle, "legend" | "labels">;
      instance: Pick<IAutoMovieRenderDrawScene, "width" | "height">;
      size: IAutoMovieViewerInspectorSceneHost.ISize | undefined;
      labelled: boolean;
    };
    report: IAutoMovieViewerInspectorScene.IReport;
    legends: IAutoMovieInspectionLegendEntry[][];
    labels: IAutoMovieViewerInspectorScene.ILabels[];
  }

  function reported(labelled: boolean): IReported {
    const legends: IAutoMovieInspectionLegendEntry[][] = [];
    const labels: IAutoMovieViewerInspectorScene.ILabels[] = [];
    return {
      legends,
      labels,
      now: {
        inspection: {
          legend: [inspected],
          labels: (): IAutoMovieInspectionLabelPlacement => ({
            labels: [{ path: "hero", text: "hero", x: 10, y: 10 }],
            dropped: [],
          }),
        },
        instance: { width: 640, height: 360 },
        size: { width: 640, height: 360, pixelRatio: 1 },
        labelled,
      },
      report: {
        ready: (): void => {},
        legend: (entries: IAutoMovieInspectionLegendEntry[]): void => {
          legends.push(entries);
        },
        labels: (placed: IAutoMovieViewerInspectorScene.ILabels): void => {
          labels.push(placed);
        },
        error: (): void => {},
        refused: (_request: IAutoMovieCapturePlanRequest, _message: string): void => {},
      },
    };
  }

  function run(state: IReported, playing: boolean): void {
    reportInspectorLabels({
      now: state.now,
      report: state.report,
      camera: new THREE.PerspectiveCamera(),
      diagnosticLegend: [witness],
      playing,
    });
  }

  test("reports the inspection's legend with the witnesses' and the placed labels while paused", (): void => {
    const state: IReported = reported(false);
    run(state, false);
    assert.deepEqual(state.legends, [[inspected, witness]]);
    assert.deepEqual(
      state.labels.map((placed: IAutoMovieViewerInspectorScene.ILabels): string[] =>
        placed.labels.map(({ path }: { path: string }): string => path),
      ),
      [["hero"]],
    );
    assert.equal(state.now.labelled, true);
  });

  test("clears the labels once when playback starts and reports nothing further while playing", (): void => {
    const state: IReported = reported(true);
    run(state, true);
    run(state, true);
    assert.deepEqual(state.labels, [
      { labels: [], lineHeight: 0, dropped: 0, droppedLabels: [] },
    ]);
    assert.deepEqual(state.legends, []);
    assert.equal(state.now.labelled, false);
  });
});
