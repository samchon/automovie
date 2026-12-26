import { LIGHT_PATTERN_SLOTS } from "./LIGHT_PATTERN_SLOTS";
import { writeLightPattern } from "./writeLightPattern";

/** The patterns of the lights, as the haze reads them. */
export const LIGHT_PATTERN_GLSL: string = `uniform highp sampler2DArray uLightMaps;
uniform mat4 uLightPlaces[${LIGHT_PATTERN_SLOTS}];
${writeLightPattern("uLightMaps", "uLightPlaces")}`;
