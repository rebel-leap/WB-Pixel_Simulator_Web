# 08 · Trust: what does “certified” mean for a simulator?

**English** · [العربية](../ar/08-trust.md)

## Three words that are not the same

| Word | Meaning | Who grants it |
|---|---|---|
| **Self-tested** | The code passes tests against known values and published reference points | The tests themselves; anyone can rerun them |
| **Experimentally validated** | The simulator's predictions match measurements of a real device | A lab that builds a prototype and measures it |
| **Certified / peer-reviewed** | An independent body reviewed the method and results and accepted them | A refereed journal, an accredited calibration lab, or a standards body |

No software can grant itself the status “certified”. What software can do is be **open to review**: transparent, verifiable, and comparable with real measurement. That is the aim of this simulator.

## Where the simulator stands now

### 1. Self-tested ✅ (not yet independently reviewed)
- **31 self-tests**, 3 of which compare it with published reference values (the CIE table sum, spectral-locus points, CIE standard illuminant A from Planck's law) and 1 that checks the solver recovers colours it generated itself. See [04 Validation](04-validation.md).
- **5 spectral tests** of the paper's conditions: full transmission at S = 0, full closure at S = 1, absorption between 0 and 1, white calibration, subtraction never adds light.
- **Standard data**: the CIE 1931 tables (entered into the code with AI assistance and checked by those three tests; all 123 values also match the official CIE data file to six decimals), the CIEDE2000 equation (Sharma 2005), sRGB matrices (IEC 61966-2-1).

### 2. Reproducible ✅
- A **model version** (currently 2.2.0) and a **parameter fingerprint** (8 characters) appear in the report, the session JSON, the BibTeX citation and the methods notes. The same version and fingerprint should give the same numbers. We tested this in Chromium browsers only (Edge); other browsers may differ in the last digits.
- The **session file** stores every parameter and any imported measured data, so a colleague can open the same session and check.
- **The site does not trust an incoming session file**: on import every value is checked (anything outside the allowed range is rejected or clamped), protocol results are recomputed from their S values, and the self-tests are re-run locally instead of showing results written in the file. Text fields (researcher name, file names…) are shown as plain text and never executed.
- The **audit log** records changes with their time and keeps the latest 600 entries.
- The **seed** fixes random samples.

### 3. Ready for experimental validation ✅
- **Import of real measured spectra**: the white-source spectrum, and the material absorption spectrum at several S levels. The assumed absorption bands are then replaced by your measurement, and the output is calculated from it. See [06 For labs](06-for-labs.md).

### 4. Experimentally validated ⏳
Not yet, because no physical WB-Pixel prototype exists yet. This is the step the project needs from a lab.

### 5. Certified ⏳
Comes after step 4: publishing the method and results in a refereed journal or presenting them to an independent body.

## How to check for yourself (for any scientist)

1. Open the site, then “Run validation” and “Check spectral model”. You should see 31/31 and 5/5.
2. Open “Validation & audit” and read each test's detail and the computed value against the reference.
3. Read the code: all the calculation is in `WB-Pixel_Metrology.js`, the tests in `WB-Pixel_Lab.js`. No external calculation libraries.
4. Recompute any number with your preferred tool (for example Python with colour-science) and compare.
5. Export the session JSON and send it to a colleague; they should get the same fingerprint and the same numbers.

## What is still an assumption

- **The shape of the absorption curves** in theoretical mode (Gaussian bands). This assumption disappears when you import a measured material spectrum.
- **The input white** in theoretical mode (a smooth D65). It disappears when you import a measured source spectrum.
- **The paper's colour table** is treated as a target, not a physical law.
- Loss values are published or marked as assumptions, and optical loss is off by default ([09](09-optical-loss.md)).
- Not yet simulated: time, temperature, viewing angle, haze, the relation between voltage and S.

## Use of AI

This project makes use of the AI tool DeepSeek and the AI tool Claude, and possibly other AI tools.

## Reporting a mistake

If you find a wrong number or a missing test: open an Issue in the repository with the session JSON file, the version number and the fingerprint, so the problem can be reproduced exactly.

[rebel-leap/WB-Pixel](https://github.com/rebel-leap/WB-Pixel)
