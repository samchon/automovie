import { AutoMovieEnginePicture } from "@automovie/engine";
import type { IAutoMovieRasterImage } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { encodeRasterPng } from "../raster-processing/encodeRasterPng";
import { digestCaptureJournalText } from "./digestCaptureJournalText";
import type { ICaptureJournalReuse } from "./ICaptureJournalReuse";
import { proveCaptureJournalEntry } from "./proveCaptureJournalEntry";

describe("proveCaptureJournalEntry", (): void => {
  const PICTURE: IAutoMovieRasterImage = {
    width: 2,
    height: 1,
    pixels: new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255]),
  };

  const CELL: { name: string; index: number } = { name: "cell_0001", index: 1 };

  /** A folder over in-memory files that rejects any other name. */
  function folder(files: Map<string, Uint8Array>): {
    read(name: string): Promise<Uint8Array>;
  } {
    return {
      read: async (name: string): Promise<Uint8Array> => {
        const bytes: Uint8Array | undefined = files.get(name);
        if (bytes === undefined) throw new Error(`${name} is missing`);
        return bytes;
      },
    };
  }

  /** The cell's still and its sealed entry, with `edit` applied to the entry. */
  async function journal(
    edit: (entry: Record<string, unknown>) => void = (): void => {},
    seal?: string,
  ): Promise<Map<string, Uint8Array>> {
    const still: Uint8Array = await encodeRasterPng(PICTURE);
    const entry: Record<string, unknown> = {
      identity: "capture-a",
      content: {
        row: {
          index: 1,
          name: "cell_0001",
          file: "cell_0001.png",
          fileSha256: AutoMovieEnginePicture.digestAutoMovieBytes(still).slice(
            "sha256:".length,
          ),
          seconds: 0,
        },
      },
      numbers: [[["row", "seconds"], "-0"]],
    };
    edit(entry);
    const text: string = JSON.stringify({
      seal: seal ?? digestCaptureJournalText(JSON.stringify(entry)),
      entry,
    });
    return new Map([
      ["cell_0001.png", still],
      ["cell_0001.resume.json", new TextEncoder().encode(text)],
    ]);
  }

  test("reuses a sealed still of this capture, restoring its spelled numbers", async (): Promise<void> => {
    const files: Map<string, Uint8Array> = await journal();
    const reuse: ICaptureJournalReuse | null = await proveCaptureJournalEntry(
      folder(files),
      CELL,
      "capture-a",
    );
    assert.equal(reuse?.bytes, files.get("cell_0001.png"));
    assert.deepEqual(reuse?.picture, PICTURE);
    assert.equal(reuse?.row.file, "cell_0001.png");
    assert.equal(Object.is(Reflect.get(reuse?.row ?? {}, "seconds"), -0), true);
    assert.equal(reuse?.diagnostics, undefined);
  });

  test("redraws a still whose entry cannot be read, decoded or sealed", async (): Promise<void> => {
    assert.equal(
      await proveCaptureJournalEntry(folder(new Map()), CELL, "capture-a"),
      null,
    );
    const garbled: Map<string, Uint8Array> = await journal();
    garbled.set("cell_0001.resume.json", new TextEncoder().encode("{"));
    assert.equal(await proveCaptureJournalEntry(folder(garbled), CELL, "capture-a"), null);
    assert.equal(
      await proveCaptureJournalEntry(
        folder(await journal(undefined, "sha256:forged")),
        CELL,
        "capture-a",
      ),
      null,
    );
  });

  test("redraws a still of another capture, cell or file", async (): Promise<void> => {
    const files: Map<string, Uint8Array> = await journal();
    assert.equal(await proveCaptureJournalEntry(folder(files), CELL, "capture-b"), null);
    assert.equal(
      await proveCaptureJournalEntry(folder(files), { name: "cell_0001", index: 2 }, "capture-a"),
      null,
    );
    assert.equal(
      await proveCaptureJournalEntry(
        folder(
          await journal((entry: Record<string, unknown>): void => {
            entry.content = {
              row: {
                index: 1,
                name: "cell_0001",
                file: "other.png",
                fileSha256: "0".repeat(64),
              },
            };
          }),
        ),
        CELL,
        "capture-a",
      ),
      null,
    );
  });

  test("redraws a still whose bytes no longer hash to the record", async (): Promise<void> => {
    const files: Map<string, Uint8Array> = await journal();
    files.set("cell_0001.png", await encodeRasterPng({ ...PICTURE, width: 1, pixels: PICTURE.pixels.slice(0, 4) }));
    assert.equal(await proveCaptureJournalEntry(folder(files), CELL, "capture-a"), null);
    files.delete("cell_0001.png");
    assert.equal(await proveCaptureJournalEntry(folder(files), CELL, "capture-a"), null);
  });
});
