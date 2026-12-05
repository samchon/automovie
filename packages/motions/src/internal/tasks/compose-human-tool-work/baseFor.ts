import type { Base as ComposeHumanToolWorkBase } from "./Base";
import { FLOOR_REACH as COMPOSE_HUMAN_TOOL_WORK_FLOOR_REACH } from "./FLOOR_REACH";
import { CROUCH_REACH as COMPOSE_HUMAN_TOOL_WORK_CROUCH_REACH } from "./CROUCH_REACH";

/**
 * The base a work point's height asks for.
 * Parameter height: The work point's height above the floor, metres.
 * Parameter stature: The performer's stature, metres.
 * Returns: The base.
 */
export function baseFor(height: number, stature: number): ComposeHumanToolWorkBase {
  const share: number = height / stature;
  return share < COMPOSE_HUMAN_TOOL_WORK_FLOOR_REACH
    ? "kneel"
    : share < COMPOSE_HUMAN_TOOL_WORK_CROUCH_REACH
      ? "crouch"
      : "standing";
}
