import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renderFlatScreenplay } from "./renderFlatScreenplay";

describe("renderFlatScreenplay", (): void => {
  test("writes the logline, theme and each beat in order", (): void => {
    assert.equal(
      renderFlatScreenplay({
        logline: "A ferry waits.",
        theme: "Patience",
        beats: [
          { id: "b1", name: "Dock", summary: "Rope creaks.", durationHint: 2 },
          { id: "b2", name: "Leave", summary: "Horn sounds.", durationHint: 1 },
        ],
      }),
      [
        "LOGLINE: A ferry waits.",
        "THEME: Patience",
        "",
        "BEAT, Dock",
        "Rope creaks.",
        "",
        "BEAT, Leave",
        "Horn sounds.",
        "",
      ].join("\n"),
    );
  });

  test("ends a beatless header with one newline", (): void => {
    assert.equal(
      renderFlatScreenplay({ logline: "L", theme: "T", beats: [] }),
      "LOGLINE: L\nTHEME: T\n",
    );
  });
});
