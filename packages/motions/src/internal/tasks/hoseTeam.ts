import type {
  IAutoMovieMotionHumanFirefighting,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandling } from "../../handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../../locomotion/AutoMovieMotionHumanGait";
import { hoseLine } from "./hoseLine";

/**
 * Advance a two-member hose team and work the line: the operator carries the
 * line by its nozzle grip, the backup grips without carrying it, each walks the
 * advance, then works the line in their role (`hoseLine`).
 * Parameter nozzle: The operator's chain and standing place.
 * Parameter backup: The backup member's chain and standing place.
 * Parameter params: The line, the advance, the target and the sweeps.
 * Returns: Both chains after the drill, the operator's first.
 */
export function hoseTeam(
  nozzle: ITeamMember,
  backup: ITeamMember,
  params: IAutoMovieMotionHumanFirefighting.IHoseTeam,
): readonly [AutoMovieMotionHumanChain, AutoMovieMotionHumanChain] {
  const advance: number = params.advance ?? 0;
  function walk(member: ITeamMember): AutoMovieMotionHumanChain {
    return advance > 0
      ? member.chain.play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: { to: { x: member.at.x, y: 0, z: member.at.z + advance } },
        })
      : member.chain;
  }
  return [
    walk({
      chain: nozzle.chain.play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: {
          prop: params.prop,
          handle: "nozzle",
          hand: "right",
          lift: 0,
        },
      }),
      at: nozzle.at,
    }).play({
      name: "hoseLine",
      template: hoseLine,
      params: { ...params, role: "nozzle", grip: "nozzle" },
    }),
    walk(backup).play({
      name: "hoseLine",
      template: hoseLine,
      params: { ...params, role: "backup", grip: "backup" },
    }),
  ];
}

/**
 * A member of the team: their chain so far and where they stand.
 */
interface ITeamMember {
  chain: AutoMovieMotionHumanChain;
  at: IAutoMovieVector3;
}
