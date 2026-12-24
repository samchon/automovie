/**
 * How a high dynamic range picture is brought to a normal screen: from the peak
 * light Rec. ITU-R BT.2100 grades on, in cd/m², to the light of a white page in
 * such a picture (Report ITU-R BT.2408-7, section 2.1), by the named curve.
 */
export const SCREEN_VIEW = {
  peak: 1_000,
  white: 203,
  curve: "BT.2390 EETF from 1000 to 203 cd/m2, sRGB",
} as const;
