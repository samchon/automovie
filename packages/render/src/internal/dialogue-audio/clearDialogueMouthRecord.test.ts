import type { IAutoMovieDialogueMouthTrack } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clearDialogueMouthRecord } from "./clearDialogueMouthRecord";
import { createDialogueMouthRecord } from "./createDialogueMouthRecord";
import type { IDialogueMouthRecord } from "./IDialogueMouthRecord";

describe("clearDialogueMouthRecord", (): void => {
  test("forgets every read while the mouths keep recording", (): void => {
    const track: IAutoMovieDialogueMouthTrack = { fps: 24, lines: [] };
    const record: IDialogueMouthRecord = createDialogueMouthRecord(track);
    record.mouths.jaw("ann", 0);
    record.mouths.jaw("bob", 0);
    clearDialogueMouthRecord(record);
    assert.equal(record.read.size, 0);
    record.mouths.jaw("bob", 0);
    assert.deepEqual([...record.read.keys()], ["bob"]);
  });
});
