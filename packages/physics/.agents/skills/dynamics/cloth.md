# Cloth material

## Rest shape

Keep flat coordinates in metres along warp and weft at each panel corner. Derive rest lengths, angles and areas there. Wrapping the panel onto a support changes placed lengths only.

## Map the sewn mesh

Map each pattern corner to a physical particle. Weld stitched corners that move together. Keep coincident unjoined layers separate.

Map each display vertex to its particle or to a triangle with interpolation weights. Count mass once per layer from retained flat area and areal density, including folded fabric.

Check that the solver preserves the draft. Using a stretched pose as rest erases preload. Keep separate panel coordinates at welds. Report any rest lengths or material laws the solver cannot carry.

## Measure strain

Measure each face through its deformation gradient $F=D_sD_m^{-1}$, with the same two directed triangle edges as the columns of the flat matrix $D_m$ in material coordinates and the placed matrix $D_s$ in space. Leave out a face whose $D_m$ is singular and name it.

Measure engineering strain along warp, weft and both diagonal biases. Measure shear from the change in angle between warp and weft. Measure bending from the change in curvature in material coordinates. Rotate the mesh relative to a fixed physical bend and refine it to check energy convergence. Check the interior and free edges separately.

Check the full face, including when every edge passes: its area ratio, signed angular shear between the placed yarn directions and principal stretches. Name a collapsed face before division. Compute the area ratio from the cross product of the placed yarn directions, since subtracting nearly equal squared lengths loses precision on highly sheared cloth. Record the worst face for each limit and its distance from the nearest pin or seam.

## Calibrate the response

Calibrate tension from directional strip tests, shear from in-plane distortion and bending from out-of-plane deflection. Check the fitted laws against independent loads and bias samples. Use one set of coefficients for every piece cut from the same fabric. Keep measured thickness separate from extra collision clearance.

Keep a measured limit on material extension separate from a delivery threshold. A constraint that stops stretching carries load. Include its reaction in force balance. Check the delivered strain independently.

## Check convergence

Repeat the load with finer triangles, changed edge directions and smaller solver steps. Compare extension, sag and reactions against measurement uncertainty and required accuracy.

Compare symmetric and perturbed collision-free starts within one shared solve budget, including when the first start succeeds. Report distinct stable folds and any change in admission. Among admitted folds, keep the one from the declared placement. Lower energy alone does not identify it.

Judge settling over a physical interval by residual forces, speed and constraint errors. Iteration count alone gives no error bound.
