# 09 · Optical loss: how much light would a real device keep?

**English** · [العربية](../ar/09-optical-loss.md)

Added in site version 1.1 (model 2.2.0). Everything here is **calculated from published values, not measured on a WB-Pixel device**. No such device exists.

## The result first

**Optical loss weakens the idea clearly.** With typical published values:

| Variant | White | Black | Contrast | Mean ΔE₀₀ from the paper |
|---|---|---|---|---|
| Ideal model (site default) | 100% | 0% | unlimited | 1.50 |
| Backlit, typical | 34.5% | 9.2% | 3.8:1 | 20.6 |
| Reflective, typical | 30.8% | 2.2% | 14.2:1, or 5.6:1 with the surface reflection | 6.4 |

- In the backlit variant the biggest problem is **the black layer itself**, not the glass. In a published measurement, a cell with black dye passed 65.6% of the light when open and still 17.4% when closed. No improvement to glass, electrodes or aperture raises contrast above what this layer allows.
- **Closing tightly is not impossible.** Published windows that deposit metal go below 0.001% [1]. They need up to about 3 minutes to darken and are colour-neutral, so they cannot serve as this display. What is missing is one material that closes tightly, switches fast and changes colour.
- In the reflective variant the surface reflection is a limit of its own. An anti-reflection coating doubles the contrast, from 5.6 to 11.3.
- Colours fade as well, because light that leaks through the closed layer is white.
- These figures are **optimistic for colour**. They assume a material whose absorption colour changes with S as required. We know of no such material.

## Two variants

- **Backlit:** a white lamp sits behind the pixel, as in a phone screen. Light crosses the black layer once. This is what the WB-Pixel paper describes.
- **Reflective:** there is no lamp. A mirror behind the pixel returns room light, as in an e-reader. Light crosses the layer twice. The paper does not describe this variant; it is included for comparison.

## The equation

```
I_out(λ) = I_in(λ) × K × [T_closed + (T_open − T_closed) × (1 − A(λ, S))]^p
```

- `p` is 1 for backlit and 2 for reflective.
- `K` is the product of everything outside the switching layer: aperture × two glass surfaces × electrodes (2 or 4 passes) × glass × extra scattering. The reflective variant adds the mirror and trapped light.
- `T_open` and `T_closed` are the measured cell values divided by 0.96² = 0.9216. The measurement includes reflection at the cell's two glass faces, so without this step that reflection would be counted twice.
- The solver searches again for the best absorption within these limits, so the result is the best that this model finds for such a layer.
- Colours and ΔE are relative to the device's own white, as the eye adapts. Y is the absolute share of the light.

## Values and sources

| Loss | Low | Typical | High | Source |
|---|---|---|---|---|
| Cell transmittance, open | 76% | 65.6% | 60% | Low: Strand 2021 [1], taken from its stated range of 0.76. Others: Talukder 2019 [2], at 550 nm |
| Cell transmittance, closed | 0.001% | 17.4% | 17.4% | Same two papers |
| Aperture, backlit | 70% | 55% | 40% | den Boer [3] gives 40–70%. **The midpoint is an assumption** |
| Aperture, reflective | 95% | 90% | 85% | **Assumption** |
| Reflection per glass surface | 0.65% | 4% | 4% | Corning data sheet [4]; Fresnel equation with n = 1.5 |
| Absorption per electrode | 0.5% | 2.1% | 2.1% | Calculated at 550 nm from measured n, k: 72 nm film [5], 110 nm film [6] |
| Glass absorption per pass | 0.02% | 0.15% | 0.7% | Calculated from k: N-BK7 [7], low-iron and clear soda-lime glass [8]. **The 1.4 mm thickness is an assumption** |
| Rear mirror (reflective) | 1.7% | 8.5% | 8.5% | Calculated in air from n, k: silver [9], aluminium [10] |
| Light trapped inside (reflective) | 5% | 12.5% | 20% | Yang, Hagedon and Heikenfeld [11] give 5–20%. We read the abstract only |
| Extra scattering | 0% | 0% | 0% | Scattering is already inside the cell measurement. Any added value is an assumption |
| Polarisers, colour filters | – | none | – | Not part of the design |

## Results for all presets

| Variant and preset | White | Black | Contrast | With surface reflection | Mean ΔE₀₀ |
|---|---|---|---|---|---|
| Backlit, lowest loss | 56.4% | 0.0007% | 76,000:1 | – | 1.5 |
| Backlit, typical | 34.5% | 9.2% | 3.8:1 | – | 20.6 |
| Backlit, highest loss | 22.8% | 6.6% | 3.4:1 | – | 22.0 |
| Reflective, lowest loss | 58.3% | almost 0 | above 10,000:1 | 90.8:1 | 1.6 |
| Reflective, typical | 30.8% | 2.2% | 14.2:1 | 5.6:1 | 6.4 |
| Reflective, highest loss | 22.0% | 1.9% | 11.9:1 | 4.4:1 | 7.7 |

**Do not quote the lowest-loss rows on their own.** They use a window from reference [1] that needs up to about 3 minutes to darken and only turns neutral. It cannot produce the colours assumed here.

## Compared with existing technologies

Reflective displays, from the review by Herle et al. [12]:

| Technology | White reflectance | Contrast |
|---|---|---|
| Electronic ink (microcapsule) | 44% | 23 |
| Reflective LCD | 30% | 25 |
| Cholesteric liquid crystal | 35% | 10 |
| Electrochromic | 40–47% | up to 12 |
| **WB-Pixel reflective, typical (calculated)** | **30.8%** | **5.6** |

In the typical case WB-Pixel is weaker than electronic ink in both brightness and contrast. The comparison is approximate: the other rows are published figures for made devices, while ours is a calculation that counts all of the surface reflection.

Light-emitting displays: a colour LCD panel passes about 5–10% of its backlight [3], and good LCDs reach 5000:1 contrast in the dark [13]. The backlit WB-Pixel passes more light for white, because it has no polarisers or colour filters. Its contrast is roughly a thousand times lower.

## What must the material achieve?

The site runs the calculation backwards: you choose a target, and it finds the weakest cell that still meets it. With typical values for everything else:

| Target | Backlit | Reflective, plain glass | Reflective with coating |
|---|---|---|---|
| Contrast 20:1 | closed ≤ 3.2% | **not possible**, at most 8.7:1 | closed ≤ 11.6% |
| Mean ΔE₀₀ of 3 or less | closed ≤ 1.9% | closed ≤ 11.8% | closed ≤ 11.8% |
| White 44%, like electronic ink | open ≥ 83.6% | open ≥ 78.4% | open ≥ 75.8% |

- These are transmittances of the whole cell with its glass, as a laboratory would measure them.
- The reflective contrast assumes the worst case, that all of the surface reflection reaches the eye.
- This is a specification for the **amount** of light only. The layer must also change the colour it absorbs with S.
- The ΔE₀₀ search uses 81 levels of S; the other tables use all 801. It ignores the “Material deviation” sliders. With unusual absorption bands the answer still meets the target but can be slightly stricter than necessary.

## What could change the verdict

1. A layer that closes far more completely. In the backlit variant contrast equals T_open ÷ T_closed; in the reflective variant it is the square of that ratio.
2. A layer that is clearer when open.
3. A layer whose absorption colour changes with S. Without it there is no colour, whatever the losses.

## What is not included

Viewing angle, haze, crosstalk between neighbouring pixels, light leaking through the opaque parts of the pixel, interference in thin films, reflections at inner interfaces, and change of loss with wavelength (one value is used for the whole visible range). The electrodes in the cell of reference [1] are counted a second time, which makes that preset slightly pessimistic.

## In the simulator

The **Optical loss** panel is in the side bar and is **off by default**. The chip in the top bar always says which state you are looking at. Ten tests (L01–L10) check the calculation; see [04 Validation](04-validation.md).

## References

1. M. T. Strand et al., Polymer inhibitors enable >900 cm² dynamic windows based on reversible metal electrodeposition with high solar modulation, Nature Energy 6 (2021). doi:10.1038/s41560-021-00816-7. We read the abstract only.
2. J. R. Talukder, Y.-H. Lee, S.-T. Wu, Photo-responsive dye-doped liquid crystals for smart windows, Optics Express 27, 4480 (2019). doi:10.1364/OE.27.004480
3. W. den Boer, Active Matrix Liquid Crystal Displays, Elsevier. Read as an excerpt on GlobalSpec, section 6.1.
4. Corning, Gorilla Glass AR-ETC product information sheet.
5. T. A. F. König et al., ACS Nano 8, 6182 (2014). doi:10.1021/nn501601e. Data from refractiveindex.info
6. A. Minenkov et al., ACS Appl. Mater. Interfaces 16, 9517 (2024). doi:10.1021/acsami.3c17923. Data from refractiveindex.info
7. SCHOTT N-BK7 catalogue data, from refractiveindex.info
8. M. Rubin, Solar Energy Materials 12, 275 (1985). doi:10.1016/0165-1633(85)90052-8. Data from refractiveindex.info
9. P. B. Johnson, R. W. Christy, Phys. Rev. B 6, 4370 (1972). doi:10.1103/PhysRevB.6.4370
10. A. D. Rakić, Applied Optics 34, 4755 (1995). doi:10.1364/AO.34.004755
11. S. Yang, M. Hagedon, J. Heikenfeld, Light out-coupling for reflective displays, Journal of Display Technology 7, 473 (2011). doi:10.1109/JDT.2011.2130510
12. Herle et al., Emulating paper: a review of reflective display technologies, Journal of Optical Microsystems 4(2), 020901 (2024). doi:10.1117/1.JOM.4.2.020901
13. H.-W. Chen et al., Light: Science & Applications 7, 17168 (2018). doi:10.1038/lsa.2017.168
