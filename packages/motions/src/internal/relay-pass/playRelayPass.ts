import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRelayPass,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { performLayered } from "../layered-action/performLayered";
import { floorPoint } from "../locomotion/floorPoint";

/** Put the passing hand back, or bring the baton into it, at the shared second. */
export function playRelayPass(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelayPass.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanRelayPass.IParams = context.params;
  const side: AutoMovieHumanSide = p.hand ?? "right";
  const overlay: boolean = context.carrier !== undefined;
  const goal: IAutoMovieMotionHumanEffectorGoal =
    p.role === "outgoing" ? offered(p, side) : pushed(p, side);
  const transport: IAutoMovieMotionHumanPhases.Length = {
    type: "transport",
    reach: AutoMovieMotionHumanReach.travel({
      limb: `${side}Arm`,
      side,
      target: goal.target,
      effector: goal.effector,
    }),
  };
  return performLayered<"start" | "run" | "reach" | "pass" | "back" | "end">(
    context,
    {
      overlay,
      family: "relayPass",
      decisive: "pass",
      timing: {
        phases: [
          {
            name: "run",
            length: { type: "film", time: p.time, before: transport },
            event: false,
          },
          { name: "reach", length: transport },
          {
            name: "pass",
            length: { type: "default", key: "handover.hold" },
            still: true,
            fixed: true,
          },
          { name: "back", length: transport },
        ],
      },
      limbs: [
        AutoMovieMotionHumanReach.arm({
          side,
          start: "reach",
          stages: [
            {
              type: "goal",
              goal,
              start: "pass",
              end: "back",
              ...(p.role === "incoming" ? { touch: true as const } : {}),
            },
          ],
          back: "end",
          shape: p.role === "outgoing" ? "flat" : "fist",
          // The run keeps the legs and the trunk.
          ...(overlay ? { recourse: [] } : {}),
        }),
      ],
      effects: [
        ...(p.role === "outgoing" || p.baton === undefined
          ? []
          : [
              AutoMovieMotionHumanCustody.transfer<"pass">({
                prop: p.baton,
                to: {
                  type: "hand",
                  subject: p.partner,
                  side: p.partnerHand ?? side,
                },
                time: "pass",
              }),
            ]),
        ...(p.zone === undefined
          ? []
          : [
              {
                type: "stayBetween",
                props: {
                  target: { type: "root" },
                  from: floorPoint(p.zone.from),
                  to: floorPoint(p.zone.to),
                  time: "pass",
                },
              } as const,
            ]),
      ],
    },
  );
}

/** Hold the palm open behind the hip, facing back with the fingers down. */
function offered(
  { palm }: IAutoMovieMotionHumanRelayPass.IOutgoing,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: { type: "root" },
      x: { metres: palm.x },
      y: { shares: { hipHeight: 1 }, metres: palm.y },
      z: { metres: palm.z },
      facing: { z: { x: 0, y: -1, z: 0 }, y: { x: 0, y: 0, z: -1 } },
    },
    align: "frame",
    track: "live",
  };
}

/** Push the baton's end, or the fist of a mimed pass, into the partner's palm. */
function pushed(
  { partner, partnerHand, baton, end }: IAutoMovieMotionHumanRelayPass.IIncoming,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanEffectorGoal {
  const palm: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: partner,
    site: (partnerHand ?? side) === "left" ? "palmLeft" : "palmRight",
  };
  return {
    effector:
      baton === undefined || end === undefined
        ? { type: "hand", side, surface: "fist" }
        : { type: "held", prop: baton, site: end },
    target: palm,
    align: "contact",
    track: "live",
  };
}
