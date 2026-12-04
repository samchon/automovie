import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanStrikingReach, IAutoMovieVector3 } from "@automovie/interface";
import { measureStrikingReach } from "./measureStrikingReach";

/** Prepare the link band and solve staged reach with its returned branch status. */
export function prepareStrikingReachChain(
  limb: Omit<IAutoMovieMotionHumanStrikingReach.IChain, ChainLive>,
): (
  root: IAutoMovieVector3,
  point: IAutoMovieVector3,
  bend: IAutoMovieVector3,
) => IAutoMovieMotionHumanStrikingReach.ISolution {
  const { upper, lower } = limb;
  const [least, most] = limb.flexion;
  const longest: number = measureStrikingReach(upper, limb.along, least);
  const shortest: number = measureStrikingReach(upper, limb.along, most);
  // The cosine of the band's most flexion, where the contact slides; the
  // reach at the jam's flexion, where a rigid end jams.
  const cosMost: number = limb.slide ? Math.cos((most * Math.PI) / 180) : 0;
  const jam: number = limb.slide ? 0 : measureStrikingReach(upper, limb.along, JAM_FLEXION);
  return (
    root: IAutoMovieVector3,
    target: IAutoMovieVector3,
    bend: IAutoMovieVector3,
  ): IAutoMovieMotionHumanStrikingReach.ISolution => {
    let along: number = limb.along;
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      root,
    );
    const distance: number = AutoMovieEngineVector3.length(toward);
    if (distance <= 1e-9)
    throw new Error("A strike's target coincides with the limb's root");
    const e1: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      toward,
      1 / distance,
    );
    const side: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bend,
      AutoMovieEngineVector3.scale(e1, AutoMovieEngineVector3.dot(bend, e1)),
    );
    if (AutoMovieEngineVector3.length(side) <= 1e-9)
    throw new Error("A limb's bend direction is parallel to its reach");
    const e2: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(side);

    let status: IAutoMovieMotionHumanStrikingReach.ISolution["status"] =
    "reached";
    let span: number = distance;
    let gap: number = 0;
    if (distance > longest) {
    // Out of reach: extend along the line at the band's longest reach.
      status = "short";
      gap = distance - longest;
      span = longest;
    } else if (distance < shortest) {
      status = "jammed";
      if (limb.slide) {
      // Keep the band's most flexion and slide the contact toward the middle
      // joint: |root-point|^2 = u^2 + a^2 + 2 u a cos(phi), solved for a.
        const c: number = cosMost;
        along = Math.max(
        0,
        -upper * c +
          Math.sqrt(
            Math.max(0, distance * distance - upper * upper * (1 - c * c)),
          ),
      );
        span = Math.max(distance, Math.abs(upper - along));
      } else span = Math.max(distance, jam);

    // Negative when even the most flexion leaves the point beyond the
    // target, the overlap the root must back away by.
      gap = distance - span;
    }

  // The triangle root, middle, point: the angle at the root from the law
  // of cosines, opening toward the bend side.
    const cosAlpha: number = Math.min(
      1,
      Math.max(
        -1,
        (upper * upper + span * span - along * along) / (2 * upper * span),
      ),
    );
    const sinAlpha: number = Math.sqrt(1 - cosAlpha * cosAlpha);
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(e1, upper * cosAlpha),
        AutoMovieEngineVector3.scale(e2, upper * sinAlpha),
      ),
    );
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineVector3.scale(e1, span),
    );
    const distal: IAutoMovieVector3 =
    along > 1e-9
      ? AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(point, middle),
        )
      : AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(middle, root),
        );
    const end: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      middle,
      AutoMovieEngineVector3.scale(distal, lower),
    );
    const thigh: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(middle, root),
    );
    const flexion: number =
    (Math.acos(
      Math.min(1, Math.max(-1, AutoMovieEngineVector3.dot(thigh, distal))),
    ) *
      180) /
    Math.PI;
    return { middle, end, point, flexion, along, status, gap };
  };
}

type ChainLive = "root" | "point" | "bend";

const JAM_FLEXION: number = 140;
