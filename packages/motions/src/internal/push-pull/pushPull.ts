import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { releasedCuts } from "../carrier/releasedCuts";

/**
 * The force a declared load resists a push with, newtons: the three cable-stack
 * loads Lett and McGill (2006, Ergonomics 49:895) measured the trunk's lean
 * against, which `AutoMovieMotionHumanCustody.haulLean` reads.
 */
const LOAD_NEWTONS: Readonly<
  Record<IAutoMovieMotionHumanCustody.IHaulLean["load"], number>
> = { light: 45.5, moderate: 222.5, heavy: 400.5 };

/**
 * A load pushed ahead or pulled back by its two handles along one level leg
 * (`IAutoMovieMotionHumanPushPull`).
 *
 * The declared load is the stated resistance its level names, so
 * `AutoMovieMotionHumanCustody.measurePush` balances the lean and sizes the
 * walk's pace against it; the hands close on the handles where the load stands
 * and carry it with the chest, so it keeps its entry offset from the walker. A
 * pull walks backward keeping the entry heading, facing the load. `release`
 * at the stop lets go.
 *
 * Parameter context: The standing entry, the load and the destination.
 * Returns: The prepared haul.
 * Refuses `parameter` on `way` for a drag and on `moves` for a load pressed in
 * place, which wait on their laws (#4896); `parameter` on `to` when absent;
 * `base` on a nonstanding or unplanted entry; as `measurePush` and `push`
 * refuse.
 */
export function pushPull(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPushPull.IParams>,
): IAutoMovieMotionHumanPrepared {
  const params: IAutoMovieMotionHumanPushPull.IParams = context.params;
  if (params.way === "drag")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "way",
      value: params.way,
      reason: "a drag holds the handles behind a forward walk, which no command carries yet (#4896)",
      fix: "push the load ahead or pull it walking backward",
    });
  if (params.moves === false)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "moves",
      value: false,
      reason: "a load pressed in place bears on its handles without gripping, which no command holds yet (#4896)",
      fix: "move the load to a destination",
    });
  if (params.to === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: null,
      reason: "a moved load needs the walk's destination",
      fix: "give `to`, world metres",
    });
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const measured: IAutoMovieMotionHumanCustody.IMeasurePush = {
    carrier: params.prop,
    handles: [
      { side: "left", site: params.left ?? "left" },
      { side: "right", site: params.right ?? "right" },
    ],
    direction: params.way,
    resistance: {
      type: "force",
      newtons: LOAD_NEWTONS[params.load ?? "moderate"],
    },
  };
  const effort: IAutoMovieMotionHumanCustodyPushed =
    AutoMovieMotionHumanRefusal.unwrap(
      AutoMovieMotionHumanCustody.measurePush(context, measured),
    );
  const walk: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, {
      mode: "walk",
      path: [params.to],
      speed: effort.speed,
      armSwing: 0,
      ...(params.way === "pull"
        ? { facing: { type: "yaw", yaw: context.entry.posture.yaw } }
        : {}),
    });
  const phases: IAutoMovieMotionHumanPhases<"start" | "roll" | "release" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "roll", length: walk.end, fixed: true }],
      names: { end: "release" },
    });
  const base: IAutoMovieMotionHumanPreparedPart = walk.place({
    phases,
    start: "roll",
    end: "release",
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanCustody.push(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          ...measured,
          phases,
          start: "roll",
          end: "release",
          release: "release",
        },
      ),
    ],
    decisive: "release",
    family: "pushCarrier",
    interrupts: releasedCuts,
  });
}
