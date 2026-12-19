import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanGrip } from "./AutoMovieMotionHumanGrip";

type Params<Fn extends (...args: never[]) => unknown> = Parameters<Fn>[0];
const phases = { names: {}, sequence: [] } as unknown as IAutoMovieMotionHumanPhases<string>;
const call = <T>(value: unknown): T => value as T;

/** handBack declares the body site, hand, turn and contact interval. */
test("grip handBack keeps the contacted site, hand, turn and instants", (): void => {
  const props = {
    phases,
    side: "right",
    site: "chest",
    contact: "contact",
    release: "release",
    back: "back",
    turn: 30,
  } as unknown as Params<typeof AutoMovieMotionHumanGrip.handBack>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanGrip.handBack(props),
  );
  assert.equal(operation.type, "handBack");
  assert.equal(operation.props.site, "chest");
  assert.equal(operation.props.turn, 30);
  const turned = call<{ props: typeof props }>(
    AutoMovieMotionHumanGrip.handBack({ ...props, turn: -15 } as typeof props),
  );
  assert.notEqual(turned.props.turn, operation.props.turn);
});

/** driveTool declares the mating sites, signed turn, clearance and instants. */
test("grip driveTool keeps the tool angle, clearance and the mating sites", (): void => {
  const props = {
    phases,
    tool: "screwdriver",
    contact: "screw",
    angle: 90,
    clearance: 0.01,
    start: "start",
    time: "seat",
    holdEnd: "turnEnd",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanGrip.driveTool>;
  const operation = call<{ type: string; props: Record<string, unknown> }>(
    AutoMovieMotionHumanGrip.driveTool(props),
  );
  assert.equal(operation.type, "gripDriveTool");
  assert.equal(operation.props.angle, 90);
  assert.equal(operation.props.clearance, 0.01);
  assert.equal(operation.props.contact, "screw");
});

/** on declares the gripped site, hand, grip kind and closing instant. */
test("grip on keeps the target site, hand and closing instant", (): void => {
  const target = { type: "site", entity: "cup", site: "handle" };
  const props = {
    phases,
    target,
    side: "right",
    grip: "power",
    time: "grip",
  } as unknown as Omit<Params<typeof AutoMovieMotionHumanGrip.on>, "beneath">;
  const operation = call<{ type: string; props: Record<string, unknown> }>(
    AutoMovieMotionHumanGrip.on(props),
  );
  assert.equal(operation.type, "gripOn");
  assert.deepEqual(operation.props.target, target);
  assert.equal(operation.props.side, "right");
  assert.equal(operation.props.grip, "power");
  assert.equal(operation.props.time, "grip");
});
