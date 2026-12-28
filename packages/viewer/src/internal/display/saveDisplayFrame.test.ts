import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import { saveDisplayFrame } from "./saveDisplayFrame";

describe("saveDisplayFrame", (): void => {
  /** Surfaces made since the test began. */
  let surfaces: { width: number; height: number }[];
  /** Encodings waiting for the test, with the format asked for. */
  let encodings: { type: string | undefined; quality: number | undefined; finish(blob: Blob | null): void }[];

  beforeEach((): void => {
    surfaces = [];
    encodings = [];
    vi.stubGlobal("document", {
      createElement: (): object => {
        const surface = {
          width: 0,
          height: 0,
          getContext: (): object => ({ drawImage: (): void => {} }),
          toBlob: (finish: (blob: Blob | null) => void, type?: string, quality?: number): void => {
            encodings.push({ type, quality, finish });
          },
        };
        surfaces.push(surface);
        return surface;
      },
    });
  });
  afterEach((): void => {
    vi.unstubAllGlobals();
  });

  const canvas: HTMLCanvasElement = { width: 8, height: 6 } as unknown as HTMLCanvasElement;
  function observe(): AutoMovieViewerDisplay.IDisplayMetadata {
    return { revision: "r1", renderer: "double", address: {}, camera: {} };
  }

  /** Let every settled promise run on. */
  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setImmediate(resolve);
    });
  }

  test("drops a copy disposed during observation or paint and never sends after retention disposes it", async (): Promise<void> => {
    const counts: number[][] = [];
    for (const stage of ["observe", "paint", "retain"]) {
      const before = surfaces.length;
      let sends = 0;
      const save = saveDisplayFrame({
        canvas,
        observe: () => {
          if (stage === "observe") save.dispose();
          return observe();
        },
        paint: (target) => {
          target.width = 8;
          target.height = 6;
          if (stage === "paint") save.dispose();
        },
        retain: () => save.dispose(),
        send: async () => { sends++; },
      });
      const accepted = save.commit("s", 1);
      if (stage === "retain") encodings.at(-1)!.finish(new Blob(["frame"]));
      await settle();
      counts.push([Number(accepted), surfaces.length - before, sends, surfaces.at(-1)?.width ?? 0]);
    }
    assert.deepEqual(counts, [[0, 0, 0, 0], [0, 1, 0, 0], [1, 1, 0, 0]]);
  });

  test("hands the encoded picture and its facts to the caller, one at a time and the newest next", async (): Promise<void> => {
    const sent: AutoMovieViewerDisplay.ISavedDisplay[] = [];
    let accept: () => void = (): void => {};
    const save: AutoMovieViewerDisplay.IPublication = saveDisplayFrame({
      canvas,
      observe,
      format: { type: "image/webp", quality: 0.5 },
      send: (display: AutoMovieViewerDisplay.ISavedDisplay): Promise<void> => {
        sent.push(display);
        return new Promise<void>((resolve: () => void): void => {
          accept = resolve;
        });
      },
    });
    const first: Blob = new Blob(["1"]);
    assert.equal(save.commit("s", 1), true);
    assert.deepEqual([encodings[0]?.type, encodings[0]?.quality], ["image/webp", 0.5]);
    encodings[0]?.finish(first);
    await settle();
    assert.equal(sent[0]?.picture, first);
    const { displayedAt, ...facts } = sent[0]!.metadata;
    assert.ok(Date.parse(displayedAt) > 0);
    assert.deepEqual(facts, { ...observe(), width: 8, height: 6, session: "s", generation: 1, sequence: 1 });

    // Two changes during the send: only the later one is encoded.
    assert.equal(save.changed(), true);
    assert.equal(save.changed(), true);
    assert.equal(encodings.length, 1);
    assert.deepEqual(surfaces.map(({ width }: { width: number }): number => width), [0, 0, 8]);
    accept();
    await settle();
    assert.equal(encodings.length, 2);
    encodings[1]?.finish(new Blob(["3"]));
    await settle();
    assert.equal(sent[1]?.metadata.sequence, 2);
  });

  test("tells a failed encoding or send, and none after its disposal", async (): Promise<void> => {
    const failures: unknown[] = [];
    const refusal: Error = new Error("full");
    let signal: AbortSignal | undefined;
    const save: AutoMovieViewerDisplay.IPublication = saveDisplayFrame({
      canvas,
      observe,
      failed: (cause: unknown): void => {
        failures.push(cause);
      },
      send: (_display: AutoMovieViewerDisplay.ISavedDisplay, stopped: AbortSignal): Promise<void> => {
        signal = stopped;
        return Promise.reject(refusal);
      },
    });
    save.commit("s", 1);
    encodings[0]?.finish(null);
    await settle();
    assert.match(String(failures[0]), /could not be encoded/);
    save.changed();
    encodings[1]?.finish(new Blob(["2"]));
    await settle();
    assert.equal(failures[1], refusal);
    save.changed();
    save.dispose();
    assert.equal(signal?.aborted, true);
    encodings[2]?.finish(new Blob(["3"]));
    await settle();
    assert.equal(failures.length, 2);
    assert.equal(save.changed(), false);
  });
});
