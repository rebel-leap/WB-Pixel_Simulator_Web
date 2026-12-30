# 05 · Results and limits

**English** · [العربية](../ar/05-results-and-limits.md)

This file says plainly what the current physical model achieves and what it does not. Candour matters more than any claim here, because whoever builds the real prototype needs the numbers as they are.

## Settings

- White: D65, peak luminance 400 cd/m².
- Default bands: red 645/110, green 534/95, blue 446/79 nm.
- Difference metric: CIEDE2000.

## Table: paper colour versus what the model delivers

| S | Paper colour (RGB) | Physical output (RGB) | ΔE₀₀ | Absorption: red / green / blue / neutral |
|---|---|---|---|---|
| 0.0 | 255, 255, 255 white | 255, 255, 255 | 0.01 | 0 / 0 / 0 / 0 |
| 0.1 | 255, 255, 0 yellow | 248, 243, 0 \* | 2.55 | 0 / 0 / 1.00 / 0.09 |
| 0.2 | 255, 165, 0 orange | 255, 165, 0 | 0.05 | 0 / 0.69 / 1.00 / 0 |
| 0.3 | 255, 0, 0 red | 222, 57, 0 \* | 7.32 | 0 / 1.00 / 0.86 / 0.18 |
| 0.4 | 148, 0, 211 violet | 148, 0, 211 | 0.00 | 0.48 / 0.87 / 0.03 / 0.22 |
| 0.5 | 0, 0, 255 blue | 51, 0, 237 \* | 3.21 | 1.00 / 1.00 / 0 / 0.06 |
| 0.6 | 0, 255, 0 green | 44, 214, 14 | 8.97 | 1.00 / 0 / 1.00 / 0.18 |
| 0.7 | 0, 255, 255 cyan | 84, 234, 231 | 4.94 | 1.00 / 0 / 0.20 / 0.05 |
| 0.8 | 0, 128, 128 deeper cyan | 0, 128, 128 | 0.01 | 0.68 / 0.28 / 0.35 / 0.44 |
| 0.9 | 42, 42, 50 near black | 42, 42, 50 | 0.00 | 0.45 / 0.37 / 0.37 / 0.59 |
| 1.0 | 0, 0, 0 black | 0, 0, 0 | 0.00 | 0 / 0 / 0 / 1.00 |

\* The physical colour lies outside the sRGB triangle in some direction, so the screen shows the closest displayable colour.

**Over all 801 levels**: mean ΔE₀₀ = 1.50, 95th percentile = 7.0, maximum = 8.98.
For comparison, with the initial broad bands (620/130, 545/120, 450/120): mean 4.95, maximum 25.7.

## What do these numbers mean?

1. **In this ideal model, some colours come out almost exactly**: white, orange, violet, deeper cyan, grey and black. This assumes a layer whose three absorption bands can be set separately, and no optical loss. It does not show that a real layer can do it.
2. **Highly saturated colours are hard**: pure red and pure green need a sharp cut in wavelength (from “passes entirely” to “absorbed entirely” within a few nanometres). Smooth Gaussian bands cannot do that. A real material would need narrower absorption bands with sharper edges. We do not know whether one exists.
3. **The physical red at S = 0.3 leans orange** (222, 57, 0). In practice this can be accepted, or the table re-engineered.

## Open questions in the paper itself

These are points any scientist will ask about, and the simulator shows them with numbers:

### 1. A single line of colours
S is one number, so it traces **a single path** through colour space. An ordinary screen needs three dimensions to show any colour (lightness, hue and saturation are independent). When analysing a natural image, colours that are not on the path (skin, mid grey, dark green) are mapped to the nearest colour on the path, with large error. Inside the simulator itself the solution uses **three independent absorption bands**; this suggests a device that displays all colours needs three independent controls rather than one number.

### 2. Blue light
The paper says wavelengths 400–450 nm are “absorbed at every level”. But white at S = 0 and blue at S = 0.5 need exactly these wavelengths; without them white is not white and blue is not blue. In the simulator the input white contains blue like any D65 white, visible in the spectrum plot. The very short blue (400–420 nm) could be reduced while accepting a slight change in the white. Whether that benefits the eye is not established.

### 3. Direction of absorption with S
The paper says “as S increases, absorption increases”. But the table passes through blue (S = 0.5, luminance Y ≈ 0.07) then green (S = 0.6, Y ≈ 0.5), so the output light increases over this stretch even though S increases. Either S is not an “amount of absorption” but a “position along the colour path”, or the table should be re-ordered.

### 4. Precision
The paper mentions a 32-bit DAC (over 4 billion levels). The simulator uses 801 levels because ΔE between consecutive levels is usually small: 0.48 on average, below 1 for 91% of the steps, and 3.0 at most. Real precision is set by the noise of the material and the electrical control, and can only be measured on a real prototype.

## Limits of the simulator

- It does not represent a specific material; Gaussian bands are a generic approximation (importing a measured material spectrum removes this).
- **All results on this page are for an ideal device without optical loss.** With typical published losses, contrast falls to 3.8:1 (backlit) and mean ΔE₀₀ rises from 1.50 to 20.6. See [09 Optical loss](09-optical-loss.md).
- It does not simulate time, temperature, viewing angle, haze, or the electrical relation between voltage and S.
- Results **characterise a virtual model** and are not a certificate of conformity with any medical or industrial display standard.
