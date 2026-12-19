import { vclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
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
import { prepareHumanAuthoringResult } from "../../../../internal/part-composition/prepareHumanAuthoringResult";
import { preparedMotion } from "../../../../internal/test/motions/preparedMotion";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { AutoMovieMotionHumanHandFrame } from "../hand/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanFrame } from "../pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrace } from "./AutoMovieMotionHumanTrace";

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

function strokeClock(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPhases<string> {
  return requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "approach", length: 0.2, fixed: true },
        { name: "stroke", length: 1, fixed: true },
      ],
    }),
  );
}

/** The displayed pose of one prepared part at a second of its clock. */
function show(
  context: IAutoMovieMotionHumanActionContext,
  body: IAutoMovieMotionHumanBody,
  phases: IAutoMovieMotionHumanPhases<string>,
  part: IAutoMovieMotionHumanPreparedPart,
) {
  const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
    prepareHumanAuthoringResult(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    }),
  );
  const inputs = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  return {
    motion,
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
      bones.map(pose)[AutoMovieCoreBoneIndex.rightHand]!;
    return AutoMovieCoreRigidTransform.prepareCompose({
      position: wrist.worldPosition,
      rotation: wrist.worldRotation,
    })({ position: { x: 0, y: -0.025, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } })
      .position;
  };
}

function offset(point: IAutoMovieVector3, step: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: point.x + step.x, y: point.y + step.y, z: point.z + step.z };
}

describe("trace commands prepared in a context", () => {
  test("A swipe puts the index pad on the screen's two points with one bearing contact between its instants", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const screen: IAutoMovieRigidTransform = {
      position: { x: -0.15, y: 0.75 * body.measure.stature, z: 0.35 },
      rotation: {
        x: 0,
        y: Math.sin(Math.PI / 12),
        z: 0,
        w: Math.cos(Math.PI / 12),
      },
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
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { props: [tablet] },
    );
    const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [
          { name: "approach", length: 0.2, fixed: true },
          { name: "swipe", length: 0.4, fixed: true },
          { name: "release", length: 0.3, fixed: true },
          { name: "withdrawn", length: 0, event: false },
        ],
      }),
    );
    const shown = show(
      context,
      body,
      phases,
      requireMotionValue(
        AutoMovieMotionHumanTrace.swipe(context, {
          phases,
          at: ["swipe", "release"],
          side: "right",
          screen: { type: "site", entity: "tablet", site: "glass" },
          from: 0.04 / 0.18,
          to: -0.04 / 0.18,
        }),
      ),
    );
    const contacts = shown.motion.contacts.filter(
      (contact) => contact.part === "rightHand",
    );
    assert.equal(contacts.length, 1);
    const contact = contacts[0]!;
    assert.equal(contact.kind, "bear");
    assert.equal(contact.region, "indexPadRight");
    assert.ok(contact.support.kind === "prop" && contact.support.subject === "tablet");
    const opening: number = phases.time("swipe");
    const closing: number = phases.time("release");
    assert.equal(contact.start, opening / shown.motion.end);
    assert.equal(contact.end, closing / shown.motion.end);

    const pad = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexPad");
    const local = AutoMovieCoreRigidTransform.prepareLocalPoint(screen);
    for (const [time, x] of [
      [opening, 0.04],
      [closing, -0.04],
    ] as const)
      vclose(
        local(pad(shown.pose(time)).point),
        { x, y: 0, z: 0 },
        AutoMovieCoreFilmTolerance.SITE,
      );
  });

  test("A held tool's tip draws the polyline from the stroke's start in the seconds its length states", async () => {
    const fixture = await heldToolContext();
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = fixture.context({});
    const phases: IAutoMovieMotionHumanPhases<string> = strokeClock(context);
    const seconds: number = requireMotionValue(
      AutoMovieMotionHumanTrace.length(context, {
        path: PATH,
        frame: fixture.surface,
        speed: SPEED,
      }),
    );
    // 45 mm of polyline at 60 mm/s cannot take less than 0.75 s.
    assert.ok(seconds >= 0.045 / SPEED);
    const shown = show(
      context,
      body,
      phases,
      requireMotionValue(
        AutoMovieMotionHumanTrace.tool(context, {
          phases,
          start: "stroke",
          effector: { type: "held", prop: "tool", site: "tip" },
          path: PATH,
          frame: fixture.surface,
          speed: SPEED,
        }),
      ),
    );
    const tip = tipOf(body);
    const origin: IAutoMovieVector3 = fixture.surface.transform.position;
    const start: number = phases.time("stroke");
    vclose(tip(shown.pose(start)), origin, AutoMovieCoreFilmTolerance.SITE);
    vclose(
      tip(shown.pose(start + seconds)),
      offset(origin, PATH.points.at(-1)!),
      AutoMovieCoreFilmTolerance.SITE,
    );
  });

  test("A traced effector reaches the path's end by the instant the trace ends at", async () => {
    const fixture = await heldToolContext();
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = fixture.context({});
    const phases: IAutoMovieMotionHumanPhases<string> = strokeClock(context);
    const shown = show(
      context,
      body,
      phases,
      requireMotionValue(
        AutoMovieMotionHumanTrace.along(context, {
          phases,
          effector: { type: "held", prop: "tool", site: "tip" },
          path: PATH,
          frame: fixture.surface,
          start: "stroke",
          end: "end",
        }),
      ),
    );
    vclose(
      tipOf(body)(shown.pose(phases.time("end"))),
      offset(fixture.surface.transform.position, PATH.points.at(-1)!),
      AutoMovieCoreFilmTolerance.SITE,
    );
  });

  test("A longer path takes longer, and a pace that is not positive is refused by speed", async () => {
    const fixture = await heldToolContext();
    const context: IAutoMovieMotionHumanActionContext = fixture.context({});
    const phases: IAutoMovieMotionHumanPhases<string> = strokeClock(context);
    const short: number = requireMotionValue(
      AutoMovieMotionHumanTrace.length(context, {
        path: PATH,
        frame: fixture.surface,
        speed: SPEED,
      }),
    );
    const long: number = requireMotionValue(
      AutoMovieMotionHumanTrace.length(context, {
        path: { type: "polyline", points: [...PATH.points, { x: 0, y: 0, z: 0.03 }] },
        frame: fixture.surface,
        speed: SPEED,
      }),
    );
    assert.ok(long > short);
    for (const refused of [
      AutoMovieMotionHumanTrace.length(context, {
        path: PATH,
        frame: fixture.surface,
        speed: 0,
      }),
      AutoMovieMotionHumanTrace.tool(context, {
        phases,
        start: "stroke",
        effector: { type: "held", prop: "tool", site: "tip" },
        path: PATH,
        frame: fixture.surface,
        speed: 0,
      }),
    ]) {
      const finding = readMotionFinding(refused);
      assert.equal(finding.kind, "parameter");
      assert.equal(finding.axis, "speed");
    }
  });
});

describe("trace variation and path start", () => {
  /** amplitude returns a fresh nominal range carrying the authored scatter. */
  test("amplitude returns a fresh nominal trace range with its path scatter", (): void => {
    const first = AutoMovieMotionHumanTrace.amplitude();
    assert.equal(first.novice, 1);
    assert.equal(first.elite, 1);
    assert.equal(first.axis, "path");
    assert.deepEqual(first.scatter, [0.1, 0.05]);
    first.novice = 0.5;
    const second = AutoMovieMotionHumanTrace.amplitude();
    assert.equal(second.novice, 1);
    assert.notEqual(first, second);
  });

  /** start returns the path's first point as an offset in its own live frame. */
  test("start reads the polyline's first point in the path's world frame", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const frame: IAutoMovieMotionFrameTarget = {
      type: "world",
      transform: {
        position: { x: 1, y: 2, z: 3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const result = AutoMovieMotionHumanTrace.start(context, {
      path: {
        type: "polyline",
        points: [
          { x: 0.1, y: 0.2, z: 0.3 },
          { x: 1.1, y: 0.2, z: 0.3 },
        ],
      },
      frame,
    });
    assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
    const target = result.value;
    assert.equal(target.type, "offset");
    if (target.type === "offset") {
      assert.deepEqual(target.transform.position, { x: 0.1, y: 0.2, z: 0.3 });
      assert.deepEqual(target.of, frame);
    }
  });
});
