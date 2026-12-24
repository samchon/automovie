import * as THREE from "three";

/**
 * The colour that a token of the site's styles has now.
 *
 * @param element The element whose styles are read.
 * @param token The token's name, with its dashes.
 * @returns The colour.
 */
export function tokenColor(element: Element, token: string): THREE.Color {
  return new THREE.Color(getComputedStyle(element).getPropertyValue(token).trim());
}
