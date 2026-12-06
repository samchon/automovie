import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareToFilm } from "./prepareToFilm";
import { prepareToPlan } from "./prepareToPlan";

/** Plan seconds at film seconds 0, 0.5, 1 and 1.5: a pause in the middle. */
const CLOCK: readonly number[] = [0, 0.4, 0.4, 1.2];

describe("prepareToFilm", () => {
  test("inverts the clock wherever it advances", () => {
    const toFilm = prepareToFilm(0.5, CLOCK);
    const toPlan = prepareToPlan(0.5, CLOCK);
    for (const planned of [0.1, 0.3, 0.7, 1.1])
      assert.ok(Math.abs(toPlan(toFilm(planned)) - planned) <= 1e-15, `${planned}`);
  });

  test("reaches a paused plan second at the pause's start", () => {
    assert.equal(prepareToFilm(0.5, CLOCK)(0.4), 0.5);
  });

  test("starts at film zero up to the clock's first plan second", () => {
    const toFilm = prepareToFilm(0.5, CLOCK);
    assert.equal(toFilm(0), 0);
    assert.equal(toFilm(-1), 0);
  });

  test("ends at the clock's last film sample", () => {
    assert.equal(prepareToFilm(0.5, CLOCK)(1.2), 1.5);
  });
});
