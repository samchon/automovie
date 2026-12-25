/**
 * Half of the ranges through which the pelvis and the upper trunk turn about the upright in a run:
 * 10.64 degrees of men and 13.21 of women for the pelvis at the slow speed, and to each side 15.3 to
 * 21.5 degrees for the trunk. Both are to the side of the foot that lands next as the other one
 * leaves, and the pelvis hardly turns in the flight, as the curves of one runner show.
 *
 * @reference [Perpiñá-Martínez et al. 2023](https://doi.org/10.3390/ijerph20043631): Table 2, pelvic transverse rotation ranges during running.
 * @reference [Weber and McClinton 2020](https://doi.org/10.26603/ijspt20200910): Figure 4, upper trunk rotation ranges during running.
 * @reference [Li, Walker, Kakar and Simpson 2015](https://ojs.ub.uni-konstanz.de/cpa/article/view/6591): Figure 2, upper trunk-pelvis axial rotation phase during running.
 */
export const RUN_TRUNK = { pelvis: 6, chest: 17.5 } as const;
