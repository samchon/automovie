/** Name of the viewer object drawing one surface graphic track (`surface-graphic:<node>/<surface>`). */
export function surfaceGraphicNodeName(node: string, surface: string): string {
  return `surface-graphic:${node}/${surface}`;
}
