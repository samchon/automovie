import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IInspectorReportStore } from "./IInspectorReportStore";
import { createInspectorReportStore } from "./createInspectorReportStore";

describe("createInspectorReportStore", (): void => {
  const pressure: IAutoMovieViewerInspectorReports.IKind<number | null> = {
    id: "boiler.pressure",
    initial: null,
  };
  const steps: IAutoMovieViewerInspectorReports.IKind<readonly string[]> = {
    id: "horse.footfalls",
    initial: [],
  };

  test("reads the initial value, then the newest, and the initial again once cleared", (): void => {
    const store: IInspectorReportStore = createInspectorReportStore();
    assert.equal(store.read(pressure), null);
    store.publish(pressure, 7);
    store.publish(pressure, 8);
    assert.equal(store.read(pressure), 8);
    assert.equal(store.read(steps), steps.initial);
    store.clear();
    assert.equal(store.read(pressure), null);
  });

  test("tells the listeners of the kind alone, once for each other value", (): void => {
    const store: IInspectorReportStore = createInspectorReportStore();
    const heard: string[] = [];
    const stop: () => void = store.subscribe(pressure, (): void => {
      heard.push(`pressure ${store.read(pressure)}`);
    });
    store.subscribe(steps, (): void => {
      heard.push("steps");
    });
    store.publish(pressure, 7);
    store.publish(pressure, 7);
    store.publish(steps, ["left fore"]);
    store.forget(pressure);
    // Nothing is left to forget, so nobody hears of it.
    store.forget(pressure);
    stop();
    store.publish(pressure, 9);
    assert.deepEqual(heard, ["pressure 7", "steps", "pressure null"]);
  });
});
