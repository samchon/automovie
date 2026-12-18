import assert from "node:assert/strict";
import type { IAutoMovieMotionError, IAutoMovieScheduleCue } from "@automovie/interface";
import { test } from "vitest";

import { placeDialogueCues } from "../motion-compiler/film/cues/placeDialogueCues";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { noteSceneWideLineInstant } from "./noteSceneWideLineInstant";

test("a scene-wide line instant is reported once, with the line's own name", (): void => {
  const placed = placeDialogueCues([
    { start: 0, end: 1, id: "hello", accents: [0.5] },
    { start: 2, end: 3, id: "reply", accents: [2.25, 2.75] },
  ]);
  assert.ok(placed.success);
  const track: readonly IAutoMovieScheduleCue[] = placed.value;
  const self = { diagnostics: [] as IAutoMovieMotionError[] } as unknown as IHumanPerformanceState;
  const accents: IAutoMovieScheduleCue[] = track.filter((cue) => cue.name === "accent");
  noteSceneWideLineInstant(self, "dialogue", track, accents[1]!, 1);
  noteSceneWideLineInstant(self, "dialogue", track, accents[1]!, 1);
  assert.equal(self.diagnostics!.length, 1);
  const [warning] = self.diagnostics!;
  assert.equal(warning!.severity, "warning");
  assert.equal(warning!.axis, "event");
  assert.equal(warning!.location?.filmTime, 2.25);
  assert.match(warning!.fix, /"reply\/accent"/);
});

test("a track with no line ids, and a line's own name, are not reported", (): void => {
  const self = { diagnostics: [] as IAutoMovieMotionError[] } as unknown as IHumanPerformanceState;
  const plain = placeDialogueCues([{ start: 0, end: 1, accents: [0.5] }]);
  assert.ok(plain.success);
  noteSceneWideLineInstant(self, "dialogue", plain.value, plain.value[1]!, 0);
  const named = placeDialogueCues([{ start: 0, end: 1, id: "hello" }]);
  assert.ok(named.success);
  const own: IAutoMovieScheduleCue = named.value.find((cue) => cue.name === "hello/lineStart")!;
  noteSceneWideLineInstant(self, "dialogue", named.value, own, 0);
  noteSceneWideLineInstant(self, "bells", [{ name: "bell", time: 1 }], { name: "bell", time: 1 }, 0);
  assert.equal(self.diagnostics!.length, 0);
});
