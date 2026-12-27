/** Name of the viewer mesh drawing one flame cue (`flame:<node>/<cue id>`). */
export function flameNodeName(node: string, cue: string): string {
  return `flame:${node}/${cue}`;
}
