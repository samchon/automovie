import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureRequestEntry,
} from "@automovie/interface";

import { formatCapturePlanRequest } from "./formatCapturePlanRequest";
import { parseCapturePlanRequest } from "./parseCapturePlanRequest";

/** The request read from an address query. */
function parse(query: string): IAutoMovieCapturePlanRequest {
  return parseCapturePlanRequest(new URLSearchParams(query));
}

/** The entries written for the request a query reads as. */
function format(query: string): IAutoMovieCaptureRequestEntry[] {
  return formatCapturePlanRequest(parse(query));
}

describe("formatCapturePlanRequest", (): void => {
  test("writes nothing for a request that holds only defaults", (): void => {
    assert.deepEqual(format(""), []);
    // Spelling a default explicitly still writes nothing for it.
    assert.deepEqual(format("from=0&rate=5&window=0.25s&reader=model&threshold=10&views=film&longest=1568&smallest=200&reduction=area"), []);
  });

  test("writes each differing value in key order, joining lists", (): void => {
    assert.deepEqual(
      format(
        "tolerance=4&compare=b&round=a&reduction=nearest&smallest=10&longest=20&stages=plain" +
          "&margin=0.5&sweep=hero&views=film;front&threshold=1&window=0&events=2,1&rate=2&to=3&from=1&subject=s",
      ),
      [
        ["subject", "s"],
        ["from", "1"],
        ["to", "3"],
        ["rate", "2"],
        ["events", "2,1"],
        ["window", "0"],
        ["threshold", "1"],
        ["views", "film;front"],
        ["sweep", "hero"],
        ["margin", "0.5"],
        ["stages", "plain"],
        ["longest", "20"],
        ["smallest", "10"],
        ["reduction", "nearest"],
        ["round", "a"],
        ["compare", "b"],
        ["tolerance", "4"],
      ],
    );
  });

  test("writes exact seconds, or a cue in place of every sampling key", (): void => {
    assert.deepEqual(format("at=0.5,2&events=1"), [
      ["at", "0.5,2"],
      ["events", "1"],
    ]);
    assert.deepEqual(format("cue=door&entry=0"), [
      ["cue", "door"],
      ["entry", "0"],
    ]);
  });

  test("writes several passes in place of the shade, and one pass as the shade", (): void => {
    assert.deepEqual(format("passes=depth,mask"), [["passes", "depth,mask"]]);
    assert.deepEqual(format("passes=depth"), [["shade", "depth"]]);
    assert.deepEqual(format("shade=mask"), [["shade", "mask"]]);
  });

  test("drops a margin without a sweep and a tolerance without a comparison", (): void => {
    const request: IAutoMovieCapturePlanRequest = parse("sweep=hero&margin=2&compare=b&tolerance=3");
    assert.deepEqual(formatCapturePlanRequest({ ...request, sweep: null, compare: null }), []);
  });

  test("writes entries the reader reads back as the same request", (): void => {
    for (const query of [
      "at=0,1.25&events=3&passes=depth,normal&views=front@ortho;film",
      "cue=door&entry=1&sweep=a/*&margin=0.1&stages=color&round=x&compare=y&tolerance=2",
      "at=1&events=1&window=0.1s&reader=model-high",
      "from=0.5&to=2&rate=10&window=1&threshold=0&smallest=1&longest=1&reduction=nearest&shade=outline",
    ]) {
      const request: IAutoMovieCapturePlanRequest = parse(query);
      assert.deepEqual(parseCapturePlanRequest(new Map(formatCapturePlanRequest(request))), request);
    }
  });
});
