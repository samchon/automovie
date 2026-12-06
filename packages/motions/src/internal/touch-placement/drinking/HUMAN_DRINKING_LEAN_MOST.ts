/**
 * The most a held vessel is leaned toward the face to let the arm hold it as
 * a drinker does, degrees: the lean that lays its wall level. A liquid at
 * rest keeps a level surface, so a vessel of height `H` and radius `r` filled
 * to a share `f` of its height first brings that surface to its rim at a lean
 * of `atan((1 - f) H / r)`, and the last of what it holds reaches the rim
 * when the wall is level, at 90 degrees. A drinker leans the vessel through
 * that whole range as it empties, so pouring rules out no lean below it; past
 * it nothing more reaches the lips. The drinking studies the drinking arm
 * cites (Alt Murphy et al. 2006; Murphy, Willén and Sunnerhagen 2011) report
 * the arm's joints and not the vessel's lean, and a search for a measured
 * lean found none, so the bound is the geometry's. An earlier bound of 60
 * degrees, set as "past it the vessel pours", refused a glass the wrist holds
 * at about 69.5 degrees (measured: its deviation at the range's end, the
 * vessel's axis 54.7, 38.9, 25.0 and 10.2 degrees off the asked one at leans
 * of 15, 30, 45 and 60).
 */
export const HUMAN_DRINKING_LEAN_MOST: number = 90;
