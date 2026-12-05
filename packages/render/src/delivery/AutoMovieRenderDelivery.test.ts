import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderDelivery } from "../index";

describe("AutoMovieRenderDelivery", (): void => {
  test("checks delivered video against the frame plan", (): void => {
    type Audit = IAutoMovieDeliveryContentAudit.IProps;

    type Timestamp = IAutoMovieDeliveryContentAudit.ITimestamp;

    function video(ticks: number): Timestamp {
      return { ticks, timeBase: [1, 15360] };
    }
    function audio(ticks: number): Timestamp {
      return { ticks, timeBase: [1, 48000] };
    }
    function frame(ticks: number): Timestamp {
      return { ticks, timeBase: [1, 30] };
    }
    const source = { file: "film.partial.mp4", sha256: "ad".repeat(32) };
    const thresholds: Audit["thresholds"] = {
      black: {
        minimumDuration: frame(1),
        minimumPictureRatio: 0.98,
        maximumPixelThreshold: 0.1,
      },
      frozen: { minimumDuration: frame(2), maximumMeanDifference: 0.001 },
      silence: { minimumDuration: audio(2400), maximumAmplitude: 0.001 },
    };
    const decodedVideo = {
      success: true,
      index: 0,
      start: video(0),
      end: video(2048),
      continuous: true,
      observations: [],
    } as const;
    const base: Audit = {
      source,
      expected: { frameCount: 4, frameRate: [30, 1], audioRequired: false },
      thresholds,
      streams: {
        video: decodedVideo,
        audio: { success: false, type: "missing" },
      },
    };

    const black = AutoMovieRenderDelivery.auditContent({
      ...base,
      expected: {
        ...base.expected,
        allowances: [
          { detector: "black", start: video(768), end: frame(2) },
          { detector: "black", start: frame(1), end: video(768) },
        ],
      },
      streams: {
        ...base.streams,
        video: {
          ...decodedVideo,
          observations: [
            { detector: "black", start: video(512), end: null },
            { detector: "frozen", start: video(0), end: video(512) },
          ],
        },
      },
    });
    assert.deepEqual(
      black.findings,
      [
      {
        kind: "content",
        outcome: "intentional",
        blocking: false,
        media: "video",
        streamIndex: 0,
        detector: "black",
        start: video(512),
        end: frame(2),
        firstOutputFrame: 1,
      },
      {
        kind: "content",
        outcome: "unclassified",
        blocking: true,
        media: "video",
        streamIndex: 0,
        detector: "black",
        start: frame(2),
        end: video(2048),
        firstOutputFrame: 2,
      },
    ],
      "partial intent preserves native EOF",
    );
    assert.deepEqual(black.passed, false, "unclassified black blocks");
    assert.deepEqual(
      [black.source, black.expected.frameCount, black.thresholds],
      [source, 4, thresholds],
      "actual bytes and effective thresholds remain traceable",
    );

    const held = AutoMovieRenderDelivery.auditContent({
      ...base,
      expected: {
        ...base.expected,
        allowances: [{ detector: "frozen", start: frame(2), end: frame(4) }],
      },
      streams: {
        ...base.streams,
        video: {
          ...decodedVideo,
          observations: [{ detector: "frozen", start: video(1024), end: null }],
        },
      },
    });
    assert.deepEqual(
      held.findings,
      [
      {
        kind: "content",
        outcome: "intentional",
        blocking: false,
        media: "video",
        streamIndex: 0,
        detector: "frozen",
        start: video(1024),
        end: video(2048),
        firstOutputFrame: 2,
      },
    ],
      "exact minimum hold remains visible",
    );
    assert.deepEqual(held.passed, true, "wholly allowed hold passes");

    const decodedAudio = {
      success: true,
      index: 1,
      start: audio(0),
      end: audio(6400),
      continuous: true,
      sampleRate: 48000,
      observations: [],
    } as const;
    const silence = AutoMovieRenderDelivery.auditContent({
      ...base,
      expected: { ...base.expected, audioRequired: true },
      streams: {
        ...base.streams,
        audio: {
          ...decodedAudio,
          observations: [{ detector: "silence", start: audio(2400), end: null }],
        },
      },
    });
    assert.deepEqual(
      silence.findings,
      [
        {
          kind: "content",
          outcome: "unclassified",
          blocking: true,
          media: "audio",
          streamIndex: 1,
          detector: "silence",
          start: audio(2400),
          end: audio(6400),
        },
      ],
      "sound never invents a delivery frame",
    );
    assert.deepEqual(
      AutoMovieRenderDelivery.auditContent(base).passed,
      true,
      "video-only is valid",
    );
    const missingAudio = AutoMovieRenderDelivery.auditContent({
      ...base,
      expected: { ...base.expected, audioRequired: true },
    });
    assert.deepEqual(
      missingAudio.findings,
      [
        {
          kind: "missing-stream",
          blocking: true,
          media: "audio",
          reason: "The commissioned stream is absent",
        },
      ],
      "commissioned audio cannot be missing",
    );

    const fractional: Audit = {
      ...base,
      expected: { frameCount: 1, frameRate: [30000, 1001], audioRequired: true },
      streams: {
        video: { ...decodedVideo, end: { ticks: 1001, timeBase: [1, 30000] } },
        audio: { ...decodedAudio, end: audio(1602) },
      },
    };
    assert.deepEqual(
      AutoMovieRenderDelivery.auditContent(fractional).passed,
      true,
      "quantization to 1602 audio samples passes",
    );
    const short = AutoMovieRenderDelivery.auditContent({
      ...fractional,
      streams: {
        ...fractional.streams,
        audio: { ...decodedAudio, end: audio(1600) },
      },
    });
    assert.deepEqual(
      short.findings,
      [
      {
        kind: "timing-mismatch",
        blocking: true,
        media: "audio",
        streamIndex: 1,
        reason: "The decoded stream does not cover the commissioned presentation",
      },
    ],
      "truncated audio is a timing failure",
    );

    const incomplete = AutoMovieRenderDelivery.auditContent({
      ...base,
      streams: {
        video: {
          success: false,
          type: "uncovered",
          reason: "Decoder did not reach EOF",
        },
        audio: { success: false, type: "missing" },
      },
    });
    assert.deepEqual(
      incomplete.findings,
      [
        {
          kind: "uncovered",
          blocking: true,
          media: "video",
          reason: "Decoder did not reach EOF",
        },
      ],
      "incomplete decode keeps its reason",
    );
    const unavailable: Audit = {
      ...base,
      streams: {
        ...base.streams,
        audio: {
          success: false,
          type: "uncovered",
          reason: "No decoded audio sample evidence",
        },
      },
    };
    const optional = AutoMovieRenderDelivery.auditContent(unavailable);
    const required = AutoMovieRenderDelivery.auditContent({
      ...unavailable,
      expected: { ...unavailable.expected, audioRequired: true },
    });
    assert.deepEqual(
      [
        optional.passed,
        optional.findings[0]?.blocking,
        required.passed,
        required.findings[0]?.blocking,
      ],
      [true, false, false, true],
      "coverage requirement decides whether an uncovered stream blocks",
    );
    const invalid = AutoMovieRenderDelivery.auditContent({
      ...base,
      streams: {
        ...base.streams,
        video: {
          ...decodedVideo,
          observations: [
            { detector: "black", start: video(512), end: video(4096) },
          ],
        },
      },
    });
    assert.deepEqual(
      invalid.findings,
      [
        {
          kind: "invalid-observation",
          blocking: true,
          media: "video",
          streamIndex: 0,
          reason: "The detector interval does not belong to the decoded stream",
        },
      ],
      "an interval cannot exceed verified EOF",
    );

    // Every reference case below yields only content findings; anything else fails.
    function content(result: IAutoMovieDeliveryContentAudit.IResult) {
      return result.findings.map((finding) => {
        if (finding.kind !== "content")
          throw new Error("Unexpected " + finding.kind + " finding");
        return finding;
      });
    }
    // The drawn frame sequence on its own 1/30 clock, black from frame 2 to EOF.
    const drawnVideo = {
      success: true,
      index: 0,
      start: frame(0),
      end: frame(4),
      continuous: true,
      observations: [{ detector: "black", start: frame(2), end: null }],
    } as const;
    const encodedBlack: Audit = {
      ...base,
      streams: {
        ...base.streams,
        video: {
          ...decodedVideo,
          observations: [{ detector: "black", start: video(512), end: null }],
        },
      },
      reference: { video: drawnVideo },
    };
    const split = AutoMovieRenderDelivery.auditContent(encodedBlack);
    assert.deepEqual(
      content(split).map(({ outcome, blocking, start, end }) => ({
        outcome,
        blocking,
        start,
        end,
      })),
      [
        {
          outcome: "unexpected",
          blocking: true,
          start: video(512),
          end: frame(2),
        },
        { outcome: "drawn", blocking: true, start: frame(2), end: video(2048) },
      ],
      "the reference separates drawn black from encoded black",
    );
    const waived = AutoMovieRenderDelivery.auditContent({
      ...encodedBlack,
      expected: { ...encodedBlack.expected, contentRequired: false },
    });
    assert.deepEqual(
      [waived.findings.map((finding) => finding.blocking), waived.passed],
      [[true, false], false],
      "waived approval releases drawn black but never encoded black",
    );
    const allowedFirst = AutoMovieRenderDelivery.auditContent({
      ...encodedBlack,
      expected: {
        ...encodedBlack.expected,
        allowances: [{ detector: "black", start: frame(2), end: frame(3) }],
      },
    });
    assert.deepEqual(
      content(allowedFirst).map(({ outcome, start, end }) => [
        outcome,
        start,
        end,
      ]),
      [
        ["unexpected", video(512), frame(2)],
        ["intentional", frame(2), frame(3)],
        ["drawn", frame(3), video(2048)],
      ],
      "an allowance outranks the reference",
    );

    const shifted = AutoMovieRenderDelivery.auditContent({
      ...encodedBlack,
      expected: { ...encodedBlack.expected, contentRequired: false },
      thresholds: {
        ...thresholds,
        black: { ...thresholds.black, minimumDuration: frame(2) },
      },
    });
    assert.deepEqual(
      [content(shifted).map((finding) => finding.outcome), shifted.passed],
      [["drawn"], true],
      "a one-frame boundary shift below the detector minimum is not a finding",
    );

    const drawnAudio = {
      success: true,
      index: 0,
      start: audio(0),
      end: audio(6400),
      continuous: true,
      sampleRate: 48000,
      observations: [{ detector: "silence", start: audio(0), end: audio(3200) }],
    } as const;
    const quiet: Audit = {
      ...base,
      expected: { ...base.expected, audioRequired: true, contentRequired: false },
      streams: {
        ...base.streams,
        audio: {
          ...decodedAudio,
          observations: [{ detector: "silence", start: audio(0), end: null }],
        },
      },
      reference: { video: drawnVideo, audio: drawnAudio },
    };
    assert.deepEqual(
      content(AutoMovieRenderDelivery.auditContent(quiet)).map(
        ({ outcome, blocking, start, end }) => [outcome, blocking, start, end],
      ),
      [
        ["drawn", false, audio(0), audio(3200)],
        ["unexpected", true, audio(3200), audio(6400)],
      ],
      "the padded soundtrack explains only its own silence",
    );
    assert.deepEqual(
      content(
        AutoMovieRenderDelivery.auditContent({
          ...quiet,
          reference: { audio: { ...drawnAudio, end: audio(4800) } },
        }),
      ).map(({ outcome, blocking }) => [outcome, blocking]),
      [["unclassified", true]],
      "a reference that stops short of the film explains nothing",
    );
  });

  test("checks loudness against the delivery limit", (): void => {
    /** The audit's input. */
    type Audit = IAutoMovieDeliveryContentAudit.IProps;

    /** One finding of the audit. */
    type Finding = IAutoMovieDeliveryContentAudit.IFinding;

    const targets: NonNullable<Audit["expected"]["loudness"]> = {
      integratedLufs: -23,
      toleranceLu: 0.5,
      maximumTruePeakDbtp: -1,
    };
    function props(
      loudness:
        | { integratedLufs: number | null; truePeakDbtp: number | null }
        | undefined,
      // Null states no targets; an omitted argument takes the default ones.
      expected: Audit["expected"]["loudness"] | null = targets,
    ): Audit {
      return {
        source: { file: "film.partial.mp4", sha256: "ad".repeat(32) },
        expected: {
          frameCount: 30,
          frameRate: [30, 1],
          audioRequired: true,
          ...(expected === null ? {} : { loudness: expected }),
        },
        thresholds: {
          black: {
            minimumDuration: { ticks: 1, timeBase: [1, 5] },
            minimumPictureRatio: 0.98,
            maximumPixelThreshold: 0.1,
          },
          frozen: {
            minimumDuration: { ticks: 1, timeBase: [1, 2] },
            maximumMeanDifference: 0.001,
          },
          silence: {
            minimumDuration: { ticks: 1, timeBase: [1, 2] },
            maximumAmplitude: 0.001,
          },
        },
        streams: {
          video: {
            success: true,
            index: 0,
            start: { ticks: 0, timeBase: [1, 30] },
            end: { ticks: 30, timeBase: [1, 30] },
            continuous: true,
            observations: [],
          },
          audio: {
            success: true,
            index: 1,
            start: { ticks: 0, timeBase: [1, 48_000] },
            end: { ticks: 48_000, timeBase: [1, 48_000] },
            sampleRate: 48_000,
            continuous: true,
            observations: [],
            ...(loudness === undefined ? {} : { loudness }),
          },
        },
      };
    }
    function kinds(findings: readonly Finding[]): string[] {
      return findings.map((finding: Finding): string => finding.kind);
    }

    const quiet: IAutoMovieDeliveryContentAudit.IResult =
      AutoMovieRenderDelivery.auditContent(
        props({ integratedLufs: -24.2, truePeakDbtp: -3 }),
      );
    const miss: Finding | undefined = quiet.findings[0];
    assert.equal(
      quiet.passed === false &&
        quiet.findings.length === 1 &&
        miss?.kind === "loudness" &&
        miss.blocking &&
        miss.measuredLufs === -24.2 &&
        miss.targetLufs === -23 &&
        miss.toleranceLu === 0.5 &&
        miss.reason.includes("1.20 LU"),
      true,
      "−24.2 LUFS misses −23 by 1.2 LU and blocks",
    );

    const near: IAutoMovieDeliveryContentAudit.IResult =
      AutoMovieRenderDelivery.auditContent(
        props({ integratedLufs: -23.2, truePeakDbtp: -3 }),
      );
    assert.deepEqual(
      [near.passed, kinds(near.findings)],
      [true, []],
      "−23.2 LUFS passes",
    );

    const hot: IAutoMovieDeliveryContentAudit.IResult =
      AutoMovieRenderDelivery.auditContent(
        props({ integratedLufs: -23, truePeakDbtp: -0.3 }),
      );
    const over: Finding | undefined = hot.findings[0];
    assert.equal(
      hot.passed === false &&
        hot.findings.length === 1 &&
        over?.kind === "true-peak" &&
        over.measuredDbtp === -0.3 &&
        over.maximumDbtp === -1,
      true,
      "−0.3 dBTP exceeds −1 dBTP and blocks",
    );

    const unmeasured: IAutoMovieDeliveryContentAudit.IResult =
      AutoMovieRenderDelivery.auditContent(props(undefined));
    const unchecked: IAutoMovieDeliveryContentAudit.IResult =
      AutoMovieRenderDelivery.auditContent(props(undefined, null));
    assert.deepEqual(
      [
        unmeasured.passed,
        kinds(unmeasured.findings),
        unchecked.passed,
        kinds(unchecked.findings),
      ],
      [false, ["loudness"], true, []],
      "an unmeasured stream blocks only when targets apply",
    );

    assert.equal(
      (() => {
        try {
          AutoMovieRenderDelivery.auditContent(
            props(
              { integratedLufs: -23, truePeakDbtp: -3 },
              { ...targets, toleranceLu: -1 },
            ),
          );
          return false;
        } catch (error) {
          return error instanceof Error && error.message.includes("loudness");
        }
      })(),
      true,
      "a negative tolerance is refused",
    );
  });

  test("AutoMovieRenderDelivery.resolvePngProfile fixes the PNG a role must be written as", (): void => {
    assert.deepEqual(
      AutoMovieRenderDelivery.resolvePngProfile({
        role: "preview",
        width: 640,
        height: 360,
      }),
      {
        version: 1,
        role: "preview",
        width: 640,
        height: 360,
        bitDepth: 8,
        color: "rgba",
        alpha: "straight",
        interlace: "none",
        colorSpace: "srgb",
        pixelAspect: "square",
        orientation: "upright",
      },
      "preview",
    );
    assert.throws(
      (): void => {
      AutoMovieRenderDelivery.resolvePngProfile({ role: "preview" });
    },
      (): boolean => true,
      "no size",
    );
    assert.throws(
      (): void => {
      AutoMovieRenderDelivery.resolvePngProfile({
        role: "guide-frame",
        width: 0,
        height: 4,
      });
    },
      (): boolean => true,
      "zero width",
    );
  });

  test("selects the H.264 picture profile for MP4 delivery", (): void => {
    const profile = AutoMovieRenderDelivery.resolveVideoProfile({
      width: 640,
      height: 360,
      frameRate: { numerator: 24, denominator: 1 },
    });
    assert.deepEqual(
      [
        profile.width,
        profile.height,
        profile.frameRate,
        profile.brands,
        profile.pixelAspect,
        profile.trackMatrix.length,
      ],
      [
        640,
        360,
        { numerator: 24, denominator: 1 },
        { major: "isom", requiredCompatible: ["isom"] },
        "square",
        9,
      ],
      "profile",
    );
    profile.trackMatrix[0] = 99;
    assert.equal(
      AutoMovieRenderDelivery.resolveVideoProfile({
        width: 1,
        height: 1,
        frameRate: { numerator: 24, denominator: 1 },
      }).trackMatrix[0] !== 99,
      true,
      "fresh matrix",
    );
  });
});
