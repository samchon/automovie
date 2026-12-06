import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import { createCaptureRequest } from "../../../../../tooling/test-runner/src/support/viewer/createCaptureRequest";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createInspectorAddressWriter } from "./createInspectorAddressWriter";
import { formatInspectorAddress } from "./formatInspectorAddress";
import { readInspectorAddress } from "./readInspectorAddress";

describe("createInspectorAddressWriter", (): void => {
  test("replaces history only when the query changes and keeps the entry state", (): void => {
    const location: Pick<Location, "pathname" | "search" | "hash"> = {
      pathname: "/inspect/",
      search: "",
      hash: "#notes",
    };
    const state: { kept: boolean } = { kept: true };
    const written: [state: unknown, url: string][] = [];
    const write: (text: string) => void = createInspectorAddressWriter({
      location,
      history: {
        state,
        replaceState: (entry, _title, url): void => {
          written.push([entry, String(url)]);
          location.search = new URL(String(url), "https://viewer.test").search;
        },
      },
    });
    const request: IAutoMovieCapturePlanRequest = createCaptureRequest(
      { sampling: { kind: "at", seconds: [1.5] }, views: ["front@ortho"] },
      { parts: ["hero/**"], marks: ["edge"], color: [{ pattern: "hero/arm", color: 0xff8800 }] },
    );
    const query: string = formatInspectorAddress(request);
    write(query);
    write(query);
    write("");
    write("");
    assert.equal(written.length, 2);
    const address: URL = new URL(written[0]![1], "https://viewer.test");
    assert.equal(address.pathname, "/inspect/");
    assert.equal(address.hash, "#notes");
    assert.deepEqual(Object.fromEntries(address.searchParams), {
      at: "1.5",
      views: "front@ortho",
      parts: "hero/**",
      marks: "edge",
      color: "hero/arm=ff8800",
    });
    assert.equal(written[1]![1], "/inspect/#notes");
    for (const [entry] of written) assert.equal(entry, state);
    assert.deepEqual(readInspectorAddress(address.search), request);
  });
});
