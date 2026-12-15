import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieIntentUntilEvent,
  IAutoMovieIntentUntilShare,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExpression,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanSeatedTransitions,
  AutoMovieMotionHumanVerdicts,
} from "../../../index";
import { pickUpBottle } from "../../../internal/test/motions/authoring/pickUpBottle";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

// Cases only read this prepared body. Each action owns its context and plan.
const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

type Chain = AutoMovieMotionHumanChain;
type Design = Omit<IAutoMovieMotionHumanPerformance.IInput, "composition">;

interface ICutCase {
  name: string;
  before: (chain: Chain) => Chain;
  until: IAutoMovieIntentUntilShare | IAutoMovieIntentUntilEvent;
}

interface IDestination {
  name: string;
  after: (from: Chain, body: IAutoMovieMotionHumanBody) => Chain;
}

function design(body: IAutoMovieMotionHumanBody): Design {
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body,
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const seed: string = "noncontact cut controls";
  const { entry } = motionActionContext(body, {}, { seed, subject: performer.subject });
  const shoulder: IAutoMovieVector3 =
    body.poseResolution.resolveMap(entry.pose)[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
  const { bottle }: ReturnType<typeof pickUpBottle> = pickUpBottle(body, shoulder, 0.03, "bottle", "grip");
  return { seed, performers: [performer], props: [bottle] };
}

function chain(): Chain {
  return AutoMovieMotionHumanChain.subject("actor");
}

function run(from: Chain): Chain {
  return from.play({
    name: "run",
    anchor: "after",
    template: AutoMovieMotionHumanGait.run,
    params: { to: { x: 0, y: 0, z: 4 } },
  });
}

function sit(from: Chain, body: IAutoMovieMotionHumanBody): Chain {
  return from.play({
    name: "sit",
    anchor: "after",
    template: AutoMovieMotionHumanSeatedTransitions.sit,
    params: { seat: {
      at: { x: 0, y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
        z: body.rest[AutoMovieCoreBoneIndex.leftFoot]!.z - 0.1 },
      yaw: 0,
      depth: 0.45,
    } },
  });
}

function pickUp(from: Chain): Chain {
  return from.play({
    name: "pickUp",
    anchor: "after",
    template: AutoMovieMotionHumanHandling.pickUp,
    params: { prop: "bottle", handle: "grip", hand: "right", lift: 0 },
  });
}

function gesture(from: Chain): Chain {
  return from.play({
    name: "gesture", anchor: "before", template: AutoMovieMotionHumanEveryday.gesture,
    params: { kind: "shrug", count: 1 },
  });
}

const rows: readonly ICutCase[] = [
  {
    name: "look",
    before: (from: Chain): Chain => from.play({
      name: "look", anchor: "before", template: AutoMovieMotionHumanEveryday.look,
      params: { target: { kind: "point", frame: "world", at: { x: 0.2, y: 1.6, z: 4 } }, duration: 1 },
    }),
    until: { type: "share", ratio: 0.5 },
  },
  {
    name: "brace",
    before: (from: Chain): Chain => from.play({
      name: "brace", anchor: "before", template: AutoMovieMotionHumanEveryday.brace,
      params: { hold: 2 },
    }),
    until: { type: "share", ratio: 0.5 },
  },
  { name: "gesture", before: gesture, until: { type: "event", event: "strokeEnd" } },
  {
    name: "laugh",
    before: (from: Chain): Chain => from.play({
      name: "laugh", anchor: "before", template: AutoMovieMotionHumanExpression.laugh, params: {},
    }),
    until: { type: "event", event: "recover" },
  },
  {
    name: "cry",
    before: (from: Chain): Chain => from.play({
      name: "cry", anchor: "before", template: AutoMovieMotionHumanExpression.cry, params: {},
    }),
    until: { type: "event", event: "release" },
  },
];

const destinations: readonly IDestination[] = [
  { name: "run", after: run },
  { name: "sit", after: sit },
  { name: "pickUp", after: pickUp },
];

type Preparation = ReturnType<typeof AutoMovieMotionHumanPerformance.prepare>;

for (const row of rows)
  for (const destination of destinations)
    test(`${row.name} admits ${destination.name} at its legal cut`, async (): Promise<void> => {
      const body: IAutoMovieMotionHumanBody = await BODY;
      const result: Preparation = AutoMovieMotionHumanPerformance.prepare({
        ...design(body), composition: destination.after(row.before(chain()).until(row.until), body).node,
      });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      const take: AutoMovieMotionHumanPerformance = result.value;
      const [from, next]: readonly IAutoMovieMotionHumanSegment[] = take.segments("actor");
      assert.ok(from !== undefined && next !== undefined);
      assert.equal(next.id, "after");
      assert.equal(from.id, "before");
      const cut: number = row.until.type === "share"
        ? from.offset + row.until.ratio * from.motion.end
        : requireMotionValue(take.time({ of: "before", event: row.until.event }));
      assert.equal(next.entryTime, cut);
      assert.ok(next.context.entry.feet.left.planted || next.context.entry.feet.right.planted);
      // A brief slide at toe-off and the forearm meeting the head at the
      // peaks of the sobs both fall between ordinary frame samples.
      if (from.name === "brace" || from.name === "cry")
        assert.deepEqual(AutoMovieMotionHumanVerdicts.read(take, 240).findings, [],
          `${from.name} to ${next.name} at 240 Hz`);
      assert.deepEqual(AutoMovieMotionHumanVerdicts.read(take).findings, [], `${from.name} to ${next.name}`);
    });

test("a gesture refuses pickup in the middle of its stroke", async (): Promise<void> => {
  const input: Design = design(await BODY);
  const whole: Preparation = AutoMovieMotionHumanPerformance.prepare({ ...input, composition: gesture(chain()).node });
  if (!whole.success) assert.fail(JSON.stringify(whole.errors));
  const gestureStart: number = requireMotionValue(whole.value.time({ of: "before", event: "strokeStart" }));
  const gestureEnd: number = requireMotionValue(whole.value.time({ of: "before", event: "strokeEnd" }));
  const motionEnd: number = whole.value.segments("actor")[0]!.motion.end;
  const cut: Preparation = AutoMovieMotionHumanPerformance.prepare({
    ...input,
    composition: pickUp(gesture(chain()).until({
      type: "share", ratio: (gestureStart + gestureEnd) / (2 * motionEnd),
    })).node,
  });
  if (cut.success) assert.fail("a gesture's protected stroke admitted an intervening pickup");
  assert.ok(cut.errors.some(({ kind }: IAutoMovieMotionError): boolean => kind === "cut"), JSON.stringify(cut.errors));
  assert.ok(cut.value.segments("actor").every(({ id }: IAutoMovieMotionHumanSegment): boolean => id !== "after"));
});
