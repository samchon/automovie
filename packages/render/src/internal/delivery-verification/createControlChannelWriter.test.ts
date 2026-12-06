import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createControlChannelWriter } from "./createControlChannelWriter";
import type { IControlChannelWriter } from "./IControlChannelWriter";

describe("createControlChannelWriter", (): void => {
  test("opens one separate empty frame list per pass and no mask palette yet", (): void => {
    const write = async (): Promise<void> => {};
    const writer: IControlChannelWriter = createControlChannelWriter({
      passes: ["depth", "mask"],
      frameDir: "controls",
      write,
    });
    assert.deepEqual(writer.passes, ["depth", "mask"]);
    assert.equal(writer.frameDir, "controls");
    assert.equal(writer.write, write);
    assert.deepEqual(writer.frames, [[], []]);
    assert.notEqual(writer.frames[0], writer.frames[1]);
    assert.equal(writer.mask, undefined);
  });
});
