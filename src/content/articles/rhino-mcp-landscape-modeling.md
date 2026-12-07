---
title: "Building an Editable Landscape Model with Codex and Rhino MCP"
description: "A 40 × 80 m garden case study showing how Codex and Rhino MCP helped shape winding paths, sculptural seating, and editable NURBS terrain."
stage: development
pinnedOrder: 2
published: 2026-11-07
thumbnail: ../../assets/rhino-mcp-landscape-workflow/final-ai-render.webp
thumbnailAlt: "AI rendering of a garden with winding paths, planted mounds, trees, curved wooden seating, and a planted retaining wall."
---

A winding path connects eight raised planting islands in this 40 × 80 m garden. Groups of trees frame open views, while undulating seats and inclined retaining walls follow the edges of the landforms. The garden took shape in Rhino through a series of design revisions, with Codex helping turn each change into editable geometry.

![AI rendering of a garden with winding paths, planted mounds, trees, curved wooden seating, and a planted retaining wall.](../../assets/rhino-mcp-landscape-workflow/final-ai-render.webp)

<p class="figure-caption">Figure 1. An AI visualization of the Rhino garden adds layered planting, masonry texture, people, and a street setting to suggest how the space might feel. <a href="/downloads/rhino-mcp-landscape-workflow/final-ai-render.webp" target="_blank" rel="noopener">Open full-size image</a>.</p>

## An editable garden model

The reference image established a sculptural garden with fluid circulation and asymmetrical landforms. The designer chose which spatial relationships to carry into the model. Codex translated those decisions into geometry using Python and RhinoCommon, with the Rhino connection running through the Model Context Protocol (MCP). [OpenAI MCP documentation](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) · [MCP architecture overview](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)

The finished Rhino model contains 8 planting islands, 26 trees, 5 edge seats, and 8 inclined wall segments.

## Winding paths and planting islands

The main route winds between tapered islands with varied proportions and off-center peaks. Open spaces between tree groups keep sightlines clear.

![Rhino overview showing eight curved planting islands separated by continuous pale paths, with groups of simplified trees.](../../assets/rhino-mcp-landscape-workflow/rhino-initial-model.webp)

<p class="figure-caption">Figure 2. Rhino overview of the first model. Terrain was mesh geometry at this stage; paving used Brep surfaces (boundary representation), and trees were reusable block instances. <a href="/downloads/rhino-mcp-landscape-workflow/rhino-initial-model.webp" target="_blank" rel="noopener">Open full-size image</a>.</p>

The initial plan left about 2.93 m at the narrowest point on the main route. The planting islands rose between 0.48 and 1.50 m. Pale gray paving connected around the islands, with solid dark edging along the higher boundaries.

The 26 trees ranged from 6.18 to 9.58 m tall. Four reusable tree blocks gave the canopy groups variety while keeping individual trees editable.

## Undulating seats along the path

Wider sections of the path make room for seating that follows the planting edges. The height, peak position, and slope on either side vary from seat to seat. Each profile rises asymmetrically and meets the path at both ends.

![A warm colored curved seat follows a planting edge, rising above a dark support and returning to path level at both ends.](../../assets/rhino-mcp-landscape-workflow/rhino-edge-seating.webp)

<p class="figure-caption">Figure 3. The S02 seat rises and falls along the island edge. Its peak is offset from the length midpoint. The seat top and supporting body are separate closed NURBS Brep solids. <a href="/downloads/rhino-mcp-landscape-workflow/rhino-edge-seating.webp" target="_blank" rel="noopener">Open full-size image</a>.</p>

The five seats are about 7–9 m long, with maximum widths of 0.76–0.86 m and peaks between 64 and 78 cm.

The tapered seat ends meet the paving while leaving at least 2.8 m clear along the main route and about 2.69 m at the narrowest point on the outer routes.

## Reshaping the terrain with NURBS

The revised planting islands range from 0.55 to 2.10 m in height. Higher and lower islands give the garden a more varied profile within the existing path and seating layout.

![A gray inclined retaining wall follows a curving path and slopes inward to meet smooth green terrain with trees above.](../../assets/rhino-mcp-landscape-workflow/rhino-inclined-wall.webp)

<p class="figure-caption">Figure 4. An inclined wall at I06 rises inward from the path toward the planting island. Its curved alignment and changing height connect it to the landform. <a href="/downloads/rhino-mcp-landscape-workflow/rhino-inclined-wall.webp" target="_blank" rel="noopener">Open full-size image</a>.</p>

Each landform became a bicubic NURBS surface that can be reshaped through its control points. The main surfaces are smooth within each island, with separate geometry for the walls and the transitions at the base. [McNeel’s guide to parametric curves and surfaces](https://developer.rhino3d.com/en/guides/general/essential-mathematics/parametric-curves-surfaces/)

Eight wall segments lean into the steeper edges of three islands. Their angles range from about 28° to 37° from horizontal and describe the concept geometry. Wall design for construction would require site-specific soil information.

### Terrain heights before and after

All 26 trees kept their plan positions on the revised terrain. Islands I02, I04, and I06 gained the most height and received the inclined walls.

<div class="article-table" role="region" aria-label="Initial and revised terrain peak heights" tabindex="0">
<table>
<thead><tr><th scope="col">Island ID</th><th scope="col">Initial peak m</th><th scope="col">Revised peak m</th></tr></thead>
<tbody>
<tr><td>I01</td><td>0.75</td><td>1.05</td></tr>
<tr><td>I02</td><td>1.12</td><td>1.75</td></tr>
<tr><td>I03</td><td>1.50</td><td>1.25</td></tr>
<tr><td>I04</td><td>0.62</td><td>2.10</td></tr>
<tr><td>I05</td><td>0.48</td><td>0.55</td></tr>
<tr><td>I06</td><td>1.35</td><td>1.95</td></tr>
<tr><td>I07</td><td>0.90</td><td>0.85</td></tr>
<tr><td>I08</td><td>1.18</td><td>1.50</td></tr>
</tbody>
</table>
</div>

![Rhino garden view with white contours showing varied island heights, inclined gray retaining walls, and warm colored edge seating.](../../assets/rhino-mcp-landscape-workflow/rhino-nurbs-contours.webp)

<p class="figure-caption">Figure 5. Contours at 0.5 m intervals show how the revised landforms rise above the paths and seating. <a href="/downloads/rhino-mcp-landscape-workflow/rhino-nurbs-contours.webp" target="_blank" rel="noopener">Open full-size image</a>.</p>

## What the model supports next

Across four tasks, Codex logged 59 minutes 58 seconds, including setup, modeling, and review. The initial garden took about 17 minutes, seating about 12 minutes, and the terrain revision about 31 minutes.

The Rhino model supports further study of path clearances, seating profiles, and grading. The AI visualization suggests a planting atmosphere and material palette, while detailed planting, paving joints, drainage, and wall construction remain open design decisions.

[Download the Rhino garden case study (Word)](/downloads/rhino-mcp-landscape-workflow/AI4LA-Rhino-MCP-Case-Study.docx).
