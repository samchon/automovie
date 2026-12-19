import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { actWithHolder } from "../prop-custody/actWithHolder";
import { PUT_DOWN } from "./PUT_DOWN";

/** Pass a held prop through a receptacle's opening onto its seat. */
export function prepareHumanPutDownAperture(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCustody.IPutDownAperture>,
): ReturnType<typeof PUT_DOWN> {
  const { prop, hand, onto }: IAutoMovieMotionHumanCustody.IPutDownAperture =
    context.params;
  const { approach = [], aperture, insertion = [], point, via }: typeof onto = onto;
  // The sites in the order the prop passes them, each named by the instant it is
  // reached.
  const stops: readonly IStop[] = [
    ...approach.map((site: string, index: number): IStop => ({
      name: `approach${index + 1}`,
      at: on(site),
      event: false,
    })),
    { name: "aperture", at: on(aperture) },
    ...insertion.map((site: string, index: number): IStop => ({
      name: `insertion${index + 1}`,
      at: on(site),
      event: false,
    })),
  ];
  const held: IAutoMovieMotionFrameTarget = via === undefined
    ? { type: "root", entity: prop }
    : { type: "site", entity: prop, site: via };
  const entry: IAutoMovieMotionHumanPhases.Length = travel(held, stops[0]!.at);
  return PUT_DOWN(context, {
    timing: {
      phases: [
        { name: "carry", length: entry, event: false },
        ...stops.map(({ name, at, event }: IStop, index: number) => ({
          name,
          length: travel(at, stops[index + 1]?.at ?? on(point)),
          ...(event === undefined ? {} : { event }),
        })),
        { name: "placed", length: { type: "default", key: "grip.open" } },
        { name: "release", length: entry },
      ],
    },
    groups: [[
      actWithHolder(prop, hand, (side: AutoMovieHumanSide) => ({
        type: "custodyPlace",
        props: {
          prop,
          side,
          target: { type: "mount", entity: onto.prop, site: point },
          ...(via === undefined ? {} : { via }),
          stages: stops.map(({ name, at }: IStop): IAutoMovieMotionHumanReach.IStage<string> => ({
            type: "goal",
            goal: {
              effector: { type: "held", prop, ...(via === undefined ? {} : { site: via }) },
              target: at,
              align: "frame",
              freedom: { type: "fixed" },
            },
            start: name,
          })),
          // The stops already line the prop up with its seat.
          setback: 0,
          retreat: { type: "default", key: "place.setback" },
          start: "start",
          time: "placed",
          end: "end",
        },
      })),
    ]],
  });

  function on(site: string): IAutoMovieMotionFrameTarget {
    return { type: "site", entity: onto.prop, site };
  }

  function travel(
    from: IAutoMovieMotionFrameTarget,
    to: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanPhases.Length {
    return { type: "aimed", reach: { type: "frames", from, to }, target: 0 };
  }
}

/** A site the prop passes on its way to the seat. */
interface IStop {
  /** The instant it is reached. */
  name: string;

  /** The site's frame. */
  at: IAutoMovieMotionFrameTarget;

  /** Whether the instant is published; it is when absent. */
  event?: false;
}
