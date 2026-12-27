import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawnSource } from "../../film/IAutoMovieRenderDrawnSource";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { createTestProduction } from "../test/engine/createTestProduction";
import { bindDrawnSources } from "./bindDrawnSources";

describe("bindDrawnSources", (): void => {
  for (const count of [8, 16])
    test(`shares one play index across ${count} sources on a returning shot`, async () => {
      const production = createTestProduction([
        { shot: "harbour", duration: 1 },
        { shot: "harbour", duration: 1 },
      ]);
      const layout = production.layout;
      let reads = 0;
      Object.defineProperty(production, "layout", { get() {
        ++reads;
        return layout;
      } });
      const entries: (string | undefined)[] = [];
      const subject = bindDrawnSources({
        production, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(),
        durationSeconds: 2, fps: 24, width: 64, height: 36,
        seek: async () => {},
        seekShot: async () => {},
        dispose: () => {},
      }, Array.from({ length: count }, (_, index): IAutoMovieRenderDrawnSource => ({
        id: String(index),
        mount: ({ playAt }) => ({
          update: ({ seconds, shot }) => {
            entries.push(playAt?.(seconds, shot)?.entryId);
          },
          dispose: () => {},
        }),
      })));
      assert.equal(reads, 0);
      await subject.seekShot!("harbour", 0.25, 1.25, "play-1");
      await subject.seek(0.25);
      assert.deepEqual(entries, [
        ...Array<string>(count).fill("play-1"),
        ...Array<string>(count).fill("play-0"),
      ]);
      assert.equal(reads, 1);
      subject.dispose();
    });

  test("updates the sources in their order, releases them in reverse and names those it leaves out", async (): Promise<void> => {
    const log: string[] = [];
    const placed: (string | undefined)[] = [];
    const source = (id: string): IAutoMovieRenderDrawnSource => ({
      id,
      mount: () => ({
        update: ({ seconds, shot }): void => {
          placed.push(shot?.entryId);
          log.push(`${id} ${seconds} ${shot?.shot ?? "-"}`);
        },
        dispose: (): void => void log.push(`${id} gone`),
      }),
    });
    const subject: IAutoMovieRenderDrawScene = bindDrawnSources({
      scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(),
      durationSeconds: 4, fps: 24, width: 64, height: 36,
      seek: async (): Promise<void> => {},
      seekShot: async (_shot, _time, _seconds, entryId): Promise<void> => {
        placed.push(entryId);
      },
      dispose: (): void => void log.push("film gone"),
    }, [
      source("sail"),
      { id: "crane", mount: (): never => { throw new Error("no drum"); } },
      source("basin"),
      source("sail"),
    ], (seconds) => Math.min(seconds, 4));
    assert.deepEqual(readDrawFaults(subject.scene).map(({ code, about }) => [code, about]),
      [["source-undrawn", "crane"], ["source-doubled", "sail"]]);
    await subject.seek(9);
    await subject.seekShot!("harbour", 1, 2, "return");
    assert.deepEqual(placed, [undefined, undefined, "return", "return", "return"]);
    subject.dispose();
    assert.deepEqual(log, [
      "sail 4 -", "basin 4 -", "sail 2 harbour", "basin 2 harbour",
      "basin gone", "sail gone", "film gone",
    ]);
  });
});
