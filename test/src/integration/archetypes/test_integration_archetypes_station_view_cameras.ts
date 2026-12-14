import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import * as THREE from "three";

import { prepareArchetypeStationViews } from "./prepareArchetypeStationViews";

/** Resolve each station view to its station's eye looking at its target. */
export function test_integration_archetypes_station_view_cameras(): void {
  const fixture: ReturnType<typeof prepareArchetypeStationViews> = prepareArchetypeStationViews();
  fixture.keys.forEach((key: string, index: number): void => {
    const pose = fixture.furnished[index]!.pose!;
    const camera: THREE.Camera = fixture.resolve(key, fixture.views);
    assert.ok(vclose(camera.position, pose.position), `${key} position`);
    assert.ok(vclose(camera.getWorldDirection(new THREE.Vector3()), pose.direction), `${key} direction`);
  });
}
