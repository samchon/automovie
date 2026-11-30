import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanOperate,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** The shared complete operation keeps the stock stroke and drive contract. */
export async function test_motions_authoring_grip_operate(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0.23, y: 1.3, z: 0.24 },
  };
  const hinge: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0.38, y: 0, z: 0.24 },
  };
  const cases: readonly ICase[] = [
    { mechanism: { kind: "button", at }, stroke: 0.25 },
    { mechanism: { kind: "knob", at, turn: 30 }, stroke: 30 / 180 },
    { mechanism: { kind: "slider", at, travel: 0.04 }, stroke: 0.04 / 0.4 },
    {
      mechanism: { kind: "hinge", at, hinge, swing: 30 },
      stroke: ((Math.PI / 6) * 0.15) / 0.6,
    },
  ];
  for (const example of cases) {
    const props: IAutoMovieMotionHumanOperate.IParams = {
      kind: example.mechanism,
    };
    const stock: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanOperate.operate.plan(
        motionActionContext(body, props),
      );
    const shared: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanGrip.operate(motionActionContext(body, {}), props);
    const start: number = second(shared, "strokeStart");
    const end: number = second(shared, "strokeEnd");
    const name: string = example.mechanism.kind;
    TestValidator.predicate(
      `${name} keeps its stroke duration and contact interval`,
      nclose(end - start, example.stroke, 1e-12) &&
        second(shared, "ready") < start &&
        end < second(shared, "relax") &&
        shared.contacts.some((entry) => entry.kind === "grip"),
    );
    TestValidator.equals(`${name} event order`, stock.events, shared.events);
    TestValidator.equals(`${name} contacts`, stock.contacts, shared.contacts);
    for (const sample of [end, start, shared.duration, (start + end) / 2, end])
      TestValidator.equals(
        `${name} posture at ${sample}`,
        stock.posture(sample),
        shared.posture(sample),
      );
  }

  assert.throws(
    () =>
      AutoMovieMotionHumanGrip.operate(motionActionContext(body, {}), {
        kind: { kind: "hinge", at, swing: 30 },
      }),
    (error) =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "kind",
  );
  checkDrive(body);
}

interface ICase {
  mechanism: IAutoMovieMotionHumanOperate.Mechanism;
  stroke: number;
}

function second(plan: IAutoMovieMotionHumanActionPlan, event: string): number {
  return (
    plan.events.find((entry) => entry.name === event)!.share * plan.duration
  );
}

function checkDrive(body: IAutoMovieMotionHumanBody): void {
  const position: IAutoMovieVector3 = { x: 0.3, y: 1.1, z: 0.35 };
  const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const base: number = 0.12;
  const travel: number = 0.08;
  const slider: IAutoMovieAffordance = {
    id: "slider",
    kind: "slider",
    extent: null,
    travel: 0.4,
    frame: {
      translation: position,
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "cabinet",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation },
    points: {
      slider: { point: { ...position, y: position.y + base }, normal: axis },
    },
    affordances: [slider],
    articulate: (state) => ({
      affordances: [
        {
          ...slider,
          frame: {
            ...slider.frame,
            translation: { ...position, y: position.y + (state.slider ?? 0) },
          },
        },
      ],
    }),
  };
  const neutral: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [prop] },
  );
  const plan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanGrip.operate(
      {
        ...neutral,
        prop: (name) => ({
          ...neutral.prop(name),
          state: () => ({ slider: base }),
        }),
      },
      {
        kind: {
          kind: "slider",
          at: { kind: "prop", subject: prop.subject, point: slider.id },
          travel,
        },
      },
    );
  const drive: IAutoMovieMotionPropDrive = plan.drives![0]!;
  const start: number = second(plan, "strokeStart");
  const end: number = second(plan, "strokeEnd");
  TestValidator.predicate(
    "the slider advances from the existing joint's state on the hand's clock",
    drive.prop === prop.subject &&
      drive.articulation === slider.id &&
      nclose(drive.from * plan.duration, start, 1e-12) &&
      nclose(drive.to * plan.duration, end, 1e-12) &&
      nclose(drive.travel(start), base, 1e-12) &&
      nclose(drive.travel((start + end) / 2), base + travel / 2, 1e-12) &&
      nclose(drive.travel(end), base + travel, 1e-12),
  );
}
