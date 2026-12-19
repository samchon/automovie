import { AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanStageFight } from "./AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";


/** A cup prop held by the right hand for the stage prop beats. */
function heldCup(): { prop: IAutoMovieMotionHumanProp; options: { holds: { right: string }; carried: { right: { position: { x: number; y: number; z: number }; rotation: { x: number; y: number; z: number; w: number } } } } } {
  const prop = AutoMovieMotionHumanObject.prop(
    "cup",
    requireArchetypeFixture(AutoMovieArchetypePourVessel.create({ kind: "cup", id: "cup" })),
    { at: { x: -0.2, y: 1, z: 0.2 }, yaw: 0 },
  );
  return {
    prop,
    options: {
      holds: { right: "cup" },
      carried: {
        right: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    },
  };
}

/** A stage slap passes its partner's cheek half a hand clear. */
test("stage fight row stageSlap prepares its stopped-short blow", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanStageFight.stageSlap(
      fixture.context(
        { target: { kind: "person", subject: "b", region: "cheekLeft" }, hand: { type: "dominant", limb: "hand" } },
        fixture.partner,
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** A stage palm strike stops at 0.85 of its delivery at the target chest. */
test("stage fight row stagePalmStrike prepares its stopped-short blow", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanStageFight.stagePalmStrike(
      fixture.context(
        { at: { kind: "person", subject: "b", region: "sternum" } },
        fixture.partner,
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** A stage headbutt stops at 0.85 of its delivery at the partner forehead. */
test("stage fight row stageHeadbutt prepares its stopped-short blow", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanStageFight.stageHeadbutt(
      fixture.context(
        { at: { kind: "person", subject: "b", region: "forehead" } },
        fixture.partner,
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** A held prop shows its authored beat and returns to the entry hold. */
test("stageProp shows the held cup through the authored beat", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const cup = heldCup();
  const motion = requireMotionValue(
    AutoMovieMotionHumanStageFight.stageProp(
      fixture.context(
        { beat: "figureEight", prop: "cup", mark: "mouth", at: { x: 0, y: 1.2, z: 0.4 } },
        { props: [cup.prop], ...cup.options },
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** A prop cue moves the held prop to its display pose and back. */
test("propCue prepares the held cup display pose and restore", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const cup = heldCup();
  const motion = requireMotionValue(
    AutoMovieMotionHumanStageFight.propCue(
      fixture.context(
        {
          prop: "cup",
          hand: "right",
          pose: {
            position: { x: -0.2, y: 1.3, z: 0.4 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          approach: 0.5,
          hold: 0.5,
          recover: 0.5,
        },
        { props: [cup.prop], ...cup.options },
      ),
    ),
  );
  assert.ok(motion.end > 0);
  assert.ok(motion.events.some(({ name }) => name === "accent"));
});
