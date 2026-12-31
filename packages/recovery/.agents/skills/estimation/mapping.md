# Build a sparse map

For calibrated views of a rigid scene, start with the qualifying pair that best constrains its points, regardless of view order. If the caller names a starting pair, consider only that pair as a seed and build only its component.

Use the initial pair to [set the frame and scale](fitting.md) for all views in the component.

If a landmark fails after view registration, report and discard the whole attempt. Keep the previous map. Never drop the landmark to pass.

When building multiple components, start a separate map in its own frame for views with no qualified observation tying them to the current map.
