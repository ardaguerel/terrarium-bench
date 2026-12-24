# Terrarium Bench

Build a terrarium in cross-section and watch how it behaves. You choose the vessel, stack the substrate layers and place plants, stone and wood; a simplified water, heat and CO₂ model then runs on a fast clock and shows the climate that build would settle into. It is a static web page: no installation, no server, and no data leaves the browser.

**[Open Terrarium Bench](https://ardaguerel.github.io/terrarium-bench/)**

## Use

1. Open the [live page](https://ardaguerel.github.io/terrarium-bench/) in a current browser.
2. To use it offline instead, download the repository (**Code > Download ZIP**), extract it and open `index.html`.
3. Pick a template, or start from *Empty vessel*, then press **Load template** twice (the second press confirms).
4. Choose a plant or stone in the catalogue and click inside the vessel. Drag to move it. `Delete` removes the selected item, arrow keys nudge it, `Esc` cancels.
5. Change the lid, light, water or room conditions, and press **Advance 24 h** to see the effect.

The current build is kept in the browser's local storage. The climate is not saved: it restarts and settles again when the page is reopened.

## Features

- **Vessel:** rectangular tank or domed cloche, from presets or your own dimensions in cm, with footprint, volume and glass area calculated.
- **Substrate:** 12 materials for drainage, barrier, substrate and top dressing, with volume, dry mass and water-holding capacity per layer. The page flags missing drainage, a missing barrier, a wrong order and a shallow rooting zone.
- **Plants and hardscape:** 30 plants in seven groups (ferns, mosses and mats, foliage, flowering, bromeliads, carnivorous, arid) and 7 stone and wood types, drawn to scale. Search or filter the catalogue. Plant vigour follows how well the conditions suit the species, and struggling plants yellow.
- **Living view:** lamp light and night, condensation, roots against the glass, swaying plants and a clean-up crew on the surface. The **Grid** button shows a centimetre grid. Movement stops when the system asks for reduced motion.
- **Readings:** temperature, relative humidity, vapour pressure deficit, dew point, PPFD, daily light integral, substrate water, CO₂, water table and mould risk, with a 72-hour chart.
- **Care:** misting, watering, lid position, fan, LED power and photoperiod, room climate and a clean-up crew.
- **Compatibility:** the humidity, temperature, light and moisture range that all placed plants share, and an alert when there is none.
- **Manifest:** a list of materials, volumes and masses to copy.

Light and dark mode follow the system setting. The layout adapts to phones.

## What the model can and cannot tell you

Treat the results as a guide to direction, not as predictions.

- **Species ranges are indicative.** They come from general horticultural knowledge, not from measurements or cited sources. Growers disagree on some of them.
- **Rate constants are assumed,** not fitted to a real vessel. Each process uses one constant.
- **Seasons are not simulated.** Species that need a cold winter rest, such as the Venus flytrap, carry a note saying so.
- **The view adds depth for looks.** The surface rises towards the back in the drawing; the calculations treat the substrate as a plain cross-section.
- **Light is uniform.** The model assumes 2.2 µmol·J⁻¹ LED efficacy and 65 % of the light reaching the canopy, with no shading between plants.

To use your own values, edit `js/data.js`. It holds the species, materials, vessels, templates and model constants.

## Development

```
node --test
```

There is no build step and there are no dependencies. The tests cover the reference data, geometry, humidity functions, water balance and species conflicts; they do not cover the drawing or the page controls. To add a plant, add a row to `FLORA` in `js/data.js` and point `form` at one of the drawings in `js/plants.js`.

```
index.html      page
css/            styles and font declarations
js/data.js      species, materials, templates, model constants
js/model.js     geometry, climate simulation, plant scoring (no DOM)
js/plants.js    drawings of materials, plants and stones
js/draw.js      the tank: light, substrate, water, glass, effects
js/chart.js     telemetry chart
js/app.js       page logic
fonts/          bundled fonts and their licences
tests/          node:test unit tests
```

## Licence

Code: MIT © 2026 Arda Gürel. The bundled fonts, IBM Plex Sans, IBM Plex Mono and Newsreader, are under the SIL Open Font License 1.1; the licence texts are in `fonts/`.
