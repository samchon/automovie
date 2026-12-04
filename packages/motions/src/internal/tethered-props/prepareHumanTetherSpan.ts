import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
  IAutoMovieVector3,
} from "@automovie/interface";
import { findHumanProp } from "../action-placement";
import { humanTetherCatenary } from "../../perform/internal/humanTetherCatenary";
import {
  readDeclaredHumanTetherProp as declared,
} from "../../perform/internal/readDeclaredHumanTetherProp";
import { refuseHumanTether as refuse } from "../../perform/internal/refuseHumanTether";
import type { HumanTetherPointReader } from "./HumanTetherPointReader";
import { prepareHumanTetherLength } from "./prepareHumanTetherLength";
import { prepareHumanTetherPaid } from "./prepareHumanTetherPaid";
import { prepareHumanTetherPoint } from "./prepareHumanTetherPoint";

/** Read the displayed line between its named endpoints with its current paid-out length. */
export function prepareHumanTetherSpan(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  id: string,
): (t: number) => IAutoMovieMotionHumanTether.ISpan {
  const source: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  const owner: IAutoMovieMotionHumanProp = declared(source, subject);
  const tether: IAutoMovieMotionHumanTether | undefined = owner.tethers?.find(
    (t: IAutoMovieMotionHumanTether): boolean => t.id === id,
  );
  if (tether === undefined)
    throw refuse(
      "tether",
      id,
      `the prop ${subject} declares no line named ${id}`,
    );
  const near: HumanTetherPointReader = prepareHumanTetherPoint(owner, tether.from);
  const target: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, tether.to.prop);
  const far: HumanTetherPointReader = prepareHumanTetherPoint(
    declared(target, tether.to.prop),
    tether.to.point,
  );
  const out: (t: number) => number = prepareHumanTetherOut(
    self,
    tether,
    target?.tethered.find(
      (tied: IAutoMovieMotionHumanPerformanceState.ITethered): boolean =>
        tied.tether === tether,
    ),
  );
  const fromFrame: IAutoMovieMotionHumanPerformanceState.IPropDisplay["frame"] =
    source!.display!.frame;
  const toFrame: IAutoMovieMotionHumanPerformanceState.IPropDisplay["frame"] =
    target!.display!.frame;
  return (t: number): IAutoMovieMotionHumanTether.ISpan => {
    const from: IAutoMovieVector3 = near(fromFrame(t));
    const to: IAutoMovieVector3 = far(toFrame(t));
    const length: number = out(t);
    const taut: boolean =
      AutoMovieEngineVector3.distance(from, to) >= length - 1e-9;
    return {
      from,
      to,
      length,
      taut,
      points: taut ? [from, to] : humanTetherCatenary(from, to, length),
    };
  };
}

/*
 * The line out at a second.
 */
function prepareHumanTetherOut(
  self: IAutoMovieMotionHumanPerformanceState,
  tether: IAutoMovieMotionHumanTether,
  tied: IAutoMovieMotionHumanPerformanceState.ITethered | undefined,
): (t: number) => number {
  const read: (paid: number) => number = prepareHumanTetherLength(tether);
  const length: IAutoMovieMotionHumanTether.ILength = tether.length;
  if (length.kind === "free") return (): number => read(0);
  const paid: (t: number) => number = prepareHumanTetherPaid(self, length, tied);
  return (t: number): number => read(paid(t));
}
