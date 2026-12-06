import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { readHumanAuditContactWindows } from "../floor-contact-audit/readHumanAuditContactWindows";
import { HUMAN_AUDIT_BALANCE_STEP } from "./HUMAN_AUDIT_BALANCE_STEP";
import { prepareHumanAuditBalanceAt } from "./prepareHumanAuditBalanceAt";

/** Estimate the support margin around an arbitrary film second. */
export function prepareHumanAuditBalanceMargin(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
): (t: number, before?: number, after?: number) => number {
  const bonesAt: (t: number) => IAutoMovieResolvedBones =
    motion.bones(subject);
  const margin: (
    bones: IAutoMovieResolvedBones,
    t: number,
    before: number,
    after: number,
  ) => number = prepareHumanAuditBalanceAt(
    bonesAt,
    motion,
    body,
    model,
    readHumanAuditContactWindows(motion, subject),
  );
  return (
    t: number,
    before: number = Math.max(0, t - HUMAN_AUDIT_BALANCE_STEP),
    after: number = Math.min(motion.end, t + HUMAN_AUDIT_BALANCE_STEP),
  ): number => margin(bonesAt(t), t, before, after);
}
