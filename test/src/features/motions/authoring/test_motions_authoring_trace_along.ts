import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrace } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrace";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieMotionHumanTrace.along` holds a hand surface on its path at every
 * second of its window: the path's first point at the window's opening, its
 * last at the close, and a point on the straight segment between them on the
 * way, in a world frame; it refuses a window shorter than the path's
 * time-optimal timing, a repeated point, a point beyond the arm and an effector
 * that is not a hand surface. `start` is the path's first point in its frame.
 *
 * Scenarios, on a standing performer facing +Z and a two-point path 0.2 m long
 * across the body at chest height ahead of the right shoulder:
 *
 * 1. Over a 1 s window the part writes the right arm alone, from the window's
 *    opening to its close, and reports the two rate-limit defaults and the
 *    surface tolerance.
 * 2. The right index fingertip's goal lies on the first point at the opening,
 *    on the last point moved by the pass's reported size (`trace.amplitude`,
 *    about the first point) at the close, and on that segment at the middle.
 * 3. `start` is an offset of the frame at the first point, and `length` at
 *    0.05 m/s is the 0.2 m path's 4 s, a window `along` admits.
 * 4. A 10 ms window is refused on `to`, with a positive least window.
 * 5. A repeated point is refused on `path.points[1]`.
 * 6. A point 3 m away, over a window long enough to travel to it, is refused
 *    on `reach`.
 * 7. A pace of zero is refused by `length` on `speed`.
 * 8. A foot effector is refused on `effector`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the channel, the endpoints, the straight segment and each refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the part from a performer's phases, writes its primitive at three seconds and reads the arm goal's effector point; calls each refusal path.
 * @evidence contracts/development/testing.md#independent-expectations A straight two-point path keeps every point on its segment, and scaling it about its first point keeps it on its line; the window's ends are the path's ends by construction; 3 m exceeds any adult arm.
 */
export async function test_motions_authoring_trace_along(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "trace", length: 1, fixed: true },
        { name: "after", length: 0.5, still: true },
      ],
    },
  );
  const origin: IAutoMovieVector3 = {
    x: -0.15,
    y: 0.75 * body.measure.stature,
    z: 0.35,
  };
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const first: IAutoMovieVector3 = { x: 0.1, y: 0, z: 0 };
  const last: IAutoMovieVector3 = { x: -0.1, y: 0, z: 0 };
  const path: IAutoMovieMotionHumanTracePolyline = {
    type: "polyline",
    points: [first, last],
  };
  function along(
    props: Partial<IAutoMovieMotionHumanTrace.IAlong<string>>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanTrace.along(context, {
      phases,
      effector: { type: "hand", side: "right", surface: "indexTip" },
      path,
      frame,
      from: "trace",
      to: "after",
      ...props,
    });
  }
  const part: IAutoMovieMotionHumanAuthoring.IPart = along({});
  const primitive: IAutoMovieMotionHumanPrimitive = part.primitives[0]!;
  TestValidator.predicate(
    "one primitive on the right arm over the window, the rate limits reported",
    part.primitives.length === 1 &&
      primitive.channels.length === 1 &&
      primitive.channels[0] === "rightArm" &&
      primitive.from === phases.at("trace") &&
      primitive.to === phases.at("after") &&
      part.defaults.map((u) => u.key).join() ===
        "trace.velocity,trace.acceleration,contact.touch",
  );

  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const before: IAutoMovieMotionHumanPrimitive.Reader = (): IAutoMovieMotionHumanPosture => entry;
  primitive.prepare?.(before);
  function tip(seconds: number): IAutoMovieVector3 {
    const goal: IAutoMovieHumanLimbGoal = primitive.write(entry, seconds, before).limbs.rightArm!;
    return AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(goal.rotation!, goal.contact!),
    );
  }
  // The frame is unturned, so a point of it is its origin plus the point.
  function world(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(origin, local);
  }
  const middle: IAutoMovieVector3 = tip((phases.at("trace") + phases.at("after")) / 2);
  // The pass is drawn at its reported size about the first point.
  const size: number = part.variations!.find((u) => u.key === "trace.amplitude")!.value;
  const a: IAutoMovieVector3 = world(first);
  const b: IAutoMovieVector3 = world(
    AutoMovieEngineVector3.add(
      first,
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(last, first), size),
    ),
  );
  const run: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const t: number =
    AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(middle, a), run) /
    AutoMovieEngineVector3.dot(run, run);
  TestValidator.predicate(
    "the fingertip starts on the first point, ends on the last and stays on the segment",
    vclose(tip(phases.at("trace")), a) &&
      vclose(tip(phases.at("after")), b) &&
      t > 0 &&
      t < 1 &&
      vclose(middle, AutoMovieEngineVector3.add(a, AutoMovieEngineVector3.scale(run, t))),
  );

  const start: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanTrace.start(context, {
    path,
    frame,
  });
  TestValidator.predicate(
    "start is the first point in the frame",
    start.type === "offset" && start.of === frame && vclose(start.transform.position, first),
  );
  // 0.2 m at 0.05 m/s is 4 s, longer than the path's time-optimal timing.
  const sized: number = AutoMovieMotionHumanTrace.length(context, {
    path,
    frame,
    speed: 0.05,
  });
  TestValidator.predicate("length is the path over the speed", nclose(sized, 4));
  TestValidator.predicate(
    "a window of that length is admitted",
    refused(() =>
      along({
        phases: AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            { name: "trace", length: sized, fixed: true },
            { name: "after", length: 0.5, still: true },
          ],
        }),
      }),
    ) === undefined,
  );

  function refused(make: () => unknown): string | undefined {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      (): void => {
        // A reach is refused when the part is prepared on the posture so far.
        const made: IAutoMovieMotionHumanAuthoring.IPart =
          make() as IAutoMovieMotionHumanAuthoring.IPart;
        made.primitives[0]?.prepare?.(before);
      },
    );
    return refusal === null ? undefined : `${refusal.kind}:${refusal.axis}`;
  }
  const short: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "trace", length: 0.01, fixed: true },
      { name: "after", length: 0.5, still: true },
    ],
  });
  TestValidator.equals(
    "a 10 ms window",
    refused(() => along({ phases: short })),
    "parameter:to",
  );
  TestValidator.equals(
    "a repeated point",
    refused(() => along({ path: { type: "polyline", points: [first, first, last] } })),
    "parameter:path.points[1]",
  );
  // A window long enough for the 3 m segment, so only the reach refuses.
  const long: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "trace", length: 5, fixed: true },
      { name: "after", length: 0.5, still: true },
    ],
  });
  TestValidator.equals(
    "a point beyond the arm",
    refused(() =>
      along({
        phases: long,
        path: { type: "polyline", points: [first, { x: 0, y: 0, z: 3 }] },
      }),
    ),
    "reach:path.points[1]",
  );
  TestValidator.equals(
    "a pace that is not positive",
    refused(() => AutoMovieMotionHumanTrace.length(context, { path, frame, speed: 0 })),
    "parameter:speed",
  );
  TestValidator.equals(
    "a foot",
    refused(() => along({ effector: { type: "foot", side: "right" } })),
    "parameter:effector",
  );
}
