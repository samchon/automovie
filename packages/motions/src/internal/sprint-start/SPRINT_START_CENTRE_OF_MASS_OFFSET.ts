/**
 * Distance of the sprinter's centre of mass behind the line in the set, in metres.
 *
 * The whole body's centre of mass behind the start line in the set, metres
 * along the ground, by the sprinter's sex as the sources stratify it: 22.9 cm
 * for elite men (Slawinski et al. 2010, J Strength Cond Res 24:896, n = 6)
 * and 16.2 cm for world-class women (Ciacci et al. 2017, J Sports Sci
 * 35:1270, n = 4), both read as Valamatos et al. 2022 report them (Int J
 * Environ Res Public Health 19:4074, section 4.1.2), the primary texts being
 * closed.
 */
export const SPRINT_START_CENTRE_OF_MASS_OFFSET: Readonly<Record<CENTREEntryItem, number>> = {
  female: 0.162,
  male: 0.229,
};

/**
 * The alternatives of `CENTREEntryItem`'s site.
 */
type CENTREEntryItem = "female" | "male";
