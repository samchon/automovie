import { AutoMovieArchetypeStageStockBowProp } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCrossbow } from "./AutoMovieMotionHumanCrossbow";
import { THROW_CASE_BALL } from "../../executable/cases/THROW_CASE_BALL";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { humanTemplateFixture } from "../../internal/test/motions/humanTemplateFixture";
import { requireArchetypeFixture } from "../../internal/test/requireArchetypeFixture";
import { requireMotionValue } from "../../internal/test/motions/requireMotionValue";

function crossbowProp(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "crossbow",
    requireArchetypeFixture(
      AutoMovieArchetypeStageStockBowProp.create({ id: "crossbow" }),
    ),
    { at: { x: -0.2, y: 0.9, z: 0.1 }, yaw: 0, fixed: false },
  );
}

/** spanStirrup braces the crossbow and draws its string by the stirrup. */
test("crossbow spanStirrup prepares the approach, draw and spanned phases", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanCrossbow.spanStirrup(
      fixture.context(
        { crossbow: "crossbow", hand: "right" } as never,
        { props: [crossbowProp()] },
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** spanCranequin winds the crank through the authored angle to spanned. */
test("crossbow spanCranequin prepares the crank winding to spanned", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanCrossbow.spanCranequin(
      fixture.context(
        { crossbow: "crossbow", hand: "right", angle: 360 } as never,
        { props: [crossbowProp()] },
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** loadBolt places the held bolt on the crossbow nock through put-down. */
test("crossbow loadBolt prepares the bolt placement on the nock", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const bolt = { ...THROW_CASE_BALL, subject: "bolt" };
  const motion = requireMotionValue(
    AutoMovieMotionHumanCrossbow.loadBolt(
      fixture.context(
        { bolt: "bolt", crossbow: "crossbow", hand: "right" } as never,
        { props: [crossbowProp(), bolt], holds: { right: "bolt" } } as never,
      ),
    ),
  );
  assert.ok(motion.end > 0);
});
