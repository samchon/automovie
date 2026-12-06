import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { resolve } from "./resolve";
import { series } from "./series";
import { stream } from "./stream";

test("replays an addressed stream and separates every address field", () => {
  const skill = resolve({ type: "level", level: "trained" }, "take");
  assert.deepEqual(
    stream(skill, "A", "step", 2, "timing").block(7),
    stream(skill, "A", "step", 2, "timing").block(7),
  );
  // Changing the take seed, subject, action, instance or channel, or asking
  // for the action's series, must each give a distinct stream key.
  const seeds: readonly string[] = [
    stream(skill, "A", "step", 2, "timing").seed,
    stream({ ...skill, seed: "other" }, "A", "step", 2, "timing").seed,
    stream(skill, "B", "step", 2, "timing").seed,
    stream(skill, "A", "turn", 2, "timing").seed,
    stream(skill, "A", "step", 3, "timing").seed,
    stream(skill, "A", "step", 2, "path").seed,
    series(skill, "A", "step", "timing").seed,
  ];
  assert.equal(new Set(seeds).size, seeds.length);
});
