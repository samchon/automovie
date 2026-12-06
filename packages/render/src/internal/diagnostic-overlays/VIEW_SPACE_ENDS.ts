/**
 * The line of three.js's line shader after which both ends are in view space.
 */
export const VIEW_SPACE_ENDS: string =
  "vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );";
