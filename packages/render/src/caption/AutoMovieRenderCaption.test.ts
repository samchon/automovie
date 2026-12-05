import type {
  IAutoMovieCaptionSidecar,
  IAutoMovieFilmTimeline,
  IAutoMovieScript,
  IAutoMovieScriptNode,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderCaption } from "../index";

describe("WebVTT identifiers", () => {
  test("accepts one line without a timing arrow", () => {
    assert.equal(AutoMovieRenderCaption.isWebVttIdentifier("cue-1"), true);
    assert.equal(AutoMovieRenderCaption.serializeWebVttIdentifier("cue-1"), "cue-1");
  });

  test("refuses empty identifiers, line breaks and timing arrows", () => {
    const invalid: readonly string[] = ["", "a\nb", "a\rb", "a-->b"];
    for (const identifier of invalid) {
      assert.equal(AutoMovieRenderCaption.isWebVttIdentifier(identifier), false);
      assert.throws(
        () => AutoMovieRenderCaption.serializeWebVttIdentifier(identifier),
        /WebVTT header and cue identifiers/u,
      );
    }
  });
});

describe("caption language tags", () => {
  test("preserves the spelling and uses a case-insensitive comparison key", () => {
    assert.deepEqual(AutoMovieRenderCaption.parseLanguage("EN-Us"), {
      display: "EN-Us",
      comparisonKey: "en-us",
    });
  });

  test("admits grandfathered tags, subtags, extensions and private use", () => {
    const cases: readonly [string, string][] = [
      ["ART-Lojban", "art-lojban"],
      ["I-Klingon", "i-klingon"],
      ["art-lojbar", "art-lojbar"],
      ["de", "de"],
      ["abcdefgh", "abcdefgh"],
      ["zh-yue-Hant-HK", "zh-yue-hant-hk"],
      ["zh-abc-def-ghi", "zh-abc-def-ghi"],
      ["es-419", "es-419"],
      ["sr-Latn", "sr-latn"],
      ["sl-rozaj-biske", "sl-rozaj-biske"],
      ["de-DE-1901", "de-de-1901"],
      ["en-u-co-phonebk", "en-u-co-phonebk"],
      ["en-a-bbb-u-co-phonebk", "en-a-bbb-u-co-phonebk"],
      ["x-movie", "x-movie"],
      ["en-US-x-movie-01", "en-us-x-movie-01"],
      ["en-US-999999", "en-us-999999"],
    ];
    for (const [tag, comparisonKey] of cases)
      assert.deepEqual(AutoMovieRenderCaption.parseLanguage(tag), {
        display: tag,
        comparisonKey,
      });
  });

  test("refuses malformed, empty or repeated subtags", () => {
    const invalid: readonly string[] = [
      "en--US", "en-abcdefghi", "en_US", "en-", "e", "1en",
      "zh-abc-def-ghi-jkl", "de-DE-1901-1901", "de-DE-abcd-x-priv",
      "en-u", "en-u-aaa-u-bbb", "x", "en-US-x", "en-US-abc", "en-12",
    ];
    for (const tag of invalid)
      assert.equal(AutoMovieRenderCaption.parseLanguage(tag), null, tag);
  });
});

describe("production WebVTT", () => {
  type Caption = IAutoMovieFilmTimeline["tracks"]["captions"][number];

  function timeline(captions: Caption[]): IAutoMovieFilmTimeline {
    return {
      version: 1,
      builder: "fixture",
      inputFingerprint: "fixture",
      sourceDigest: "fixture",
      id: "entrance",
      fps: 24,
      totalFrames: 72,
      segments: [],
      omissions: [],
      tracks: { audio: [], captions, effects: [] },
    };
  }

  test("orders cues by time and serializes their authored screen edges", () => {
    const captions: Caption[] = [
      { id: "reply", text: "Wait!", language: "en", speaker: "Jo", startFrame: 24, endFrame: 48, placement: "bottom" },
      { id: "leave", text: "Footsteps fade.", language: "en", startFrame: 48, endFrame: 72 },
      { id: "arrival", text: "A door slams.", language: "en", startFrame: 0, endFrame: 24, placement: "top" },
    ];
    const expected: string = [
      "WEBVTT entrance",
      "",
      "arrival",
      "00:00:00.000 --> 00:00:01.000 line:0",
      "<lang en>A door slams.</lang>",
      "",
      "reply",
      "00:00:01.000 --> 00:00:02.000 line:-1",
      "<lang en><v Jo>Wait!</v></lang>",
      "",
      "leave",
      "00:00:02.000 --> 00:00:03.000",
      "<lang en>Footsteps fade.</lang>",
      "",
    ].join("\n");
    assert.equal(AutoMovieRenderCaption.canonicalProductionWebVtt(timeline(captions)), expected);
  });

  test("identifies the cue with an unsupported authored edge", () => {
    const cue: Caption = {
      id: "arrival",
      text: "A door slams.",
      language: "en",
      startFrame: 0,
      endFrame: 24,
      placement: "center" as Caption["placement"],
    };
    assert.throws(
      () => AutoMovieRenderCaption.canonicalProductionWebVtt(timeline([cue])),
      /"arrival".*unsupported placement/u,
    );
  });
});

describe("caption sidecar slices", () => {
  type Entry = IAutoMovieCaptionSidecar["entries"][number];

  function entry(beat: string, frameStart: number, frameEnd: number): Entry {
    return { beat, frameStart, frameEnd, caption: beat, slug: null };
  }

  const sidecar: IAutoMovieCaptionSidecar = {
    target: "seq:duel",
    fps: 4,
    frameCount: 10,
    entries: [entry("a", 0, 4), entry("b", 4, 8), entry("c", 8, 10)],
  };

  test("clips overlapping spans and rebases them to the slice", () => {
    const expected: IAutoMovieCaptionSidecar = {
      ...sidecar,
      frameCount: 4,
      entries: [entry("a", 0, 2), entry("b", 2, 4)],
    };
    assert.deepEqual(AutoMovieRenderCaption.sliceSidecar(sidecar, 2, 6), expected);
  });

  test("clamps the end to the available caption frames", () => {
    const expected: IAutoMovieCaptionSidecar = {
      ...sidecar,
      frameCount: 4,
      entries: [entry("b", 0, 2), entry("c", 2, 4)],
    };
    assert.deepEqual(AutoMovieRenderCaption.sliceSidecar(sidecar, 6, 20), expected);
  });

  test("refuses negative, empty and out-of-range windows", () => {
    const invalid: readonly [number, number, RegExp][] = [
      [-1, 4, /frameStart must be a non-negative integer/u],
      [4, 4, /frameEnd must be an integer > frameStart/u],
      [10, 12, /at or beyond the sidecar/u],
    ];
    for (const [start, end, error] of invalid)
      assert.throws(() => AutoMovieRenderCaption.sliceSidecar(sidecar, start, end), error);
  });
});

test("beatCaptions indexes each beat's caption and enclosing scene slug", (): void => {
  const base: Pick<IAutoMovieScriptNode, "temporal" | "interactsWith"> = {
    temporal: null,
    interactsWith: [],
  };
  const script: IAutoMovieScript = {
    logline: "l",
    theme: "t",
    cast: [],
    beats: [],
    tree: [
      {
        ...base,
        id: "act",
        parent: null,
        kind: "act",
        payload: { purpose: "setup" },
      },
      {
        ...base,
        id: "scene",
        parent: "act",
        kind: "scene",
        payload: {
          interiorExterior: "INT",
          location: "Hall",
          timeOfDay: "night",
          description: null,
        },
      },
      {
        ...base,
        id: "b1",
        parent: "scene",
        kind: "beat",
        payload: { beat: "b1", direction: "d", dialogue: [], caption: "Hello" },
      },
      {
        ...base,
        id: "b2",
        parent: "act",
        kind: "beat",
        payload: { beat: "b2", direction: "d", dialogue: [], caption: null },
      },
    ],
  };
  assert.deepEqual(
    [...AutoMovieRenderCaption.beatCaptions(script)],
    [
      ["b1", { caption: "Hello", slug: "INT. HALL - NIGHT" }],
      ["b2", { caption: null, slug: null }],
    ],
    "indexed",
  );
  assert.deepEqual(
    AutoMovieRenderCaption.beatCaptions({ ...script, tree: null }).size,
    0,
    "none",
  );
  assert.deepEqual(
    AutoMovieRenderCaption.beatCaptions({ logline: "l", theme: "t", cast: [], beats: [] }).size,
    0,
    "absent",
  );
});
