import { AutoMovieGeometryPicture } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieControlRecord, IAutoMovieInspectionPass } from "@automovie/interface";

import { describeFrames } from "../capture-guides/describeFrames";
import { admitDrawControlPasses } from "../draw-session/admitDrawControlPasses";
import { OUTLINE_PASS } from "../render-passes/OUTLINE_PASS";
import { describeRenderPasses } from "../render-passes/describeRenderPasses";
import { requireVideoValue } from "../test/requireVideoValue";
import { createControlChannelWriter } from "./createControlChannelWriter";
import { finishControlChannels } from "./finishControlChannels";
import type { IControlChannelWriter } from "./IControlChannelWriter";

function hexOf(text: string): string {
  return AutoMovieGeometryPicture.digestAutoMovieBytes(new TextEncoder().encode(text)).slice("sha256:".length);
}

describe("finishControlChannels", (): void => {
  test("lists the channels in pass order with convention, pattern, count and the digest of their frame lines", (): void => {
    const writer: IControlChannelWriter = createControlChannelWriter({
      passes: requireVideoValue(admitDrawControlPasses(["normal", "depth"])),
      files: describeFrames({ folder: "c", count: 2 }),
      write: async (): Promise<void> => {},
    });
    const frames: IAutoMovieControlRecord.IFrame[] = [
      { index: 0, seconds: 0, sha256: "aa" },
      { index: 1, seconds: 0.5, sha256: "bb" },
    ];
    writer.frames[0]?.push(...frames);
    const [normal, depth] = finishControlChannels(writer);
    assert.deepEqual(normal, {
      pass: "normal",
      convention: { pass: "normal", kind: "camera" },
      inputPattern: "frame_%01d.normal.png",
      frameCount: 2,
      sequenceSha256: hexOf("aa\nbb\n"),
      frames,
    });
    assert.equal(normal?.frames, writer.frames[0]);
    assert.equal(depth?.frameCount, 0);
    assert.equal(depth?.sequenceSha256, hexOf(""));
    assert.deepEqual(depth?.convention, { pass: "depth", kind: "relative-inverse", near: "bright" });
    const metric: IControlChannelWriter = createControlChannelWriter({
      passes: writer.passes,
      files: writer.files,
      write: async (): Promise<void> => {},
      settings: { depth: "linear:0,20" },
    });
    assert.deepEqual(finishControlChannels(metric)[1]?.convention, {
      pass: "depth",
      kind: "linear",
      ranges: [{ frame: 0, nearMetres: 0, farMetres: 20 }],
    });
  });

  test("reads the mask convention from the adopted palette, or colours by name without one", (): void => {
    const open = (): IControlChannelWriter =>
      createControlChannelWriter({ passes: requireVideoValue(admitDrawControlPasses(["mask"])), files: describeFrames({ folder: "c", count: 2 }), write: async (): Promise<void> => {} });
    const unwritten: IControlChannelWriter = open();
    assert.deepEqual(finishControlChannels(unwritten)[0]?.convention, { pass: "mask", kind: "by-name", colors: [] });
    const ramp: IControlChannelWriter = open();
    ramp.reports[0]!.mask = null;
    const lamp = { address: "lamp", color: "#3FA2C0" }, chair = { address: "chair", color: "#C03F55" };
    ramp.reports[0]!.maskColors = new Map([["l", lamp], ["c", chair]]);
    assert.deepEqual(finishControlChannels(ramp)[0]?.convention, { pass: "mask", kind: "by-name", colors: [chair, lamp] });
    const semantic: IControlChannelWriter = open();
    semantic.reports[0]!.mask = {
      version: 3,
      protocol: "automovie.semantic-mask.v3",
      background: "#000000",
      entries: [],
      unaddressed: [],
      digest: "sha256:cc",
    };
    assert.deepEqual(finishControlChannels(semantic)[0]?.convention, {
      pass: "mask",
      kind: "semantic",
      digest: "sha256:cc",
      entries: [],
    });
  });

  test("records a subject's pass in its own words and every pass at the settings it was drawn with", (): void => {
    const speed: IAutoMovieInspectionPass = {
      id: "speed", label: "Speed", description: "Speed of each part, white at the limit.", colors: false,
      parameters: [{ type: "number", id: "limit", label: "White at", unit: "m/s", minimum: 0, default: 10 }],
    };
    const writer: IControlChannelWriter = createControlChannelWriter({
      passes: requireVideoValue(admitDrawControlPasses(["speed", "outline"], [...describeRenderPasses(), speed])),
      files: describeFrames({ count: 1 }),
      write: async (): Promise<void> => {},
      settings: { speed: "25", outline: "3:1,0" },
    });
    const [own, outline] = finishControlChannels(writer);
    assert.deepEqual(own?.convention, { pass: "speed", kind: "declared", description: speed.description, parameters: speed.parameters, values: { limit: 25 } });
    assert.equal(own?.inputPattern, "frame_%01d.speed.png");
    assert.deepEqual(outline?.convention, { pass: "outline", kind: "declared", description: OUTLINE_PASS.description, parameters: OUTLINE_PASS.parameters, values: { width: 3, bodies: true, steps: false, folds: true, angle: 30 } });
  });
});
