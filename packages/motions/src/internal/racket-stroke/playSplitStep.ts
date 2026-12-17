import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { performLayered } from "../layered-action/performLayered";
import { actWithHolder } from "../prop-custody/actWithHolder";
import { SIDES } from "../reference-frames/SIDES";

type Instant =
  | "start"
  | "gather"
  | "dip"
  | "takeoff"
  | "touchdown"
  | "absorbed"
  | "end";

/** Gather, hop off both feet and land on the wider stance. */
export function playSplitStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.ISplit>,
): ReturnType<typeof performLayered> {
  const { split, implement, hand }: IAutoMovieMotionHumanRacket.ISplit =
    context.params;
  return performLayered<Instant>(context, {
    family: "racket",
    decisive: "touchdown",
    timing: {
      phases: (
        [
          ["gather", split.dip],
          ["dip", split.takeoff],
          ["takeoff", split.flight],
          ["touchdown", split.absorb],
          ["absorbed", split.settle],
        ] as const
      ).map(([name, beat]) => ({
        name,
        length: beat.seconds,
        fixed: true,
        event: name === "takeoff" || name === "touchdown",
      })),
    },
    body: [
      AutoMovieMotionHumanBase.support<Instant>({
        contacts: SIDES.flatMap(
          (side): IAutoMovieMotionHumanBase.ISupportContact<Instant>[] => [
            { ...AutoMovieMotionHumanFoot.entryContact(side), end: "takeoff" },
            {
              effector: { type: "foot", side, point: "sole" },
              target: split.feet[side],
              start: "touchdown",
            },
          ],
        ),
        keys: [
          { time: "dip", posture: split.dip.posture },
          { time: "takeoff", posture: split.takeoff.posture },
          { time: "touchdown", posture: split.flight.posture },
          { time: "absorbed", posture: split.absorb.posture },
          { time: "end", posture: split.settle.posture },
        ],
        flights: [{ start: "takeoff", end: "touchdown" }],
        balance: "free",
        ends: "standing",
      }),
    ],
    ...(implement === undefined
      ? {}
      : {
          limbs: [
            actWithHolder<Instant>(implement, hand, (side) =>
              AutoMovieMotionHumanCustody.prepareCarry({
                prop: implement,
                sides: [side],
                start: "start",
                end: "end",
              }),
            ),
          ],
        }),
  });
}
