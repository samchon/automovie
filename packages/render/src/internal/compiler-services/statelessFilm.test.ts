import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { statelessFilm } from "./statelessFilm";

test("statelessFilm answers all pure film operations without opening a compiler session", (): void => {
  // Old code constructed `new AutoMovieCompiler({ capacity: 0 }).film` (an unfrozen
  // AutoMovieCompilerFilm class instance on every call); sessionless delegation returns
  // a frozen plain stateless film object reused across calls.
  const first = statelessFilm();
  const second = statelessFilm();
  assert.strictEqual(first, second);
  assert.equal(Object.isFrozen(first), true);
  assert.strictEqual(Object.getPrototypeOf(first), Object.prototype);
  const direct = AutoMovieCompiler.statelessFilm();
  assert.strictEqual(first, direct);
  assert.strictEqual(first.clock, direct.clock);
  assert.deepEqual(first.clock.rate(24), direct.clock.rate(24));
  for (const key of [
    "clock",
    "crop",
    "pinhole",
    "keypoints",
    "occlusion",
    "boundary",
    "playback",
    "audioStarts",
    "lighting",
    "buildup",
    "attention",
    "sound",
    "schedule",
    "events",
  ] as const) {
    assert.ok(first[key] !== undefined, `missing ${key}`);
  }
});
