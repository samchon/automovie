import type { IAutoMovieSceneDisplay, IAutoMovieSceneNode } from "@automovie/interface";

import { renderFixtureIdentity } from "./renderFixtureIdentity";
import { renderFixtureNode } from "./renderFixtureNode";

/**
 * Five model-referencing nodes and two authored lights, optionally reversed or
 * extended by one unrelated prop.
 */
export function sceneFixture(props?: {
  /** Stage the nodes in reverse order, to prove order independence. */
  reversed?: boolean;
  /** Add one unrelated prop, to prove an irrelevant edit changes no colour. */
  extra?: boolean;
}): IAutoMovieSceneDisplay {
  const nodes: IAutoMovieSceneNode[] = [
    renderFixtureNode("tower/hall-wall", "wall-model"),
    renderFixtureNode("tower/vault-wall", "wall-model"),
    renderFixtureNode("tower/hall-door-leaf", "door-model"),
    renderFixtureNode("tower/loft-slab", "slab-model"),
    renderFixtureNode("lantern", "prop-model"),
  ];
  if (props?.extra === true)
    nodes.push(renderFixtureNode("crate", "prop-model"));
  return {
    id: "tower-scene",
    name: null,
    nodes: props?.reversed === true ? [...nodes].reverse() : nodes,
    cameras: [],
    lights: [
      {
        id: "sun",
        type: "directional",
        transform: renderFixtureIdentity,
        color: { r: 1, g: 1, b: 1, a: 1, hex: null },
        intensity: 3,
        castShadow: true,
        shadow: { mapSize: 1024, bias: 0, normalBias: 0, near: 0.1, far: 50 },
      },
      {
        id: "fill",
        type: "point",
        transform: renderFixtureIdentity,
        color: { r: 1, g: 1, b: 1, a: 1, hex: null },
        intensity: 1,
        range: 0,
      },
    ],
  };
}
