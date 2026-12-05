/*
 * The closed-form path of a rider leaving a saddle (`HumanUnseat`): from the
 * release the root keeps the saddle's velocity and gains the fall's push over
 * `TAKE` seconds at a constant rate, so the velocity has no jump; it flies
 * under standard gravity to the height it lies or stands at, then slides on the
 * floor under Coulomb friction until it stops.
 */
/**
 * Seconds the fall's push builds over (provisional).
 */
export const HUMAN_UNSEAT_FLIGHT_TAKE: number = 0.2;
