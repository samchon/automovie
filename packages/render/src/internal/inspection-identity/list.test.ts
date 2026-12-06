import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { colors } from "./colors";
import { isShade } from "./isShade";
import { list } from "./list";
import { picks } from "./picks";

test("splits a comma list, trimming items and dropping empty ones", () => {
  assert.deepEqual(list(" a , b,,c ,"), ["a", "b", "c"]);
  assert.deepEqual(list(""), []);
  assert.deepEqual(list(null), []);
  assert.deepEqual(list(undefined), []);
});

test("reads colour assignments as pattern=rrggbb and refuses any other item", () => {
  assert.deepEqual(colors("hero/*=ff8000, door=00FF00"), [
    { pattern: "hero/*", color: 0xff8000 },
    { pattern: "door", color: 0x00ff00 },
  ]);
  assert.deepEqual(colors(undefined), []);
  assert.throws(() => colors("door=f80"), {
    message: 'Inspection color "door=f80" is not pattern=rrggbb',
  });
});

test("reads picks as u:v fractions of the picture and refuses points outside it", () => {
  assert.deepEqual(picks("0:1, 0.25:0.5"), [
    { u: 0, v: 1 },
    { u: 0.25, v: 0.5 },
  ]);
  assert.throws(() => picks("1.5:0"), {
    message:
      'Inspection pick "1.5:0" is not u:v with both fractions of the picture in [0, 1]',
  });
  assert.throws(() => picks("0.5"), {
    message:
      'Inspection pick "0.5" is not u:v with both fractions of the picture in [0, 1]',
  });
});

test("knows the beauty shade and no made-up one", () => {
  assert.equal(isShade("beauty"), true);
  assert.equal(isShade("sparkle"), false);
});
