import type { IAutoMovieInspectionCamera } from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionRequest,
  AutoMovieRenderPicture,
} from "@automovie/render";
import { AutoMovieCliCapture } from "automovie";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";

/**
 * Reopen a bounded selection of exact native PNGs by record and stream
 * identity.
 *
 * Scenarios:
 *
 * 1. A decoded file capture returns frame three with its decoder ticks, frame four
 *    as a digest mismatch, and truncates at the two-row limit. A wrong stream
 *    or record digest rejects, a duplicate still is ambiguous and an incomplete
 *    record rejects. Looking up frame five and then returning to frame three
 *    keeps frame three's decoder timestamp, original bytes and record
 *    identity.
 * 2. A drawn capture read through injected Render operations matches the requested
 *    projection key, skips a still drawn through another camera and reports an
 *    empty inspection for a plain request. A nearby pose carries no native
 *    address.
 * 3. The same drawn still recorded under a labelling request reports that
 *    inspection, so it cannot pass as a delivery-mode frame.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names exact record and stream matching, file integrity, missing frames and truncation.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the installed CLI helper on a temporary capture with real PNG bytes. It verifies opened bytes, timestamp and explicit unavailable reasons without a renderer or decoder.
 * @evidence contracts/development/testing.md#independent-expectations Input ticks 500 and 800 in units of 1/1000 differ from estimated seconds .3 and .4. The fixture hashes the original PNG, then writes a different byte digest for frame four. A two-row limit omits the final requested ordinal.
 */
export async function test_cli_capture_read_retained_frames(): Promise<void> {
  const root: string = await fs.mkdtemp(
    path.join(tmpdir(), "automovie-retained-"),
  );
  function hash(bytes: Uint8Array): string {
    return createHash("sha256").update(bytes).digest("hex");
  }
  try {
    const png: Uint8Array = await AutoMovieRenderPicture.encodeRasterPng(
      {
        width: 1,
        height: 1,
        pixels: Uint8ClampedArray.from([255, 0, 0, 255]),
      },
      { alpha: false },
    );
    await fs.writeFile(path.join(root, "frame-3.png"), png);
    await fs.writeFile(path.join(root, "frame-4.png"), png);
    const fileSha256: string = "a".repeat(64);
    const record = {
      state: "complete",
      subject: { name: "test" },
      rows: [3, 4].map((frame: number) => ({
        success: true,
        time: { seconds: frame / 10, frame },
        view: "file",
        pass: "beauty",
        file: `frame-${frame}.png`,
        fileSha256: frame === 3 ? hash(png) : "b".repeat(64),
      })),
      video: {
        presentation: {
          success: true,
          fileSha256,
          streamIndex: 2,
          timeBase: [1, 1000],
          frames: [
            { frame: 3, ticks: 500 },
            { frame: 4, ticks: 800 },
          ],
        },
      },
    };
    const recordBytes: Buffer = Buffer.from(JSON.stringify(record));
    await fs.writeFile(path.join(root, "record.json"), recordBytes);
    const request = {
      root,
      record: "record.json",
      recordSha256: hash(recordBytes),
      subject: "test",
      source: { type: "video" as const, fileSha256, streamIndex: 2 },
      view: "file",
      pass: "beauty",
      fromFrame: 3,
      endFrame: 6,
      limit: 2,
    };
    const lookup = await AutoMovieCliCapture.readRetainedFrames(request);
    assert.equal(lookup.requested, 3);
    assert.equal(lookup.truncated, true);
    const frame = lookup.frames[0]!;
    assert(frame.success);
    assert.equal(frame.frame, 3);
    assert.deepEqual(frame.presentation, { ticks: 500, timeBase: [1, 1000] });
    assert.equal(hash(frame.bytes), hash(png));
    assert.deepEqual(lookup.frames[1], {
      success: false,
      frame: 4,
      reason: "The stored PNG does not match its byte digest.",
    });
    const missing = await AutoMovieCliCapture.readRetainedFrames({
      ...request,
      fromFrame: 5,
      endFrame: 6,
    });
    assert.deepEqual(missing.frames, [
      {
        success: false,
        frame: 5,
        reason: "No still matched the view, pass and source.",
      },
    ]);
    const returned = await AutoMovieCliCapture.readRetainedFrames({
      ...request,
      fromFrame: 3,
      endFrame: 4,
    });
    assert.deepEqual(returned.frames, [frame]);
    assert.deepEqual(
      await fs.readFile(path.join(root, "record.json")),
      recordBytes,
    );
    await assert.rejects(
      AutoMovieCliCapture.readRetainedFrames({
        ...request,
        source: { ...request.source, streamIndex: 1 },
      }),
      /expected file and stream/u,
    );
    await assert.rejects(
      AutoMovieCliCapture.readRetainedFrames({
        ...request,
        recordSha256: "0".repeat(64),
      }),
      /expected SHA-256/u,
    );
    const canonical: Buffer = Buffer.from(
      JSON.stringify({
        ...record,
        state: undefined,
        type: "complete",
      }),
    );
    await fs.writeFile(path.join(root, "record.json"), canonical);
    assert.deepEqual(
      await AutoMovieCliCapture.readRetainedFrames({
        ...request,
        recordSha256: hash(canonical),
      }),
      lookup,
    );

    const duplicate: Buffer = Buffer.from(
      JSON.stringify({
        ...record,
        rows: [...record.rows, { ...record.rows[0]!, file: "../frame-3.png" }],
      }),
    );
    await fs.writeFile(path.join(root, "record.json"), duplicate);
    assert.deepEqual(
      (
        await AutoMovieCliCapture.readRetainedFrames({
          ...request,
          recordSha256: hash(duplicate),
        })
      ).frames[0],
      {
        success: false,
        frame: 3,
        reason: "More than one still matched the requested frame.",
      },
    );

    const mixed: Buffer = Buffer.from(
      JSON.stringify({
        ...record,
        type: "running",
      }),
    );
    await fs.writeFile(path.join(root, "record.json"), mixed);
    await assert.rejects(
      AutoMovieCliCapture.readRetainedFrames({
        ...request,
        recordSha256: hash(mixed),
      }),
      /complete subject/u,
    );

    // 2. A drawn record read through the injected Render seam.
    const render = {
      AutoMovieRenderCapture,
      AutoMovieRenderInspectionCamera,
      AutoMovieRenderInspectionRequest,
    };
    function identity(
      scale: number,
    ): IAutoMovieInspectionCamera.IProjectionIdentity {
      return {
        width: 1,
        height: 1,
        worldToView: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -5, 1],
        viewToClip: [
          scale,
          0,
          0,
          0,
          0,
          scale,
          0,
          0,
          0,
          0,
          -1,
          -1,
          0,
          0,
          -0.2,
          0,
        ],
        layers: 1,
      };
    }
    function drawn(query: string): Buffer {
      const stills = [
        { scale: 1, frame: null, seconds: 0.3000002, file: "pose-3000002.png" },
        { scale: 1, frame: 3, seconds: 0.3, file: "frame-3.png" },
        { scale: 2, frame: 3, seconds: 0.3, file: "frame-3.png" },
      ];
      return Buffer.from(
        JSON.stringify({
          state: "complete",
          subject: { name: "test" },
          request: AutoMovieRenderCapture.formatPlanRequest(
            AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams(query)),
          ),
          rows: stills.map(({ scale, frame, seconds, file }) => ({
            success: true,
            time: { seconds, frame },
            view: "film",
            pass: "beauty",
            file,
            fileSha256: hash(png),
            camera: JSON.stringify({
              view: "film",
              projection: "perspective",
              position: { x: 0, y: 0, z: 5 },
              target: { x: 0, y: 0, z: 0 },
              up: { x: 0, y: 1, z: 0 },
              fovDeg: 90,
              metresPerPixel: null,
              near: 0.1,
              far: 100,
              projectionIdentity: identity(scale),
            } satisfies IAutoMovieInspectionCamera),
          })),
        }),
      );
    }
    async function lookupDrawn(query: string) {
      const bytes: Buffer = drawn(query);
      await fs.writeFile(path.join(root, "record.json"), bytes);
      return AutoMovieCliCapture.readRetainedFrames({
        root,
        record: "record.json",
        recordSha256: hash(bytes),
        subject: "test",
        source: {
          type: "drawn",
          projectionKey: AutoMovieRenderInspectionCamera.projectionKey(
            identity(1),
          )!,
        },
        view: "film",
        pass: "beauty",
        fromFrame: 3,
        endFrame: 4,
        render,
      });
    }
    const plain = (await lookupDrawn("subject=test")).frames[0]!;
    assert(plain.success);
    assert.equal(plain.frame, 3);
    assert.equal(plain.inspection, "");
    assert.equal(hash(plain.bytes), hash(png));

    // 3. A labelled drawing names the inspection that changed its pixels.
    const labelled = (await lookupDrawn("subject=test&label=hero")).frames[0]!;
    assert(labelled.success);
    assert.equal(labelled.inspection, "label=hero");
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
