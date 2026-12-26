---
title: "Introducing SiteLens"
description: "Explore 36 site analysis examples, overlay map layers and export editable maps for your next project."
stage: analysis
published: 2026-12-26
publishedLabel: "Dec.26.2026"
thumbnail: ../../assets/sitelens-houston.png
thumbnailAlt: "Houston building footprints overlaid on the street network."
---

How far can you walk in five minutes, and which streets will be shaded at 3 p.m.? SiteLens, now available on AI4LA, lets you explore questions like these in your browser.

Search for a place or draw a study area. Choose from 36 examples in the Gallery or describe the map you want.

## What you can map

<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));column-gap:32px"><div style="display:flex;gap:14px;border-top:1px solid #ccc;padding:18px 0;font-size:16px;line-height:1.55"><svg width="26" height="26" style="flex:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 21V7h10v14M13 11h8v10M1 21h22M6 11h1m2 0h1m-4 4h1m2 0h1m6 0h2M6 7V3h5v4"/></svg><div><strong style="display:block">Urban form</strong>Map building footprints, density and estimated heights.</div></div>
<div style="display:flex;gap:14px;border-top:1px solid #ccc;padding:18px 0;font-size:16px;line-height:1.55"><svg width="26" height="26" style="flex:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M7 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm16 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10"/></svg><div><strong style="display:block">Mobility</strong>Trace walking routes, compare street types and map access to transit.</div></div>
<div style="display:flex;gap:14px;border-top:1px solid #ccc;padding:18px 0;font-size:16px;line-height:1.55"><svg width="26" height="26" style="flex:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M7 16C0 6 13 5 20 2c0 11-2 18-13 14ZM3 21 15 9M12 21q2-2 5 0t5 0"/></svg><div><strong style="display:block">Land and water</strong>Locate parks, waterways and amenities. Find areas more than 300 m from mapped green space.</div></div>
<div style="display:flex;gap:14px;border-top:1px solid #ccc;padding:18px 0;font-size:16px;line-height:1.55"><svg width="26" height="26" style="flex:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg><div><strong style="display:block">Sun and shade</strong>Compare afternoon shadows, sky visibility and shade along walking routes.</div></div>
<div style="display:flex;gap:14px;border-top:1px solid #ccc;padding:18px 0;font-size:16px;line-height:1.55"><svg width="26" height="26" style="flex:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M1 20 9 5l6 10 3-5 5 10ZM6 11l3 1 2-3"/></svg><div><strong style="display:block">Terrain and canopy</strong>Read elevation, slope and aspect. Identify potential tree canopy where LiDAR is available.</div></div>
<div style="display:flex;gap:14px;border-top:1px solid #ccc;padding:18px 0;font-size:16px;line-height:1.55"><svg width="26" height="26" style="flex:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/></svg><div><strong style="display:block">Layer overlays</strong>Combine up to six compatible layers. Keep the individual maps, the overlay or both.</div></div></div>

## Try a two-layer map

In the Houston demo, select <b>Urban fabric</b> and <b>Street hierarchy</b> in the Gallery. Choose <b>Both</b> and click <b>Generate maps</b>. The third sheet shows how building footprints line the street network.

<figure style="margin:26px 0"><img src="../../sitelens/composite.png" alt="Downtown Houston building footprints and street hierarchy" width="993" height="947" style="display:block;width:100%;height:auto"><figcaption class="figure-caption" style="margin:10px 0">Downtown Houston · Building footprints in orange, with streets classified by road type. Map data © OpenStreetMap contributors.</figcaption></figure>

Export editable SVG files for design work or PNG images for presentations. Download multiple maps together as a ZIP file.

## Where the data comes from

<b>OpenStreetMap</b> supplies building footprints, streets, paths, transit stops, land use, water features and amenities. Coverage and building height information vary by location.

<b>USGS 3D Elevation Program (3DEP)</b> provides LiDAR-derived terrain and surface models for supported U.S. sites through Microsoft Planetary Computer. SiteLens uses them to estimate slope, canopy and shade.

Use these maps to plan a field visit. Shade and canopy are model estimates. Check conditions on site before making design decisions.

<a href="https://ai4la.net/sitelens/" style="display:inline-block;background:#161616;color:white;text-decoration:none;border-radius:32px;padding:12px 21px">Open SiteLens ↗</a>
