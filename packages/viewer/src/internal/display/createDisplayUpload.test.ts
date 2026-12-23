import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import { createDisplayUpload } from "./createDisplayUpload";

describe("createDisplayUpload", (): void => {
  afterEach((): void => {
    vi.unstubAllGlobals();
  });

  /** A reader that answers at once with the picture's type. */
  class ReaderDouble {
    public result: string | null = null;
    public onload: (() => void) | null = null;
    public onloadend: (() => void) | null = null;
    public readAsDataURL(picture: Blob): void {
      this.result = `data:${picture.type};base64,AA==`;
      this.onload?.();
      this.onloadend?.();
    }
  }

  const display: AutoMovieViewerDisplay.ISavedDisplay = {
    picture: new Blob(["x"], { type: "image/png" }),
    metadata: {
      revision: "r1",
      renderer: "double",
      address: {},
      camera: {},
      width: 8,
      height: 6,
      displayedAt: "2026-12-23T00:00:00.000Z",
      session: "s",
      generation: 1,
      sequence: 4,
    },
  };

  test("posts the metadata with the picture to the given address and rejects a refusal", async (): Promise<void> => {
    const calls: { address: unknown; body: unknown }[] = [];
    let ok: boolean = true;
    vi.stubGlobal("FileReader", ReaderDouble);
    vi.stubGlobal("fetch", (address: unknown, init: RequestInit): Promise<Response> => {
      calls.push({ address, body: JSON.parse(String(init.body)) });
      return Promise.resolve(new Response("no room", { status: ok ? 200 : 507 }));
    });
    const send: AutoMovieViewerDisplay.ISaveRequest["send"] = createDisplayUpload("/frames?reel=2");
    await send(display, new AbortController().signal);
    assert.deepEqual(calls, [
      { address: "/frames?reel=2", body: { ...display.metadata, png: "data:image/png;base64,AA==" } },
    ]);
    ok = false;
    await assert.rejects(async (): Promise<void> => send(display, new AbortController().signal), /no room/);
  });
});
