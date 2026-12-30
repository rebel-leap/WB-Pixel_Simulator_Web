# 03 · Physics model

**English** · [العربية](../ar/03-physics-model.md)

This file explains how the simulator computes every number it displays. The code is in `WB-Pixel_Metrology.js`.

## 1. Input white I_in(λ)

- Spectral range: 380 to 780 nm, with a number of points you choose under “Spectral resolution” (default 81 points, i.e. every 5 nm).
- Shape: a sum of three smooth Gaussian lobes (around 452, 556 and 612 nm) representing a broad-spectrum white LED.
- **Calibration**: the three lobe weights are not typed in by hand; they are solved (a 3×3 linear system) so that the white's chromaticity lies **exactly on D65**: x = 0.3127, y = 0.3290. The paper mentions a 6500 K white LED, and D65 is the corresponding international standard.
- Normalisation: full-white luminance Y = 1.

## 2. Black-layer absorption A(λ, S)

The layer is one layer, and its absorption curve has four parts:

```
A(λ) = min(1, a_R·g_R(λ) + a_G·g_G(λ) + a_B·g_B(λ) + a_K)
```

| Symbol | Meaning |
|---|---|
| g_R, g_G, g_B | Gaussian bands around the red, green and blue peaks, with adjustable FWHM |
| a_R, a_G, a_B | Absorption strength in each band, 0 to 1 |
| a_K | Neutral attenuation, equal at all wavelengths, 0 to 1 |
| min(1, …) | A layer cannot absorb more than 100% of the light |

The default bands are the result of the optimal search (see section 5):

| Band | Peak | FWHM |
|---|---|---|
| Red | 645 nm | 110 nm |
| Green | 534 nm | 95 nm |
| Blue | 446 nm | 79 nm |

## 3. Output light

```
I_out(λ) = I_in(λ) × [1 − A(λ, S)]
```

The colour is then computed by integrating with the **CIE 1931 2° standard observer colour-matching functions** (values at 10 nm with linear interpolation; compared with the official 1 nm table, colours shift by ΔE₀₀ 0.18 on average and 0.69 at most, below what the eye notices):

```
X = Σ I_out(λ)·x̄(λ)·Δλ / Σ ȳ(λ)·Δλ    (likewise Y and Z)
```

From XYZ:
- **L\*a\*b\*** relative to the chosen white point.
- **xy** = X/(X+Y+Z), Y/(X+Y+Z).
- **Screen sRGB**: XYZ→linear-sRGB matrix, then sRGB encoding. If a channel leaves [0, 1] the colour is clipped for display and marked “outside sRGB”.

## 4. Solving the absorption for each S

For each of the 801 levels (S = 0, 1/800, … , 1):

1. **Target**: the paper table's colour at S (from `WB-Pixel_Converter.js`) is decoded with the chosen transfer function to linear light, then to XYZ and L\*a\*b\* relative to D65.
2. **Unknowns**: (a_R, a_G, a_B, a_K), each between 0 and 1.
3. **Objective**: minimise the squared ΔE76 between the colour of I_out and the target, with a small smoothing term (weight 0.05) that keeps the solution close to the previous level's, so absorption changes smoothly with S.
4. **Method**: Levenberg–Marquardt with numerical derivatives and projection onto [0, 1]. It starts from the previous level's solution; if the error stays above 0.5 a second start from an initial estimate is tried and the better result is kept. Since model 2.2.0 a third start is taken from a coarse table of 625 solutions and used only if it lowers ΔE*ab by more than 0.5. It helps with unusual bands; it changes nothing with the default bands. **The solver is not guaranteed to find the best solution.** In a random test with unusual bands, lamps and losses, an independent search found a clearly better one (by more than 0.5) in about 0.6% of roughly 21,000 levels.
5. **Boundary conditions**: at S = 0 the solution is (0, 0, 0, 0), i.e. full transmission. For a pure-black target (0, 0, 0, 1) is imposed, i.e. full closure, as the paper states.

The whole table takes about 0.2 s and is recomputed only when bands, spectral resolution, transfer function or material deviation change. For S between levels, absorption is interpolated linearly.

### Material deviation
```
a'_R = clamp(a_R × gain_R + offset_R, 0, 1)    (likewise G and B)
```
This simulates a material that does not reach the required absorption exactly, so the researcher can see the effect on colour.

## 5. Finding the best bands

The “Find best bands for the paper colours” button searches six variables (peak and width of each band) within the slider limits using **Nelder–Mead**:

- For every candidate design the absorption is solved at 33 levels of S.
- Score = mean ΔE₀₀ + 0.25 × 95th-percentile ΔE₀₀.
- About 400 evaluations, in about 5 seconds.

The current default came from this search starting from broad bands (620/130, 545/120, 450/120), reducing the mean ΔE₀₀ over the 801 levels from **4.95 to 1.50**.

## 6. Derived measurements

| Measurement | Equation |
|---|---|
| Output luminance | L = L_black + (L_peak − L_black) × Y + R × E / π |
| Nominal transmittance | T = 1 − S (the paper's definition) |
| Luminous transmittance | Y from the output spectrum |
| Optical density | OD = −log₁₀ Y |
| Mean spectral transmittance | Mean of (1 − A(λ)) over the spectral points |
| Contrast | WCAG 2.x ratio to the device black: (Y + 0.05) / 0.05 without loss (capped at 21:1). The physical contrast is in the light budget card |
| Distance from paper | ΔE₀₀ (Sharma et al. 2005) or ΔE76 between target and output, under the same white point |
| Dominant wavelength | Intersection of the line from the white point through the sample with the spectral locus; for purples the complementary wavelength is shown with prefix c |
| Excitation purity | Distance to the sample ÷ distance to the locus (or purple line) |
| Correlated colour temperature | McCamy's formula, shown only if the distance from the Planckian locus Duv ≤ 0.05 (Planckian locus per Kim et al. 2002) |
| Quantisation error | ΔE₀₀ between the exact S and the nearest of the 801 levels |

## 7. Measured data

### Measured white-source spectrum
- Interpolated linearly over the spectral points (zero outside the measured range), then normalised to Y = 1. It is **not forced to D65**; it is a real measurement.
- Colorimetry is **relative**: the target colour is computed relative to D65 (the paper table's white), and the output colour relative to the measured source's white. The device's white thus meets the paper's white, as the eye adapts to a screen's white.
- The solver works unchanged on top of this source.

### Measured material absorption spectrum
- A table of A(λ) at several S levels. For S between levels it is interpolated linearly, as is λ.
- The Gaussian solver is bypassed, so A(λ, S) is a measurement rather than an assumption, and every number is a direct prediction for that material.

### Model version and fingerprint
- `MODEL_VERSION` (currently 2.2.0) changes whenever the equations change.
- Fingerprint: an 8-character FNV-1a hash of everything that affects results (version, bands, spectral resolution, transfer function, luminance settings, material deviation, measured-data IDs, white point, ΔE metric). It appears in the report, session file and BibTeX.

## 8. What the model does not include

- A specific real material in theoretical mode: the Gaussian bands are a generic shape. Importing a measured material spectrum removes this limitation.
- The relation between electrical voltage and S: the simulator starts from S directly.
- Time (response speed), temperature, material ageing.
- Light lost in a real device, **unless you turn on optical loss**. Then aperture, glass surfaces, electrodes and the residual absorption of the layer are included. Haze and reflections at inner interfaces are still left out. See [09 Optical loss](09-optical-loss.md).
- Viewing angle.

These are questions for the real-prototype stage. See [06 For labs](06-for-labs.md).

## References

- CIE 15:2018 Colorimetry, 4th Edition.
- ISO/CIE 11664-1:2019 Colorimetry — Part 1: CIE standard colorimetric observers.
- Sharma, Wu, Dalal (2005). The CIEDE2000 color-difference formula.
- IEC 61966-2-1:1999 sRGB colour space.
- ITU-R BT.1886 Reference EOTF.
- McCamy (1992). Correlated color temperature as an explicit function of chromaticity coordinates.
- Kim et al. (2002). Design of advanced color temperature control system for HDTV applications (Planckian locus approximation).
- Levenberg (1944), Marquardt (1963); Nelder & Mead (1965).
