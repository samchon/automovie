# Choose contact tolerances

Judge drawn contacts by the solver's tolerance. Keep detection offsets, display rounding and differences between the drawn mesh and the solid out of the penetration allowance.

Use a default only when the request omits that quantity.

| Quantity | Default | Source |
| --- | --- | --- |
| Rigid-body penetration below which no correction occurs | 0.02 m | [Jolt `mPenetrationSlop`](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/PhysicsSettings.h) |
| Allowed penetration of a whole body at planned rest on a support | 0.001 m | [Drake `penetration_allowance`](https://github.com/RobotLocomotion/drake/blob/master/multibody/plant/multibody_plant_config.h) |
| Distance at which a contact site counts as resting on a surface | 0.01 m times the placed body's scale | O3DE [`s_surfaceThreshold`](https://github.com/o3de/o3de/blob/development/Gems/EMotionFX/Code/EMotionFX/Source/BlendTreeFootIKNode.h) and [actor scale](https://github.com/o3de/o3de/blob/development/Gems/EMotionFX/Code/EMotionFX/Source/BlendTreeFootIKNode.cpp) |
| Offset for detecting contact before shapes touch | Use 0.02 times the scene's typical body length for each shape. Add both offsets. | [PhysX `setContactOffset`](https://github.com/NVIDIA-Omniverse/PhysX/blob/main/physx/include/PxShape.h) |
