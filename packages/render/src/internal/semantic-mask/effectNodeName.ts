/** Name of the viewer mesh drawing the particles of one effect. */
export function effectNodeName(zone: string, effect: string): string {
  return `effect:${zone}:${effect}`;
}
