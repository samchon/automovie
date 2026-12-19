import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { performLayered } from "../layered-action/performLayered";
import { footPlaces } from "./standing-exercise/footPlaces";

/** Turn a rope under a hop on both feet, once for each turn. */
export function jumpRope(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConditioning.IRope>,
): ReturnType<typeof performLayered> {
  const { count, period, flight, enter, prop, rotation, leftGrip, rightGrip }: IAutoMovieMotionHumanConditioning.IRope =
    context.params;
  const turns: readonly number[] = Array.from(
    { length: count },
    (_, index) => index + 1,
  );
  // The four spans on the floor share what a turn leaves of its flight.
  const ground: IAutoMovieMotionHumanPhases.Length = {
    type: "part",
    of: { type: "split", of: period, lead: flight, take: "rest" },
    share: 0.25,
  };
  const half: IAutoMovieMotionHumanPhases.Length = { type: "part", of: flight, share: 0.5 };
  return performLayered<string>(context, {
    timing: {
      phases: [
        { name: "takeHandles", length: enter, fixed: true },
        ...turns.flatMap((n) => [
          { name: `turn${n}`, length: ground, fixed: true },
          { name: `dip${n}`, length: ground, fixed: true },
          { name: `takeoff${n}`, length: half, fixed: true },
          { name: `ropeUnder${n}`, length: half, fixed: true },
          { name: `landed${n}`, length: ground, fixed: true },
          { name: `absorbed${n}`, length: ground, fixed: true },
        ]),
        { name: "release", length: enter, fixed: true },
      ],
    },
    body: [
      AutoMovieMotionHumanBase.support<string>({
        contacts: (["left", "right"] as const).flatMap((side) =>
          footPlaces(
            side,
            turns.map((n) => ({ leave: `takeoff${n}`, time: `landed${n}` })),
            "ball",
          ),
        ),
        keys: turns
          .flatMap((n): IAutoMovieMotionHumanBase.ISupportKey<string>[] => [
            { time: `turn${n}`, posture: {} },
            { time: `takeoff${n}`, posture: {} },
            { time: `landed${n}`, posture: {} },
          ])
          .concat({ time: "release", posture: {} }),
        balance: "free",
        ends: "standing",
        flights: turns.map((n) => ({
          start: `takeoff${n}`,
          end: `landed${n}`,
        })),
      }),
    ],
    limbs: (["left", "right"] as const).map((side) =>
      AutoMovieMotionHumanGrip.on<string>({
        side,
        time: "turn1",
        release: "release",
        target: {
          type: "site",
          entity: prop,
          site: side === "left" ? leftGrip : rightGrip,
        },
      }),
    ),
    effects: [
      {
        type: "drive",
        props: {
          prop,
          articulation: rotation,
          keys: turns
            .flatMap((n): IAutoMovieMotionHumanDriveKey[] => [
              { time: `turn${n}`, travel: 360 * (n - 1), stop: n === 1 },
              { time: `ropeUnder${n}`, travel: 360 * n - 180 },
            ])
            .concat({ time: "release", travel: 360 * count, stop: true }),
        },
      },
    ],
    decisive: `ropeUnder${count}`,
  });
}
