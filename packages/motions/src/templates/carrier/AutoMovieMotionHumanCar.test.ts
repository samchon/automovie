import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanPlay,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { analyticHuman } from "../../internal/test/motions/analyticHuman";
import { movementRig } from "../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanCar } from "./AutoMovieMotionHumanCar";

test("the driver sits through the specified aperture before the trailing foot enters", () => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const location: IAutoMovieCompilerLocation = {
    file: "packages/motions/src/templates/carrier/AutoMovieMotionHumanCar.test.ts",
    line: 25,
    column: 17,
  };
  const sedan = AutoMovieArchetypeCar.create({
    id: "sedan",
    kind: "sedan",
    model: "corolla",
    location,
    drive: "left",
    steeringDiameter: 0.37,
    steeringAngle: 22,
    pedalTravel: 0.05,
    bonnetSwing: 52,
    recline: 28,
    bumpTravel: 0.075,
    droopTravel: 0.08,
    seatHeight: 0.28,
    hipAboveSeat: 0.0975,
    pedalPlane: 60,
    seatAft: 0.85,
    frontOverhang: 0.9,
    steeringRatio: 16,
    lockTurns: 2.4,
    bootSwing: 90,
    wheelDiameter: 0.632,
    height: 1.445,
    mass: 1360,
  }, 3);
  const site = (id: string): IAutoMovieMotionFrameTargetSite => ({
    type: "site", entity: "car", site: id,
  });
  const track = AutoMovieMotionHumanChain.subject("driver").play({
    id: "board",
    location,
    ...AutoMovieMotionHumanCar.getIn({
      seat: AutoMovieMotionHumanObject.prepareSeat("car", "driverSeat"),
      approach: site("driverSeat"),
      through: AutoMovieMotionHumanObject.aperture("car", "driverAperture"),
      gap: 0.02,
      settling: 0.25, transfer: 1.8, swing: 1, hold: 0.5,
    }),
  }).play({
    id: "remain",
    name: "sit",
    location,
    law: {
      type: "human",
      timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1 }] } },
      base: AutoMovieMotionHumanBase.seat(),
      parts: [],
      policy: {},
    },
  });
  const result = compiler.motion.author.prepare({
    type: "performance",
    id: "boarding",
    location,
    props: [AutoMovieMotionHumanObject.prop({
      id: "car", location, subject: sedan, frame: movementRig.ORIGIN, fixed: true,
    })],
    performers: [{
      id: track.subject,
      location,
      source: {
        type: "spawn",
        subject: analyticHuman({ id: "driver", location }),
        frame: {
          position: { x: 0.75, y: 0, z: -0.2 },
          rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        },
      },
      actions: track.actions,
    }],
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const [entry, seated]: readonly IAutoMoviePerformanceReader.IAction[] = result.value.actions;
  assert.ok(entry && seated);
  const times = new Map(entry.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  assert.ok(times.get("leadIn")! < times.get("seated")!);
  assert.ok(times.get("seated")! < times.get("swung")!);
  assert.equal(entry.decisive, times.get("seated"));
  assert.equal(seated.entry, entry.interval.end);
  assert.ok(result.value.contacts.some((contact) =>
    contact.part === "seat" && contact.counterpart === "car",
  ));
  const steps = result.value.contacts.filter(({ action, support }) =>
    action === "board" && support.kind === "prop" &&
    (support.point === "driverLeftRest" || support.point === "accelerator"),
  );
  assert.equal(steps.length, 2);
  const seconds = steps.map(({ start }) =>
    entry.interval.start + start * (entry.interval.end - entry.interval.start),
  ).sort((a, b) => a - b);
  assert.ok(Math.abs(seconds[0]! - times.get("seated")!) < 1e-8);
  assert.ok(Math.abs(seconds[1]! - times.get("swung")!) < 1e-8);
});

/** The exit by a door on one side, both soles on the ground beside the car. */
const exit = (side: "left" | "right", close?: AutoMovieMotionHumanCar.IShutting) => {
  const ground = (z: number): IAutoMovieMotionFrameTargetProportional => ({
    type: "proportional", of: { type: "world", transform: movementRig.ORIGIN }, x: { metres: 1 }, y: { metres: 0 }, z: { metres: z },
  });
  const play = AutoMovieMotionHumanCar.getOut({
    car: "car", door: side === "left" ? "driver" : "passenger", side, ...AutoMovieMotionHumanCar.EXIT,
    stance: { left: ground(-0.12), right: ground(0.12) }, ...(close === undefined ? {} : { close }),
  });
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "support");
  return { play, base: base.props };
};

test("the foot beside the door goes out first and the hips stay down until both soles stand", () => {
  for (const side of ["left", "right"] as const) {
    const { base } = exit(side);
    const { contacts = [] } = base;
    const landed = contacts.flatMap(({ effector, start }) => effector.type === "foot" && start !== undefined ? [[effector.side, start]] : []);
    assert.deepEqual(landed, [[side, "leadPlanted"], [side === "left" ? "right" : "left", "planted"]]);
    assert.equal(contacts.find(({ effector }) => effector.type === "pelvis")?.end, "lifted");
    assert.equal(base.ends, "standing");
    assert.ok(base.keys?.filter(({ posture }) => posture !== "entered").every(({ mirrored }) => mirrored === (side === "right")));
  }
});

test("the door is shut to its own zero only when asked", () => {
  const leaf = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat()
    .flatMap((part) => part.type === "drive" && part.props.articulation === "driverDoor" ? part.props.keys : []).at(-1);
  assert.deepEqual(leaf(exit("left").play), { time: "opened", travel: 60, stop: true });
  const target = { type: "world", transform: movementRig.ORIGIN } as const;
  const { play } = exit("left", {
    stance: { left: target, right: target }, hand: "left", seconds: { step: 0.6, reach: 0.5, swing: 0.7, settle: 0.15, withdraw: 0.5 },
  });
  assert.deepEqual(leaf(play), { time: "doorShut", travel: "rest", stop: true });
});
