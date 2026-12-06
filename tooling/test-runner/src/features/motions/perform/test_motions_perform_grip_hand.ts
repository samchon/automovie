import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_CHANNEL_ORDER } from "../../../../../../packages/motions/src/internal/action-channels/HUMAN_CHANNEL_ORDER";
import {
  prepareHumanPerformanceBones,
} from "../../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceBones";
import {
  prepareHumanPerformanceHand,
} from "../../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceHand";
import { composeHumanSegment } from "../../../../../../packages/motions/src/internal/part-composition/composeHumanSegment";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import { preparedMotion } from "../../../support/motions/preparedMotion";
import { qclose } from "../../../support/numeric/qclose";
import { vclose } from "../../../support/numeric/vclose";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../support/motions/indexHumanPerformanceView";

/**
 * The displayed grip frame reads the holder's socket at the requested second.
 *
 * Scenarios:
 *
 * 1. From 0.2 to 1.6 s the grip frame matches the material point projected
 *    from the displayed wrist bone and uses its rotation.
 * 2. A query past the film holds the last displayed socket.
 * 3. A replacement second action with an identical entry keeps the preceding
 *    socket and the shared entry, then moves the socket with its root.
 * 4. The action boundary remains readable at the adjacent clock values.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the socket projection, held film end, stable entry and adjacent times.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the prepared hand with independent bone projections and compares two separately composed performances.
 * @evidence contracts/development/testing.md#independent-expectations Translating the replacement's root by 0.04 t³ moves its socket by 5 mm at t = 0.5 s. Before the common entry both performances read the same preceding segment.
 */
export async function test_motions_perform_grip_hand(): Promise<void> {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const { gripRight } = person.performer.body.surfaces.sockets;
  const index: number = AutoMovieEngineBoneIndex[gripRight.bone];
  const project =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      gripRight,
    );
  const bones = prepareHumanPerformanceBones(state, "actor", [
    gripRight.bone,
  ]);
  const hand = prepareHumanPerformanceHand(state, "actor", "right");
  for (let k: number = 2; k <= 16; ++k) {
    const t: number = k / 10;
    const bone: IAutoMovieResolvedBone = bones(t)[index]!;
    const actual: IAutoMovieRigidTransform = hand(t);
    TestValidator.predicate(
      `the displayed grip socket at ${t} s`,
      vclose(actual.position, project(bone), 1e-9) &&
        qclose(actual.rotation, bone.worldRotation, 1e-9),
    );
  }
  TestValidator.predicate(
    "the socket holds at the film's end",
    vclose(hand(state.end + 3).position, hand(state.end).position, 1e-9) &&
      qclose(hand(state.end + 3).rotation, hand(state.end).rotation, 1e-9),
  );

  const first: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const tail: IAutoMovieMotionHumanSegment = person.segments[1]!;
  const join: number = tail.entryTime;
  const entry: IAutoMovieMotionHumanPosture = tail.composed.read(join).posture;
  const changed: IAutoMovieMotionHumanSegment = {
    ...tail,
    transition: undefined,
    motion: {
      ...preparedMotion.of([
        {
          type: "posture",
          name: "translated",
          slot: 0,
          over: false,
          start: 0,
          end: tail.motion.end,
          channels: HUMAN_CHANNEL_ORDER,
          driven: HUMAN_CHANNEL_ORDER,
          read: (t: number): IAutoMovieMotionHumanPosture => ({
            ...entry,
            limbs: {},
            root: { ...entry.root, x: entry.root.x + 0.04 * t ** 3 },
          }),
        },
      ]),
      end: tail.motion.end,
    },
  };
  const branch: IAutoMovieMotionHumanSegment.IPerson = {
    ...person,
    entered: undefined,
    segments: [first, changed],
  };
  changed.composed = composeHumanSegment(branch, changed);
  const branched: IHumanPerformanceState = indexHumanPerformanceView({
    ...state,
    people: [branch],
  });
  const replaced = prepareHumanPerformanceHand(branched, "actor", "right");
  const quantum: number = Number.EPSILON * Math.max(1, Math.abs(join));
  for (const t of [join / Math.SQRT2, join - quantum, join, join + quantum]) {
    const original: IAutoMovieRigidTransform = hand(t);
    const actual: IAutoMovieRigidTransform = replaced(t);
    TestValidator.predicate(
      `the common grip frame at ${t} s`,
      vclose(actual.position, original.position, 1e-9) &&
        qclose(actual.rotation, original.rotation, 1e-9),
    );
  }
  const seam: IAutoMovieRigidTransform = hand(join);
  const moved: IAutoMovieRigidTransform = replaced(join + 0.5);
  TestValidator.predicate(
    "the replacement moves the socket by the root's displacement",
    vclose(
      moved.position,
      { ...seam.position, x: seam.position.x + 0.005 },
      1e-9,
    ) && qclose(moved.rotation, seam.rotation, 1e-9),
  );
}
