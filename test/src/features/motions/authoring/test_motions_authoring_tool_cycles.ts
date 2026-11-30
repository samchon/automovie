import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLongTool,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanOperate,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTool,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Reuse one-hand and two-hand tool planning through the installed commands. A
 * saw reaches the work point on each half-second contact. Its clock and posture
 * agree with stock and replay in reverse order. A rake outside the trailing
 * arm's reach has the stock refusal.
 */
export async function test_motions_authoring_tool_cycles(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const wrist: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    standing,
    { target: { type: "link", link: "rightHand" }, seconds: 0 },
  );
  const grip: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    standing,
    { target: { type: "site", site: "gripRight" }, seconds: 0 },
  );
  function tool(length: number): IAutoMovieMotionHumanProp {
    const handle: IAutoMovieAffordance = {
      id: "grip",
      kind: "handle",
      extent: null,
      frame: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const face: IAutoMovieAffordance = {
      id: "face",
      kind: "surface",
      extent: null,
      frame: {
        translation: { x: 0, y: 0, z: length },
        rotation: IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
      width: 0.035,
    };
    return {
      subject: "tool",
      frame: { position: grip.position, rotation: wrist.rotation },
      points: {},
      affordances: [handle, face],
    };
  }

  const on: IAutoMovieVector3 = { x: -0.2, y: 0.85, z: 0.5 };
  const saw: IAutoMovieMotionHumanUseTool.IParams = {
    tool: "saw",
    prop: "tool",
    on: { kind: "point", frame: "world", at: on },
    count: 3,
  };
  const sawing = motionActionContext(body, saw, {
    props: [tool(0.28)],
    holds: { right: "tool" },
    seed: "tool-authoring",
  });
  const single: IAutoMovieMotionHumanUseTool.IPlan =
    AutoMovieMotionHumanTool.cycles(sawing, saw);
  same(single, AutoMovieMotionHumanOperate.useTool.plan(sawing));
  const contacts: number[] = single.events
    .filter((event) => /^contact\d+$/u.test(event.name))
    .map((event) => event.share * single.duration);
  TestValidator.predicate(
    "the saw reaches the same work point on its fixed clock",
    contacts.length === 3 &&
      contacts.every((seconds, index) => {
        const hand = single.posture(seconds).limbs.rightArm!;
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          hand.point,
          AutoMovieEngineQuaternion.rotateVector(hand.rotation!, hand.contact!),
        );
        return (
          nclose(seconds - contacts[0]!, index * 0.5, 1e-12) &&
          vclose(point, on, 1e-12)
        );
      }),
  );
  TestValidator.predicate(
    "working keeps the hand's hold, tool declaration and placed playback",
    single.holds?.[0]?.prop === "tool" &&
      single.holds[0].side === "right" &&
      single.wields?.tip === "face" &&
      single.playback !== undefined,
  );

  const rake: IAutoMovieMotionHumanLongTool.IParams = {
    stroke: "rake",
    prop: "tool",
    at: { x: 4, y: 0.35, z: 1.1 },
    count: 2,
  };
  const raking = motionActionContext(body, rake, {
    props: [tool(0.68)],
    holds: { right: "tool" },
  });
  function outsideReach(error: unknown): boolean {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "reach" &&
      error.axis === "at"
    );
  }
  assert.throws(
    () => AutoMovieMotionHumanTool.twoHanded(raking, rake),
    outsideReach,
  );
  assert.throws(
    () => AutoMovieMotionHumanOperate.longTool.plan(raking),
    outsideReach,
  );
}

function same(
  owner: IAutoMovieMotionHumanActionPlan,
  stock: IAutoMovieMotionHumanActionPlan,
): void {
  const times: number[] = Array.from(
    { length: 13 },
    (_, index) => (owner.duration * index) / 12,
  );
  TestValidator.equals("clock", owner.events, stock.events);
  TestValidator.equals("contact windows", owner.contacts, stock.contacts);
  const samples = times.map((time) => owner.posture(time));
  for (const [index, time] of times.entries())
    TestValidator.equals("stock sample", samples[index], stock.posture(time));
  for (const [index, time] of [...times].reverse().entries())
    TestValidator.equals(
      "a reverse read matches the first sample",
      samples[samples.length - 1 - index],
      owner.posture(time),
    );
}

const IDENTITY: IAutoMovieRigidTransform["rotation"] = {
  x: 0,
  y: 0,
  z: 0,
  w: 1,
};
