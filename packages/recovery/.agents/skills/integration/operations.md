# Choose a recovery operation

[Choose the operation](../../../README.md#choose-a-way) by the available observations.

- Reconstruct shape from [registered triangles](../reconstruction/sections.md) or [calibrated silhouettes](../measurement/silhouettes.md).
- Estimate camera poses from known sites or [calibrate a camera](../estimation/calibration.md) with a target.
- Build a [sparse map](../estimation/mapping.md) from overlapping calibrated views.
- Derive [lengths or proportions](../measurement/scale.md) for any subject from confirmed marks. Use marks and [portraits](../measurement/portraits.md) to estimate editable parameters for Human or another model.

Return geometry and editable parameters as data to the compiler SDK. Leave admission and physical properties to the compiler and figure generation to `@automovie/human`.

Implement missing calculations in general form in the responsible module or report them there.
