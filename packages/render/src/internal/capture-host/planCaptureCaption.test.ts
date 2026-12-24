import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { planCaptureCaption } from "./planCaptureCaption";

describe("planCaptureCaption", (): void => {
  test("names only the frame and second of a plan that varies nothing", (): void => {
    assert.equal(
      planCaptureCaption(
        { views: ["film"], passes: ["beauty"] },
        1,
        { seconds: 1.25, frame: 30 },
        3,
        null,
        "film",
        { id: "beauty", colors: true },
        { kind: "whole", parts: [] },
        null,
      ),
      "f30 1.250s",
    );
  });

  test("names the label and every varying view, pass and selection", (): void => {
    assert.equal(
      planCaptureCaption(
        { views: ["film", "top"], passes: ["beauty", "depth"] },
        2,
        { seconds: 0.5, frame: null },
        3,
        "contact",
        "top",
        { id: "depth", colors: false },
        { kind: "alone", unit: "arm", parts: ["arm"] },
        null,
      ),
      "0.500s contact top depth alone arm",
    );
    assert.equal(
      planCaptureCaption(
        { views: ["film"], passes: ["beauty"] },
        2,
        { seconds: 0, frame: 0 },
        3,
        null,
        "film",
        { id: "beauty", colors: true },
        { kind: "whole", parts: [] },
        null,
      ),
      "f0 0.000s whole",
    );
  });

  test("adds the stage, and its legend only where the pass draws colours", (): void => {
    const staged: {
      state: { stage: { label: string } };
      legend: string;
    } = { state: { stage: { label: "frame" } }, legend: "red frame" };
    assert.equal(
      planCaptureCaption(
        { views: ["film"], passes: ["clay"] },
        1,
        { seconds: 0, frame: 0 },
        3,
        null,
        "film",
        { id: "clay", colors: true },
        { kind: "whole", parts: [] },
        staged,
      ),
      "f0 0.000s stage frame - red frame",
    );
    assert.equal(
      planCaptureCaption(
        { views: ["film"], passes: ["depth"] },
        1,
        { seconds: 0, frame: 0 },
        3,
        null,
        "film",
        { id: "depth", colors: false },
        { kind: "whole", parts: [] },
        staged,
      ),
      "f0 0.000s stage frame",
    );
    assert.equal(
      planCaptureCaption(
        { views: ["film"], passes: ["beauty"] },
        1,
        { seconds: 0, frame: 0 },
        3,
        null,
        "film",
        { id: "beauty", colors: true },
        { kind: "whole", parts: [] },
        { ...staged, legend: "" },
      ),
      "f0 0.000s stage frame",
    );
  });
});
