# Choose contact tolerances

For requested geometric checks, judge drawn contacts by the declared tolerance. Keep detection offsets, display rounding and differences between the drawn mesh and the solid out of the penetration allowance.

Use a default only when the request omits that quantity. Keep absolute metre defaults fixed when resizing the scene. Apply the listed scale or length once to a relative default. Never transfer a default between detection, correction, site classification and acceptance at rest.

| Quantity | Default |
| --- | --- |
| Rigid-body penetration below which no correction occurs | 0.02 m |
| Allowed penetration of a whole body at planned rest on a support | 0.001 m |
| Distance at which a contact site counts as resting on a surface | 0.01 m times the placed body's scale |
| Offset for detecting contact before shapes touch | Use 0.02 times the scene's typical body length for each shape. Add both offsets. |
