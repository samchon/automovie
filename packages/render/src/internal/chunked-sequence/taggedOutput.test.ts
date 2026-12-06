import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { baseName } from "./baseName";
import { escapeConcatEntry } from "./escapeConcatEntry";
import { taggedOutput } from "./taggedOutput";

test("tags an output before its extension, or appends the tag when the name has none", () => {
  assert.equal(taggedOutput("out/film.mp4", "depth"), "out/film.depth.mp4");
  assert.equal(taggedOutput("out.dir/film", "depth"), "out.dir/film.depth");
  assert.equal(taggedOutput("C:\\renders\\film.mov", "mask"), "C:\\renders\\film.mask.mov");
});

test("takes the last segment of a slash or backslash path", () => {
  assert.equal(baseName("a/b/c.png"), "c.png");
  assert.equal(baseName("a\\b\\c.png"), "c.png");
  assert.equal(baseName("c.png"), "c.png");
});

test("escapes single quotes for an ffmpeg concat entry", () => {
  assert.equal(escapeConcatEntry("it's.png"), "it'\\''s.png");
  assert.equal(escapeConcatEntry("plain.png"), "plain.png");
});
