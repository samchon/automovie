import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanUtensilTasks } from "./AutoMovieMotionHumanUtensilTasks";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";

const SITE = (entity: string, site: string) => ({ type: "site" as const, entity, site });
const STROKE = {
  angle: 30,
  approachSeconds: 0.2,
  strokeSeconds: 0.3,
  returnSeconds: 0.2,
};

/** turnFastenerPlaying names turnFastener with its own parameters for a chain. */
test("utensil turnFastenerPlaying names the turn fastener play and keeps its parameters", (): void => {
  const params = {
    ...STROKE,
    fastener: SITE("nut", "hex"),
    wrench: SITE("wrench", "grip"),
    side: "right" as const,
    clearance: 0.01,
  };
  const playing = AutoMovieMotionHumanUtensilTasks.turnFastenerPlaying(params as never);
  assert.equal(playing.name, "turnFastener");
  assert.equal(playing.template, AutoMovieMotionHumanUtensilTasks.turnFastener);
  assert.equal(playing.params, params as never);
});

/** serviceWheel appends the loosening, jack, wheel, and tightening sequence in order. */
test("utensil serviceWheel appends the complete wheel service sequence to a chain", (): void => {
  const chain = AutoMovieMotionHumanChain.subject("a");
  const wrench = { site: SITE("wrench", "mating"), grip: "grip", rest: {} };
  const wheel = {
    hub: SITE("hub", "seat"),
    wheel: SITE("wheel", "grip"),
    lead: "right" as const,
    support: "support",
    grip: "grip",
    clearance: 0.05,
    braceSeconds: 0.2,
    extractSeconds: 0.3,
    holdSeconds: 0.1,
    installSeconds: 0.3,
    releaseSeconds: 0.2,
  };
  const props = {
    wrench,
    fastener: SITE("nut", "hex"),
    jack: SITE("jack", "handle"),
    kneel: {},
    hand: "right",
    wheel,
    loosen: { ...STROKE, clearance: 0.01 },
    raise: STROKE,
    lower: STROKE,
    tighten: { ...STROKE, clearance: 0.01 },
  };
  const serviced = AutoMovieMotionHumanUtensilTasks.serviceWheel(chain, props as never);
  assert.notEqual(serviced, chain);
  assert.ok(JSON.stringify(serviced.node).length > JSON.stringify(chain.node).length);
});

/** crankJack refuses a crank whose jack handle is not staged. */
test("utensil crankJack refuses a missing staged jack handle", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanUtensilTasks.crankJack(
    fixture.context({ ...STROKE, handle: SITE("jack", "handle"), side: "right" } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** reseatWheel refuses a wheel and hub that are not staged. */
test("utensil reseatWheel refuses an unstaged wheel and hub", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanUtensilTasks.reseatWheel(
    fixture.context({
      hub: SITE("hub", "seat"),
      wheel: SITE("wheel", "grip"),
      lead: "right",
      support: "support",
      clearance: 0.05,
      braceSeconds: 0.2,
      extractSeconds: 0.3,
      holdSeconds: 0.1,
      installSeconds: 0.3,
      releaseSeconds: 0.2,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** turnFastener refuses a wrench and fastener that are not staged. */
test("utensil turnFastener refuses an unstaged wrench and fastener", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanUtensilTasks.turnFastener(
    fixture.context({
      ...STROKE,
      fastener: SITE("nut", "hex"),
      wrench: SITE("wrench", "grip"),
      side: "right",
      clearance: 0.01,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
