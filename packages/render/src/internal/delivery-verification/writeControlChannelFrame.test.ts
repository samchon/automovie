import { AutoMovieGeometryPicture } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieDrawnPass,
  IAutoMovieSemanticMask,
} from "@automovie/interface";

import { describeFrames } from "../capture-guides/describeFrames";
import { admitDrawControlPasses } from "../draw-session/admitDrawControlPasses";
import { requireVideoValue } from "../test/requireVideoValue";
import { createControlChannelWriter } from "./createControlChannelWriter";
import type { IControlChannelWriter } from "./IControlChannelWriter";
import { writeControlChannelFrame } from "./writeControlChannelFrame";

function drawn(
  pass: string,
  semanticMask?: IAutoMovieSemanticMask | null,
): IAutoMovieDrawnPass {
  return {
    pass,
    picture: { width: 1, height: 1, pixels: Uint8ClampedArray.of(10, 20, 30, 40) },
    ...(semanticMask === undefined ? {} : { semanticMask }),
  };
}

function open(
  passes: string[],
): { writer: IControlChannelWriter; files: Map<string, Uint8Array> } {
  const files: Map<string, Uint8Array> = new Map();
  const writer: IControlChannelWriter = createControlChannelWriter({
    passes: requireVideoValue(admitDrawControlPasses(passes)),
    files: describeFrames({ folder: "out/controls", count: 43 }),
    write: async (path: string, data: Uint8Array): Promise<void> => {
      files.set(path, data);
    },
  });
  return { writer, files };
}

/** The PNG colour type, byte 25 of the IHDR chunk: 2 for RGB, 6 for RGBA. */
function colourType(png: Uint8Array | undefined): number | undefined {
  return png?.[25];
}

describe("writeControlChannelFrame", (): void => {
  test("writes each pass as its tagged frame file and keeps the digest of the written bytes", async (): Promise<void> => {
    const { writer, files } = open(["depth", "graphics"]);
    await writeControlChannelFrame(writer, 42, 1.75, [drawn("depth"), drawn("graphics")]);
    assert.deepEqual([...files.keys()], [
      "out/controls/frame_42.depth.png",
      "out/controls/frame_42.graphics.png",
    ]);
    for (const [slot, bytes] of [...files.values()].entries())
      assert.deepEqual(writer.frames[slot], [
        {
          index: 42,
          seconds: 1.75,
          sha256: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes).slice("sha256:".length),
        },
      ]);
  });

  test("keeps straight alpha only on the graphics plate", async (): Promise<void> => {
    const { writer, files } = open(["normal", "graphics"]);
    await writeControlChannelFrame(writer, 0, 0, [drawn("normal"), drawn("graphics")]);
    assert.equal(colourType(files.get("out/controls/frame_00.normal.png")), 2);
    assert.equal(colourType(files.get("out/controls/frame_00.graphics.png")), 6);
  });

  test("keeps the coverage of every pass of a transparent render", async (): Promise<void> => {
    const { writer, files } = open(["normal"]);
    await writeControlChannelFrame({ ...writer, transparent: true }, 0, 0, [drawn("normal")]);
    assert.equal(colourType(files.get("out/controls/frame_00.normal.png")), 6);
  });

  test("adopts the first mask palette and refuses a later frame painted with another", async (): Promise<void> => {
    const mask = (digest: string): IAutoMovieSemanticMask => ({
      version: 3,
      protocol: "automovie.semantic-mask.v3",
      background: "#000000",
      entries: [],
      unaddressed: [],
      digest,
    });
    const { writer } = open(["mask"]);
    await writeControlChannelFrame(writer, 0, 0, [drawn("mask", mask("sha256:a"))]);
    assert.equal(writer.reports[0]?.mask?.digest, "sha256:a");
    await assert.rejects(
      writeControlChannelFrame(writer, 1, 0.5, [drawn("mask")]),
      /^Error: Control frame 1 painted its mask with another palette than frame 0$/,
    );
    assert.equal(writer.frames[0]?.length, 1);
  });

  test("keeps each colour by name once over the frames", async (): Promise<void> => {
    const { writer } = open(["mask"]);
    const lamp = { address: "lamp", color: "#3FA2C0" }, chair = { address: "chair", color: "#C03F55" };
    await writeControlChannelFrame(writer, 0, 0, [{ ...drawn("mask", null), maskColors: [lamp] }]);
    await writeControlChannelFrame(writer, 1, 0.5, [{ ...drawn("mask", null), maskColors: [chair, lamp] }]);
    assert.deepEqual([...writer.reports[0]!.maskColors.values()], [lamp, chair]);
  });

  test("refuses a missing or misplaced picture, after writing the passes before it", async (): Promise<void> => {
    const { writer, files } = open(["depth", "normal"]);
    await assert.rejects(
      writeControlChannelFrame(writer, 3, 0, [drawn("depth"), drawn("outline")]),
      /^Error: Control frame 3 has no normal picture in its place$/,
    );
    assert.deepEqual([...files.keys()], ["out/controls/frame_03.depth.png"]);
    assert.deepEqual(writer.frames.map((frames): number => frames.length), [1, 0]);
    await assert.rejects(
      writeControlChannelFrame(open(["depth"]).writer, 4, 0, []),
      /^Error: Control frame 4 has no depth picture in its place$/,
    );
  });

  test("rejects with the host's write failure and records no frame for it", async (): Promise<void> => {
    const writer: IControlChannelWriter = createControlChannelWriter({
      passes: requireVideoValue(admitDrawControlPasses(["depth"])),
      files: describeFrames({ folder: "x", count: 1 }),
      write: async (): Promise<void> => {
        throw new Error("disk full");
      },
    });
    await assert.rejects(writeControlChannelFrame(writer, 0, 0, [drawn("depth")]), /disk full/);
    assert.deepEqual(writer.frames, [[]]);
  });
});
