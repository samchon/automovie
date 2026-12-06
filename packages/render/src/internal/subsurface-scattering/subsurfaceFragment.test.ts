import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { subsurfaceFragment } from "./subsurfaceFragment";
import { subsurfacePhysicalChunk } from "./subsurfacePhysicalChunk";

describe("subsurfaceFragment", (): void => {
  test("expands the physical lighting include into the patched chunk in place", (): void => {
    const source: string = THREE.ShaderLib.physical.fragmentShader;
    const patched: string = subsurfaceFragment(source);
    const chunk: string = subsurfacePhysicalChunk(THREE.ShaderChunk.lights_physical_pars_fragment);
    assert.equal(patched.includes("#include <lights_physical_pars_fragment>"), false);
    assert.equal(patched.split(chunk).length, 2);
    assert.equal(patched.slice(0, patched.indexOf(chunk)), source.slice(0, source.indexOf("#include <lights_physical_pars_fragment>")));
  });

  test("measures the screen-space curvature just before the lights begin, and zero for flat shading", (): void => {
    const patched: string = subsurfaceFragment(THREE.ShaderLib.physical.fragmentShader);
    const begin: number = patched.indexOf("#include <lights_fragment_begin>");
    const assignment: number = patched.lastIndexOf("subsurfaceCurvature = length( fwidth( normalize( vNormal ) ) )", begin);
    assert.ok(assignment !== -1 && assignment < begin);
    assert.match(patched.slice(assignment, begin), /#else\n\tsubsurfaceCurvature = 0\.0;\n#endif\n$/u);
  });

  test("leaves a program without the physical includes unchanged", (): void => {
    assert.equal(subsurfaceFragment("void main() {}"), "void main() {}");
  });
});
