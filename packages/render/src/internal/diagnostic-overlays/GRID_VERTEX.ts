/**
 * Vertex stage of the floor grid. The rectangle grows by one step on each side,
 * so the lines on its edges keep their whole width.
 */
export const GRID_VERTEX: string = `
uniform vec2 gridOffset;
uniform float gridStep;
varying vec2 vGrid;
#include <common>
#include <clipping_planes_pars_vertex>
void main() {
  vec3 transformed = position;
  transformed.xz += sign( position.xz ) * gridStep;
  vGrid = transformed.xz + gridOffset;
  #include <project_vertex>
  #include <clipping_planes_vertex>
}
`;
