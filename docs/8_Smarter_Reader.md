# Smarter Reader (P16)

**Aim:** fewer corrections. A wrong guess is worse than an empty one.
Everything here runs on the device unless the owner turned on AI (P10).

| ID | Do | Done when |
|---|---|---|
| P16.1 | Benchmark: 40 generated fixtures (clean, tilted, blurred, shadowed, two-column, Hindi header) with known answers. Script prints accuracy per field | Baseline saved |
| P16.2 | Image clean-up before OCR: rotation detection, deskew, grayscale, contrast. Keep the original untouched | Score improves, none worse |
| P16.3 | Blur and darkness check at capture with "Retake?" | Fixture test |
| P16.4 | Learn names: when the owner corrects a person, offer to save the spelling as an alias | Never automatic; test |
| P16.5 | Learn providers: remember lab, hospital and insurer names the owner confirmed, as encrypted records | Test |
| P16.6 | Lab table reader using word positions from OCR and PDF text. Values stay exactly as printed | Benchmark; every row editable |
| P16.7 | Test-name grouping (for example "Hb" and "Haemoglobin") from an editable list; never merge different units | Test |
| P16.8 | Policy reader: dates, sum insured, members and waiting periods by label; always shown for checking | Fixtures from 3 invented layouts |
| P16.9 | One PDF with several reports: offer to split. Several photos: offer to merge | e2e |
| P16.10 | Show where each guessed value was found, highlighted on the page | e2e |
| P16.11 | Local counter of fields accepted or corrected, shown in Settings. No text is logged | Test |
| P16.12 | **Owner checkpoint:** upload 20 real documents and read the counter | Worst field chosen for another round |

## Rules for this phase
- Do not lower confidence thresholds to look more accurate.
- 0 wrong-person guesses on the benchmark, always.
- Handwriting: say "Please type the details". Do not guess medicine names.
- Real documents never go into fixtures, the repository or an agent chat.
