/**
 * The shader expression for the size of one pixel in the scene at the depth of
 * a view-space point: `2 z / (P11 h)`, where `P11` is the projection's vertical
 * scale and `h` the picture's height in pixels. An orthographic projection has
 * one size at every depth.
 *
 * @param view Name of the view-space point.
 * @param height Expression for the picture's height in pixels.
 */
export function inspectionPixelShader(view: string, height: string): string {
  return `( 2.0 * ( isOrthographic ? 1.0 : max( 0.0, - ${view}.z ) ) / ( projectionMatrix[ 1 ][ 1 ] * ${height} ) )`;
}
