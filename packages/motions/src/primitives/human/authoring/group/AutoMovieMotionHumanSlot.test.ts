import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSlot } from "./AutoMovieMotionHumanSlot";

const phases = { names: {}, sequence: [] } as unknown as IAutoMovieMotionHumanPhases<string>;

/** claim keeps the entity site, role, hand and occupancy window. */
test("slot claim keeps the entity site, role and occupancy window", (): void => {
  const props = {
    phases,
    entity: "ladder",
    site: "foot",
    role: "use",
    side: "right",
    start: "start",
    end: "after",
  };
  const claim = AutoMovieMotionHumanSlot.claim(
    props as unknown as Parameters<typeof AutoMovieMotionHumanSlot.claim>[0],
  );
  assert.equal(claim.type, "claim");
  assert.equal(claim.props.entity, "ladder");
  assert.equal(claim.props.site, "foot");
  assert.equal(claim.props.end, "after");
});

/** frame names the entity, site and working posture for a station target. */
test("slot frame builds a station target at the authored posture", (): void => {
  const standing = AutoMovieMotionHumanSlot.frame({
    entity: "bench",
    site: "leftSeat",
    posture: "stand",
  });
  assert.equal(standing.type, "station");
  assert.equal(standing.entity, "bench");
  assert.equal(standing.site, "leftSeat");
  assert.equal(standing.posture, "stand");
  const seated = AutoMovieMotionHumanSlot.frame({
    entity: "bench",
    site: "leftSeat",
    other: "rightSeat",
    posture: "seat",
  });
  assert.equal(seated.posture, "seat");
  assert.notDeepEqual(seated, standing);
});
