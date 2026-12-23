# Fantasy Survivor HQ — Scoring Rules

These are the scoring values used in the Season 51 workbook. The app should use these as the default ruleset for the Season 51 archive and as the starting template for future seasons.

## Weekly contestant points

| Event | Points |
|---|---:|
| Survive the episode (not voted out or eliminated) | +2 |
| Win a team Immunity Challenge | +3 |
| Win a team Reward Challenge | +2 |
| Win individual Immunity | +5 |
| Win individual Reward | +3 |
| Find a Hidden Immunity Idol or Advantage | +4 |
| Successfully play an Idol/Advantage that negates votes | +5 |
| Receive one or more votes at Tribal and survive | +1 |
| Voted out with an idol in pocket | -2 |

## Season milestones

| Milestone | Points |
|---|---:|
| Make the Merge | +5 |
| Make the Final 6 | +5 |
| Make the Final 3 / Final Tribal Council | +8 |
| Win the season (Sole Survivor) | +15 |
| Get votes at Final Tribal (even if you don't win) | +2 |

## Bonus points

Bonus points are separate from contestant scoring. In the Season 51 workbook, these were entered manually as a per-player bonus total. The app should support commissioner-created bonus questions and manual bonus adjustments, each recorded as a separate ledger entry with an explanation, episode, points, and timestamp.

The workbook's separate note values for Immunity (+5), Voted out (+5), Fire (+20), Final 3 (+30), and Sole Survivor (+40) are explicitly excluded from the scoring engine. They were notes only and are not part of the agreed rules.

## Roster rules

- Each fantasy player has five contestant slots in the live app.
- An eliminated contestant remains visible on the player's roster but earns no further points.
- A replacement for an eliminated contestant requires commissioner approval.
- A replacement does not rewrite or remove the original contestant's historical scoring.

## Scoring and audit requirements

- Every score entry must identify the season, episode, fantasy player, contestant, scoring event, points, and timestamp.
- Corrections should be additive audit entries or preserve the original entry; never silently overwrite scoring history.
- The commissioner controls scoring, bonus awards, and replacement approvals.
- Players can view league information and their own team, but cannot edit scores, teams, or other players' information.
