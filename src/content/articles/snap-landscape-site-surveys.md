---
title: "Using SNAP in Landscape Site Surveys"
description: "How point cloud segmentation can help landscape architects document existing trees, structures, and routes alongside field observations."
stage: research
published: 2026-10-04
thumbnail: ../../assets/snap-survey/tree-segmentation.png
thumbnailAlt: "Conceptual point cloud illustration showing a tree candidate selected with a point prompt."
---

SNAP is an interactive point cloud segmentation model. Users can select an object with point prompts and refine its candidate segmentation. It also supports a text-based segmentation pipeline and was developed for indoor, outdoor, and aerial point clouds. [SNAP project](https://neu-vi.github.io/SNAP/)

In a landscape survey, SNAP could help turn a dense three-dimensional scan into an inventory of features a designer can review on site. Three AI-generated concept illustrations show how that might work for trees, structures, and circulation routes.

## Trees and canopy groups

A tree selection gives field photographs and notes a three-dimensional location. It can help distinguish overlapping crowns and show how a tree relates to a nearby path or structure.

![Conceptual illustration comparing a survey point cloud with a tree candidate selected using a point prompt.](../../assets/snap-survey/tree-segmentation.png)

<p class="figure-caption">Figure 1. A conceptual illustration of a point prompt identifying a candidate tree region.</p>

Where the survey captures sufficient detail, reviewed selections could support subsequent estimates of canopy extent or tree height. These measurements require separate methods: height needs an appropriate ground reference, while canopy footprint needs a defined boundary calculation.

Species, tree condition, and retention recommendations still require field assessment. A geometric selection should not be treated as an arboricultural diagnosis.

## Buildings and landscape edges

Another proposed application is selecting built features such as pavilions, retaining walls, or stair sequences for closer examination.

![Conceptual illustration comparing a survey point cloud with the pavilion's sampled building surfaces highlighted as a candidate selection.](../../assets/snap-survey/building-segmentation.png)

<p class="figure-caption">Figure 2. A conceptual selection of the pavilion’s sampled surfaces.</p>

Separating a feature from the surrounding point cloud could make its relationship to vegetation and circulation easier to inspect. A designer could review a wall in section, examine a level change beside a route, or connect a field photograph to a specific location in the three-dimensional survey.

This approach is most useful when the feature is sufficiently represented in the scan. Small edges or partially hidden surfaces may remain difficult to distinguish. Dimensions used for design decisions should be checked against the survey's accuracy and completeness.

## Roads and pedestrian routes

A road or path selection could show where an existing route meets planting, entrances, and changes in level. Gaps or unclear edges can point to places where more measurements are needed.

![Conceptual illustration comparing a survey point cloud with the sampled surface of a curving road or path highlighted as a candidate selection.](../../assets/snap-survey/road-segmentation.png)

<p class="figure-caption">Figure 3. A conceptual selection of points along a curving paved route.</p>

The selection could provide a reference for inspecting route width or slope using separate measurement methods and suitable survey data. It does not establish pavement permeability, drainage performance, or accessibility compliance. Those questions require additional evidence and assessment.

## How selections inform fieldwork

For example, a candidate tree region that overlaps a pavilion could prompt a check of canopy clearance and trunk location. A poorly captured wall or road edge could indicate where additional photographs or measurements are needed.

These selections can give field observations a common spatial reference. The quality and coverage of the scan determine how much of the inventory can be developed from the point cloud. [SNAP research paper](https://arxiv.org/html/2510.11565v2)
