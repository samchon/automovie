import type { IAutoMovieFilmTimeline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writeProductionWebVtt } from "./writeProductionWebVtt";

type ICaption = IAutoMovieFilmTimeline["tracks"]["captions"][number];

function timeline(
  captions: ICaption[],
  fps: number = 24,
  id: string = "film",
): IAutoMovieFilmTimeline {
  return {
    version: 1,
    builder: "unit",
    inputFingerprint: "unit",
    sourceDigest: "unit",
    id,
    fps,
    totalFrames: 1_000,
    segments: [],
    omissions: [],
    tracks: { audio: [], captions, effects: [] },
  };
}

function cue(id: string, startFrame: number, endFrame: number): ICaption {
  return { id, text: id, language: "en", startFrame, endFrame };
}

describe("writeProductionWebVtt", (): void => {
  test("writes an empty track as the header and one blank line", (): void => {
    assert.equal(writeProductionWebVtt(timeline([])), "WEBVTT film\n");
  });

  test("orders cues by start, then end, then id in code-unit order", (): void => {
    // "B" (0x42) sorts before "a" (0x61) in code units, unlike a locale sort.
    const text: string = writeProductionWebVtt(
      timeline([cue("a", 0, 24), cue("late", 24, 48), cue("long", 0, 48), cue("B", 0, 24)]),
    );
    const ids: string[] = text
      .split("\n\n")
      .slice(1)
      .map((block: string): string => block.split("\n", 1).join(""))
      .filter((line: string): boolean => line.length !== 0);
    assert.deepEqual(ids, ["B", "a", "long", "late"]);
  });

  test("maps frames to milliseconds by nearest rounding on the frame rate", (): void => {
    // At 24 fps frame 1 is 41.666… ms → 42 ms and frame 5 is 208.333… ms → 208 ms.
    assert.equal(
      writeProductionWebVtt(timeline([cue("c", 1, 5)])),
      "WEBVTT film\n\nc\n00:00:00.042 --> 00:00:00.208\n<lang en>c</lang>\n",
    );
  });

  test("wraps a speaker's payload in a voice span inside the language span", (): void => {
    const spoken: ICaption = { ...cue("s", 0, 25), text: "Hi", speaker: "Jo", language: "fr-CA" };
    assert.equal(
      writeProductionWebVtt(timeline([spoken], 25)),
      "WEBVTT film\n\ns\n00:00:00.000 --> 00:00:01.000\n<lang fr-CA><v Jo>Hi</v></lang>\n",
    );
  });

  test("selects the first or last snapped line for an authored edge", (): void => {
    const text: string = writeProductionWebVtt(
      timeline([
        { ...cue("t", 0, 24), placement: "top" },
        { ...cue("b", 24, 48), placement: "bottom" },
      ]),
    );
    assert.match(text, /00:00:00\.000 --> 00:00:01\.000 line:0\n/);
    assert.match(text, /00:00:01\.000 --> 00:00:02\.000 line:-1\n/);
  });

  test("refuses an identifier WebVTT cannot carry, in the header or a cue", (): void => {
    assert.throws(() => writeProductionWebVtt(timeline([], 24, "a-->b")), /WebVTT header and cue identifiers/);
    assert.throws(() => writeProductionWebVtt(timeline([cue("x\ny", 0, 1)])), /WebVTT header and cue identifiers/);
  });

  test("refuses an unsupported placement on its own cue", (): void => {
    const odd: ICaption = { ...cue("odd", 0, 24), placement: "middle" as ICaption["placement"] };
    assert.throws(() => writeProductionWebVtt(timeline([odd])), /Caption cue "odd" has an unsupported placement/);
  });
});
