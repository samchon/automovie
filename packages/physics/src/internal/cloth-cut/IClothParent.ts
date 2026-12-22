/** Earlier particles whose weighted mean a particle was where a cut made it. Weights sum to one. */
export type IClothParent = readonly (readonly [particle: number, weight: number])[];
