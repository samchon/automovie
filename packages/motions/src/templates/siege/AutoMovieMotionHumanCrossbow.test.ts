import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import {
  AutoMovieArchetypeStageShaftToken,
  AutoMovieArchetypeStageStockBowProp,
} from "@automovie/archetypes";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "../../index";
import { humanFixtureBody } from "../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanCrossbow } from "./AutoMovieMotionHumanCrossbow";

// Cases only read this prepared body. Each action owns its context and plan.
const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

const SECONDS: number = 1e-6;
const TARGET_POINT: IAutoMovieVector3 = { x: 0, y: 1.5, z: 12 };
const DOWNRANGE: IAutoMovieMotionTarget = {
  kind: "point",
  at: TARGET_POINT,
  frame: "world",
};

function eventTime(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  return plan.events.find((event) => event.name === name)?.time ?? -1;
}

function sampler(
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanPrepared,
): (t: number) => IAutoMovieResolvedBones {
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, plan);
  const display = motionActionContext.prepareDisplay(context.body);
  return (t: number) =>
    display(read(t, [], undefined, context.entry.posture)).bones;
}

function joint(
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  const { x, y, z } = bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
  return { x, y, z };
}

function outline(
  prepare: () => IAutoMovieMotionHumanPrepared,
): Pick<IAutoMovieMotionHumanPrepared, "end" | "decisive" | "events"> {
  const plan: IAutoMovieMotionHumanPrepared = prepare();
  return {
    end: plan.end,
    decisive: plan.decisive,
    events: plan.events.map(({ name, time }) => ({ name, time })),
  };
}

async function armedShooter<P extends object>(
  params: P,
  withBolt: boolean = false,
): Promise<IAutoMovieMotionHumanActionContext<P>> {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const crossbow: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "crossbow",
    requireArchetypeFixture(AutoMovieArchetypeStageStockBowProp.create({ id: "crossbow" }, 3)),
    { at: { x: -0.2, y: 0.9, z: 0.1 }, yaw: 0, fixed: false },
  );
  const props: IAutoMovieMotionHumanProp[] = [crossbow];
  if (withBolt) {
    const bolt: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "bolt",
      requireArchetypeFixture(
        AutoMovieArchetypeStageShaftToken.create({ id: "bolt", kind: "bolt" }, 3),
      ),
      { at: { x: -0.2, y: 1.4, z: 0.5 }, yaw: 0, fixed: false },
    );
    props.push(bolt);
  }
  return motionActionContext(body, params, {
    props,
    holds: { right: "crossbow" },
    carried: {
      right: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  });
}

describe("AutoMovieMotionHumanCrossbow", (): void => {
  test("spanStirrup plants the spanning foot on stirrup, drives the string slider and publishes spanned", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const crossbow: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "crossbow",
      requireArchetypeFixture(AutoMovieArchetypeStageStockBowProp.create({ id: "crossbow" }, 1)),
      { at: { x: 0.08, y: 0.48, z: -0.52 }, yaw: 0, fixed: true },
    );
    const context = motionActionContext(
      body,
      { crossbow: "crossbow", hand: "right" as const, foot: "left" as const, lean: 12 },
      { props: [crossbow] },
    );
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanCrossbow.spanStirrup(context),
    );
    assert.ok(nclose(eventTime(plan, "draw"), 0.5, SECONDS));
    assert.ok(nclose(eventTime(plan, "spanned"), 1.4, SECONDS));
    assert.ok(nclose(plan.end, 1.9, SECONDS));
    assert.equal(plan.decisive, "spanned");
    assert.ok(
      plan.drives.some((d) => d.prop === "crossbow" && d.articulation === "crank"),
      "drives the crossbow's controlling crank articulation to draw the coupled string",
    );
    assert.ok(
      plan.contacts.some(
        (c) =>
          c.part === "leftFoot" &&
          c.kind === "plant" &&
          c.support.kind === "prop" &&
          c.support.subject === "crossbow",
      ),
      "plants the left foot on the crossbow stirrup",
    );

    const refused = readMotionFinding(
      AutoMovieMotionHumanCrossbow.spanStirrup(
        motionActionContext(body, { crossbow: "crossbow", travel: -0.05 }, { props: [crossbow] }),
      ),
    );
    assert.deepEqual([refused?.kind, refused?.axis], ["parameter", "travel"]);

    const settled = AutoMovieMotionHumanPerformance.prepare({
      seed: "spanStirrup-settle",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [crossbow],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "spanStirrup",
        template: AutoMovieMotionHumanCrossbow.spanStirrup,
        params: { crossbow: "crossbow", hand: "right" as const, foot: "left" as const, lean: 12 },
      }).node,
    });
    assert.ok(
      settled.success,
      `spanStirrup settles through performance without crank/reach refusal: ${settled.success ? "" : settled.errors.map((e) => e.reason).join("; ")}`,
    );
  });

  test("spanCranequin winds the cranequin crank articulation and refuses out-of-range angles", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const crossbow: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "crossbow",
      requireArchetypeFixture(AutoMovieArchetypeStageStockBowProp.create({ id: "crossbow" }, 2)),
      { at: { x: -0.05, y: 0.9, z: -0.08 }, yaw: 0, fixed: true },
    );
    const context = motionActionContext(
      body,
      { crossbow: "crossbow", hand: "right" as const, angle: 720, wind: 1.4 },
      { props: [crossbow] },
    );
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanCrossbow.spanCranequin(context),
    );
    assert.ok(nclose(eventTime(plan, "wind"), 0.5, SECONDS));
    assert.ok(nclose(eventTime(plan, "spanned"), 1.9, SECONDS));
    assert.ok(nclose(plan.end, 2.3, SECONDS));
    assert.equal(plan.decisive, "spanned");
    assert.ok(
      plan.drives.some((d) => d.prop === "crossbow" && d.articulation === "crank"),
      "drives the crossbow cranequin crank",
    );

    const refused = readMotionFinding(
      AutoMovieMotionHumanCrossbow.spanCranequin(
        motionActionContext(body, { crossbow: "crossbow", angle: 0 }, { props: [crossbow] }),
      ),
    );
    assert.deepEqual([refused?.kind, refused?.axis], ["parameter", "angle"]);
  });

  test("loadBolt is a row of AutoMovieMotionHumanHandling.putDown mounting bolt nock onto crossbow nock", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const crossbow: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "crossbow",
      requireArchetypeFixture(AutoMovieArchetypeStageStockBowProp.create({ id: "crossbow" }, 4)),
      { at: { x: 0, y: 0.92, z: -0.3 }, yaw: 0, fixed: true },
    );
    const bolt: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "bolt",
      requireArchetypeFixture(
        AutoMovieArchetypeStageShaftToken.create({ id: "bolt", kind: "bolt" }, 4),
      ),
      { at: { x: -0.25, y: 0.95, z: 0.25 }, yaw: 0, fixed: false },
    );
    const context = motionActionContext(
      body,
      { crossbow: "crossbow", bolt: "bolt", hand: "right" as const },
      {
        props: [crossbow, bolt],
        holds: { right: "bolt" },
        carried: {
          right: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      },
    );

    assert.deepEqual(
      outline(() => requireMotionValue(AutoMovieMotionHumanCrossbow.loadBolt(context))),
      outline(() =>
        requireMotionValue(
          AutoMovieMotionHumanHandling.putDown({
            ...context,
            params: {
              prop: "bolt",
              hand: "right",
              onto: { prop: "crossbow", point: "nock", via: "nock" },
            },
          }),
        ),
      ),
    );
  });

  test("aim brings the held crossbow onto the line of aim, supports ready carriage and refuses negative hold", async (): Promise<void> => {
    const aimContext = await armedShooter({ crossbow: "crossbow", target: DOWNRANGE });
    const aimed: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanCrossbow.aim(aimContext),
    );
    assert.ok(nclose(eventTime(aimed, "aimed"), 0.7, SECONDS));
    assert.ok(nclose(aimed.end, 1.7, SECONDS));
    assert.equal(aimed.decisive, "aimed");
    assert.deepEqual(aimed.yields, ["head", "leftArm", "leftHand"]);
    assert.ok(aimed.holds.some((h) => h.side === "right" && h.prop === "crossbow"));

    const readyContext = await armedShooter({
      crossbow: "crossbow",
      target: DOWNRANGE,
      carriage: "ready" as const,
      hold: 0.4,
    });
    const ready: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanCrossbow.aim(readyContext),
    );
    assert.ok(nclose(ready.end, 1.1, SECONDS));
    const aimedWrist = joint(sampler(aimContext, aimed)(1.1), "rightHand");
    const readyWrist = joint(sampler(readyContext, ready)(0.9), "rightHand");
    assert.ok(readyWrist.y < aimedWrist.y, "ready carriage sits lower than shouldered aim");

    const badHold = readMotionFinding(
      AutoMovieMotionHumanCrossbow.aim(
        await armedShooter({ crossbow: "crossbow", hold: -0.5 }),
      ),
    );
    assert.deepEqual([badHold?.kind, badHold?.axis], ["parameter", "hold"]);
  });

  test("shoot breaks on target, recoils and recovers, and looses the bolt along nock-to-tip", async (): Promise<void> => {
    const context = await armedShooter(
      { crossbow: "crossbow", target: DOWNRANGE, bolt: "bolt", speed: 50 },
      true,
    );
    const shot: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanCrossbow.shoot(context),
    );
    assert.ok(nclose(eventTime(shot, "break"), 0.12, SECONDS));
    assert.ok(nclose(eventTime(shot, "risen"), 0.2, SECONDS));
    assert.ok(nclose(shot.end, 0.45, SECONDS));
    assert.equal(shot.decisive, "break");
    assert.ok(shot.holds.some((h) => h.side === "right" && h.prop === "crossbow"));

    const launch = shot.launches.find((l) => l.prop === "bolt");
    assert.ok(launch !== undefined, "shoot publishes a bolt launch record");
    assert.ok(nclose(launch.time, 0.12, SECONDS));
    const speed: number = Math.hypot(
      launch.velocity.x,
      launch.velocity.y,
      launch.velocity.z,
    );
    assert.ok(speed > 40 && speed < 60, `bolt launch speed ${speed.toFixed(1)} m/s matches 50 m/s`);

    const badSpeed = readMotionFinding(
      AutoMovieMotionHumanCrossbow.shoot(
        await armedShooter({ crossbow: "crossbow", bolt: "bolt", speed: -10 }, true),
      ),
    );
    assert.deepEqual([badSpeed?.kind, badSpeed?.axis], ["parameter", "speed"]);
  });
});
