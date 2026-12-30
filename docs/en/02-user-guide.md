# 02 · User guide

**English** · [العربية](../ar/02-user-guide.md)

Fastest way to learn: press **“? Getting started”** in the top bar, then **“Start the tour”**. The tour has 13 stops, highlights each part of the interface and explains it; practical stops have a “Try it” button.

## Top bar

| Item | Meaning |
|---|---|
| wB logo | Project logo |
| 801 levels | Number of S values in the simulation (step 1/800) |
| ΔE₀₀ | Distance of the current colour from the paper colour; green within tolerance, red beyond it |
| Validation: 31/31 | Result of the last run of the self-test suite |
| Getting started | Tour, full check, glossary, test plan |
| Run validation | Runs the 31 tests |
| Lab report | Full printable report; save as PDF/HTML |
| Export | Session JSON, CSV for protocol/spectrum/audit, SVG figures, PNG snapshot, BibTeX |
| ? | Keyboard shortcuts |
| العربية / English | Switch interface language. English is the default; your choice is remembered in your browser |

## Language

The interface is English by default (left to right) and fully Arabic (right to left) with one click on the language button in the top bar. Everything is translated: sections, cards, plots, tour, report, messages. Calculations do not change with the language.

## Side panel

### Sample under test
- **S slider**: from 0 (white) to 1 (black). The slider colours are the **output colours calculated by the model**, not the table colours.
- **Raw value**: S multiplied by one million (420000 = 0.42) for precise input.
- **Anchor swatches**: jump to S = 0, 0.1, 0.2 … 1 as in the paper's table.
- **Sample line**: the large swatch is the **physical output**, the small strip beside it is the **paper target**. Below are RGB and HEX, and “outside sRGB” if the physical colour is wider than ordinary screens can show. The Pass/Fail badge compares ΔE with the tolerance.

### Pixel structure
- The two layers: universal white and the black control layer.
- **Output preview**: a third sheet in the 3D view that only shows colour; it is **not a physical layer**.
- **Layer separation**: 0 = bonded, as in the paper's design; raise it to pull the layers apart.

### Calibration & photometry
| Item | Meaning |
|---|---|
| White point | Reference white for L\*a\*b\* (default D65, the device's own white) |
| Target colour encoding (EOTF) | How the paper table's RGB numbers are interpreted as light (default sRGB) |
| Peak luminance | Luminance of full white in cd/m² |
| Black level | Light leaking at full closure (the paper says zero; real materials leak a little) |
| Ambient / reflectance | Room light reflected by the screen |
| Material deviation (gain / offset) | Simulates a real material that does not reach the required absorption exactly in the red R, green G or blue B band. 1 and 0 = ideal material |

### Spectral absorption bands
The black layer's absorption curve is made of three bands. Each has a **peak** (where it absorbs) and a **width** (how broad it is).
- **Find best bands for the paper colours**: searches in seconds for the peaks and widths that bring all the paper colours closest, and reports mean ΔE before and after.
- **Restore reference bands**: back to the defaults (645/110, 534/95, 446/79 nm).

### Measured data
- **Import source spectrum (CSV)**: a real white-LED spectrum measured with a spectrometer replaces the theoretical white.
- **Import material spectrum (CSV)**: a real material's absorption measured at several S levels replaces the Gaussian bands.
- **Remove**: back to the theoretical model.

File formats are in [06 For labs](06-for-labs.md). Imported data is saved with the session and shown in the report.

### Optical loss
- **Include optical loss**: off by default, which means an ideal device. The chip in the top bar always shows the state.
- **Light source**: backlit (light crosses the layer once) or reflective (room light, twice).
- **Preset values**: lowest, typical or highest loss from published sources. You can also move each slider yourself.
- **Anti-reflection coating**: switches the surface reflection between 4% and 0.65%.
- **What must the material achieve?** (card in 02 Spectral analysis): choose a contrast, colour or white target and read the required cell.
- Results appear in 02 Spectral analysis: two charts and the “Light budget after loss” card. Details and sources: [09 Optical loss](09-optical-loss.md).

### Analysis settings
- **Colour difference metric**: CIEDE2000 (default) or CIE76.
- **ΔE tolerance**: the threshold separating Pass from Fail (default 2).
- **Sweep samples**, **spectral resolution** (number of wavelength points) and **random seed**.

### Session & documentation
Researcher and institution are **empty by default**; they appear in reports and citations only if you fill them in. The third field, “Last measurement protocol run”, **cannot be edited**: the site fills it in by itself from the last run in section 05 (for example “Uniform S sweep, 41 samples”) and writes it into the report and the citation. Before any run it says that no protocol has been run. Note that “measurement protocol” is a procedure designed for this site, not an external standard.

## The six sections

### 01 Measurement & 3D model
- The pixel model rotates automatically; drag to rotate, wheel to zoom, double-click to reset the camera.
- The coloured ring around the base shows the physical colours of S from 0 to 1; the small bead marks the current S.
- **The fourteen cards** (all calculated from the output light of the model):

| Card | Meaning |
|---|---|
| Output light colour | L\*a\*b\* |
| Distance from paper colour | ΔE between output and target |
| Output luminance | cd/m² |
| Luminous transmittance Y | Fraction of visible light transmitted (0 to 1) |
| Contrast | WCAG 2.x formula |
| Nominal transmittance | T = 1 − S as the paper defines it |
| Mean spectral transmittance | Mean of (1 − A) across wavelengths |
| Optical density | OD = −log₁₀ Y |
| What the black layer absorbs | red / green / blue / neutral, each between 0 and 1 |
| Correlated colour temperature | CCT in kelvin, for colours near white only |
| Dominant wavelength | λd, or the complementary wavelength “c” for purples |
| Excitation purity | 0 grey, 1 pure spectral colour |
| xy chromaticity | CIE 1931 |
| Quantisation error | Difference between the exact S and the nearest of the 801 levels |

### 02 Spectral analysis
1. **Spectrum & absorbance**: input white (dashed), output light (blue), layer absorbance (pink), and B/G/R lines at the band peaks.
2. **Transfer function S → luminance**: output luminance versus the luminance of the paper colour.
3. **CIE 1931 diagram**: spectral locus, sRGB triangle, the path of the paper colours (orange dashed) and the path of the actual output (teal).
4. **Perceptual step**: ΔE between consecutive levels; shows where colour changes fastest along S.
5. **Light output and contrast against S**, ideal and with loss, and the light budget card.
6. **Sweep statistics.**

Every plot can be exported as SVG or PNG.

### 03 Sample array
- Choose a size (from 8×8 to 64×64), then “Create array”.
- Paint with the mouse; the brush S comes from the tool slider. B brush, E eraser, G grid, `[` and `]` brush size, Ctrl+Z undo.
- The 3D twin updates with every pixel.
- Export the array as CSV or PNG.

### 04 Image analysis
- Open or drop an image (PNG, JPG, WEBP). It is downscaled to at most 800 pixels and never leaves your device.
- Each pixel is replaced by **the closest colour the model gives** among the 801 levels, and the difference is measured.
- Three views: reference, reproduced, ΔE heat map; plus a ΔE distribution and summary statistics.

### 05 Measurement protocol
- Sweep types: uniform, grid-level, seeded random, critical transition points.
- The table can be sorted, searched and filtered. “Details” shows output, target and required absorption.
- **The CSV file contains, for every S: output colour, paper colour, absorption of the four components, L\*a\*b\*, xy, luminance, OD and ΔE.**

### 06 Validation & audit
- **Run validation suite**: 31 tests for the converter, metrology, independent reference data, solver, statistics, 3D model and optical loss.
- **Check spectral model**: 5 tests of the equation `I_out = I_in × [1 − A]`.
- **Audit log**: changes with their time, the latest 600 entries; filterable and exportable as CSV.
- **Methods notes & references** and a BibTeX button. At the top are the model version and parameter fingerprint for reproducing results.

Test details are in [04 Validation](04-validation.md).

## Keyboard shortcuts

| Key | Action |
|---|---|
| 1 – 6 | Switch between sections |
| ← / → | Decrease / increase S by 0.001 |
| Shift + ← / → | By 0.01 |
| B / E | Brush / eraser |
| G | Grid lines |
| [ / ] | Brush size |
| Ctrl + Z / Ctrl + Y | Undo / redo |
| R | Run protocol |
| V | Validation suite |
| P | Lab report |
| Esc | Close dialogs |
| H or F1 | Getting started |

## Saving your work

The session is saved automatically in your browser and restored when you return. To move it to another machine: “Export → Full session state (JSON)”, then “Import session state”. On import the site recomputes the results and re-runs the tests on your machine, so results written in the file are not trusted.
