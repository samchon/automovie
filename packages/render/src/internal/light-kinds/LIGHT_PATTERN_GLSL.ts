import { LIGHT_PATTERNS } from "./LIGHT_PATTERNS";
import { writeLightPattern } from "./writeLightPattern";

/** The patterns of the lights, as the haze reads them. */
export const LIGHT_PATTERN_GLSL: string = `uniform highp sampler2DArray uLightMaps;
uniform mat4 uLightPlaces[${LIGHT_PATTERNS.places.length}];
${writeLightPattern("uLightMaps", "uLightPlaces")}`;
