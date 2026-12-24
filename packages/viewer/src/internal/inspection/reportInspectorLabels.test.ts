import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorCell } from "./IInspectorCell";
import { reportInspectorLabels } from "./reportInspectorLabels";

describe("reportInspectorLabels", (): void => {
  const hero: IAutoMovieInspectionLegendEntry = { label: "hero", color: 0xff0000, count: 1 };
  const contact: IAutoMovieInspectionLegendEntry = { label: "contact", color: 0x00ff00, count: 2 };

  type ICell = Pick<IInspectorCell, "left" | "top" | "written">;

  /** A picture with one label 10 pixels inside its corner, and one dropped. */
  function cell(
    left: number,
    top: number,
    legend: readonly IAutoMovieInspectionLegendEntry[],
  ): ICell {
    return {
      left,
      top,
      written: {
        legend,
        labels: {
          labels: [
            {
              ...{ path: "hero", text: "hero", left: 10, top: 10, width: 30, height: 9 },
              glyphs: { left: 11, top: 12, width: 28, height: 7 },
            },
          ],
          dropped: 1,
          droppedLabels: [
            { path: "prop", text: "prop", x: 12, y: 11, reason: "overlap" },
          ],
        },
      },
    };
  }

  /** What is reported for these pictures, drawn once for each `playing`. */
  function reported(cells: readonly ICell[], labelled: boolean, playing: readonly boolean[]) {
    const legends: IAutoMovieInspectionLegendEntry[][] = [];
    const labels: IAutoMovieViewerInspectorScene.ILabels[] = [];
    const now = { cells, labelled };
    for (const moving of playing)
      reportInspectorLabels({
        now,
        report: {
          legend: (entries): void => {
            legends.push(entries);
          },
          labels: (placed): void => {
            labels.push(placed);
          },
        },
        playing: moving,
      });
    return { now, legends, labels };
  }

  test("joins the pictures' legends and puts each label at its place on the canvas", (): void => {
    const { now, legends, labels } = reported(
      [cell(0, 0, [hero, contact]), cell(100, 50, [hero]), { left: 0, top: 50, written: null }],
      false,
      [false],
    );
    assert.deepEqual(legends, [[hero, contact]]);
    assert.deepEqual(
      labels[0]!.labels.map(({ left, top, glyphs }) => [left, top, glyphs.left, glyphs.top]),
      [
        [10, 10, 11, 12],
        [110, 60, 111, 62],
      ],
    );
    assert.equal(labels[0]!.dropped, 2);
    assert.equal(labels[0]!.droppedLabels.length, 2);
    assert.equal(now.labelled, true);
  });

  test("clears the labels once when playback starts and reports nothing further while playing", (): void => {
    const { now, legends, labels } = reported([cell(0, 0, [hero])], true, [true, true]);
    assert.deepEqual(labels, [{ labels: [], dropped: 0, droppedLabels: [] }]);
    assert.deepEqual(legends, []);
    assert.equal(now.labelled, false);
  });
});
