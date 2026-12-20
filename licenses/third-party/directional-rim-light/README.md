# Directional Rim Light

Algorithm reference: PixiJS Filters BevelFilter, https://github.com/pixijs/filters/blob/main/src/bevel/bevel.frag . License: MIT, copyright (c) 2013-2025 Mathew Groves, Chad Engler. Accessed 2026-10-24.

SAL adapts the directional alpha-difference technique for linear premultiplied RGBA. Pixel-spaced inward samples soften the rim with adjustable feather, RGB color and light opacity. A separate farther-in sampling band feathers darkening only across unlit subject pixels; all lit pixels are protected. Light opacity does not change subject alpha or shadow strength. The original image alpha is preserved. No PixiJS runtime is included. This is an adapted effect, not an unchanged upstream renderer.

The MIT license and original copyright notice are preserved in LICENSE. SAL implementation: src/effects/lab/directional-rim-light.frag and directional-rim-light.json.
