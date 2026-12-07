---
title: "Using AI to Turn Material Photos into Render Materials"
description: "A concrete wall photograph becomes a set of physically based rendering (PBR) maps, with Blender tests showing how the material responds to light."
stage: visualization
published: 2026-08-25
thumbnail: ../../assets/ai-pbr-materials/source-concrete.png
thumbnailAlt: "An exposed concrete surface with formwork joints, circular holes, and mottled gray color."
---

*By Xiaoyu Li*

A photo of a concrete wall can capture exactly the color and pattern we want for a design. Getting that surface into a 3D render takes more work. The renderer also needs to know how the surface catches light, where it has small bumps, and how sharp its reflections should be. In a physically based rendering (PBR) material, texture maps describe these different surface properties.

In this example, an AI assistant helped turn the concrete photograph into aligned material maps. Blender renders show which features look convincing under changing light and which still depend on assumptions about the wall.

## Why custom materials take more work

For many designers, a renderer's material library has been the easiest place to start. Its concrete, stone, wood, and paving materials already have maps and settings that work together. Making a new material from a site photo or supplier image means doing that preparation ourselves.

A photo is a useful starting point, but it contains the lighting from the moment it was taken. A dark patch could be a stain, a shadow, or a small hole. If we use the photo directly, those shadows can remain visible even when the lighting changes in our 3D scene.

The difficult maps are usually **roughness** and **normal or height maps**. Roughness controls whether reflections look sharp or spread out. One photo rarely shows enough reflection behavior to tell us the correct value across the surface. Normal and height maps describe surface relief. They require us to separate real grooves and pores from changes in color and lighting. These properties can be ambiguous in a single view. [Research on single image material capture](https://arxiv.org/abs/1810.09718) explains why additional lighting and viewing conditions matter.

For example, making every dark area in a concrete photo lower would turn broad stains into large dents. A usable material needs a more careful reading of the image.

## Which materials are good starting points for AI

For a workflow like this, relatively flat, matte surfaces with readable patterns are practical starting points: concrete, plaster, brick, paving, unpolished stone, and some wood surfaces. A clear photo taken nearly straight on helps, especially when strong shadows and reflections are limited.

Computer vision can use edges, repeated patterns, texture, and shading as clues. Material estimation models can also learn from examples of surfaces rendered under different lights. This gives them a basis for suggesting how color, small surface details, and reflections might fit together. Research such as [Materials for Masses](https://arxiv.org/abs/1804.05790) has demonstrated this approach on nearly flat material samples photographed with a flash. Clear patterns and simpler reflections make these surfaces useful candidates for trying a similar workflow.

Glossy metal, glass, translucent surfaces, and wet materials need more care. Their appearance depends strongly on the light and viewing angle. A reflection in a photo may show the surrounding scene rather than a pattern on the material itself.

In this example, AI helped write the Python image-processing code that calculated the maps from the photograph. Blender’s Cycles renderer provided the lighting tests.

## From concrete photo to rendered material

The starting reference was an 800 by 450 pixel image of exposed concrete. It showed formwork joints, rows of circular holes, small pores, and broad patches of uneven color.

![The original concrete image with formwork joints, circular holes, and mottled gray color.](../../assets/ai-pbr-materials/source-concrete.png)

<p class="figure-caption">Figure 1. The reference photograph shows the wall’s formwork joints, circular recesses, and mottled surface.</p>

The formwork joints and circular holes became features in the relief maps. The broad gray mottling remained mainly in the color map.

![An illustrated sequence from the reference photograph to aligned maps, Blender renders, and assessment at the intended viewing distance.](../../assets/ai-pbr-materials/workflow.svg)

<p class="figure-caption">Figure 2. The workflow and the role of each map. All maps share one image layout.</p>

### One shared crop

A 664 × 324 pixel crop contained about two formwork repeats in each direction. Using that crop for every map kept the joints and holes aligned as the pattern repeated.

### How the maps work together

Each map has a different job, but the joints and holes must stay in the same places throughout the set.

<div class="article-table" role="region" aria-label="Material map roles" tabindex="0">
<table>
<thead><tr><th scope="col">Map</th><th scope="col">What it controls</th><th scope="col">What happened in this example</th></tr></thead>
<tbody>
<tr><td>🎨 Base Color</td><td>Surface color</td><td>Reduced broad lighting variation while preserving the concrete's mottling.</td></tr>
<tr><td><svg class="ui-arrow" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14"/></svg> Normal</td><td>How small details catch light</td><td>Calculated from the same height field used for the joints, holes, and small pores.</td></tr>
<tr><td>↕ Height</td><td>Relative surface relief</td><td>Kept the main wall flat and represented joints and holes as recesses.</td></tr>
<tr><td>◐ Roughness</td><td>How sharp reflections appear</td><td>Started near 0.84, with small variations around surface features. These values were assumptions.</td></tr>
<tr><td>◒ Ambient Occlusion</td><td>Approximate local shading in recesses</td><td>Estimated from the height field and used lightly in the material.</td></tr>
<tr><td>● Metallic</td><td>Whether the surface behaves as metal</td><td>Set to zero for concrete.</td></tr>
</tbody>
</table>
</div>

![The six aligned concrete maps arranged in a grid: Base Color, Normal, Roughness, Height, Ambient Occlusion, and Metallic.](../../assets/ai-pbr-materials/texture-overview.png)

<p class="figure-caption">Figure 3. The map set. The broad color patches stay mainly in Base Color; the relief maps focus on joints, holes, and small surface details.</p>

Deriving the Normal map from the Height map keeps the joints, holes, and pores in the same positions as the surface catches light.

Roughness also needs its own reasoning. Simply converting the color photo to grayscale would make darker concrete patches behave differently in reflections without evidence that they should.

### How the concrete responds to light

The test scene contained a wall, a sphere, and a plane with the material repeated three by three. The wall showed the pattern clearly, the sphere helped reveal reflection behavior, and the repeated plane exposed edge problems.

Three lighting setups were used: soft front light, light grazing from the left, and light grazing from the right. Each was rendered with color only, fixed gray color plus Normal, and the full material. The gray version helped reveal whether color patches had accidentally become bumps.

![Nine Cycles renders comparing color only, gray with normal detail, and the full concrete material under front, left, and right lighting.](../../assets/ai-pbr-materials/render-overview.png)

<p class="figure-caption">Figure 4. Blender Cycles renders under front, left, and right lighting. The rows compare the unlit color map, a gray surface with normal detail, and the full material.</p>

### What the renders revealed

Early renders made the holes and joints look too deep. Shallower relief brought the surface closer to the reference, and the Height, Normal, and Ambient Occlusion maps changed together to reflect it.

The tiled test rendered without obvious seams, although the repeating color pattern remained visible.

### Where this material works

The tile size of about 3.315 × 1.615 m, 4 mm circular recesses, 1.5 mm joints, and roughness values are estimates. The renders show how those choices affect the appearance of the material.

At 664 by 324 pixels, this result is more suitable for medium and distant views. Close views expose the limited detail, simplified holes, and softened edges. A close view of the material would benefit from a better source image or additional capture data.

## Example prompt

<pre class="prompt-template">
Turn the concrete photograph into a PBR material for a landscape render. Use the same crop and feature positions across Base Color, Normal, Height, Roughness, Ambient Occlusion, and Metallic. Preserve the broad mottling as color variation and represent the formwork joints and circular holes as shallow recesses. Treat roughness and depth as estimates.

Render the concrete under soft front light and grazing light from both sides. Compare color alone, a gray surface with relief, and the full material. Show how the texture repeats over a larger surface and whether it holds up at the intended viewing distance.
</pre>
