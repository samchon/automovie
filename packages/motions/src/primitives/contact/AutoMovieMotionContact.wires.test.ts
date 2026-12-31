import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { OPEN_TURNS } from "../../internal/statement/OPEN_TURNS";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { drawActs } from "../../internal/test/staging/drawActs";
import { playingPad } from "../../internal/test/staging/playingPad";
import { AutoMovieMotionContact } from "./AutoMovieMotionContact";

test("both index tips already on their wires hold from the opening instant", (): void => {
  const left = playingPad("left", ["indexTip"], true);
  const { played, errors } = drawActs({
    bodies: [
      playingPad("right", ["indexTip"], true),
      { ...left, start: { in: { type: "world" }, place: { position: { x: 0.02, y: 0, z: 0 }, rotation: LEVEL } } },
      playingPad("harp", ["wire70", "wire72"], false),
    ],
    statements: (["right", "left"] as const).map((id, i) => AutoMovieMotionContact.rest({
      id, from: STAGE_START, a: onPart("harp", i === 0 ? "wire70" : "wire72"), b: onPart(id, "indexTip"),
      hold: OPEN_TURNS, lasts: 0.4, stance: UNSTATED, load: { type: "force", normal: 0 },
    })),
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(played.motion.relations.map(({ a, b }) => {
    assert.ok(a.type === "fixed" && b.type === "fixed");
    const holder = played.motion.bodies[b.body], support = played.motion.bodies[a.body];
    assert.ok(holder && support);
    return [holder.id, support.rig.rig.sites?.[a.site]?.id];
  }),
    [["right", "wire70"], ["left", "wire72"]]);
  for (const { interval } of played.motion.relations)
    assert.ok(nclose(interval.start, 0, 1e-12) && nclose(interval.end, 0.4, 1e-12));
});
