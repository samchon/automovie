import { AutoMovieArchetypeDoubleScull } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionHumanPhasesUntil,
  IAutoMovieMotionMovement,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { analyticHuman } from "../../../../internal/test/motions/analyticHuman";
import { type IMovementModel, movementModel } from "../../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../../internal/test/motions/movementRig";
import { M_AVERAGE } from "../../../../internal/test/people/M_AVERAGE";
import { F_SMALL } from "../../../../internal/test/people/F_SMALL";
import { AutoMovieMotionRowing } from "../../../entity/vehicle/AutoMovieMotionRowing";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanAquaticCrew } from "./AutoMovieMotionHumanAquaticCrew";

type Instant = "catch" | "extract" | "nextCatch";
const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAquaticCrew.test.ts",
  line: 32,
  column: 5,
};

function shell(model: IMovementModel, full: boolean): IAutoMovieMotionPerformance.IPerformer {
  const movement: IAutoMovieMotionMovement = AutoMovieMotionRowing.scull({
    model: model.reference,
    trajectory: {
      start: { x: 0, z: 0, heading: 0 },
      time: 0, cruise: 3, startSpeed: 3, endSpeed: 3,
      legs: [{ kind: "straight", length: 30 }],
    },
    stroke: {
      stroke: 3,
      clearance: 0.12,
      // Holt et al. 2020, Table 1, and Kleshnev 1996, p. 321.
      catch: full ? 62 : 18,
      finish: full ? 43.5 : 12,
      slip: { catch: 7.7, finish: 14.1 },
      rhythm: { slope: 0.0084, intercept: 0.251, minimum: 26, maximum: 36.5 },
      // The same crew also practices a short stroke on the middle of
      // the rail. Both measured leg lengths reach the stretchers here.
      slide: full ? { driveEnd: 0.5, recoveryStart: 0.5 } :
        { driveEnd: 1, recoveryStart: 0, travel: { catch: 0.20, finish: 0.31 } },
    },
  });
  return {
    id: "shell",
    location,
    source: { type: "spawn", subject: model.reference, frame: movementRig.ORIGIN },
    actions: [{
      id: "drive",
      location,
      program: {
        type: "program",
        id: "scull",
        location,
        parameters: [{ type: "movement", name: "hull" }],
        commands: [{
          type: "solve",
          id: "row",
          location,
          law: { type: "movement", movement: "hull" },
        }],
        outputs: ["row"],
      },
      bindings: [{ type: "movement", name: "hull", value: movement }],
    }],
  };
}

function rower(
  props: IAutoMovieMotionHumanAquaticCrew.IRower<Instant>,
): IAutoMovieMotionPerformance.IPerformer {
  const until = (event: string): IAutoMovieMotionHumanPhasesUntil => ({
    type: "until", against: { performer: "shell", action: "drive" }, event,
  });
  const id: string = props.performer;
  return {
    id,
    location,
    source: {
      type: "spawn",
      subject: analyticHuman({
        id,
        location,
        person: id === "anna" ? M_AVERAGE : F_SMALL,
      }),
      frame: { position: movementRig.ORIGIN.position, rotation: { x: 0, y: 1, z: 0, w: 0 } },
    },
    actions: AutoMovieMotionHumanChain.subject(id).play({
      id: "row",
      name: "stroke",
      location,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "ride", name: "seat" },
        parts: [{ type: "inputs", name: "rowing", over: ["base"] }],
        policy: {},
      },
      binding: {
        timing: {
          phases: [
            { name: "ready", length: until("catch2"), event: false },
            { name: "catch", length: until("extract2") },
            { name: "extract", length: until("catch3") },
            { name: "nextCatch", length: until("catch4") },
          ],
        },
        operands: { seat: props.base },
        groups: { rowing: [...props.grips, ...props.trunk] },
      },
    }).actions,
  };
}

function station(performer: string, role: "bow" | "stroke"): IAutoMovieMotionHumanAquaticCrew.IStation {
  return {
    performer,
    seat: `${role}Seat`,
    leftFoot: `${role}LeftFoot`,
    rightFoot: `${role}RightFoot`,
    leftGrip: `${role}LeftHandle`,
    rightGrip: `${role}RightHandle`,
  };
}

for (const [bow, stroke] of [["anna", "ben"], ["ben", "anna"]] as const)
  for (const full of [false, true])
  test((full ? "refuses the unreachable full stroke for " : "seats ") +
    `${bow} at bow and ${stroke} at stroke through the hull's second drive`, () => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished(() => compiler.close());
    const boat: IMovementModel = movementModel(
      AutoMovieArchetypeDoubleScull.create({ id: "shell", location }),
    );
    const submitted = compiler.replace([boat.declaration]);
    if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
    const crew = { bow: station(bow, "bow"), stroke: station(stroke, "stroke") };
    const rows = AutoMovieMotionHumanAquaticCrew.prepareScull<Instant>({
      hull: "shell", crew, start: "catch", extraction: "extract", end: "nextCatch",
      lean: full ? { catch: 29, finish: 13 } : { catch: 5, finish: 5 },
    });
    const frames: IAutoMoviePerformanceReader.IFrameRequest[] = [];
    for (const member of [crew.bow, crew.stroke]) {
      for (const site of ["seat", "gripLeft", "gripRight"])
        frames.push({ type: "site", performer: member.performer, path: [site] });
      for (const site of [member.seat, member.leftGrip, member.rightGrip])
        frames.push({ type: "site", performer: "shell", path: [site] });
    }
    const prepared = compiler.motion.author.prepare({
      type: "performance",
      id: "double",
      location,
      performers: [shell(boat, full), rower(rows.bow), rower(rows.stroke)],
    }, { frames });
    if (full) {
      assert.ok(!prepared.success);
      assert.ok(prepared.errors.some((error) => error.kind === "reach" && error.segments.includes("site")),
        JSON.stringify(prepared.errors));
      return;
    }
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const reader: IAutoMoviePerformanceReader = prepared.value;
    const instant = (id: string, name: string): number => {
      const anchor = reader.actions.find((action) => action.performer === id)
        ?.instants.find((item) => item.name === name);
      assert.ok(anchor, `${id}.${name}`);
      return anchor.filmSecond;
    };
    const catchTime: number = instant("shell", "catch2");
    const extract: number = instant("shell", "extract2");
    const next: number = instant("shell", "catch3");
    assert.ok(catchTime < extract && extract < next);
    for (const member of [crew.bow, crew.stroke]) {
      const id: string = member.performer;
      assert.deepEqual(["catch", "extract", "nextCatch"].map((name) => instant(id, name)),
        [catchTime, extract, next]);
      const action = reader.actions.find((row) => row.performer === id)!;
      assert.equal(action.entryBase, "seated");
      assert.equal(action.exitBase, "seated");
      const { interval } = action;
      for (const part of ["seat", "leftFoot", "rightFoot", "leftHand", "rightHand"]) {
        const contacts = reader.contacts.filter((contact) =>
          contact.performer === id && contact.part === part && contact.counterpart === "shell" &&
          (!part.endsWith("Hand") || contact.kind === "grip"),
        );
        assert.ok(contacts.some((contact) =>
          interval.start <= contact.start && contact.start <= catchTime &&
          contact.end >= next && contact.end <= interval.end,
        ), `${id}.${part} loses contact`);
      }
      const flexion: number[] = [];
      for (const filmSecond of [catchTime, extract, next, (catchTime + extract) / 2, (extract + next) / 2]) {
        const sample = reader.read({ filmSecond });
        if (!sample.success) assert.fail(JSON.stringify(sample.errors));
        const person = sample.value.performers.find((subject) => subject.id === id)!;
        const hull = sample.value.performers.find((subject) => subject.id === "shell")!;
        for (const [socket, site] of [
          ["seat", member.seat], ["gripLeft", member.leftGrip], ["gripRight", member.rightGrip],
        ] as const) {
          const a: IAutoMovieVector3 = person.frames.find((frame) => frame.path[0] === socket)!.world.translation;
          const b: IAutoMovieVector3 = hull.frames.find((frame) => frame.path[0] === site)!.world.translation;
          assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 0.005, `${id}.${socket} at ${filmSecond}`);
        }
        // An articulated action publishes its displayed clinical angles on
        // the skeleton's spine and chest joints. A clinical entry is optional.
        const joints = person.motion?.pose.joints;
        const lumbar = joints?.find((joint) => joint.bone === "spine");
        const thoracic = joints?.find((joint) => joint.bone === "chest");
        assert.ok(lumbar && thoracic);
        flexion.push((thoracic.flexion ?? 0) + (lumbar.flexion ?? 0));
        for (const limb of ["leftLeg", "rightLeg", "leftArm", "rightArm"]) {
          const goal = person.limbs.find((entry) => entry.limb === limb);
          assert.ok(goal && goal.contacts.length > 0);
          assert.ok(goal.contacts.every((contact) => contact.errorMetres <= 0.001));
        }
      }
      assert.ok(flexion[1]! - flexion[0]! <= -0.5);
      assert.ok(Math.abs(flexion[0]! - 5) <= 1e-12);
      assert.ok(Math.abs(flexion[1]! + 5) <= 1e-12);
      assert.ok(Math.abs(flexion[2]! - 5) <= 1e-12);
      assert.ok(flexion[2]! - flexion[1]! >= 0.5);
    }
  });
