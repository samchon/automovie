import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_REPORTS } from "./INSPECTOR_REPORTS";
import type { IInspectorReportStore } from "./IInspectorReportStore";
import { createInspectorReport } from "./createInspectorReport";
import { createInspectorReportStore } from "./createInspectorReportStore";

describe("createInspectorReport", (): void => {
  function mount(): {
    store: IInspectorReportStore;
    report: IAutoMovieViewerInspectorScene.IReport;
    silenced: () => number;
  } {
    const store: IInspectorReportStore = createInspectorReportStore();
    let silences: number = 0;
    return {
      store,
      report: createInspectorReport({
        store,
        silenced: (): void => {
          silences++;
        },
        refused: (): void => {},
      }),
      silenced: (): number => silences,
    };
  }

  test("keeps a subject's own report under the name the subject gave it", (): void => {
    const { store, report } = mount();
    const pressure = { id: "boiler.pressure", initial: 0 };
    report.value!({ id: "boiler.pressure", seconds: 1, value: 7.5 });
    assert.equal(store.read(pressure), 7.5);
    // At a second the subject has nothing to say of, the initial value is read.
    report.value!({ id: "boiler.pressure", seconds: 2, value: undefined });
    assert.equal(store.read(pressure), 0);
  });

  test("keeps the picks with their views and what a pixel spans at each hit", (): void => {
    const { store, report } = mount();
    const pick = { point: { u: 0.5, v: 0.5 }, hits: [], skipped: [] };
    report.picks!([pick], 1, ["film"], [[0.01]]);
    assert.deepEqual(store.read(INSPECTOR_REPORTS.picks), [pick]);
    assert.deepEqual(store.read(INSPECTOR_REPORTS.pickedViews), ["film"]);
    assert.deepEqual(store.read(INSPECTOR_REPORTS.pickedPixels), [[0.01]]);
  });

  test("tells every shown frame, also one of the same second", (): void => {
    const { store, report } = mount();
    const seconds: (number | undefined)[] = [];
    store.subscribe(INSPECTOR_REPORTS.frame, (): void => {
      seconds.push(store.read(INSPECTOR_REPORTS.frame)?.mediaTime);
    });
    report.frame!(0.5);
    report.frame!(0.5);
    assert.deepEqual(seconds, [0.5, 0.5]);
  });

  test("keeps no empty trail and says when the sound is off", (): void => {
    const { store, report, silenced } = mount();
    report.motionTrails!([], 1);
    assert.equal(store.read(INSPECTOR_REPORTS.trails), null);
    report.sound!({ status: "preparing", message: null });
    assert.equal(silenced(), 0);
    report.sound!({ status: "off", message: "no device" });
    assert.equal(silenced(), 1);
    assert.equal(store.read(INSPECTOR_REPORTS.sound).message, "no device");
  });
});
