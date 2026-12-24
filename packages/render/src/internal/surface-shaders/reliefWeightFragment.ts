import { editShader } from "../shader-program/editShader";

/** Multiply base normal-map slopes by interpolated relief after their native scale. */
export function reliefWeightFragment(fragmentShader: string): string {
  return editShader(fragmentShader, [
    { place: "common", after: "varying float vReliefWeight;" },
    {
      place: "normalSlopes",
      after: `mapN.xy *= vReliefWeight;
#ifdef USE_SLOPE_VARIANCE
	slopeVariance *= vReliefWeight * vReliefWeight;
#endif`,
    },
  ]);
}
