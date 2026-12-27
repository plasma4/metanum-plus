# Letter-notation comparison

`node tools/letter-notation/compare.js` displays the same values with MetaNum and with ExpantaNum's
letter-notation formatter, and reads both texts back with the standard rule: `αΓβ` is the letter below
`Γ` applied `β` times to `α`, and letters in front are applied right to left.

`vendor/` holds unmodified MIT-licensed files. Neither project is on npm (checked 2026-12-26), and a git
dependency would be installed by everyone who installs MetaNum+ from GitHub.

| File | Source | Commit |
|---|---|---|
| `ExpantaNum.js` | github.com/Naruyoko/ExpantaNum.js | `470972553439dae3dcc230d4b6f1c5e6cc62a54a` |
| `format-expantanum.js` | github.com/cloudytheconqueror/letter-notation-format | `f489a9c06b62152c5100d8f81a5a130cc4b60d0c` |
