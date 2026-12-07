---
title: "Controlled AI Editing in Landscape Architecture"
description: "Three AI edits to the same landscape rendering show how a mask can limit autumn color to the intended trees."
stage: development
published: 2026-09-11
thumbnail: ../../assets/controlled-ai-editing/final-result.png
thumbnailAlt: "A landscape rendering with selected trees changed to crimson autumn foliage."
---

*By Xiaoyu Li*

I tested three ways to introduce crimson autumn foliage into an existing landscape rendering. The first two edits showed how easily AI could miss a canopy or recolor a neighboring tree. The third used a selection mask to place the new foliage and preserved every pixel outside the selected area.

![The final landscape rendering with selected trees changed to crimson autumn foliage.](../../assets/controlled-ai-editing/final-result.png)

<p class="figure-caption">Figure 1. The final result from Prompt 3. The autumn treatment is confined to the selection mask. <a href="../../downloads/controlled-ai-editing/final-result.png">Full-size PNG</a>.</p>

## A small edit with a clear design purpose

In a landscape presentation, a seasonal planting variation should be easy to compare with the original scheme. The paths, pavilions, people, and lighting provide a stable setting for that comparison. If AI changes additional planting or alters the surrounding image, viewers are no longer comparing the same proposal. This case shows how a designer can specify a local visual change and check whether the boundary was actually respected.

## The original image and selection mask

The original rendering and mask share the same framing. White marks the trees selected for recoloring, and black protects the rest of the scene.

![The original dusk landscape rendering with green foliage, paths, pavilions, people, and lighting.](../../assets/controlled-ai-editing/original-rendering.png)

<p class="figure-caption">Figure 2. The original rendering establishes the composition, tree locations, texture, and dusk lighting. <a href="../../downloads/controlled-ai-editing/original-rendering.png">Full-size PNG</a>.</p>

![The aligned black-and-white mask defining editable tree regions.](../../assets/controlled-ai-editing/selection-mask.png)

<p class="figure-caption">Figure 3. The aligned selection mask. Its white regions define where edits are permitted. <a href="../../downloads/controlled-ai-editing/selection-mask.png">Full-size PNG</a>.</p>

Within the white regions, only visible leaves should change. Trunks and background gaps still need protection.

## How the first two prompts behaved

![Side-by-side landscape results from Prompt 1 and Prompt 2.](../../assets/controlled-ai-editing/prompt-comparison.png)

<p class="figure-caption">Figure 4. Prompt 1 changes more trees than requested. Prompt 2 limits the edit more closely but leaves some selected canopies unchanged. <a href="../../downloads/controlled-ai-editing/prompt-comparison.png">Full-size PNG</a>.</p>

### Prompt 1 used the mask to identify trees

The first prompt said, "Use Image 2 only to locate the selected trees." It also restricted changes to leaves inside white regions and protected black areas. Even with those instructions, some unselected trees turned red. The model still had to interpret the selection and its boundaries during generation.

![Matching crops of the original, black mask, Prompt 1, and Prompt 3 showing a protected tree.](../../assets/controlled-ai-editing/protected-tree-comparison.png)

<p class="figure-caption">Figure 5. This crop is entirely black in the mask. Prompt 1 recolors its tree; Prompt 3 preserves the original. <a href="../../downloads/controlled-ai-editing/protected-tree-comparison.png">Full-size PNG</a>.</p>

### Prompt 2 stated a stricter boundary

The second prompt stated, "The mask is an edit boundary, not a reference for identifying whole trees." It explicitly protected black areas and left uncertain pixels unchanged. Some selected foliage was still missed, including the central canopy below. Stronger wording did not produce complete coverage in this run.

![Matching crops showing an editable central canopy missed by Prompt 2 and recolored by Prompt 3.](../../assets/controlled-ai-editing/selected-canopy-comparison.png)

<p class="figure-caption">Figure 6. A selected central canopy is missed by Prompt 2 and recolored by Prompt 3. White in the mask marks the editable part of this crop. <a href="../../downloads/controlled-ai-editing/selected-canopy-comparison.png">Full-size PNG</a>.</p>

## What made the third workflow work

Prompt 3 used AI to produce the autumn foliage, then combined the selected areas with the original rendering. This kept the edit within the mask, even where the AI-generated image had changed the surroundings.

<div class="article-table" role="region" aria-label="Comparison of the three prompt versions" tabindex="0">
<table>
<thead><tr><th scope="col">Version</th><th scope="col">How the mask was used</th><th scope="col">Result in this case</th></tr></thead>
<tbody>
<tr><td>Prompt 1</td><td>A reference for identifying the selected trees</td><td>Additional unselected trees turned red</td></tr>
<tr><td>Prompt 2</td><td>An explicit boundary described in words</td><td>Some selected foliage remained unchanged</td></tr>
<tr><td>Prompt 3</td><td>A binary selection applied by code</td><td>Selected tree groups recolored and protected pixels preserved</td></tr>
</tbody>
</table>
</div>

### What the pixel comparison showed

A comparison of the full-size PNGs confirmed that zero pixels changed outside the selection.

<div class="article-table" role="region" aria-label="Pixel verification results" tabindex="0">
<table>
<thead><tr><th scope="col">Check</th><th scope="col">Verified result</th></tr></thead>
<tbody>
<tr><td>Output dimensions</td><td>1672 by 941 pixels</td></tr>
<tr><td>Changed pixels outside the mask</td><td>0</td></tr>
<tr><td>Changed pixels inside the mask</td><td>425,485</td></tr>
</tbody>
</table>
</div>

[Download the verification report](../../downloads/controlled-ai-editing/pixel-verification.json).

The count inside the selection includes changes to any pixel. Leaf color, trunks, and canopy gaps still need visual review.

## Using the method in design practice

The method can help compare planting palettes or paving finishes while preserving context. Match the mask to the task: select leaves separately from trunks, or include the expected shadow area when adding a shade tree. AI supplies a visual candidate; the landscape architect controls the selection and judges the result. Plant suitability and shade performance need separate assessment.

## Example prompt

<pre class="prompt-template">Recolor the selected tree foliage to autumn crimson, with subtle scarlet and burgundy variation. Keep the original canopy shapes, trunks, background gaps, and dusk lighting.

Composite the generated foliage into the original rendering using the aligned black-and-white mask. Use the generated pixels in the selected area and the original pixels everywhere else. Compare the resulting PNG with the original and confirm that zero pixels changed outside the selection.</pre>

*Images supplied by Xiaoyu Li.*
