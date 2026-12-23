# Season 51 Workbook — Import and Validation Notes

## Workbook structure

The supplied workbook contains 15 tabs:
- Total Points
- Suggestions
- Fun Facts
- Finale
- Ep12 through Ep2

There is no separate Ep1 scoring tab. The Fun Facts tab does contain Episode 1 trivia answers. The scoring workbook's episode tabs cover Ep2–Ep12 plus the Finale.

The workbook contains 13 fantasy league players. The earlier episode tabs use three contestant columns per player; later tabs use five. The new app should standardize all live-season teams at five slots.

## Score reconstruction

Contestant points can be reconstructed by reading each episode tab's scoring values in rows 4–17 and applying each marked x to the contestant column in that player's group. The scoring categories and point values are consistent across all episode tabs.

The Total Points tab also contains manually entered bonus totals. Those bonus totals must remain separate from contestant points and must not be inferred from the Fun Facts tab without explicit confirmation of which predictions earned points.

## Formula validation and corrections

The initial audit identified two incorrect formulas on the Total Points tab. The commissioner corrected those references in the updated workbook.

A further formula-reference mismatch remains in one player's Finale formula: it points to a different player's three-column range instead of the correct five-column group. In the supplied workbook, the incorrect range happens to produce the same 31 points as the correct group, so the displayed contestant total is not affected. Correct this formula before using it as a trusted template.

The updated workbook was independently recalculated from the episode-level x marks. All 13 displayed contestant-point totals match the independent reconstruction. The corrected contestant totals are therefore validated against the episode tabs. Manually entered bonus totals were retained separately and were not independently inferred from trivia answers.

The app's import process should always rebuild contestant points from episode-level events and compare them with the workbook totals before accepting the Season 51 archive. It should not rely solely on spreadsheet formulas.

## Privacy and deployment

This repository is public. Do not commit player names, private league standings, email addresses, team selections, or other league-member data here. Store private league and season records in the database, protected by authentication and row-level security. Keep only generic scoring documentation and application code in this repository.
