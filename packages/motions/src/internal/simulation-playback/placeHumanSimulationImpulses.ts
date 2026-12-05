import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import { prepareCarrier } from "./place-human-simulation-impulses/prepareCarrier";
import type { IImpulseSite } from "./place-human-simulation-impulses/IImpulseSite";

/** Place each impulse on its sampled world site and its welded carrier. */
export function placeHumanSimulationImpulses(
  sites: readonly IImpulseSite[],
  members: readonly IHumanSimulationMember[],
): IAutoMoviePhysicalSimulationInput.IInput["impulses"] {
  const carriers: ReturnType<typeof prepareCarrier>[] = [];
  return sites.map(
    ({
      force,
      place,
      step,
      bone,
      point,
    }: IImpulseSite): IAutoMoviePhysicalSimulationInput.IInput["impulses"][number] => {
      const member: IHumanSimulationMember = members[place]!;
      const carrier: ReturnType<typeof prepareCarrier> =
        (carriers[place] ??= prepareCarrier(member.body, member.profile));
      const frame: IAutoMovieResolvedBone =
        member.impulseFrames[step - 1]![AutoMovieEngineBoneIndex[bone]]!;
      return {
        step,
        body: force.subject,
        bone: carrier(bone),
        impulse: { ...force.impulse },
        point: point(frame),
      };
    },
  );
}
