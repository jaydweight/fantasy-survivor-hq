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

The initial audit identified two incorrect formulas on the Total Points tab:
- Corene's Finale formula referenced another player's contestant columns, understating her contestant total.
- Evan's Episode 12 formula referenced another player's contestant columns, overstating his contestant total.

The commissioner confirmed both were formula-reference errors and has corrected both formulas in the workbook's Total Points tab. The app's import process should still independently rebuild contestant points from the episode-level x marks and compare them with the corrected Total Points tab before accepting the Season 51 archive.

## Privacy and deployment

This repository is public. Do not commit player names, private league standings, email addresses, team selections, or other league-member data here. Store private league and season records in the database, protected by authentication and row-level security. Keep only generic scoring documentation and application code in this repository.
