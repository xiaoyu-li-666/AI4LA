---
title: "Using AI to Animate Landscape Diagrams with HTML"
description: "An interactive three-stage delta diagram shows how browser animation can explain landscape processes over time."
stage: communication
published: 2026-09-13
publishedLabel: "Sept.13.2026"
thumbnail: ../../assets/html-animation/delta-storyboard.svg
thumbnailAlt: "Three plan diagrams showing sediment delivery, mouth-bar buildup, and branching around a delta island."
---

Landscape analysis often needs to explain change: how rainwater collects, where sediment settles, or how shadows move. A static diagram can show a route or an end state, but the sequence may need several drawings and a spoken explanation.

An AI-generated HTML animation can bring those drawings together. It can separate a process into readable steps, retain the changes from earlier stages, and let the viewer pause to examine a spatial relationship. The designer supplies the analysis logic; AI helps turn it into a moving explanation.

## What an HTML animation offers

“HTML animation” usually means a web page built with HTML, with SVG, CSS, and JavaScript drawing the scene and controlling its movement. HTML organizes the content, SVG draws lines and shapes, CSS sets their appearance, and JavaScript manages timing and interaction. SVG graphics remain sharp when enlarged, which makes them useful for paths, boundaries, and annotations. [MDN: SVG](https://developer.mozilla.org/en-US/docs/Web/SVG)

For a designer, the practical advantages are editability and access. Colors, labels, speed, and layout can be revised, and the result can play in a browser with pause, replay, or parameter controls. It can also be embedded in a project page so viewers can follow the explanation at their own pace. A self-contained file with inline graphics and code can work without external assets or a network connection.

## What AI can help produce

A short description can give AI the sequence of events and their spatial relationships, such as rainwater flowing down a slope, collecting in a low area, and entering a detention basin.

AI can draft the animation and adapt the pacing to make a change easier to see. The same approach can show stormwater routes, sediment movement, changing shade, vegetation succession, or construction phases.

The analysis still needs a designer's judgment. An animation can make an incorrect sequence look convincing. Check whether each change follows from the stated process, whether the spatial relationships remain consistent, and whether the labels accurately describe what is shown.

## Example: explain delta formation in three stages

The example below uses a simplified river-dominated delta with abundant sediment supply and relatively weak wave and tidal influence. It focuses on one mechanism: sediment deposition builds a mouth bar, which redirects flow and supports further deposition at new mouths. Mouth-bar formation and channel splitting are described in [Edmonds and Slingerland's research](https://doi.org/10.1029/2006JF000574).

<div class="animation-example">
  <iframe data-auto-resize="delta" src="../../downloads/html-animation/delta-formation.html?lang=en" title="Three-stage animation of sediment delivery, accumulation, and delta branching" loading="lazy" sandbox="allow-scripts" style="height:850px;"></iframe>
</div>

<p class="figure-caption">Figure 1. An interactive schematic of sediment delivery, mouth-bar accumulation, and branching in a river-dominated delta. <a href="../../downloads/html-animation/delta-formation.html?lang=en" target="_blank" rel="noopener">Open the animation at full width</a> · <a href="../../downloads/html-animation/delta-formation.html" download>Download the standalone HTML</a>.</p>

### 1. Sediment delivery

Blue flow lines and moving brown particles show the river carrying sediment toward the sea. Beyond the mouth, the flow spreads and slows, and some sediment begins settling onto the bed. The section makes the downward movement visible; the plan shows where the deposits collect.

### 2. Accumulation

Sediment continues arriving, while earlier deposits remain in place. The mouth bar gradually thickens and extends seaward. Keeping a section beside the plan shows that substantial accumulation can occur underwater before land emerges.

### 3. Branching and growth

The raised bar redirects flow toward its sides. Distributary paths develop, and sediment accumulates at the new mouths. The earlier bar remains while additional depositional areas grow farther seaward. This is one simplified pathway of river-dominated delta development; real deltas have more varied patterns and histories.

All three panels use the same viewpoint, palette, and section scale. Blue indicates flow, brown indicates sediment, and pale beige indicates land above water. Hatched areas distinguish submerged deposits from emerged land. The A—A′ section follows the same centerline throughout; the new lateral mouths in stage three are shown in plan.

## How the animation connects the stages

Each stage begins with the terrain left by the previous one. As new sediment accumulates, the plan and section update from the same terrain, showing how deposits grow below water before land emerges.

These are illustrative rules. Flow paths, deposit locations, and accumulation amounts are prescribed for teaching. The code does not solve water flow or sediment-transport equations, and it omits erosion, waves, tides, and compaction. Sustained delta growth depends on sediment supply and removal, alongside other conditions; the [USGS overview of delta sediment budgets](https://pubs.usgs.gov/of/2003/of03-337/rivers-deltas.html) explains why deposition alone does not guarantee continued growth.

An animation of a specific site would need observations or model results to establish how the terrain and water change over time.

## Example prompt

<pre class="prompt-template">
Create a browser animation of a river-dominated delta in three stages. First, sediment settles as flow spreads beyond the river mouth. As sediment continues to arrive, a submerged mouth bar thickens and extends seaward. The raised bar then redirects flow to its sides, forming new channels and deposits.

Show the same plan and section in each stage. Carry earlier deposits forward so the bar grows continuously and the plan and section agree. Use blue for flow, brown for sediment, and pale beige for emerged land. Label the animation as a schematic with simplified time and scale.
</pre>
