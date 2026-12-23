import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";

import { createInspectorSoundReader } from "./createInspectorSoundReader";

describe("createInspectorSoundReader", (): void => {
  afterEach((): void => {
    vi.unstubAllGlobals();
  });

  test("reads a path below the base, with its reserved characters escaped", async (): Promise<void> => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", (address: URL): Promise<Response> => {
      asked.push(address.href);
      return Promise.resolve(new Response(new Uint8Array([1, 2])));
    });
    const read = createInspectorSoundReader("http://host/film/");
    assert.deepEqual([...(await read("sound/line #1.wav"))], [1, 2]);
    assert.deepEqual(asked, ["http://host/film/sound/line%20%231.wav"]);
  });

  test("refuses a missing file and a page answered in its place", async (): Promise<void> => {
    const answers: Response[] = [
      new Response(null, { status: 404 }),
      new Response("<html>", { headers: { "content-type": "text/html" } }),
    ];
    vi.stubGlobal("fetch", (): Promise<Response> => Promise.resolve(answers.shift()!));
    const read = createInspectorSoundReader("http://host/");
    await assert.rejects(read("a.wav"), /no sound file "a\.wav"/u);
    await assert.rejects(read("a.wav"), /no sound file "a\.wav"/u);
  });
});
