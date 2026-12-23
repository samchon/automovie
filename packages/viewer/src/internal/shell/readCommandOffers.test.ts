import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { readCommandOffers } from "./readCommandOffers";

describe("readCommandOffers", (): void => {
  test("writes a plain command for every shell and takes a host's offers as they are", (): void => {
    const [first]: readonly AutoMovieViewerInspector.ICaptureCommandOffer[] = readCommandOffers(["pnpm", "run", "capture"]);
    assert.deepEqual(first?.format(["--at=1"]), { text: "pnpm run capture --at=1", note: null });
    const own: AutoMovieViewerInspector.ICaptureCommandOffer[] = [
      { id: "nu", label: "Nushell", format: (): AutoMovieViewerInspector.ICommandText => ({ text: "^automovie", note: null }) },
    ];
    assert.equal(readCommandOffers(own), own);
    assert.deepEqual(readCommandOffers(undefined), []);
    assert.deepEqual(readCommandOffers([]), []);
  });
});
