# Cloth material

- Derive rest lengths, angles and areas from the flat panel along warp and weft. Wrapping the panel onto a support changes placed lengths only, and a stretched pose taken as rest erases preload.
- Weld stitched corners that move together, and keep coincident unjoined layers separate. Count mass once per layer, including folds.
- Keep the measured thickness apart from any added collision clearance.

## Measure strain

Measure strain on whole faces through the deformation gradient, because a face can fail while every edge passes. Record the worst face for each limit and its distance from the nearest pin or seam. Leave out and name a face whose flat matrix is singular, and name a collapsed face before division. Compute an area ratio from the cross product of the placed yarn directions, because subtracting nearly equal squared lengths loses precision on sheared cloth.

## Calibrate the response

Calibrate tension from directional strip tests, shear from in-plane distortion and bending from out-of-plane deflection, and check the laws against independent loads and bias samples. Use one set of coefficients for every piece cut from the same fabric.

Keep a measured limit on material extension separate from a delivery threshold. A constraint that stops stretching carries load, so include its reaction in force balance.

## Check convergence

Repeat the load with finer triangles, changed edge directions and smaller steps, from symmetric and perturbed starts. Among admitted folds, keep the one from the declared placement, since lower energy alone does not identify it. Judge settling by residual forces, speed and constraint errors over a physical interval.
