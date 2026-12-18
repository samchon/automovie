import type { IAutoMovieMotionHumanPlaying } from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanFloor } from "../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanGait } from "../../templates/locomotion/walking/AutoMovieMotionHumanGait";

/** Append the named work phases with custody carried between their templates. */
export function playHumanWheelService(
  chain: AutoMovieMotionHumanChain,
  { wrench, fastener, jack, kneel, stations, hand, wheel, loosen, raise, lower, tighten }:
    AutoMovieMotionHumanUtensilTasks.IWheelService,
): AutoMovieMotionHumanChain {
  const takeWrench: IAutoMovieMotionHumanPlaying<
    Parameters<typeof AutoMovieMotionHumanHandling.pickUp>[0]["params"]
  > = {
    name: "pickUp",
    template: AutoMovieMotionHumanHandling.pickUp,
    params: { prop: wrench.site.entity, handle: wrench.grip, hand },
  };
  const restWrench: ReturnType<typeof AutoMovieMotionHumanHandling.putDownPlaying> =
    AutoMovieMotionHumanHandling.putDownPlaying({
      type: "world",
      ...wrench.rest,
      prop: wrench.site.entity,
      hand,
    });
  const loosened: AutoMovieMotionHumanChain = chain
    .play({
      name: "kneel",
      template: AutoMovieMotionHumanEveryday.kneel,
      params: { ...kneel, rise: false },
    })
    .play(takeWrench)
    .play(AutoMovieMotionHumanUtensilTasks.turnFastenerPlaying({
      ...loosen, fastener, wrench: wrench.site, side: hand,
    }))
    .play(restWrench);
  const raised: AutoMovieMotionHumanChain = atStation(loosened, "jack")
    .play({
      name: "crankJack",
      template: AutoMovieMotionHumanUtensilTasks.crankJack,
      params: { ...raise, handle: jack, side: hand },
    });
  const { grip, ...reseat } = wheel;
  const reinstalled: AutoMovieMotionHumanChain = atStation(raised, "wheel")
    .play({
      name: "takeFromCarrier",
      template: AutoMovieMotionHumanHandling.takeFromCarrier,
      params: { prop: reseat.wheel.entity, handle: grip, hand: reseat.lead, lift: 0 },
    })
    .play({
      name: "reseatWheel",
      template: AutoMovieMotionHumanUtensilTasks.reseatWheel,
      params: reseat,
    });
  const lowered: AutoMovieMotionHumanChain = atStation(reinstalled, "jack")
    .play({
      name: "crankJack",
      template: AutoMovieMotionHumanUtensilTasks.crankJack,
      params: { ...lower, handle: jack, side: hand },
    });
  return atStation(lowered, "wheel")
    .play(takeWrench)
    .play(AutoMovieMotionHumanUtensilTasks.turnFastenerPlaying({
      ...tighten, fastener, wrench: wrench.site, side: hand,
    }))
    .play(restWrench);

  function atStation(
    from: AutoMovieMotionHumanChain,
    target: "jack" | "wheel",
  ): AutoMovieMotionHumanChain {
    if (stations === undefined) return from;
    return from
      .play({ name: "getUp", template: AutoMovieMotionHumanFloor.getUp, params: { from: "low" } })
      .play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: target === "jack" ? stations.jack.walk : stations.wheel,
      })
      .play({
        name: "kneel",
        template: AutoMovieMotionHumanEveryday.kneel,
        params: { ...(target === "jack" ? stations.jack.kneel : kneel), rise: false },
      });
  }
}
