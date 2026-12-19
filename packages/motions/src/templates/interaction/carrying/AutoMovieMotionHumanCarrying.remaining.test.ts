import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCarrying } from "./AutoMovieMotionHumanCarrying";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";

const BOX = AutoMovieMotionHumanObject.prop(
  "load",
  requireArchetypeFixture(
    AutoMovieArchetypeBox.create({
      sideHandles: true,
      width: AutoMovieArchetypeBox.BANDS.width.minimum,
      height: AutoMovieArchetypeBox.BANDS.height.minimum,
      depth: AutoMovieArchetypeBox.BANDS.depth.minimum,
    }),
  ),
  { at: { x: 0, y: 1, z: 0.45 }, yaw: 0 },
);

const BOX_OPTIONS = {
  props: [BOX],
  holds: { left: "load", right: "load" },
} as never;

/** carryHang lets the loads down together and keeps them hanging beside the thighs. */
test("carrying carryHang prepares the hanging carry and its settled event", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanCarrying.carryHang(
      fixture.context({ left: "load", duration: 1.2 }, BOX_OPTIONS),
    ),
  );
  assert.ok(motion.end > 0);
  assert.ok(motion.events.some(({ name }) => name === "settled"));
});

/** slideOnSurface refuses a held prop that is not in the scene. */
test("carrying slideOnSurface refuses an unstaged held prop", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanCarrying.slideOnSurface(
    fixture.context({
      prop: "missing",
      leftSite: "left",
      rightSite: "right",
      to: { x: 0.2, z: 0.7 },
      seconds: 1,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** turn refuses a two-hand-held prop that is not in the scene. */
test("carrying turn refuses an unstaged held prop", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanCarrying.turn(
    fixture.context({
      prop: "missing",
      leftSite: "left",
      rightSite: "right",
      facing: 90,
      seconds: 0.8,
      hold: 0.2,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
