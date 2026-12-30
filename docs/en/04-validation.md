# 04 · Validation and tests

**English** · [العربية](../ar/04-validation.md)

## What do 31/31 and 5/5 mean?

The top bar shows a “Validation: 31/31” badge. It is a **self-test counter**: the simulator checks its own mathematics. Three of the tests compare it with published CIE values.

- **31/31**: all thirty-one tests passed.
- **29/31**, for example: 29 passed and 2 failed; find out why before trusting the results.
- **5/5**: the five spectral-equation tests passed (the “Check spectral model” button in the validation section).

Passing means that **the calculations we test give the expected values**. It is not proof that the program has no errors, and it does not mean the device idea is proven physically; that needs a real prototype to be measured. See [08 Trust](08-trust.md).

## The validation suite (31 tests)

### Converter — 8 tests (the paper's colour table)

| ID | Test | Why it matters |
|---|---|---|
| C01 | S = 0 gives pure white (255, 255, 255) | Paper start point |
| C02 | S = 1 gives absolute black (0, 0, 0) | Paper end point |
| C03 | The colour table has 11 stops covering 0 to 1 | Table integrity |
| C04 | The paper anchors (0 white, 0.3 red, 0.5 blue, 1 black) and the gradient is continuous with no jumps (largest step < 0.02) | Matches the paper's examples |
| C05 | The inverse lookup (colour → S) is stable on all 801 levels | Two-way conversion stability |
| C06 | Each of the 801 levels gives a distinct colour at full precision | Levels are real, not duplicated |
| C07 | The float and integer versions of the conversion agree within half a unit | Code consistency |
| C08 | Out-of-range values are clamped and NaN does not break the maths | Robustness |

Note on C06: 8-bit screens show only 783 different colours of the 801, because some neighbouring levels are closer than 256 steps per channel can separate. This is a screen limit, not a model limit.

### Metrology — 7 tests (colour science)

| ID | Test | Reference |
|---|---|---|
| M01 | sRGB → XYZ → sRGB round trip with error < 10⁻⁶ | IEC 61966-2-1 |
| M02 | D65 white gives L\* = 100 and a\* = b\* = 0 | CIE 15 |
| M03 | CIEDE2000 for the Sharma reference pair = 2.0425 | Sharma 2005 |
| M04 | CIEDE2000 is symmetric and zero for identical colours | Definition of a distance |
| M05 | CIE76 returns the correct Euclidean distance | CIE 1976 |
| M06 | White chromaticity within 0.001 of D65 | CIE 15 |
| M07 | The luminosity function ȳ peaks between 550 and 580 nm (reference 555) | CIE 1931 |

### Reference data and solver — 4 tests

R01–R03 compare the simulator **with published reference values**. R04 is a self-consistency check: the solver recovers colours it generated itself. **Important:** the CIE 1931 table values were entered into the code with AI assistance, not imported from a file. R01–R03 check their sum and a few derived points, which would expose most transcription errors. In addition, on 30 December 2026 all 123 values were compared with the [official CIE data file](https://cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer). They match to six decimals (largest difference 0.0000005, from rounding).

| ID | Test | Reference value | Computed value |
|---|---|---|---|
| R01 | Sum of ȳ(λ)·Δλ in the CIE 1931 tables | 106.857 | 106.858 |
| R02 | Spectral locus at 520 and 700 nm | (0.0743, 0.8338) and (0.7347, 0.2653) | Match within 0.0005 |
| R03 | CIE standard illuminant A computed from Planck's law at 2856 K | x = 0.44757, y = 0.40745 | x = 0.44751, y = 0.40750 |
| R04 | The solver recovers 24 random achievable colours | ΔE₀₀ < 0.05 | max ΔE₀₀ ≈ 0.008 |

### Statistics and 3D model — 2 tests

| ID | Test |
|---|---|
| S01 | Mean and standard deviation of [1, 2, 3, 4, 5] = 3 and √2 |
| G01 | A 4×3 array builds 12 white sheets, 12 black sheets and 12 preview sheets (the preview is not a physical layer), and disposal is safe to repeat |

### Optical loss — 10 tests

They use fixed reference values, not your current settings. L02 and L03 compare with numbers from a separate calculation outside the site. See [09 Optical loss](09-optical-loss.md).

| ID | Test | Expected |
|---|---|---|
| L01 | Zero loss reproduces the ideal model at all 801 levels | Difference < 10⁻⁹ |
| L02 | White of the backlit variant, typical values | 34.53% |
| L03 | White of the reflective variant, typical values | 30.82% |
| L04 | Contrast is set by the layer alone; reflective equals the square of a single pass | 3.770 and 14.214 |
| L05 | Raising any loss never adds light, and no colour exceeds white | Both variants |
| L06 | Fresnel and Beer–Lambert equations | Glass 4%, silver 98.3%, 110 nm ITO 2.1% |
| L07 | Glass reflection of the measured cell is not counted twice | 65.6% in, 65.6% out |
| L08 | The measurement cards and the loss table give the same numbers | Light < 10⁻⁹, L\*a\*b\* < 0.02 (two standard roundings of D65 differ by 0.014) |
| L09 | The calculated material specification meets the targets when entered back | 20:1, ΔE₀₀ 3 and 44% white |
| L10 | Surface reflection limits reflective contrast, and a coating raises the limit | 5.64 to 11.32, limit 8.70 on plain glass |

These tests check the arithmetic only. They do not show that a real device would reach these values.

## Spectral model check (5 tests)

These check **the current physical solution**, with the bands or with the measured material:

| ID | Test |
|---|---|
| P01 | At S = 0 there is no absorption: I_out = I_in |
| P02 | At S = 1 full closure: I_out = 0 at every λ |
| P03 | 0 ≤ A(λ, S) ≤ 1 for every λ and every S |
| P04 | Input white on D65 within 0.001 (or, with a measured source, normalised to Y = 1) |
| P05 | Subtraction never adds light: I_out(λ) ≤ I_in(λ) for every λ and S |

**With a measured material**: if P01 or P02 fails, it is not a software problem but a measurement result: the material absorbs something at S = 0 or leaks light at S = 1, i.e. it does not yet meet the paper's two conditions. The details give the exact amount of absorption or leakage.

## Why were some tests changed earlier?

An earlier version gave 15/17 because two tests required things the paper does not say:
- The **old C04** required luminance to fall steadily with S. But the paper's table passes through blue (dark) then green (bright), so luminance must rise in the middle.
- The **old C06** required 801 different colours on an 8-bit screen, which is impossible for this table: it gives only 783.

They were changed to check what the paper actually says.

## The full check

“Getting started → Full check” tests the environment: how it is served, three.js loading, WebGL2, fonts, logo, converter, ΔE equation, spectral equation, interface elements, local storage. Use it first if something looks abnormal.
