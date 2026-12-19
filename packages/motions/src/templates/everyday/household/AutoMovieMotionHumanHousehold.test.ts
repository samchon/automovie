import { AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHousehold } from "./AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

/** loadLaundryPlaying names the loadLaundry template and preserves its params. */
test("household loadLaundryPlaying returns a playing bound to loadLaundry", (): void => {
  const params = {
    bundle: "item",
    side: "right",
    baseSite: "face",
    receiving: { type: "world", transform: { position: { x: -0.15, y: 0.9, z: 0.4 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } },
    approachSeconds: 0.8,
    dwellSeconds: 0.3,
    retractSeconds: 0.6,
  };
  const playing = AutoMovieMotionHumanHousehold.loadLaundryPlaying(params as never);
  assert.equal(playing.name, "loadLaundry");
  assert.equal(playing.template, AutoMovieMotionHumanHousehold.loadLaundry);
  assert.equal(playing.params, params);
});

/** takeMedicine brings a held cup to the lips, tips it and lowers it. */
test("household takeMedicine prepares the sipping path from lips to lowered", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const cup: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "cup",
    requireArchetypeFixture(AutoMovieArchetypePourVessel.create({ kind: "cup", id: "cup" })),
    { at: { x: -0.2, y: 1, z: 0.2 }, yaw: 0 },
  );
  const pose = (x: number, y: number, z: number, w: number = 1) => ({
    position: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w },
  });
  const motion = requireMotionValue(
    AutoMovieMotionHumanHousehold.takeMedicine(
      fixture.context(
        {
          cup: "cup",
          side: "right",
          mouth: { type: "world", transform: pose(0, 1.5, 0.1) },
          atLips: pose(0, 0, 0.12),
          tipped: pose(0, 0, 0.13, 0.996),
          lowered: pose(0, -0.3, 0.25),
        } as never,
        { props: [cup], holds: { right: "cup" } } as never,
      ),
    ),
  );
  assert.ok(motion.end > 0);
});
