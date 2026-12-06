import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../features/internal/nclose";
import { vclose } from "../../../../features/internal/vclose";

/** Shared keyboard, clock and displayed keystroke checks. */
export namespace typingWitness {
  /** Read the composed part at its events and at displayed frame times. */
  export function verifyTyping(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IType<Instant>,
    timing: IAutoMovieMotionHumanHand.ITypeMeasure,
    home: IAutoMovieVector3,
    keys: readonly IKey[],
  ): void {
    const { body }: IAutoMovieMotionHumanActionContext = context;
    const { phases }: IAutoMovieMotionHumanHand.IType<Instant> = props;
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.type(
      context,
      props,
    );
    const base: boolean = props.placement === "base";
    TestValidator.equals(
      "a typing base carries the entry plants",
      part.contacts.map(({ part, kind }) => [part, kind] as const),
      base
        ? [
            ["leftFoot", "plant"],
            ["rightFoot", "plant"],
          ]
        : [],
    );

    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: base
          ? part
          : AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: base ? [] : [part],
      });
    TestValidator.equals(
      "the composed plan retains both entry plants",
      plan.contacts.map(({ part, kind }) => [part, kind] as const),
      [
        ["leftFoot", "plant"],
        ["rightFoot", "plant"],
      ],
    );
    TestValidator.predicate(
      "the entry plants span the action",
      plan.contacts.every(
        ({ start, end }): boolean => nclose(start, 0) && nclose(end, 1),
      ),
    );
    const events: readonly IAutoMovieMotionEvent[] = plan.events;
    TestValidator.equals(
      "the composed plan emits exactly one numbered press per key",
      events.map(({ name }) => name),
      keys.map((_, i: number) => `press${i + 1}`),
    );
    const start: number = phases.time(props.start);
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    const poseAt = (time: number): IAutoMoviePose =>
      display(read(time, [], undefined, context.entry.posture));
    const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
    const tips = sides.flatMap((side) =>
      (["thumbTip", "indexTip", "middleTip", "ringTip", "littleTip"] as const).map(
        (digit) => ({
          side,
          name: `${side} ${digit}`,
          read: AutoMovieMotionHumanHandFrame.prepareOfPose(body, side, digit),
        }),
      ),
    );
    const feet = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
    const unmoved = tips.filter(
      ({ side }) =>
        props.hands !== undefined && props.hands !== "both" && side !== props.hands,
    );
    const stillTips = unmoved.map(({ read }) => read(context.entry.pose).point);
    if (start > 0) {
      const before: IAutoMoviePose = poseAt(start / 2);
      TestValidator.predicate(
        "the fingertips hold their entry positions before typing",
        tips.every(({ read }) =>
          vclose(
            read(before).point,
            read(context.entry.pose).point,
            AutoMovieEngineFilmTolerance.RIGID,
          ),
        ),
      );
    }
    const clearance: (pose: IAutoMoviePose) => number =
      prepareDigitClearance(body);
    for (
      let frame: number = Math.ceil(start * 30);
      frame / 30 <= phases.end;
      ++frame
    ) {
      const pose: IAutoMoviePose = poseAt(frame / 30);
      const bones: IAutoMovieResolvedBones = feet.map(pose);
      TestValidator.predicate(
        `both feet stay at their entry plants at frame ${frame}`,
        sides.every((side: AutoMovieHumanSide): boolean =>
          vclose(
            bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition,
            context.entry.feet[side].ankle,
            AutoMovieEngineFilmTolerance.SITE,
          ),
        ),
      );
      if (unmoved.length !== 0)
        TestValidator.predicate(
          `the idle fingertips stay at their entry positions at frame ${frame}`,
          unmoved.every(({ read }, i) =>
            vclose(
              read(pose).point,
              stillTips[i]!,
              AutoMovieEngineFilmTolerance.RIGID,
            ),
          ),
        );
      TestValidator.predicate(
        `digit self-clearance at frame ${frame}`,
        clearance(pose) >= -AutoMovieEngineFilmTolerance.SELF,
      );
    }
    for (const [i, key] of [...keys.entries()].reverse()) {
      const event: IAutoMovieMotionEvent = events[i]!;
      TestValidator.predicate(
        `${event.name} occurs at the measured second on the action clock`,
        nclose(event.time, start + timing.times[i]!),
      );
      const pose: IAutoMoviePose = poseAt(event.time);
      const target: IAutoMovieVector3 = {
        x: home.x + key.x * PITCH,
        y: home.y - 0.004,
        z: home.z + key.z * PITCH,
      };
      const touching: string[] = tips
        .filter(({ read }) => {
          const point: IAutoMovieVector3 = read(pose).point;
          return (
            point.y <= target.y + AutoMovieEngineFilmTolerance.RIGID &&
            AutoMovieEngineVector3.distance(point, target) <=
              AutoMovieEngineFilmTolerance.SITE
          );
        })
        .map(({ name }) => name);
      TestValidator.equals(
        `${event.name} is pressed below the key top by exactly the assigned fingertip`,
        touching,
        [`${key.side} indexTip`],
      );
      TestValidator.predicate(
        `${event.name} has digit self-clearance at contact`,
        clearance(pose) >= -AutoMovieEngineFilmTolerance.SELF,
      );
      poseAt(start);
      const replay: IAutoMoviePose = poseAt(event.time);
      TestValidator.predicate(
        `${event.name} replays after an earlier sample`,
        tips.every(({ read }) =>
          vclose(read(replay).point, read(pose).point, 1e-9),
        ),
      );
    }
  }

  /** Fixture keyboard at standing elbow height, with its front facing the typist. */
  export function keyboardAt(body: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanProp {
    return {
      subject: "keyboard",
      frame: {
        position: {
          x: 0,
          y: body.measure.shoulderHeight - body.measure.upperArm - 0.005,
          z:
            body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!.z +
            body.measure.forearm +
            0.5 * body.measure.hand,
        },
        rotation: { x: 0, y: 1, z: 0, w: 0 },
      },
      points: {},
      affordances: [
        {
          id: "homeRow",
          kind: "surface",
          frame: AutoMovieEngineTransform.identity(),
          extent: null,
        },
        {
          id: "keys",
          kind: "surface",
          frame: AutoMovieEngineTransform.identity(),
          extent: null,
          width: 0.25,
        },
      ],
    };
  }

  /** Author room for the key clock without emitting ambient phase events. */
  export function typingPhases(
    context: IAutoMovieMotionHumanActionContext,
    duration: number,
    lead: number,
  ): IAutoMovieMotionHumanPhases<Instant> {
    return AutoMovieMotionHumanPhases.sequence<"lead" | "typing">(context, {
      phases: [
        { name: "lead", length: lead, fixed: true, event: false },
        { name: "typing", length: duration, fixed: true, event: false },
      ],
    });
  }

  /** Clock marks delimiting the lead-in and the typing passage. */
  export type Instant = "start" | "lead" | "typing" | "end";

  /** Measure the least signed capsule distance between any two distinct digits. */
  function prepareDigitClearance(
    body: IAutoMovieMotionHumanBody,
  ): (pose: IAutoMoviePose) => number {
    const capsules: ICapsule[] = [];
    for (const segment of body.colliders.segments) {
      const digit: string | undefined =
        /^(?:left|right)(?:Thumb|Index|Middle|Ring|Little)/.exec(
          segment.bone,
        )?.[0];
      if (digit === undefined) continue;
      const compose = AutoMovieEngineRigidTransform.prepareCompose({
        position: segment.offset,
        rotation: segment.rotation,
      });
      for (const shape of segment.shapes) {
        if (shape.kind !== "capsule") continue;
        const point = AutoMovieEngineRigidTransform.preparePoint(
          compose(shape.transform),
        );
        capsules.push({
          digit,
          bone: segment.bone as AutoMovieHumanoidBone,
          from: point({ x: 0, y: -shape.halfLength, z: 0 }),
          to: point({ x: 0, y: shape.halfLength, z: 0 }),
          radius: shape.radius,
        });
      }
    }
    TestValidator.equals(
      "colliders cover all digits",
      new Set(capsules.map(({ digit }) => digit)).size,
      10,
    );
    const bones = body.poseResolution.prepareBones(
      capsules.map(({ bone }) => bone),
    );
    return (pose: IAutoMoviePose): number => {
      const frames: IAutoMovieResolvedBones = bones.map(pose);
      const axes: readonly ICapsule[] = capsules.map((capsule): ICapsule => {
        const frame: IAutoMovieResolvedBone =
          frames[AutoMovieEngineBoneIndex[capsule.bone]]!;
        const place = AutoMovieEngineRigidTransform.preparePoint({
          position: frame.worldPosition,
          rotation: frame.worldRotation,
        });
        return { ...capsule, from: place(capsule.from), to: place(capsule.to) };
      });
      let least: number = Infinity;
      for (const [i, a] of axes.entries())
        for (const b of axes.slice(i + 1))
          if (a.digit !== b.digit)
            least = Math.min(
              least,
              AutoMovieEngineMath.segmentSegmentDistance(
                a.from,
                a.to,
                b.from,
                b.to,
              ) -
                a.radius -
                b.radius,
            );
      return least;
    };
  }

  interface IKey {
    side: AutoMovieHumanSide;
    x: number;
    z: number;
  }

  interface ICapsule {
    digit: string;
    bone: AutoMovieHumanoidBone;
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;
    radius: number;
  }

  /** Metres per key, the ISO/IEC 9995 keyboard pitch. */
  const PITCH: number = 0.01905;
}
