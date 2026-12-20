import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { vclose } from "@automovie/config";

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { heldToolContext } from "../../../../internal/test/motions/heldToolContext";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanTrace,
} from "../../../../index";

/** A polyline in a level frame at the tool's tip: 15 mm across, then 30 mm on. */
const PATH: IAutoMovieMotionHumanTracePolyline = {
  type: "polyline",
  points: [
    { x: 0, y: 0, z: 0 },
    { x: 0.015, y: 0, z: 0 },
    { x: 0.015, y: 0, z: 0.03 },
  ],
};
const SPEED = 0.06;

/** Compile one declared trace over the entered body on the given phases and show its pose. */
function show<Phase extends string>(
  context: IAutoMovieMotionHumanActionContext,
  body: IAutoMovieMotionHumanBody,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
  operation: "traceSwipe" | "traceAlong",
  operand: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
) {
  const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
    AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: AutoMovieMotionHumanPhases.sequenceResult<Phase>({ phases }),
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation, index: 0 }],
      policy: {},
    })(context, { operands: [operand] }),
  );
  const inputs = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const event = (name: string): number => {
    const found = motion.events.find((candidate) => candidate.name === name);
    assert.ok(found !== undefined, `missing event ${name}`);
    return found.time;
  };
  return {
    motion,
    event,
    pose: (time: number) =>
      display(
        read(
          time,
          inputs.map((input) => requireMotionValue(input(time))),
          undefined,
          context.entry.posture,
        ),
      ),
  };
}

/** Where the right hand's tool tip shows: 25 mm out of the wrist, as carried. */
function tipOf(
  body: IAutoMovieMotionHumanBody,
): (pose: ReturnType<ReturnType<typeof show>["pose"]>) => IAutoMovieVector3 {
  const bones = body.poseResolution.prepareBones(["rightHand"]);
  return (pose) => {
    const wrist: IAutoMovieResolvedBone =
      bones.map(pose)[AutoMovieGeometryBoneIndex.rightHand]!;
    return AutoMovieGeometryRigidTransform.prepareCompose({
      position: wrist.worldPosition,
      rotation: wrist.worldRotation,
    })({ position: { x: 0, y: -0.025, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } })
      .position;
  };
}

function offset(point: IAutoMovieVector3, step: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: point.x + step.x, y: point.y + step.y, z: point.z + step.z };
}

describe("AutoMovieMotionHumanTrace", () => {
  test("swipe declares an index-pad stroke whose compiled pad crosses the screen between its two shares with one bearing contact", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const screen: IAutoMovieRigidTransform = {
      position: { x: -0.15, y: 0.75 * body.measure.stature, z: 0.35 },
      rotation: { x: 0, y: Math.sin(Math.PI / 12), z: 0, w: Math.cos(Math.PI / 12) },
    };
    const tablet: IAutoMovieMotionHumanProp = {
      subject: "tablet",
      fixed: true,
      frame: { position: screen.position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: {},
      affordances: [
        {
          id: "glass",
          kind: "surface",
          frame: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: screen.rotation,
            scale: { x: 1, y: 1, z: 1 },
          },
          extent: null,
          width: 0.18,
          depth: 0.12,
        },
      ],
    };
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { props: [tablet] });
    const declared = AutoMovieMotionHumanTrace.swipe<"approach" | "swipe" | "release" | "withdrawn" | "start" | "end">({
      at: ["swipe", "release"],
      side: "right",
      screen: { type: "site", entity: "tablet", site: "glass" },
      from: 0.04 / 0.18,
      to: -0.04 / 0.18,
    });
    assert.equal(declared.type, "traceSwipe");
    const shown = show(context, body, [
      { name: "approach", length: 0.2, fixed: true },
      { name: "swipe", length: 0.4, fixed: true },
      { name: "release", length: 0.3, fixed: true },
      { name: "withdrawn", length: 0, event: false },
    ], "traceSwipe", declared);
    const contacts = shown.motion.contacts.filter((contact) => contact.part === "rightHand");
    assert.equal(contacts.length, 1);
    const contact = contacts[0]!;
    assert.equal(contact.kind, "bear");
    assert.equal(contact.region, "indexPadRight");
    assert.ok(contact.support.kind === "prop" && contact.support.subject === "tablet");
    const opening: number = shown.event("swipe");
    const closing: number = shown.event("release");
    assert.ok(Math.abs(contact.start - opening / shown.motion.end) < 1e-12);
    assert.ok(Math.abs(contact.end - closing / shown.motion.end) < 1e-12);
    // The pad sits 40 mm right of the screen's centre at the opening and 40 mm left at the closing.
    const pad = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexPad");
    const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(screen);
    for (const [time, x] of [[opening, 0.04], [closing, -0.04]] as const)
      vclose(local(pad(shown.pose(time)).point), { x, y: 0, z: 0 }, AutoMovieCoreFilmTolerance.SITE);
  });

  test("tool and length declare a held tool's tip drawing the polyline from the stroke's start in the seconds its pace takes", async () => {
    const fixture = await heldToolContext();
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = fixture.context({});
    const stroke: IAutoMovieMotionHumanPartTraceAlong<"approach" | "stroke" | "start" | "end"> =
      AutoMovieMotionHumanTrace.tool<"approach" | "stroke" | "start" | "end">({
        start: "stroke",
        end: "end",
        effector: { type: "held", prop: "tool", site: "tip" },
        path: PATH,
        frame: fixture.surface,
        speed: SPEED,
      });
    assert.equal(stroke.type, "traceAlong");
    const length = AutoMovieMotionHumanTrace.length(stroke as IAutoMovieMotionHumanPartTraceAlong);
    assert.deepEqual(length, { type: "operation", operation: stroke });
    const shown = show(context, body, [
      { name: "approach", length: 0.2, fixed: true },
      { name: "stroke", length },
    ], "traceAlong", stroke);
    const start: number = shown.event("stroke");
    // 45 mm of polyline at 60 mm/s cannot take less than 0.75 s.
    assert.ok(shown.motion.end - start >= 0.045 / SPEED - 1e-9, `${shown.motion.end - start}`);
    const tip = tipOf(body);
    const origin: IAutoMovieVector3 = fixture.surface.transform.position;
    vclose(tip(shown.pose(start)), origin, AutoMovieCoreFilmTolerance.SITE);
    vclose(tip(shown.pose(shown.motion.end)), offset(origin, PATH.points.at(-1)!), AutoMovieCoreFilmTolerance.SITE);
  });

  test("length gives a longer path a longer phase at the same pace", async () => {
    const fixture = await heldToolContext();
    const context: IAutoMovieMotionHumanActionContext = fixture.context({});
    const end = (path: IAutoMovieMotionHumanTracePolyline): number => requireMotionValue(
      AutoMovieMotionCompiler.human<"stroke">({
        type: "human",
        timing: AutoMovieMotionHumanPhases.sequenceResult<"stroke">({
          phases: [{
            name: "stroke",
            length: AutoMovieMotionHumanTrace.length(AutoMovieMotionHumanTrace.along({
              start: "start",
              end: "end",
              effector: { type: "held", prop: "tool", site: "tip" },
              path,
              frame: fixture.surface,
              speed: SPEED,
            })),
          }],
        }),
        base: { type: "entered", props: {} },
        parts: [],
        policy: {},
      })(context),
    ).end;
    const short: number = end(PATH);
    const long: number = end({ type: "polyline", points: [...PATH.points, { x: 0, y: 0, z: 0.03 }] });
    assert.ok(long > short, `${long} vs ${short}`);
  });

  test("along declares an effector that the compiled body brings to the path's end by the instant the trace ends at", async () => {
    const fixture = await heldToolContext();
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = fixture.context({});
    const declared = AutoMovieMotionHumanTrace.along<"approach" | "stroke" | "start" | "end">({
      effector: { type: "held", prop: "tool", site: "tip" },
      path: PATH,
      frame: fixture.surface,
      start: "stroke",
      end: "end",
    });
    assert.equal(declared.type, "traceAlong");
    const shown = show(context, body, [
      { name: "approach", length: 0.2, fixed: true },
      { name: "stroke", length: 1, fixed: true },
    ], "traceAlong", declared);
    const tip = tipOf(body);
    vclose(tip(shown.pose(shown.event("stroke"))), fixture.surface.transform.position, AutoMovieCoreFilmTolerance.SITE);
    vclose(
      tip(shown.pose(shown.motion.end)),
      offset(fixture.surface.transform.position, PATH.points.at(-1)!),
      AutoMovieCoreFilmTolerance.SITE,
    );
  });

  test("amplitude returns a fresh nominal trace range with its path scatter", (): void => {
    const range: Parameters<typeof AutoMovieMotionHumanTrace.amplitude>[0] = {
      key: "test.amplitude", novice: 1, elite: 1, unit: "",
      source: { type: "provisional", missing: "Synthetic range used only to test copy isolation" },
      scatter: [0.1, 0.05],
    };
    const first = AutoMovieMotionHumanTrace.amplitude(range);
    assert.equal(first.novice, 1);
    assert.equal(first.elite, 1);
    assert.equal(first.axis, "path");
    assert.deepEqual(first.scatter, [0.1, 0.05]);
    first.novice = 0.5;
    const second = AutoMovieMotionHumanTrace.amplitude(range);
    assert.equal(second.novice, 1);
    assert.notEqual(first, second);
  });
});
