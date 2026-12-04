/** The fixed timing and movement ranges used by staged striking. */
const CROSS_DELIVERY: number = 0.31;

const ALTERNATING_INTERVAL: number = 1.05 / 3;

const SAME_HAND_INTERVAL: number = 1.35 / 3;

const HAND_RECOVERY: number = ALTERNATING_INTERVAL;

const KICK_EXECUTION: number = 1.02;

const KICK_PREPARATION: number = 0.074;

const KICK_CHAMBER: number = 0.14 * KICK_EXECUTION;

const KICK_EXTENSION: number = 0.11 * KICK_EXECUTION;

const KICK_RECOIL: number = 0.65;

const KICK_PEAK_SPEED: readonly [number, number] = [6.5, 14.3];

const PUNCH_PEAK_SPEED: readonly [number, number] = [
  0.45 * 7.16,
  7.16,
];

const IMPACT_SPEED_SHARE: Readonly<
  Record<StrikingImpactSpeedFamily, number>
> = { punch: 0.78, kick: 0.55 };

const CORRECTION_LATENCY: number = 0.11;

type StrikingImpactSpeedFamily = "punch" | "kick";

export const STRIKING_SKILL_TIMING = {
  CROSS_DELIVERY,
  ALTERNATING_INTERVAL,
  SAME_HAND_INTERVAL,
  HAND_RECOVERY,
  KICK_EXECUTION,
  KICK_PREPARATION,
  KICK_CHAMBER,
  KICK_EXTENSION,
  KICK_RECOIL,
  KICK_PEAK_SPEED,
  PUNCH_PEAK_SPEED,
  IMPACT_SPEED_SHARE,
  CORRECTION_LATENCY,
};
