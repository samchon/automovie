import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanAuditContactWindows } from "../floor-contact-audit/readHumanAuditContactWindows";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import { HUMAN_AUDIT_STATIC_SUPPORT_SHARE } from "./HUMAN_AUDIT_STATIC_SUPPORT_SHARE";
import type { IHumanAuditStaticBearing } from "./IHumanAuditStaticBearing";
import { prepareHumanAuditStaticBearing } from "./prepareHumanAuditStaticBearing";
import { prepareRegion } from "./prepareRegion";

/** Compare the supported center of mass with the load-weighted contact center. */
export function measureHumanAuditStatics(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  rate: number = 24,
): IAutoMovieMotionHumanAuditMeasure {
  const windows: IAutoMovieMotionHumanAuditMotion.IWindow[] =
    readHumanAuditContactWindows(motion, subject);
  const lead: number =
    1 /
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
  const bound: number = HUMAN_AUDIT_STATIC_SUPPORT_SHARE * body.measure.stature;
  const times: number[] = readHumanAuditSampleTimes(0, motion.end, rate);

  const model: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
  const bonesAt: (t: number) => IAutoMovieResolvedBones =
    motion.bones(subject);
  const centre: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  const bearing: (t: number) => IHumanAuditStaticBearing[] = prepareHumanAuditStaticBearing(
    body,
    motion,
    windows,
  );
  const region: (
    bones: IAutoMovieResolvedBones,
    open: readonly IHumanAuditStaticBearing[],
    t: number,
  ) => IAutoMovieVector3[] = prepareRegion();
  const bonesCache: (IAutoMovieResolvedBones | undefined)[] = new Array<
    IAutoMovieResolvedBones | undefined
  >(times.length);
  const comCache: (IAutoMovieVector3 | undefined)[] = new Array<
    IAutoMovieVector3 | undefined
  >(times.length);
  function bonesAtIndex(idx: number): IAutoMovieResolvedBones {
    let cached: IAutoMovieResolvedBones | undefined = bonesCache[idx];
    if (cached === undefined) {
      cached = bonesAt(times[idx]!);
      bonesCache[idx] = cached;
    }
    return cached;
  }
  function comAtIndex(idx: number): IAutoMovieVector3 {
    let cached: IAutoMovieVector3 | undefined = comCache[idx];
    if (cached === undefined) {
      cached = centre(bonesAtIndex(idx));
      comCache[idx] = cached;
    }
    return cached;
  }
  let worst: IAutoMovieMotionHumanAuditMeasure = {
    value: 0,
    time: 0,
    where: "none",
  };
  for (let i: number = 0; i < times.length; i++) {
    const t: number = times[i]!;
    const open: IHumanAuditStaticBearing[] = bearing(t);
    if (
      open.length === 0 ||
      open.some((o: IHumanAuditStaticBearing): boolean => o.window.contact.load === undefined) ||
      !open.some((o: IHumanAuditStaticBearing): boolean => o.window.contact.load! > 0)
    )
      continue;

    // Held: the extrapolated centre stays within the bound of the centre.
    const before: number = Math.max(0, i - 1);
    const after: number = Math.min(times.length - 1, i + 1);
    const a: IAutoMovieVector3 = comAtIndex(before);
    const b: IAutoMovieVector3 = comAtIndex(after);
    const span: number = times[after]! - times[before]!;
    const speed: number =
      span > 0 ? Math.hypot(b.x - a.x, b.z - a.z) / span : 0;
    if (speed * lead > bound) continue;

    const bones: IAutoMovieResolvedBones = bonesAtIndex(i);
    const here: IAutoMovieVector3 = comAtIndex(i);
    const value: number = Math.max(
      0,
      -AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
        region(bones, open, t),
      )(here),
    );
    if (value > worst.value)
      worst = {
        value,
        time: t,
        where: open
          .map(
            ({ window: w }: IHumanAuditStaticBearing): string =>
              `${w.action} ${w.contact.part} ${w.contact.load}`,
          )
          .join(", "),
      };
  }
  return worst;
}
