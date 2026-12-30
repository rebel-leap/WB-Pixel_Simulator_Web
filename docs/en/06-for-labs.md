# 06 · For labs: from simulator to a real prototype

**English** · [العربية](../ar/06-for-labs.md)

This file is for a lab or research team that wants to build a first physical WB-Pixel prototype. The simulator does not build the device, but it turns the idea into **measurable specifications**.

## What the simulator gives a lab

### 1. The required absorption curve for every S
In “Measurement protocol” run a uniform sweep (for example 101 samples) and export the CSV. For every S you get:

| Column | Meaning |
|---|---|
| `S` | Black intensity |
| `paper_R, paper_G, paper_B` | The paper's target colour |
| `out_R, out_G, out_B` | The colour that actually comes out |
| `absorb_red_band` | How much the material must absorb in the red band (0 to 1) |
| `absorb_green_band` | … in the green band |
| `absorb_blue_band` | … in the blue band |
| `absorb_neutral` | Neutral attenuation at all wavelengths |
| `L, a, b, x, y` | Measurement of the output colour |
| `cd_m2, OD` | Luminance and optical density |
| `dE_vs_paper` | Distance from the paper colour |

This table is the **material specification**: what must happen in the black layer at every control level.

### 2. The shape of the absorption bands
The “Find best bands for the paper colours” button gives the position and width of each band. Current values:

| Band | Peak | FWHM |
|---|---|---|
| Red | ~645 nm | ~110 nm |
| Green | ~534 nm | ~95 nm |
| Blue | ~446 nm | ~79 nm |

A candidate material is measured spectrally, its peak and width are entered in the sliders, and the lab immediately sees the mean ΔE and which colours are affected.

### 3. The effect of material imperfections
“Material deviation” (gain and offset per band) simulates a material that does not reach the required absorption. Example: gain 0.8 in green = the material reaches only 80% of what is needed. Run the protocol before and after to estimate the tolerable variation.

### 4. Reports
“Lab report” gathers parameters, measurements, plots and test results in one printable page with a BibTeX citation, to attach to any research proposal.

### 5. Simulating your real material instead of the theoretical model
In the “Measured data” section you can import two CSV files. After import, everything the site shows (colours, cards, plots, protocol, image analysis) is **calculated from your measured spectra**. It is a prediction, not a measurement of your device, and it leaves out aperture, electrodes and surfaces unless you turn on optical loss.

**A. White-source spectrum** (measured with a spectrometer): two columns, wavelength in nanometres then power in any unit. Lines starting with `#` are ignored; the separator may be a comma, semicolon, tab or spaces. If your numbers use a decimal comma (`0,75`), separate the columns with a semicolon (`450;0,75`). Every row must have the same number of columns as the header; otherwise the file is rejected with a message rather than read wrongly.

```
nm,power
380,0.012
385,0.015
...
780,0.004
```

Requirements: at least 5 rows, covering at least 420 to 700 nm. It is normalised automatically to Y = 1, and colours are evaluated relative to its white.

**B. Material absorption spectrum** at several control levels: the first row is `nm` followed by the S value of each column (between 0 and 1, or 0 and 100 as a percentage). The values are the **absorption** A (the fraction of light absorbed, between 0 and 1, or a percentage).

```
nm,0,0.25,0.5,0.75,1
380,0.02,0.20,0.45,0.70,0.98
390,0.02,0.21,0.46,0.71,0.98
...
780,0.01,0.05,0.10,0.40,0.97
```

Requirements: at least two S-level columns, at least 5 data rows, covering at least 420 to 700 nm. Between measured levels the absorption is interpolated linearly.

If you measured transmittance T instead of absorption, compute A = 1 − T before importing.

With a measured material the Gaussian solver and the “Find best bands” button are bypassed, because absorption is now known from measurement. Tests P01 and P02 in “Check spectral model” then tell you directly: does the material pass all light at S = 0, and does it close completely at S = 1?

### 6. How tightly must the cell close?
Turn on optical loss and open the card 

1. **White source**: a high-CRI (≥ 90) white LED near 6500 K; measure its spectrum with a spectrometer and compare it with the simulator's I_in curve.
2. **A neutral black layer first**: an electrochromic material or a liquid-crystal cell between polarisers, giving graded darkness from 0 to 1. This tests “white → grey → black” and full closure.
3. **Add spectral selectivity**: electrochromic materials or dyes with absorption bands near the values above, each controlled.
4. **Measurement**: a spectrometer at every level of S, then import both spectra in the “Measured data” section.
5. **Comparison**: measure the actual pixel colour with a colorimeter and compare it with what the simulator predicts from the measured spectra. If they agree within the measurement uncertainty, that is a first experimental validation, for that device only. Other laboratories would need to repeat it; see [08 Trust](08-trust.md).

## Open research questions

- Is a single control S enough, or are three controls needed to cover all colours? (see [05 Results & limits](05-results-and-limits.md))
- What is the narrowest absorption band that can be electrically controlled in current materials?
- What response speed is needed for video (60 frames per second or more)?
- What is the real leakage at full closure, and hence the real contrast?
- How can “blocking harmful blue” be reconciled with white staying white?

## Contact and contributing

The simulator code is under the MIT licence; the documentation and the idea repository are under CC BY 4.0. Both ask you to credit the author. Contributions are welcome in the original repository: documentation, proposals for black-layer materials, digital simulation, building a prototype.

[rebel-leap/WB-Pixel](https://github.com/rebel-leap/WB-Pixel)
