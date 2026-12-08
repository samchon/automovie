import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import { AutoMovieRenderDelivery } from "@automovie/render";
import { AutoMovieCliDelivery } from "automovie";
import assert from "node:assert/strict";

import { deliveryDecodeRecordingFilter } from "../../internal/cli/deliveryDecodeRecordingFilter";
import { deliveryDecodeRecordings } from "../../internal/cli/deliveryDecodeRecordings";

/**
 * The CLI decodes a delivered file and the drawn frames its encoder read, and
 * Render's audit classifies what the two show. Only real FFmpeg logs of real
 * encodes, read by the CLI and judged by Render, show that an encoded defect
 * blocks while the film's own fade or hold does not.
 */
export async function test_integration_delivery_audit_recorded_deliveries(): Promise<void> {
  // Twelve frames at 10 fps; MP4 frames are 1024 ticks of 1/10240.
  const expected = { frameCount: 12, frameRate: [10, 1] as const };
  const thresholds: IAutoMovieDeliveryContentAudit.IProps["thresholds"] = {
    black: {
      minimumDuration: { ticks: 1, timeBase: [1, 5] },
      minimumPictureRatio: 0.98,
      maximumPixelThreshold: 0.1,
    },
    frozen: {
      minimumDuration: { ticks: 3, timeBase: [1, 10] },
      maximumMeanDifference: 0.001,
    },
    silence: {
      minimumDuration: { ticks: 1, timeBase: [1, 5] },
      maximumAmplitude: 0.001,
    },
  };
  const recordings: Record<string, string> = {
    "ok.mp4": deliveryDecodeRecordings.deliveredOk,
    "black.mp4": deliveryDecodeRecordings.deliveredBlack,
    "frozen.mp4": deliveryDecodeRecordings.deliveredFrozen,
    "fade.mp4": deliveryDecodeRecordings.deliveredFade,
    "hold.mp4": deliveryDecodeRecordings.deliveredHold,
    "long.mp4": deliveryDecodeRecordings.deliveredLong,
    "src-plain/frame_%05d.png": deliveryDecodeRecordings.sourcePlain,
    "src-fade/frame_%05d.png": deliveryDecodeRecordings.sourceFade,
    "src-hold/frame_%05d.png": deliveryDecodeRecordings.sourceHold,
  };
  async function replay(
    _binary: string,
    args: readonly string[],
  ): Promise<string> {
    assert.equal(args[args.indexOf("-vf") + 1], deliveryDecodeRecordingFilter);
    const log: string | undefined = recordings[args[args.indexOf("-i") + 1] ?? ""];
    if (log === undefined)
      throw new Error(`No recording for ${args.join(" ")}`);
    return log;
  }
  const encoder = (source: string): string[] => [
    "-v",
    "warning",
    "-y",
    "-framerate",
    "10",
    "-i",
    `src-${source}/frame_%05d.png`,
    "-c:v",
    "libx264",
    "-frames:v",
    "12",
    "-map",
    "0:v:0",
    "-an",
    "-t",
    "1.2",
    "film.mp4",
  ];
  async function deliver(
    file: string,
    source: string,
    policy: Partial<IAutoMovieDeliveryContentAudit.IProps["expected"]> = {},
    reference: typeof replay = replay,
  ): Promise<IAutoMovieDeliveryContentAudit.IResult> {
    return AutoMovieRenderDelivery.auditContent({
      source: { file, sha256: "ab".repeat(32) },
      expected: {
        ...expected,
        audioRequired: false,
        contentRequired: false,
        ...policy,
      },
      thresholds,
      streams: await AutoMovieCliDelivery.decode(
        "ffmpeg",
        file,
        expected,
        thresholds,
        replay,
      ),
      reference: await AutoMovieCliDelivery.referenceDecode(
        "ffmpeg",
        encoder(source),
        expected,
        thresholds,
        reference,
      ),
    });
  }
  const mp4 = (frame: number): IAutoMovieDeliveryContentAudit.ITimestamp => ({
    ticks: frame * 1024,
    timeBase: [1, 10_240],
  });
  function content(result: IAutoMovieDeliveryContentAudit.IResult) {
    return result.findings.flatMap((finding) =>
      finding.kind === "content"
        ? [
            [
              finding.detector,
              finding.outcome,
              finding.blocking,
              finding.start,
              finding.end,
            ],
          ]
        : [],
    );
  }

  // Delivers a clean encode and blocks black or a freeze the encode added.
  {
    const ok = await deliver("ok.mp4", "plain");
    assert.deepEqual([ok.findings, ok.passed], [[], true]);
    const black = await deliver("black.mp4", "plain");
    assert.deepEqual(content(black), [
      ["black", "unexpected", true, mp4(4), mp4(8)],
      ["frozen", "unexpected", true, mp4(4), mp4(8)],
    ]);
    assert.equal(black.passed, false);
    assert.deepEqual(content(await deliver("frozen.mp4", "plain")), [
      ["frozen", "unexpected", true, mp4(5), mp4(11)],
    ]);
  }

  // Attributes a drawn fade and hold to the film and asks approval only under declared intent.
  {
    const fade = await deliver("fade.mp4", "fade");
    assert.deepEqual(content(fade), [
      ["black", "drawn", false, mp4(8), mp4(12)],
      ["frozen", "drawn", false, mp4(8), mp4(12)],
    ]);
    assert.equal(fade.passed, true);
    assert.equal(
      (await deliver("fade.mp4", "fade", { contentRequired: true })).passed,
      false,
    );
    const allowed = await deliver("fade.mp4", "fade", {
      contentRequired: true,
      allowances: (["black", "frozen"] as const).map((detector) => ({
        detector,
        start: { ticks: 8, timeBase: [1, 10] as [number, number] },
        end: { ticks: 12, timeBase: [1, 10] as [number, number] },
      })),
    });
    assert.deepEqual(
      [content(allowed).map(([, outcome]) => outcome), allowed.passed],
      [["intentional", "intentional"], true],
    );
    assert.deepEqual(content(await deliver("hold.mp4", "hold")), [
      ["frozen", "drawn", false, mp4(3), mp4(9)],
    ]);
  }

  // Blocks an extra frame, missing required sound and encoded black whose reference is lost.
  {
    const long = await deliver("long.mp4", "plain");
    assert.deepEqual(
      long.findings.map(({ kind, blocking, media }) => [kind, blocking, media]),
      [["timing-mismatch", true, "video"]],
    );
    const silent = await deliver("ok.mp4", "plain", { audioRequired: true });
    assert.deepEqual(
      silent.findings.map(({ kind, media }) => [kind, media]),
      [["missing-stream", "audio"]],
    );
    const lost = await deliver("black.mp4", "plain", {}, async () => {
      throw new Error("The drawn frames were already removed");
    });
    assert.deepEqual(
      content(lost).map(([detector, outcome, blocking]) => [
        detector,
        outcome,
        blocking,
      ]),
      [
        ["black", "unclassified", true],
        ["frozen", "unclassified", true],
      ],
    );
  }
}
