import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { screenplayDialogueLines } from "./screenplayDialogueLines";

describe("screenplayDialogueLines", (): void => {
  test("indents the upper-cased speaker sixteen spaces and the text eight", (): void => {
    assert.deepEqual(
      screenplayDialogueLines({ speaker: "Mira Kwon", text: "Not yet.", anchor: null }),
      ["                MIRA KWON", "        Not yet."],
    );
  });

  test("marks an anchored line with its second, text kept verbatim", (): void => {
    assert.deepEqual(
      screenplayDialogueLines({ speaker: "ben", text: " Go  now ", anchor: 0 }),
      ["                BEN", "        [t=0s]  Go  now "],
    );
    assert.deepEqual(
      screenplayDialogueLines({ speaker: "ben", text: "Now.", anchor: 12.25 }),
      ["                BEN", "        [t=12.25s] Now."],
    );
  });
});
