import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { performLayered } from "../../layered-action/performLayered";

/** The moving joints of a machine and when they move. */
export interface IRideMachine {
  /** The phases after `ready`, every one at its authored seconds. */
  phases: readonly Pick<IAutoMovieMotionHumanPhases.IPhase, "name" | "length">[];

  /** The travel of each joint. */
  joints: readonly Omit<IAutoMovieMotionHumanDriveKeys, "prop">[];

  /** The instant the action is about. */
  decisive: string;
}

/**
 * Keep the seat, both feet and both hands on a machine while its joints move.
 *
 * The feet and the hands take their places by `ready`.
 */
export function rideMachine(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanGymMachine.ISites & { ready: number }
  >,
  { phases, joints, decisive }: IRideMachine,
): ReturnType<typeof performLayered> {
  const { on, seat, feet, hands, ready } = context.params;
  return performLayered<string>(context, {
    timing: {
      phases: [
        { name: "acquire", length: ready, fixed: true },
        { name: "ready", length: 0, fixed: true },
        ...phases.map((phase) => ({ ...phase, fixed: true })),
      ],
    },
    body: [
      AutoMovieMotionHumanBase.ride<string>({
        site: { type: "site", entity: on, site: seat },
        posture: "seat",
        feet: {
          left: { type: "site", entity: on, site: feet.left },
          right: { type: "site", entity: on, site: feet.right },
        },
      }),
    ],
    limbs: (["left", "right"] as const).map((side) =>
      AutoMovieMotionHumanGrip.on<string>({
        side,
        target: { type: "site", entity: on, site: hands[side] },
        time: "ready",
        take: false,
      }),
    ),
    effects: joints.map((joint) => ({
      type: "drive",
      props: { prop: on, ...joint },
    })),
    decisive,
  });
}
