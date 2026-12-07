---
title: "Using SAM 3 to measure landscape elements in park views"
description: "A practical example of promptable segmentation for measuring visible landscape elements, with checks that keep image coverage separate from park quality."
stage: analysis
pinnedOrder: 1
published: 2026-07-30
thumbnail: ../../assets/park-quality/tree-segmentation.png
thumbnailAlt: "A park photograph with SAM 3 tree segmentation overlays and a binary mask."
---

Photographs taken along a park route can help landscape architects document what visitors see. Image segmentation adds a quantitative layer to that record: it identifies regions in a photograph and allows us to calculate how much of the image they occupy. In this example, SAM 3 is used to explore concrete elements, trees, lawn, people, and more specific planting characteristics.

These measurements can support a park assessment, but they describe the visible composition of sampled views. They do not, on their own, establish a park's ecological performance, accessibility, safety, or overall quality.

## From mapped surfaces to visible landscapes

Satellite and aerial imagery can describe land cover from above. Airborne LiDAR can also provide three-dimensional information about terrain and vegetation. Photographs taken near pedestrian eye level provide a different perspective: the landscape visible from a particular position and direction. These sources answer different questions and can be used together.

Semantic segmentation assigns category labels to image pixels. Its use in measuring visible greenery predates SAM 3; for example, [Kameoka and colleagues (2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8987839/) used image segmentation to calculate a Green View Index from street-view imagery. Conventional urban-scene datasets also cover multiple categories, including vegetation, buildings, roads, and people, as the [Cityscapes class definitions](https://www.cityscapes-dataset.com/dataset-overview/#class-definitions) demonstrate. Their limitation is often a predefined label set, rather than an inability to analyze multiple landscape elements.

SAM 3 offers a more flexible way to specify targets. It supports segmentation prompted by text or visual examples, rather than requiring every target to belong to a fixed list of classes. Its [research paper](https://arxiv.org/abs/2511.16719) describes this task as promptable concept segmentation. For landscape work, that flexibility makes it possible to test concepts beyond broad categories such as vegetation. It still requires checking whether the returned masks match the intended concept.

## Reading a courtyard scene with SAM 3

Each screenshot shows the input photograph on the left, an orange segmentation overlay in the middle, and a binary mask on the right. White pixels in the binary mask represent the selected regions. Combined coverage is the share of the image occupied by all the selected regions, counting overlapping pixels once.

### Concrete elements

The prompt `concrete` selects portions of the pale constructed elements in the courtyard scene. The application reports combined coverage of 12.63% for this run. This is visible mask coverage, not a measurement of the site's total concrete area or its impervious surface ratio: vertical surfaces, perspective, and occlusion all affect the image, and appearance alone does not establish material permeability.

![SAM 3 interface with the concrete prompt, orange masks on courtyard elements, and a white binary mask](../../assets/park-quality/concrete-segmentation.png)

<p class="figure-caption">Figure 1. The concrete prompt produces candidate masks for visible constructed elements. Together, the masks cover 12.63% of the image.</p>

### Trees and lawn

The `tree` prompt produces masks over several trees, but it also includes foreground planting that appears to be shrubs. The reported 30.04% coverage therefore should not be presented as validated tree coverage. This visible error is a useful reminder to inspect masks before turning them into design indicators.

![SAM 3 tree prompt with masks over courtyard trees and foreground shrub planting](../../assets/park-quality/tree-segmentation.png)

<p class="figure-caption">Figure 2. The tree run reports 30.04% combined coverage. Foreground shrubs are also included, so the output requires correction before it can represent tree coverage.</p>

The lawn example highlights portions of the ground vegetation. The 16.50% shown in the example refers to a single mask. The total share of lawn in the photograph would require a review of the full selection.

![Courtyard photograph beside an orange mask over portions of the lawn and a corresponding binary mask](../../assets/park-quality/lawn-segmentation.png)

<p class="figure-caption">Figure 3. The lawn example illustrates visible ground vegetation. One mask covers 16.50% of the image.</p>

### People in the view

The `human` prompt highlights people standing and sitting in the courtyard. The application reports 5.22% combined coverage and 57 masks. A mask count should not be reported as a verified visitor count: detections can be missed, duplicated, or fragmented. Likewise, visible pixel coverage varies with distance and occlusion, so it does not directly measure attendance or intensity of use.

![SAM 3 human prompt with orange masks over people in a courtyard and a binary mask](../../assets/park-quality/people-segmentation.png)

<p class="figure-caption">Figure 4. The selected regions cover 5.22% of the image. Missed people and fragmented or overlapping masks affect the count.</p>

## Testing more specific planting concepts

The second scene explores trees with different foliage colors and ornamental grass planting. Targets such as `green tree` show how a designer can examine a particular planting characteristic within a broader vegetation category. Color, lighting, mixed foliage, and overlapping plants make these distinctions uncertain; the masks need comparison with manually reviewed examples before quantitative comparisons are justified.

![Autumn park path with the green tree prompt, orange segmentation overlays, and a binary mask](../../assets/park-quality/green-tree-segmentation.png)

<p class="figure-caption">Figure 5. The `green tree` masks include some yellow or mixed foliage, showing where the color categories overlap.</p>

![Autumn park path with segmentation overlays on trees with red and orange foliage and a binary mask](../../assets/park-quality/red-foliage-segmentation.png)

<p class="figure-caption">Figure 6. A separate selection highlights trees with red and orange foliage along the path.</p>

![Autumn park path with orange segmentation overlays on ornamental grass beds and a white binary mask](../../assets/park-quality/ornamental-grass-segmentation.png)

<p class="figure-caption">Figure 7. The ornamental-grass example highlights planting beds beside the path. Segmentation of their appearance does not establish a botanical species identification.</p>

## What the pixel measurements mean

For a chosen concept, calculate image coverage as:

```text
Coverage (%) = pixels in the union of the concept's masks
               / total image pixels × 100
```

Using the union counts an overlapping pixel only once. Separate concept runs may also overlap, so their percentages should not automatically be added together. If categories must form a complete partition of the image, define how overlaps and unclassified pixels will be handled.

A Green View Index requires a clear definition of the vegetation included. A tree-only mask excludes lawn, shrubs, and other vegetation; it is not automatically an overall greenery index. Similarly, the share of visible built elements is a compositional measure, not a complete measure of spatial enclosure. Define and validate any enclosure indicator separately.

## Comparing views across a park

A consistent sampling route makes the results comparable. Photographs taken at similar heights, angles, and fields of view give each location a similar basis for comparison. Season and lighting matter especially when the analysis concerns foliage color. Camera settings can also affect the measured proportion of greenery. [Xu and Niu (2024)](https://isprs-archives.copernicus.org/articles/XLVIII-4-2024/517/2024/)

A shared definition of each category and consistent segmentation settings help keep the measurements comparable. Reviewing a sample that includes shade, overlapping vegetation, and distant objects shows where the masks may need correction.

The resulting dataset can support comparisons of sampled park views and identify places for closer field inspection. Combine it with site observations and other relevant measures when assessing park quality. The value of SAM 3 here is a flexible way to propose and measure visible regions, with the landscape architect responsible for defining the indicator and checking the evidence.
