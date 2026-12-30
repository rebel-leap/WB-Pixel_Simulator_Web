# WB-Pixel Simulator

**English** · [العربية](README.ar.md)

**A browser-based research console for the WB-Pixel (White-Base Pixel) display concept.**
English is the default interface language; a full Arabic interface is one click away (العربية).

```
I_out(λ) = I_in(λ) × [1 − A(λ, S)]
```

A WB-Pixel starts from full-spectrum white light. A single black control layer, driven by one number **S** (0 → 1), absorbs the unwanted wavelengths, and the remaining light is the colour. Colour is made by **subtraction**, not by mixing red, green and blue emitters.

The concept and its white paper: [rebel-leap/WB-Pixel](https://github.com/rebel-leap/WB-Pixel)

## What the simulator does

1. **Takes the white paper's colour table** as the target for every S (white → yellow → orange → red → violet → blue → green → cyan → black).
2. **Solves the physics**: for each of 801 levels of S it finds how strongly the black layer must absorb in the red, green and blue bands, plus a neutral attenuation (each 0–100%), so that the output light comes as close to the target as this model can bring it.
3. **Computes the output colour** from the spectrum `I_out(λ)` using CIE 1931 colour-matching function values, and measures it: L\*a\*b\*, luminance (cd/m²), xy, dominant wavelength, CCT, optical density.
4. **Reports the gap** between what the paper wants and what the model delivers, in CIEDE2000 ΔE₀₀.
5. **Optimises the material**: searches for the absorption-band positions and widths that best reproduce the paper's colours — direct guidance for material developers.
6. **Simulates your real material**: import a measured white-source spectrum and a measured absorption spectrum (CSV), and every number is then calculated from *your* spectra.

**How to read the site:**  No data is sent anywhere.

## Trust and reproducibility

- **31 self-tests**, including 3 against published reference values (CIE 1931 table sum, spectral locus, CIE illuminant A from Planck's law) and 1 solver self-consistency check, plus **5 spectral checks** of the paper's conditions. Expected result: 31/31 and 5/5.
- **Model version and parameter fingerprint** in every report, session file and BibTeX citation: the same version and fingerprint should give the same numbers. We tested this in Chromium browsers only (Edge).
- The simulator passes its own **mathematical self-tests** (not yet independently reviewed) and is **ready for experimental validation**. The CIE tables were entered into the code with AI assistance (not copied from a distributed file) and are checked by three tests. All 123 values were also compared with the official CIE data file and match to six decimals. It is not, and cannot by itself be, "certified": that requires measurements of a real prototype and independent review. See [docs/en/08-trust.md](docs/en/08-trust.md).

## Current result (theoretical model)

With the default, optimised absorption bands (red 645 nm / 110 nm wide, green 534/95, blue 446/79):

- Mean distance from the paper's colours over all 801 levels: **ΔE₀₀ ≈ 1.50**.
- White, orange, violet, deep cyan, grey and black: almost no difference, in this model.
- Pure red and pure green are the hardest (ΔE₀₀ ≈ 7.3 and 9.0): smooth absorption bands cannot make the sharp spectral edges these saturated colours need.

**These are ideal numbers without optical loss.** With typical published losses, contrast falls to about 3.8:1 (backlit) or 5.6:1 (reflective, with surface reflection), and mean ΔE₀₀ rises to 20.6 or 6.4. This weakens the idea. See [09 Optical loss](docs/en/09-optical-loss.md).

## Versions

- **1.1**: optical loss for a backlit and a reflective variant, off by default, with sources and 10 new tests. A tool that turns a target into a material specification, and the effect of an anti-reflection coating. The solver gets stuck less often with unusual absorption bands, though it still can. The image frame no longer shrinks slowly after resizing. Model 2.2.0.
- **1.0**: first published version. Model 2.1.0.

The site version counts releases of the site. The model version is a separate number that changes when the equations change.

## Six sections

| Section | Use |
|---|---|
| 01 Measurement & 3D model | 3D two-layer pixel and 14 live measurement cards |
| 02 Spectral analysis | Spectrum & absorbance, transfer curve, CIE 1931 diagram, perceptual step |
| 03 Sample array | Paint pixels with S values and see their 3D twin |
| 04 Image analysis | Rebuild any image with the colours the model gives, with a ΔE heat map |
| 05 Measurement protocol | Reproducible sweeps of S; CSV export includes the required absorption for every S |
| 06 Validation & audit | Self-tests, spectral checks, audit log, methods and references |

## Run locally

Static files only, no internet dependencies. ES modules need a local server:

```
python -m http.server 8000
```

Then open `http://localhost:8000`. On GitHub Pages it works as-is. Details: [docs/en/07-code-and-deploy.md](docs/en/07-code-and-deploy.md).

## Documentation

| English | العربية | Content |
|---|---|---|
| [01 Idea](docs/en/01-idea.md) | [01 الفكرة](docs/ar/01-idea.md) | The WB-Pixel concept from the white paper |
| [02 User guide](docs/en/02-user-guide.md) | [02 دليل الاستخدام](docs/ar/02-user-guide.md) | Every section and button |
| [03 Physics model](docs/en/03-physics-model.md) | [03 النموذج الفيزيائي](docs/ar/03-physics-model.md) | Equations, solver, colorimetry, measured data |
| [04 Validation](docs/en/04-validation.md) | [04 التحقق](docs/ar/04-validation.md) | All 31 + 5 tests and what they mean |
| [05 Results & limits](docs/en/05-results-and-limits.md) | [05 النتائج والحدود](docs/ar/05-results-and-limits.md) | What the model achieves and what it does not; open questions |
| [06 For labs](docs/en/06-for-labs.md) | [06 دليل المختبرات](docs/ar/06-for-labs.md) | From simulator to prototype; CSV import formats |
| [07 Code & deploy](docs/en/07-code-and-deploy.md) | [07 الكود والنشر](docs/ar/07-code-and-deploy.md) | File structure, languages, local run, GitHub Pages |
| [08 Trust](docs/en/08-trust.md) | [08 الموثوقية](docs/ar/08-trust.md) | Verified vs validated vs certified; independent checking |
| [09 Optical loss](docs/en/09-optical-loss.md) | [09 الفقد البصري](docs/ar/09-optical-loss.md) | Light lost in a real device, sources, comparison with existing displays |

## License

| Part | License |
|---|---|
| The ten code files | MIT — [CODE-LICENSE.txt](CODE-LICENSE.txt) |
| This documentation (README files and `docs/`) | CC BY 4.0 — [docs/LICENSE.txt](docs/LICENSE.txt) |
| Logo `assets/images/logo.ico` | CC BY 4.0 — [full text](assets/images/logo.ico.LICENSE.txt) |
| IBM Plex fonts | SIL Open Font License 1.1 |
| three.js and OrbitControls | MIT |

All third-party material and its notices are listed in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).

### Disclaimer

This is a research and educational simulation tool. It is not a medical device and must not be used for clinical, safety-critical or regulatory decisions. The software and documentation are provided as is, without warranty of any kind (see the licenses).

## Author

**Mohammed Haider Abduljabbar** — inventor of WB-Pixel and developer of this simulator.

### Use of AI

This project makes use of the AI tool DeepSeek and the AI tool Claude, and possibly other AI tools.
When using the platform or its results, please credit the author and link the repository. The "BibTeX citation" button generates a ready citation; its `author` field is filled from the "Researcher" field of the session and is left empty if that field is empty, so add the author name you wish to cite.
