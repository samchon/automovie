import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanTransition } from "../../../../../packages/motions/src/internal/action-placement/prepareHumanTransition";
import {
  preparePosedHumanFrame,
} from "../../../../../packages/motions/src/internal/frame-composition/preparePosedHumanFrame";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { nclose } from "../../internal/nclose";

/**
 * A continuous material seat preserves the incoming root through an
 * inertialized cut. The arm still inherits the outgoing pose and decays.
 *
 * Scenarios:
 *
 * 1. Named and unnamed reads of the same material seat retain the incoming
 *    root. Another point, another carrier and a shorter contact use decay.
 * 2. A floor seat hands over to a material seat when their roots coincide.
 * 3. The same joint offset applies with or without root retention.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes compatible seats, the coincident floor handoff and ordinary joint decay.
 * @evidence contracts/development/testing.md#behavioral-verification Binds the transition of two placed postures with prepared seat windows and observes overlapping and mismatched support at the cut and within the blend.
 * @evidence contracts/development/testing.md#independent-expectations A compatible seat keeps the incoming root (1, 2, 3). Otherwise the transition starts at the outgoing X of 0.75 m. At the cut every arm inherits 10 degrees and has the same offset after 0.2 s regardless of root retention.
 */
export async function test_motions_perform_carry_seat_transition(): Promise<void> {
  const { state, context } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const template: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const incoming: IAutoMovieMotionHumanPosture = {
    ...person.initial,
    root: { x: 1, y: 2, z: 3 },
    joints: { leftUpperArm: [20, 0, 0] },
    limbs: {},
  };
  const pose: IAutoMoviePose = preparePosedHumanFrame(person.performer.body)(
    incoming,
  );
  const material: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: "horse",
    point: "saddle",
  };
  const floor: IAutoMovieMotionHumanContactWindow.ISupport = { kind: "ground" };
  const fits: IAutoMovieMotionHumanComposed.IFits = { leaf: [], carried: {} };
  const cases: readonly [
    string,
    IAutoMovieMotionHumanContactWindow.ISupport,
    number,
    number,
    boolean,
  ][] = [
    ["the same named saddle", material, 0.75, 0.5, true],
    [
      "an unnamed seat on the carrier",
      { kind: "prop", subject: "horse" },
      0.75,
      0.5,
      true,
    ],
    ["another saddle", { ...material, point: "other" }, 0.75, 0.5, false],
    ["another carrier", { ...material, subject: "other" }, 0.75, 0.5, false],
    ["a coincident floor seat", floor, 1, 0.5, true],
    ["a separated floor seat", floor, 0.75, 0.5, false],
    ["a seat that releases during the blend", material, 0.75, 0.4, false],
  ];
  function flexion(read: IAutoMoviePose): number {
    return read.joints.find(({ bone }) => bone === "leftUpperArm")!.flexion!;
  }
  let expected: number | undefined;
  for (const [name, before, sourceX, end, retained] of cases) {
    const outgoing: IAutoMovieMotionHumanPosture = {
      ...incoming,
      root: { ...incoming.root, x: sourceX },
      joints: { leftUpperArm: [10, 0, 0] },
    };
    const source: IAutoMovieMotionHumanSegment = {
      ...template,
      end: 0.25,
      composed: {
        ...template.composed,
        read: () => ({ posture: outgoing, fits }),
      },
    };
    const contact: IAutoMovieMotionHumanPreparedContact = {
      part: "seat",
      kind: "seat",
      start: 0.25,
      end,
      support: material,
    };
    const transition = prepareHumanTransition(
      person,
      source,
      {
        ...template,
        offset: 0,
        entryTime: 0.25,
        context: {
          ...context,
          entry: {
            ...context.entry,
            base: { kind: "seated" },
            supports: [{ part: "seat", kind: "seat", support: before }],
          },
        },
        motion: { ...template.motion, end: 1, contacts: [contact] },
        composed: {
          ...template.composed,
          leaf: () => ({ posture: incoming, fits }),
        },
      },
      { kind: "inertialize", blend: 0.25 },
    );
    const atCut: IAutoMoviePose = transition.offset!(0, pose);
    const during: IAutoMoviePose = transition.offset!(0.2, pose);
    const joint: number = flexion(during);
    expected ??= joint;
    TestValidator.predicate(
      name,
      nclose(atCut.root!.translation.x, retained ? 1 : sourceX, 1e-9) &&
        (during.root === pose.root) === retained &&
        nclose(flexion(atCut), 10, 1e-9) &&
        joint > 10 &&
        joint < 20 &&
        nclose(joint, expected, 1e-9),
    );
  }
}
