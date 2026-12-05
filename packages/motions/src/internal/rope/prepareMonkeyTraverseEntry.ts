import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanRopeTraverseRope,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { readStagedHangHold } from "../suspension-exercise/readStagedHangHold";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { ILine as IRopeLineLine } from "./rope-line/ILine";
import { refusal as ropeLineRefusal } from "./rope-line/refusal";

/** Read the four stationary contacts that are still borne at the prior action's end. */
export function prepareMonkeyTraverseEntry(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanRopeTraverseRope,
  line: IRopeLineLine,
): IMonkeyTraverseEntry {
  const { entry, body }: IAutoMovieMotionHumanActionContext = context;
  const { from }: IAutoMovieMotionHumanEntryState = entry;
  if (from === undefined || entry.pose.root === null || from.motion.ends?.kind !== "hanging")
    return refuse("base", "a placed hanging action must supply the opening supports");
  if (entry.time !== from.offset + from.motion.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "cut",
      axis: "cut",
      value: from.share,
      reason: "the crawl continues immediately from the preceding hanging action's natural end",
      fix: "let the preceding crawl finish and start the continuation at that instant",
    });

  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    "hips", "head", "leftHand", "rightHand", "leftToes", "rightToes",
  ])(entry.pose);
  const ahead: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(
      bones[AutoMovieEngineBoneIndex.head]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
    ),
    line.axis,
  );
  if (Math.sign(route.along) * ahead <= AutoMovieEngineFilmTolerance.SITE)
    throw ropeLineRefusal("along", route.along, "the crawl must continue toward the entered head");

  return {
    hands: { left: read("hand", "left"), right: read("hand", "right") },
    feet: { left: read("foot", "left"), right: read("foot", "right") },
  };

  function read(type: "hand" | "foot", side: AutoMovieHumanSide): IEnteredStation {
    const hand: boolean = type === "hand";
    const part = hand ? `${side}Hand` as const : `${side}Foot` as const;
    // Grip custody is kept apart from the entry's bearing-support list.
    const window: IAutoMovieMotionHumanContactWindow | undefined =
      from!.motion.contacts.find(({ part: name, kind, end }): boolean =>
        name === part && kind === (hand ? "grip" : "plant") && end === 1,
      );
    const support: IAutoMovieMotionHumanContactWindow.ISupport | undefined = window?.support;
    const entering: IAutoMovieMotionHumanEntryState.ISupport | null =
      AutoMovieMotionHumanEntry.support(context, part);
    const holding: string | undefined = entry.holds[side];
    if (support?.kind !== "prop" || support.subject !== route.rope ||
      (hand && holding !== undefined && holding !== route.rope) ||
      (!hand && (entering?.kind !== "plant" || entering.support.kind !== "prop" ||
        entering.support.subject !== support.subject || entering.support.point !== support.point)))
      return refuse(part, `the entered ${part} must still bear on the selected rope`);
    const target: ReturnType<typeof readStagedHangHold> = readStagedHangHold(
      route.rope,
      support.point,
    );
    if (target?.of.site !== route.line)
      throw ropeLineRefusal("line", route.line, `the entered ${part} bears on a different site`);

    const held: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, { target })(
      0,
    ).position;
    const shown: IAutoMovieVector3 = hand
      ? AutoMovieMotionHumanObject.prepareGrip(body, { side })(bones).position
      : bones[AutoMovieEngineBoneIndex[`${side}Toes`]]!.worldPosition;
    const station: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(held, line.low),
      line.axis,
    );
    const onLine: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      line.low,
      line.axis,
      Math.max(0, Math.min(line.length, station)),
    );
    if (AutoMovieEngineVector3.distance(held, onLine) > AutoMovieEngineFilmTolerance.REFINEMENT ||
      AutoMovieEngineVector3.distance(shown, held) > AutoMovieEngineFilmTolerance.SITE / 2)
      return refuse(part, `the displayed ${part} no longer meets its retained station`);
    return { station, hold: { effector: { type, side }, target } };
  }

  function refuse(value: string, reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value,
      reason,
      fix: "finish the preceding crawl with both grips and both foot hooks on the named bar",
    });
  }
}

interface IEnteredStation {
  station: number;
  hold: IAutoMovieMotionHumanBase.IHold;
}

interface IMonkeyTraverseEntry {
  hands: Record<AutoMovieHumanSide, IEnteredStation>;
  feet: Record<AutoMovieHumanSide, IEnteredStation>;
}
