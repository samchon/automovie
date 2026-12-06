import { AutoMovieEnginePicture } from "@automovie/engine";
import type { IAutoMovieControlRecord } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createControlChannelWriter } from "./createControlChannelWriter";
import { finishControlChannels } from "./finishControlChannels";
import type { IControlChannelWriter } from "./IControlChannelWriter";

function hexOf(text: string): string {
  return AutoMovieEnginePicture.digestAutoMovieBytes(new TextEncoder().encode(text)).slice("sha256:".length);
}

describe("finishControlChannels", (): void => {
  test("lists the channels in pass order with convention, pattern, count and the digest of their frame lines", (): void => {
    const writer: IControlChannelWriter = createControlChannelWriter({
      passes: ["normal", "depth"],
      frameDir: "c",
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
      inputPattern: "frame_%05d.normal.png",
      frameCount: 2,
      sequenceSha256: hexOf("aa\nbb\n"),
      frames,
    });
    assert.equal(normal?.frames, writer.frames[0]);
    assert.equal(depth?.frameCount, 0);
    assert.equal(depth?.sequenceSha256, hexOf(""));
    assert.equal(depth?.convention.kind, "linear");
  });

  test("reads the mask convention from the adopted palette, or the positional ramp without one", (): void => {
    const open = (): IControlChannelWriter =>
      createControlChannelWriter({ passes: ["mask"], frameDir: "c", write: async (): Promise<void> => {} });
    const unwritten: IControlChannelWriter = open();
    assert.deepEqual(finishControlChannels(unwritten)[0]?.convention, { pass: "mask", kind: "positional" });
    const ramp: IControlChannelWriter = open();
    ramp.mask = null;
    assert.deepEqual(finishControlChannels(ramp)[0]?.convention, { pass: "mask", kind: "positional" });
    const semantic: IControlChannelWriter = open();
    semantic.mask = {
      version: 2,
      protocol: "automovie.semantic-mask.v2",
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
});
