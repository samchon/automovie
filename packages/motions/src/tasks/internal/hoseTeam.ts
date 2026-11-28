import type { IAutoMovieMotionHumanFirefighting } from "@automovie/interface";

import type { AutoMovieMotionHumanFirefighting } from "../../next/AutoMovieMotionHumanFirefighting";

/*
 * Advance a two-member hose team and work the line: the operator carries the
 * line by its nozzle grip, the backup grips without carrying it, each walks the
 * advance, then works the line in their role (`hoseLine`).
 * Parameter nozzle: The operator's chain and standing place.
 * Parameter backup: The backup member's chain and standing place.
 * Parameter params: The line, the advance, the target and the sweeps.
 * Returns: Both chains after the drill, the operator's first.
 */
export function hoseTeam(
  nozzle: AutoMovieMotionHumanFirefighting.ITeamMember,
  backup: AutoMovieMotionHumanFirefighting.ITeamMember,
  params: IAutoMovieMotionHumanFirefighting.IHoseTeam,
): AutoMovieMotionHumanFirefighting.Team {
  const advance: number = params.advance ?? 0;
  function walk(
    member: AutoMovieMotionHumanFirefighting.ITeamMember,
  ): AutoMovieMotionHumanFirefighting.ITeamMember["chain"] {
    return advance > 0
      ? member.chain.walk({
          to: { x: member.at.x, y: 0, z: member.at.z + advance },
        })
      : member.chain;
  }
  return [
    walk({
      chain: nozzle.chain.pickUp({
        prop: params.prop,
        handle: "nozzle",
        hand: "right",
        lift: 0,
      }),
      at: nozzle.at,
    }).registered("hoseLine", { ...params, role: "nozzle", grip: "nozzle" }),
    walk(backup).registered("hoseLine", {
      ...params,
      role: "backup",
      grip: "backup",
    }),
  ];
}
