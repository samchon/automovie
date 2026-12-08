import type {
  IAutoMovieMotionHumanAttribute,
  IAutoMovieMotionHumanResponse,
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";

import { HUMAN_ATTRIBUTE_EFFECT_READERS } from "../../ensemble/HUMAN_ATTRIBUTE_EFFECT_READERS";
import { normal as humanSkillNormal } from "../../striking-timing/human-skill/normal";
import { quantity as humanSkillQuantity } from "../../striking-timing/human-skill/quantity";
import { HUMAN_REACTION_BANDS } from "../HUMAN_REACTION_BANDS";
import { prepareHumanReactionDraw } from "../prepareHumanReactionDraw";
import { FLOOR as HUMAN_RESPONSE_FLOOR } from "./FLOOR";
import { LEAD as HUMAN_RESPONSE_LEAD } from "./LEAD";

/*
 * How long a person takes to answer a cue it was waiting for: a spoken command,
 * a drum's signal, a gunshot. The latency a synced action is moved by
 * (`AutoMovieMotionHumanChainCore.ISync.latency`), drawn per performer.
 *
 * `reaction` is a simple reaction to a heard signal: the generic `heard` band
 * (`HUMAN_REACTION_BANDS`) drawn from the given stream by the one
 * reaction draw (`prepareHumanReactionDraw`), the same band and draw
 * `AutoMovieMotionHumanVariation.reaction` reads inside an action. Morale
 * scales the time by `HUMAN_ATTRIBUTE_EFFECTS.morale.latency` (hesitation).
 * When the command was announced by its preparatory word, a person who
 * anticipates is already moving: the `anticipation` axis buys a lead of up to
 * `LEAD`. The result is floored at `FLOOR`. A `{ mean, spread }` draws a
 * normal delay for an act that is not a reaction, floored at 0.
 *
 * A latency varies when a person answers, never whether: an outcome such as a
 * man who does not fire is the author's.
 */

/**
 * One person's latency.
 * Parameter skill: The performer's skill.
 * Parameter random: The stream, keyed by the performer, the synced action and
 * `latency`.
 * Parameter latency: The kind.
 * Parameter warned: Whether a preparatory word announced the cue.
 * Parameter attributes: The performer's attributes.
 * Returns: Seconds after the cue.
 */
export function latency(
  skill: IAutoMovieMotionHumanSkill,
  random: IAutoMovieRandom,
  latency: IAutoMovieMotionHumanResponse.Latency,
  warned: boolean,
  attributes:
    | Readonly<Partial<Record<IAutoMovieMotionHumanAttribute.Name, number>>>
    | undefined,
): number {
  if (latency !== "reaction")
    return Math.max(
      0,
      latency.mean + latency.spread * humanSkillNormal(random, 0),
    );
  const hesitation: number = HUMAN_ATTRIBUTE_EFFECT_READERS.latency(
    attributes?.morale,
    1,
  );
  const lead: number = warned
    ? humanSkillQuantity(skill, "anticipation", 0, HUMAN_RESPONSE_LEAD)
    : 0;
  return Math.max(
    HUMAN_RESPONSE_FLOOR,
    prepareHumanReactionDraw(skill, HUMAN_REACTION_BANDS.heard)(random) *
      hesitation -
      lead,
  );
}
