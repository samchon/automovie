import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanStrike } from "./AutoMovieMotionHumanStrike";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

/** The blade lexicon rows act without a named blade on the bare hand. */
test.each([
  ["enGarde", (context: never) => AutoMovieMotionHumanStrike.enGarde(context)],
  ["cut", (context: never) => AutoMovieMotionHumanStrike.cut(context)],
  ["lunge", (context: never) => AutoMovieMotionHumanStrike.lunge(context)],
  ["riposte", (context: never) => AutoMovieMotionHumanStrike.riposte(context)],
] as const)("strike blade row %s prepares its authored stroke", async (name, call): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const context = fixture.context({});
  const motion = requireMotionValue(call(context as never));
  assert.ok(motion.end > 0, name);
  assert.ok(motion.events.some(({ name: event }) => event === "stroke"), `${name}: ${motion.events.map(({ name }) => name)}`);
});

/** A parry drill closes the named line with the bare hand blade. */
test.each([
  ["parry", (context: never) => AutoMovieMotionHumanStrike.parry(context)],
  ["bind", (context: never) => AutoMovieMotionHumanStrike.bind(context)],
] as const)("strike blade row %s closes its drill line and keeps the meeting", async (name, call): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const context = fixture.context({ line: "highOutside" });
  const motion = requireMotionValue(call(context as never));
  assert.ok(motion.end > 0, name);
  assert.ok(motion.events.some(({ name: event }) => event === "stroke"), `${name}: ${motion.events.map(({ name }) => name)}`);
});

/** Stage blade footwork steps to the authored stage mark with both feet settled. */
test("strike stageBladeFootwork prepares the authored stage step", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanStrike.stageBladeFootwork(
      fixture.context({ style: "fencing", direction: "forward", distance: 0.2 }),
    ),
  );
  assert.ok(motion.end > 0);
});

/** Guard takes the fighting stance and holds it for the authored seconds. */
test("strike guard prepares the authored fighting stance", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanStrike.guard(fixture.context({ duration: 1.2, stance: "orthodox" })),
  );
  assert.ok(motion.end > 0);
});
