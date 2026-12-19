import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionTargetPoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanStrike } from "./AutoMovieMotionHumanStrike";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

type Outcome = ReturnType<typeof AutoMovieMotionHumanStrike.jab>;
type Entry = readonly [
  name: string,
  call: (context: ReturnType<typeof motionActionContext<object>>) => Outcome,
];

const TARGET: IAutoMovieMotionTargetPoint = {
  kind: "point",
  at: { x: 0, y: 1.1, z: 0.55 },
  frame: "world",
};

const ROWS: readonly Entry[] = [
  ["jab", (context) => AutoMovieMotionHumanStrike.jab({ ...context, params: { at: TARGET } } as never)],
  ["cross", (context) => AutoMovieMotionHumanStrike.cross({ ...context, params: { at: TARGET } } as never)],
  ["leadHook", (context) => AutoMovieMotionHumanStrike.leadHook({ ...context, params: { at: TARGET } } as never)],
  ["rearHook", (context) => AutoMovieMotionHumanStrike.rearHook({ ...context, params: { at: TARGET } } as never)],
  ["leadUppercut", (context) => AutoMovieMotionHumanStrike.leadUppercut({ ...context, params: { at: TARGET } } as never)],
  ["rearUppercut", (context) => AutoMovieMotionHumanStrike.rearUppercut({ ...context, params: { at: TARGET } } as never)],
  ["chainPunch", (context) => AutoMovieMotionHumanStrike.chainPunch({ ...context, params: { at: TARGET } } as never)],
  ["rearChainPunch", (context) => AutoMovieMotionHumanStrike.rearChainPunch({ ...context, params: { at: TARGET } } as never)],
  ["backfist", (context) => AutoMovieMotionHumanStrike.backfist({ ...context, params: { at: TARGET } } as never)],
  ["hammerfist", (context) => AutoMovieMotionHumanStrike.hammerfist({ ...context, params: { at: TARGET } } as never)],
  ["palmHeel", (context) => AutoMovieMotionHumanStrike.palmHeel({ ...context, params: { at: TARGET } } as never)],
  ["horizontalElbow", (context) => AutoMovieMotionHumanStrike.horizontalElbow({ ...context, params: { at: TARGET } } as never)],
  ["risingElbow", (context) => AutoMovieMotionHumanStrike.risingElbow({ ...context, params: { at: TARGET } } as never)],
  ["descendingElbow", (context) => AutoMovieMotionHumanStrike.descendingElbow({ ...context, params: { at: TARGET } } as never)],
  ["spinningElbow", (context) => AutoMovieMotionHumanStrike.spinningElbow({ ...context, params: { at: TARGET } } as never)],
  ["spinningBackfist", (context) => AutoMovieMotionHumanStrike.spinningBackfist({ ...context, params: { at: TARGET } } as never)],
  ["headbutt", (context) => AutoMovieMotionHumanStrike.headbutt({ ...context, params: { at: TARGET } } as never)],
  ["sideKick", (context) => AutoMovieMotionHumanStrike.sideKick({ ...context, params: { at: TARGET } } as never)],
  ["backKick", (context) => AutoMovieMotionHumanStrike.backKick({ ...context, params: { at: TARGET } } as never)],
  ["hookKick", (context) => AutoMovieMotionHumanStrike.hookKick({ ...context, params: { at: TARGET } } as never)],
  ["crescentKick", (context) => AutoMovieMotionHumanStrike.crescentKick({ ...context, params: { at: TARGET } } as never)],
  ["meiaLuaDeFrente", (context) => AutoMovieMotionHumanStrike.meiaLuaDeFrente({ ...context, params: { at: TARGET } } as never)],
  ["armada", (context) => AutoMovieMotionHumanStrike.armada({ ...context, params: { at: TARGET } } as never)],
  ["axeKick", (context) => AutoMovieMotionHumanStrike.axeKick({ ...context, params: { at: TARGET } } as never)],
  ["stomp", (context) => AutoMovieMotionHumanStrike.stomp({ ...context, params: { at: { ...TARGET, at: { x: 0, y: 0.1, z: 0.5 } } } } as never)],
  ["legSweep", (context) => AutoMovieMotionHumanStrike.legSweep({ ...context, params: { at: { ...TARGET, at: { x: 0, y: 0.2, z: 0.5 } } } } as never)],
  ["spinningHookKick", (context) => AutoMovieMotionHumanStrike.spinningHookKick({ ...context, params: { at: TARGET } } as never)],
  ["jumpingSideKick", (context) => AutoMovieMotionHumanStrike.jumpingSideKick({ ...context, params: { at: TARGET } } as never)],
  ["roundKick", (context) => AutoMovieMotionHumanStrike.roundKick({ ...context, params: { at: TARGET } } as never)],
  ["switchKick", (context) => AutoMovieMotionHumanStrike.switchKick({ ...context, params: { at: TARGET } } as never)],
  ["pushKick", (context) => AutoMovieMotionHumanStrike.pushKick({ ...context, params: { at: TARGET } } as never)],
  ["teep", (context) => AutoMovieMotionHumanStrike.teep({ ...context, params: { at: TARGET } } as never)],
  ["leadKnee", (context) => AutoMovieMotionHumanStrike.leadKnee({ ...context, params: { at: TARGET } } as never)],
  ["rearKnee", (context) => AutoMovieMotionHumanStrike.rearKnee({ ...context, params: { at: TARGET } } as never)],
  ["kick", (context) => AutoMovieMotionHumanStrike.kick({ ...context, params: { technique: "round", leg: "rear", at: TARGET } } as never)],
  ["footStrike", (context) => AutoMovieMotionHumanStrike.footStrike({ ...context, params: { technique: "side", leg: "lead", at: TARGET } } as never)],
  ["knee", (context) => AutoMovieMotionHumanStrike.knee({ ...context, params: { leg: "rear", at: TARGET } } as never)],
];

let fixture: Promise<IAutoMovieMotionHumanBody> | undefined;
function body(): Promise<IAutoMovieMotionHumanBody> {
  return (fixture ??= humanFixtureBody("m-average"));
}

test.each(ROWS)("strike row %s prepares its named blow and reports the hit events", async (name, call): Promise<void> => {
  const context = motionActionContext(await body(), {});
  const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(call(context as never));
  assert.ok(motion.end > 0, name);
  assert.ok(motion.events.some(({ name: event }) => event === "impact"), `${name}: ${motion.events.map(({ name }) => name)}`);
});
