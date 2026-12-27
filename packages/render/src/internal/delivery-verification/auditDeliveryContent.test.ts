import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { auditDeliveryContent } from "./auditDeliveryContent";

describe("auditDeliveryContent", (): void => {
  type Audit = IAutoMovieDeliveryContentAudit.IProps;
  type Timestamp = IAutoMovieDeliveryContentAudit.ITimestamp;

  /** A timestamp on the MP4 video clock. */
  function video(ticks: number): Timestamp {
    return { ticks, timeBase: [1, 15_360] };
  }
  /** A timestamp on the 48 kHz audio clock. */
  function audio(ticks: number): Timestamp {
    return { ticks, timeBase: [1, 48_000] };
  }
  /** A timestamp on the commissioned 30 fps output clock. */
  function frame(ticks: number): Timestamp {
    return { ticks, timeBase: [1, 30] };
  }

  const source = { file: "film.partial.mp4", sha256: "ad".repeat(32) };
  const thresholds: Audit["thresholds"] = {
    black: { minimumDuration: frame(1), minimumPictureRatio: 0.98, maximumPixelThreshold: 0.1 },
    frozen: { minimumDuration: frame(2), maximumMeanDifference: 0.001 },
    silence: { minimumDuration: audio(2400), maximumAmplitude: 0.001 },
  };
  /** Four decoded output frames: 2048 ticks of the video clock. */
  const decodedVideo = {
    success: true,
    index: 0,
    start: video(0),
    end: video(2048),
    continuous: true,
    observations: [],
  } as const;
  const decodedAudio = {
    success: true,
    index: 1,
    start: audio(0),
    end: audio(6400),
    continuous: true,
    sampleRate: 48_000,
    observations: [],
  } as const;
  const base: Audit = {
    source,
    expected: { frameCount: 4, frameRate: [30, 1], audioRequired: false },
    thresholds,
    streams: { video: decodedVideo, audio: [] },
  };

  /** The content findings of an audit; any other kind fails the case. */
  function content(result: IAutoMovieDeliveryContentAudit.IResult): Extract<IAutoMovieDeliveryContentAudit.IFinding, { kind: "content" }>[] {
    return result.findings.map((finding) => {
      if (finding.kind !== "content") throw new Error(`Unexpected ${finding.kind} finding`);
      return finding;
    });
  }

  test("splits an open interval at verified EOF into its allowed and unclassified pieces", (): void => {
    const result = auditDeliveryContent({
      ...base,
      expected: {
        ...base.expected,
        // Two adjoining allowances join into one window over frames 1 and 2.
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
            // A one-frame freeze is under the two-frame minimum.
            { detector: "frozen", start: video(0), end: video(512) },
          ],
        },
      },
    });
    assert.deepEqual(result.findings, [
      { kind: "content", outcome: "intentional", blocking: false, media: "video", streamIndex: 0, detector: "black", start: video(512), end: frame(2), firstOutputFrame: 1 },
      { kind: "content", outcome: "unclassified", blocking: true, media: "video", streamIndex: 0, detector: "black", start: frame(2), end: video(2048), firstOutputFrame: 2 },
    ]);
    assert.equal(result.passed, false);
    assert.deepEqual([result.source, result.expected.frameCount, result.thresholds], [source, 4, thresholds]);
  });

  test("reports a hold at exactly its minimum duration and passes when it is wholly allowed", (): void => {
    const result = auditDeliveryContent({
      ...base,
      expected: { ...base.expected, allowances: [{ detector: "frozen", start: frame(2), end: frame(4) }] },
      streams: { ...base.streams, video: { ...decodedVideo, observations: [{ detector: "frozen", start: video(1024), end: null }] } },
    });
    assert.deepEqual(result.findings, [
      { kind: "content", outcome: "intentional", blocking: false, media: "video", streamIndex: 0, detector: "frozen", start: video(1024), end: video(2048), firstOutputFrame: 2 },
    ]);
    assert.equal(result.passed, true);
  });

  test("keeps silence on its audio clock and decides a missing stream by the commission", (): void => {
    const silence = auditDeliveryContent({
      ...base,
      expected: { ...base.expected, audioRequired: true },
      streams: { ...base.streams, audio: [{ ...decodedAudio, observations: [{ detector: "silence", start: audio(2400), end: null }] }] },
    });
    assert.deepEqual(silence.findings, [
      { kind: "content", outcome: "unclassified", blocking: true, media: "audio", streamIndex: 1, detector: "silence", start: audio(2400), end: audio(6400) },
    ]);
    assert.equal(auditDeliveryContent(base).passed, true);
    assert.deepEqual(auditDeliveryContent({ ...base, expected: { ...base.expected, audioRequired: true } }).findings, [
      { kind: "missing-stream", blocking: true, media: "audio", reason: "The commissioned stream is absent" },
    ]);
  });

  test("accepts sound quantized to the nearest sample of an NTSC clock and refuses a shortfall", (): void => {
    const fractional: Audit = {
      ...base,
      expected: { frameCount: 1, frameRate: [30_000, 1001], audioRequired: true },
      streams: {
        video: { ...decodedVideo, end: { ticks: 1001, timeBase: [1, 30_000] } },
        // 1001/30000 s is 1601.6 samples.
        audio: [{ ...decodedAudio, end: audio(1602) }],
      },
    };
    assert.equal(auditDeliveryContent(fractional).passed, true);
    assert.deepEqual(
      auditDeliveryContent({ ...fractional, streams: { ...fractional.streams, audio: [{ ...decodedAudio, end: audio(1600) }] } }).findings,
      [{ kind: "timing-mismatch", blocking: true, media: "audio", streamIndex: 1, reason: "The decoded stream does not cover the commissioned presentation" }],
    );
  });

  test("keeps incomplete decode, uncovered streams and out-of-range intervals distinguishable", (): void => {
    assert.deepEqual(
      auditDeliveryContent({
        ...base,
        streams: { video: { success: false, type: "uncovered", reason: "Decoder did not reach EOF" }, audio: [] },
      }).findings,
      [{ kind: "uncovered", blocking: true, media: "video", reason: "Decoder did not reach EOF" }],
    );
    const unavailable: Audit = {
      ...base,
      streams: { ...base.streams, audio: [{ success: false, type: "uncovered", reason: "No decoded audio sample evidence" }] },
    };
    const optional = auditDeliveryContent(unavailable);
    const required = auditDeliveryContent({ ...unavailable, expected: { ...unavailable.expected, audioRequired: true } });
    assert.deepEqual([optional.passed, optional.findings[0]?.blocking, required.passed, required.findings[0]?.blocking], [true, false, false, true]);
    assert.deepEqual(
      auditDeliveryContent({
        ...base,
        streams: { ...base.streams, video: { ...decodedVideo, observations: [{ detector: "black", start: video(512), end: video(4096) }] } },
      }).findings,
      [{ kind: "invalid-observation", blocking: true, media: "video", streamIndex: 0, reason: "The detector interval does not belong to the decoded stream" }],
    );
  });

  test("audits a further detector by its own settings, and refuses a name without any", (): void => {
    const further: Audit = {
      ...base,
      thresholds: { ...thresholds, blurred: { media: "video", minimumDuration: frame(2), levels: { maximumSharpness: 0.2 } } },
      streams: { ...base.streams, video: { ...decodedVideo, observations: [{ detector: "blurred", start: video(1024), end: null }] } },
    };
    assert.deepEqual(auditDeliveryContent(further).findings, [
      { kind: "content", outcome: "unclassified", blocking: true, media: "video", streamIndex: 0, detector: "blurred", start: video(1024), end: video(2048), firstOutputFrame: 2 },
    ]);
    const allowed: Audit = { ...further, expected: { ...base.expected, allowances: [{ detector: "blurred", start: frame(2), end: frame(4) }] } };
    assert.equal(auditDeliveryContent(allowed).passed, true);
    assert.deepEqual(auditDeliveryContent({ ...further, thresholds }).findings.map(({ kind }) => kind), ["invalid-observation"]);
    assert.throws((): unknown => auditDeliveryContent({ ...allowed, thresholds }), /names the detector "blurred", which has no thresholds/u);
    assert.throws(
      (): unknown => auditDeliveryContent({ ...base, thresholds: { ...thresholds, blurred: { minimumDuration: frame(2), levels: { maximumSharpness: 2 } } } }),
      /Invalid delivery detector threshold/u,
    );
  });

  describe("with a drawn reference", (): void => {
    /** The drawn frames on their own 1/30 clock, black from frame 2 to EOF. */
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
      streams: { ...base.streams, video: { ...decodedVideo, observations: [{ detector: "black", start: video(512), end: null }] } },
      reference: { video: drawnVideo },
    };

    test("splits black into drawn and unexpected pieces, and only an authored waiver releases drawn ones", (): void => {
      assert.deepEqual(
        content(auditDeliveryContent(encodedBlack)).map(({ outcome, blocking, start, end }) => [outcome, blocking, start, end]),
        [
          ["unexpected", true, video(512), frame(2)],
          ["drawn", true, frame(2), video(2048)],
        ],
      );
      const waived = auditDeliveryContent({ ...encodedBlack, expected: { ...encodedBlack.expected, contentRequired: false } });
      assert.deepEqual([waived.findings.map((finding) => finding.blocking), waived.passed], [[true, false], false]);
    });

    test("lets an allowance cover drawn black and none that the encoding added", (): void => {
      const result = auditDeliveryContent({
        ...encodedBlack,
        expected: { ...encodedBlack.expected, allowances: [{ detector: "black", start: frame(0), end: frame(3) }] },
      });
      assert.equal(result.passed, false);
      assert.deepEqual(
        content(result).map(({ outcome, start, end }) => [outcome, start, end]),
        [
          ["unexpected", video(512), frame(2)],
          ["intentional", frame(2), frame(3)],
          ["drawn", frame(3), video(2048)],
        ],
      );
    });

    test("does not take an allowance for proof when the drawn film could not be measured", (): void => {
      const result = auditDeliveryContent({
        ...encodedBlack,
        expected: { ...encodedBlack.expected, allowances: [{ detector: "black", start: frame(0), end: frame(4) }] },
        reference: { video: { success: false, type: "uncovered", reason: "lost" } },
      });
      assert.deepEqual(content(result).map(({ outcome, blocking }) => [outcome, blocking]), [["unclassified", true]]);
    });

    test("drops a non-intentional piece shorter than the detector minimum", (): void => {
      const result = auditDeliveryContent({
        ...encodedBlack,
        expected: { ...encodedBlack.expected, contentRequired: false },
        thresholds: { ...thresholds, black: { ...thresholds.black, minimumDuration: frame(2) } },
      });
      assert.deepEqual([content(result).map((finding) => finding.outcome), result.passed], [["drawn"], true]);
    });

    test("explains delivered silence only by reference silence that covers the film", (): void => {
      const drawnAudio = {
        ...decodedAudio,
        index: 0,
        observations: [{ detector: "silence", start: audio(0), end: audio(3200) }],
      } as const;
      const quiet: Audit = {
        ...base,
        expected: { ...base.expected, audioRequired: true, contentRequired: false },
        streams: { ...base.streams, audio: [{ ...decodedAudio, observations: [{ detector: "silence", start: audio(0), end: null }] }] },
        reference: { video: drawnVideo, audio: [drawnAudio] },
      };
      assert.deepEqual(
        content(auditDeliveryContent(quiet)).map(({ outcome, blocking, start, end }) => [outcome, blocking, start, end]),
        [
          ["drawn", false, audio(0), audio(3200)],
          ["unexpected", true, audio(3200), audio(6400)],
        ],
      );
      assert.deepEqual(
        content(auditDeliveryContent({ ...quiet, reference: { audio: [{ ...drawnAudio, end: audio(4800) }] } })).map(({ outcome, blocking }) => [outcome, blocking]),
        [["unclassified", true]],
      );
    });
  });

  describe("with several sound tracks", (): void => {
    /** Two decoded tracks as the file states them, each with silence at the end. */
    const mix = { ...decodedAudio, role: "mix", language: "eng", observations: [{ detector: "silence", start: audio(3200), end: null }] } as const;
    const commentary = { ...mix, index: 2, role: "commentary" } as const;
    const ordered: Audit = {
      ...base,
      expected: { ...base.expected, sounds: [{ role: "mix", language: "eng" }, { role: "commentary" }] },
      streams: { video: decodedVideo, audio: [mix, commentary] },
      // The mix ends in silence as it was given; the commentary sounds to its end.
      reference: { audio: [{ ...mix, index: 0 }, { ...decodedAudio, index: 0 }] },
    };
    function told(sounds: Audit["expected"]["sounds"], tracks: Audit["streams"]["audio"]): unknown[] {
      return auditDeliveryContent({ ...ordered, expected: { ...base.expected, sounds }, streams: { video: decodedVideo, audio: tracks } })
        .findings.filter(({ kind }): boolean => kind !== "content")
        .map((finding) => ["reason" in finding ? finding.reason : "", finding.kind, finding.blocking, finding.role]);
    }

    test("compares each track with its own input", (): void => {
      assert.deepEqual(
        content(auditDeliveryContent(ordered)).map(({ role, streamIndex, outcome, start }) => [role, streamIndex, outcome, start]),
        [
          ["mix", 1, "drawn", audio(3200)],
          ["commentary", 2, "unexpected", audio(3200)],
        ],
      );
    });

    test("names both roles where the tracks are swapped, and another language", (): void => {
      assert.deepEqual(told(ordered.expected.sounds, [{ ...commentary, index: 1 }, { ...mix, index: 2 }]), [
        ['The file has sound track 1, "commentary" where "mix" was ordered', "order-mismatch", true, "mix"],
        ['The file has sound track 2, "mix" where "commentary" was ordered', "order-mismatch", true, "commentary"],
      ]);
      assert.deepEqual(told([{ role: "mix", language: "kor" }], [mix]), [
        ['The file has sound track 1, "mix" in the language "eng" where "kor" was ordered', "order-mismatch", true, "mix"],
      ]);
      // A file that states no language is no contrary evidence.
      const { language: _language, ...unstated } = mix;
      assert.deepEqual(told([{ role: "mix", language: "kor" }], [unstated]), []);
    });

    test("tells an ordered track that is absent and a stream that was not ordered by role", (): void => {
      assert.deepEqual(told(ordered.expected.sounds, [mix]), [
        ["The commissioned stream is absent", "missing-stream", true, "commentary"],
      ]);
      assert.deepEqual(told([{ role: "mix" }], [mix, commentary]), [
        ['The file has sound track 2, "commentary", which was not ordered', "extra-stream", true, "commentary"],
      ]);
      assert.deepEqual(told([], [decodedAudio]), [
        ["The file has sound track 1, without a role, which was not ordered", "extra-stream", true, undefined],
      ]);
      // Without an order, the file's tracks are what there is.
      assert.deepEqual(told(undefined, [mix, commentary]), []);
    });
  });

  describe("with loudness targets", (): void => {
    const targets: NonNullable<Audit["expected"]["loudness"]> = { integratedLufs: -23, toleranceLu: 0.5, maximumTruePeakDbtp: -1 };

    /** One second of covered video and audio with the given measurement; null states no targets. */
    function audit(
      loudness: { integratedLufs: number | null; truePeakDbtp: number | null } | undefined,
      expected: Audit["expected"]["loudness"] | null = targets,
    ): IAutoMovieDeliveryContentAudit.IResult {
      return auditDeliveryContent({
        source,
        expected: { frameCount: 30, frameRate: [30, 1], audioRequired: true, ...(expected === null ? {} : { loudness: expected }) },
        thresholds,
        streams: {
          video: { ...decodedVideo, end: frame(30) },
          audio: [{ ...decodedAudio, end: audio(48_000), ...(loudness === undefined ? {} : { loudness }) }],
        },
      });
    }

    test("blocks integrated loudness outside the tolerance with the measured miss", (): void => {
      const result = audit({ integratedLufs: -24.2, truePeakDbtp: -3 });
      assert.deepEqual([result.passed, result.findings], [
        false,
        [
          {
            kind: "loudness",
            blocking: true,
            media: "audio",
            streamIndex: 1,
            measuredLufs: -24.2,
            targetLufs: -23,
            toleranceLu: 0.5,
            reason: "Integrated loudness -24.20 LUFS misses the -23 LUFS target by 1.20 LU, beyond 0.5 LU",
          },
        ],
      ]);
    });

    test("accepts loudness at the tolerance, a peak at the maximum and a stream without a peak", (): void => {
      for (const loudness of [
        { integratedLufs: -22.5, truePeakDbtp: -1 },
        { integratedLufs: -23.5, truePeakDbtp: null },
      ]) {
        const result = audit(loudness);
        assert.deepEqual([result.passed, result.findings], [true, []], `${loudness.integratedLufs} LUFS`);
      }
    });

    test("blocks a true peak over the maximum", (): void => {
      const result = audit({ integratedLufs: -23, truePeakDbtp: -0.3 });
      assert.deepEqual(result.findings, [
        { kind: "true-peak", blocking: true, media: "audio", streamIndex: 1, measuredDbtp: -0.3, maximumDbtp: -1, reason: "True peak -0.30 dBTP exceeds the -1 dBTP maximum" },
      ]);
    });

    test("blocks an unmeasured stream only when targets apply", (): void => {
      for (const loudness of [undefined, { integratedLufs: null, truePeakDbtp: -3 }])
        assert.deepEqual(audit(loudness).findings, [
          {
            kind: "loudness",
            blocking: true,
            media: "audio",
            streamIndex: 1,
            measuredLufs: null,
            targetLufs: -23,
            toleranceLu: 0.5,
            reason: "The decoded audio has no integrated loudness to compare with the -23 LUFS target",
          },
        ]);
      assert.deepEqual([audit(undefined, null).passed, audit(undefined, null).findings], [true, []]);
    });

    test("refuses a negative tolerance", (): void => {
      assert.throws((): unknown => audit({ integratedLufs: -23, truePeakDbtp: -3 }, { ...targets, toleranceLu: -1 }), {
        message: "Invalid delivery loudness targets",
      });
    });
  });
});
