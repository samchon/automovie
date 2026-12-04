import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";

interface ICrownDuckNeed {
  at: number;
  ratio: number;
}

/** Hold each solved duck share across adjacent crown samples. */
export function prepareHumanClearanceCrownOpening({
  body,
  position,
  out,
  top,
  outside,
  end,
  samples,
  lead,
  read,
  bow,
  refuse,
}: {
  body: IAutoMovieMotionHumanBody;
  position: IAutoMovieVector3;
  out: IAutoMovieVector3;
  top: number;
  outside: number;
  end: number;
  samples: number;
  lead: number;
  read: IAutoMovieMotionHumanActionPlan.Read;
  bow: (
    posture: IAutoMovieMotionHumanPosture,
  ) => (ratio: number) => IAutoMovieMotionHumanPosture;
  refuse: (t: number, excess: number) => never;
}): (t: number) => number {
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const crownAt: ReturnType<typeof prepareHumanTrunkRegion> =
    prepareHumanTrunkRegion({ body, region: "crown" });
  const over = (posture: IAutoMovieMotionHumanPosture): number => {
    const crown: IAutoMovieVector3 = crownAt(posture).point;
    const beyond: number =
      (crown.x - position.x) * out.x + (crown.z - position.z) * out.z;
    return beyond > outside ? -Infinity : crown.y - top;
  };
  const needs: ICrownDuckNeed[] = [];
  for (let k: number = 0; k <= samples; ++k) {
    const t: number = (k / samples) * end;
    const posture: IAutoMovieMotionHumanPosture = read(t);
    if (over(posture) <= 0) continue;

    // This sample's trials change only the bowing joints' flexion.
    const trial = bow(posture);
    const overAt = (ratio: number): number => over(trial(ratio));
    const excess: number = overAt(1);
    if (excess > 0) refuse(t, excess);
    let low: number = 0;
    let high: number = 1;
    for (let i: number = 0; i < 16; ++i) {
      const middle: number = (low + high) / 2;
      if (overAt(middle) > 0) low = middle;
      else high = middle;
    }
    needs.push({ at: t, ratio: high });
  }
  // Hold each duck through its adjacent samples and ease it over the lead.
  const spacing: number = end / samples;
  const radius: number = lead + spacing;
  const firstNeeded: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      needs.length,
      (index: number): number => needs[index]!.at,
    );
  return (t: number): number => {
    const lo: number = firstNeeded(t - radius);
    let most: number = 0;
    for (let i: number = lo; i < needs.length; i++) {
      const need: ICrownDuckNeed = needs[i]!;
      if (need.at - t > radius) break;
      most = Math.max(
        most,
        need.ratio *
          share(
            Math.min(
              1,
              Math.max(0, (radius - Math.abs(t - need.at)) / lead),
            ),
          ),
      );
    }
    return most;
  };
}
