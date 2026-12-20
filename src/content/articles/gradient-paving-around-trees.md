---
title: "Gradient Paving Around Trees in Grasshopper"
description: "Use editable tree points in Rhino 8 to shape a paving pattern, adjust the opening around each trunk, and give the pavers thickness."
stage: development
published: 2026-12-10
publishedLabel: "Dec.10.2026"
thumbnail: ../../assets/gradient-paving-around-trees/gradient-paving-cover.webp
thumbnailAlt: "A tree-driven gradient paving layout in Rhino and its Grasshopper definition."
---

*By XIAOYU LI, JINGXI PENG, YINING LIU*

Move a tree in Rhino and the paving around it changes as soon as you release the mouse. The Grasshopper definition lets you test different tree layouts while keeping the site boundary and paving grid fixed.

<figure style="margin:0 0 32px">
<video controls playsinline preload="metadata" poster="../../downloads/gradient-paving-around-trees/gradient-paving-cover.webp" style="display:block;width:100%;height:auto;background:#141414" aria-label="35-second demonstration of gradient paving around editable tree points">
  <source src="../../downloads/gradient-paving-around-trees/gradient-paving-demo.mp4" type="video/mp4" />
  <a href="../../downloads/gradient-paving-around-trees/gradient-paving-demo.mp4">Watch the demonstration</a>.
</video>
<figcaption class="figure-caption" style="margin:9px 0 0">Follow the paving layout in Rhino on the left and the Grasshopper controls on the right.</figcaption>
</figure>

<a href="../../downloads/gradient-paving-around-trees/Gradient_Paving_EN.zip" download>Download the Grasshopper definition, sample Rhino model, and English quick start guide (ZIP)</a>

## 1. Set the site boundary

Open the sample model in Rhino 8 or draw a closed rectangle in **Top** view. Work in **millimeters**. Use a single, flat, horizontal outline without holes or self-intersections.

Open the Grasshopper definition. Right-click **A · Site Boundary**, choose **B · Set one Curve**, and select the outline in Rhino.

![Rhino rectangle and the highlighted Set one Curve option in Grasshopper.](../../assets/gradient-paving-around-trees/01-reference-boundary.webp)

## 2. Generate and edit tree points

Set **Tree Count** and **Random Seed**, then click **A · Generate Tree Points**. Drag a point in Rhino and release it to update the paving. You can also add or delete points on the `Paving_Tree_Points` layer. Save the Rhino model to keep your edits.

![Paving before and after moving tree points within the same rectangle.](../../assets/gradient-paving-around-trees/02-edit-tree-points.webp)

## 3. Adjust the paving pattern

In **02 Paving Controls**, adjust one slider at a time to see how each affects the plan.

- **A · Grid Pitch** sets the spacing of the underlying grid.
- **B · Transition Radius** controls how far the pattern changes around each tree.
- **C · Tree Clearance** sets the size of the opening around each trunk.

![The same rectangle with grid pitches of 787 mm and 1,143 mm.](../../assets/gradient-paving-around-trees/03-grid-pitch.webp)

<p class="figure-caption">Increasing the grid pitch from 787 mm to 1,143 mm spaces the pavers farther apart. The trees stay in place.</p>

## 4. Add thickness in 3D (optional)

Connect **A · 01 Paver Outlines** to **B · 3D Curve Input** in Grasshopper.

![Grasshopper connection between the paver outlines and the 3D curve input, with the thickness slider marked C.](../../assets/gradient-paving-around-trees/04-node-connection.webp)

Switch to **Perspective** in Rhino and drag **C · Thickness (mm)**. The pavers extrude upward while their bases stay at the same elevation.

![Paving solids before and after increasing the thickness.](../../assets/gradient-paving-around-trees/04-upward-extrusion.webp)
