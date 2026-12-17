/**
 * The most stances a pick up that clears its own body plans in turn
 * (`planClearedPickUpGrasp`): the chooser's first and the next two it admits
 * when a later stage refuses a reach. Each plans and fits a whole arm
 * trajectory, so the count is a fixed bound on that work.
 */
export const TRIALS: number = 3;
