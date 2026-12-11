import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { captureRefusalReason } from "../test/captureRefusalReason";
import { createCaptureMemory } from "../test/render/capture/createCaptureMemory";
import { parseCapturePlanRequest } from "./parseCapturePlanRequest";
import { runVideo } from "./runVideo";

const VIEWS: string = "A video file's capture takes no views, passes, sweep or inspection: its pixels are drawn already";

/**
 * Capture `clip.mp4`, two seconds at 10 fps, with the given request into an
 * empty memory, returning the refusal and the storage calls made before it.
 */
async function refuse(query: string): Promise<[source: "result" | "throw", message: string, log: string[]]> {
  const memory = createCaptureMemory();
  const [source, message] = await runVideo({
    file: "clip.mp4",
    subject: { name: "clip", durationSeconds: 2, fps: 10, width: 32, height: 18 },
    request: parseCapturePlanRequest(new URLSearchParams(query)),
    storage: memory.storage,
    root: "captures",
    run: async (args: readonly string[]): Promise<void> => {
      throw new Error(`No process may run for a refused request: ${args.join(" ")}`);
    },
    revision: "r1",
  }).then(
    (result): ["result", string] => ["result", captureRefusalReason(result)],
    (error: unknown): ["throw", string] => ["throw", error instanceof Error ? error.message : String(error)],
  );
  return [source, message, memory.log];
}

describe("runVideo", (): void => {
  test("refuses played cues, since a file has none, before touching storage", async (): Promise<void> => {
    assert.deepEqual(await refuse("cue=door"), ["throw", "A video file has no played source cues. Capture its frames by number or time.", []]);
  });

  test("refuses views, extra passes, a sweep and an inspection shade, since the pixels are drawn already", async (): Promise<void> => {
    for (const query of ["views=front", "views=film;front", "passes=beauty,depth", "sweep=hero", "shade=depth"]) assert.deepEqual(await refuse(query), ["throw", VIEWS, []], query);
  });

  test("refuses a second between two of the file's frames", async (): Promise<void> => {
    // At 10 fps the frames sit 0.1 s apart; 0.05 s is halfway between the first two.
    assert.deepEqual(await refuse("at=0.05"), ["result", "Second 0.05 falls between the frames of clip.mp4", []]);
  });
});
