# 01 · The WB-Pixel idea

**English** · [العربية](../ar/01-idea.md)

> Source: the white paper and the "how it works" document in [rebel-leap/WB-Pixel](https://github.com/rebel-leap/WB-Pixel).

## The problem with current displays

LCD, OLED and MicroLED screens make colour **additively**: three light sources (red, green, blue) are mixed in different proportions.

## The WB-Pixel idea

WB-Pixel reverses this logic and makes colour **subtractively**:

1. Start from **full-spectrum white light**, containing every visible wavelength.
2. Pass it through **one black layer** whose absorption is controlled electrically.
3. The layer absorbs the unwanted wavelengths, **leaving the desired colour**.

This is the same principle pigments use in nature and inks use in printing, but with a single layer controlled by a single number.

## The two layers

| Layer | Name in the paper | Function |
|---|---|---|
| 01 | Universal white (The Source) | Full-spectrum white light source, 380–780 nm, e.g. a 6500 K white LED |
| 02 | Black control (The Extractor) | A thin transparent layer with variable absorption, controlled by voltage or current |

## The equation (as given in the paper)

```
I_out(λ) = I_in(λ) × [1 − A(λ, S)]
```

| Symbol | Meaning |
|---|---|
| λ | Wavelength in nanometres |
| I_in(λ) | Intensity of the incoming white light at λ |
| A(λ, S) | Absorption coefficient of the black layer at λ, driven by S |
| I_out(λ) | Intensity of the outgoing light at λ |
| S | Black intensity, from 0% to 100% |

## The paper's colour table

The paper states that these values are **illustrative examples**, and that S is in reality continuous and can take any value:

| S | Colour |
|---|---|
| 0% | Pure white |
| 10% | Yellow |
| 20% | Orange |
| 30% | Red |
| 40% | Violet |
| 50% | Blue |
| 60% | Green |
| 70% | Cyan |
| 80% | Deeper cyan |
| 90% | Almost black |
| 100% | Absolute black (zero light) |

The paper adds that the order of colours along S **depends on the material used and can be engineered**.

## Advantages claimed in the paper

These are claims from the original paper. None has been shown on a device, and the current version of the paper has since corrected several of them. See the limits document in the [idea repository](https://github.com/rebel-leap/WB-Pixel).

- True black at S = 100% (full closure).
- Continuous gradation; with a 32-bit DAC the number of levels reaches 2³² ≈ 4.3 billion.
- Higher efficiency for dark colours, since they are made by increasing absorption.
- Simple two-layer structure.
- Protection from high-energy blue light (400–450 nm). See the discussion in [05 Results & limits](05-results-and-limits.md).

## Candidate physical mechanisms for the black layer

According to the paper: liquid crystals with a black filter, electrochromic materials, nanoparticles, micro-mirrors (MEMS), advanced electronic ink.

## What the simulator adds

The paper says colour is "determined by the material's properties" but does not give the absorption curve. The simulator fills this gap: for every S it computes **the absorption curve the material must have** to produce the paper's colour, and measures how close physics gets to the target. See [03 Physics model](03-physics-model.md).
