import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IGiven } from "./IGiven";
import { track } from "./track";

describe("track", () => {
  test("selects the subject and orders ties by cue name and declaration order", () => {
    const first: IAutoMovieScheduleCue = { name: "note", time: 1 };
    const capital: IAutoMovieScheduleCue = { name: "Z", time: 2 };
    const lower: IAutoMovieScheduleCue = { name: "a", time: 2 };
    const duplicate: IAutoMovieScheduleCue = { name: "a", time: 2 };
    const other: IAutoMovieScheduleCue = { name: "away", time: 0 };
    const given: readonly IGiven[] = [
      { subject: "lamp", cue: lower },
      { subject: "__proto__", cue: other },
      { subject: "lamp", cue: duplicate },
      { subject: "lamp", cue: first },
      { subject: "lamp", cue: capital },
    ];
    const tracks = track(given);

    assert.equal(tracks.has("lamp"), true);
    assert.equal(tracks.has("__proto__"), true);
    assert.equal(tracks.has("constructor"), false);
    assert.deepEqual(tracks.read("__proto__"), [other]);
    assert.deepEqual(tracks.read("constructor"), []);
    const lamp = tracks.read("lamp");
    assert.deepEqual(lamp, [
      { name: "note", time: 1 },
      { name: "Z", time: 2 },
      { name: "a", time: 2 },
      { name: "a", time: 2 },
    ]);
    assert.strictEqual(lamp[2], lower);
    assert.strictEqual(lamp[3], duplicate);
  });

  test("keeps callback arrays independent and orders the current cue records", () => {
    const start: IAutoMovieScheduleCue = { name: "first", time: 1 };
    const end: IAutoMovieScheduleCue = { name: "second", time: 2 };
    const tracks = track([
      { subject: "subject", cue: end },
      { subject: "subject", cue: start },
    ]);
    const initial = tracks.read("subject") as IAutoMovieScheduleCue[];
    const another = tracks.read("subject");

    assert.notStrictEqual(initial, another);
    assert.strictEqual(initial[0], start);
    initial.splice(0, 1);
    assert.deepEqual(another.map(({ name }) => name), ["first", "second"]);
    assert.deepEqual(tracks.read("subject").map(({ name }) => name), [
      "first",
      "second",
    ]);

    end.time = 0;
    assert.deepEqual(tracks.read("subject").map(({ name }) => name), [
      "second",
      "first",
    ]);
    assert.deepEqual(another.map(({ name }) => name), ["first", "second"]);
  });

  test("binds every fixed subject once across interleaved queries", () => {
    let visits = 0;
    const cues: readonly IGiven[] = Array.from({ length: 60 }, (_, i) => ({
      get subject(): string {
        visits++;
        return i % 2 === 0 ? "even" : "odd";
      },
      cue: { time: 59 - i, name: "beat" },
    }));
    const tracks = track(cues);
    assert.equal(visits, 60);

    for (const subject of ["odd", "absent", "even", "odd", "even"]) {
      assert.equal(tracks.has(subject), subject !== "absent");
      const clocks = tracks.read(subject).map(({ time }) => time);
      const expected =
        subject === "absent"
          ? []
          : Array.from(
              { length: 30 },
              (_, i) => 2 * i + (subject === "even" ? 1 : 0),
            );
      assert.deepEqual(clocks, expected);
    }

    assert.equal(visits, 60);
  });
});
