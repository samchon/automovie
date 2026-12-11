import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRitual,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

/** The sign of the cross's instants: one per touched region. */
type CrossInstant = "start" | "approach" | IAutoMovieMotionHumanRitual.ICrossRegion | "end";

/**
 * The sign of the cross: the hand's middle fingertip reaches the forehead,
 * then the sternum and the two shoulders in the rite's order, each segment an
 * aimed movement over the measured distance between the regions, and the arm
 * comes back over the transport of its reach from the last shoulder.
 */
export function touchSignOfCross(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRitual.ISignOfCross>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const hand: AutoMovieHumanSide = context.params.hand ?? "right";
  const regions: readonly IAutoMovieMotionHumanRitual.ICrossRegion[] =
    (context.params.rite ?? "latin") === "latin"
      ? ["forehead", "sternum", "shoulderLeft", "shoulderRight"]
      : ["forehead", "sternum", "shoulderRight", "shoulderLeft"];
  const effector: IAutoMovieMotionHumanEffectorHand = {
    type: "hand",
    side: hand,
    surface: "middlePad",
  };
  function travel(region: IAutoMovieMotionHumanRitual.ICrossRegion): number {
    return AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: hand === "left" ? "leftArm" : "rightArm",
      side: hand,
      target: { type: "site", site: region },
      effector,
    })(0).travel;
  }
  const last: IAutoMovieMotionHumanRitual.ICrossRegion = regions[regions.length - 1]!;
  const measurements: ReturnType<typeof readHumanValidation<readonly [readonly IAutoMovieVector3[], number, number]>> =
    readHumanValidation(context, (): readonly [readonly IAutoMovieVector3[], number, number] => [
      regions.map(
        (region: IAutoMovieMotionHumanRitual.ICrossRegion): IAutoMovieVector3 =>
          AutoMovieMotionHumanFrame.prepareAt(context, {
            target: { type: "site", site: region },
          })(0).position,
      ),
      travel(regions[0]!),
      travel(last),
    ]);
  if (!measurements.success) return measurements;
  const [points, approach, recovery]: typeof measurements.value = measurements.value;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | IAutoMovieMotionHumanRitual.ICrossRegion>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "approach",
          length: { type: "aimed", reach: approach, target: 0 },
          event: false,
        },
        ...regions.slice(0, -1).map(
          (region: IAutoMovieMotionHumanRitual.ICrossRegion, i: number) => ({
            name: region,
            length: {
              type: "aimed" as const,
              reach: AutoMovieEngineVector3.distance(points[i]!, points[i + 1]!),
              target: 0,
            },
          }),
        ),
        { name: last, length: { type: "transport", reach: recovery } },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<CrossInstant> = clock.value;
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(context, {
    interrupts: {},
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: hand,
        stages: regions.map((region: IAutoMovieMotionHumanRitual.ICrossRegion) => ({
          type: "goal" as const,
          goal: { effector, target: { type: "site" as const, site: region } },
          start: region,
        })),
        back: "end",
        shape: "flat",
        recourse: [],
      }),
    ],
    decisive: "forehead",
  });
  return withContactWarnings(prepared, clock);
}
