# Desert Pyramid trials

The pyramid uses 13 native trial spawners in ten rooms. Each normal or ominous payout includes one Shadow Medallion alongside the reward listed below. The primary spawner in each room drops a key, while the three flanking spawners offer supplies. The pyramid's reward tables reference the existing trial loot without changing other structures.

## Anubis ritual

Collect four medallions. Climb to the four corner platforms and use one on each Shadow Altar in any order. Activated altars show a turquoise eye and retain their state across visits. Players can share the offerings. Creative players need a medallion in hand but keep it after use.

The central platform rises eight blocks above the sand. Keep the three-by-three area over its red seal clear for four blocks. The fourth offering summons Anubis and resets the altars. A blocked spawn leaves the last medallion and the first three activations intact.

The four altars at X/Z Ãƒâ€šÃ‚Â±9 share the central seal's local Y of 11. Keep [arena.mjs](arena.mjs) and [shadowAltar.ts](../../MineRe_BP/src/block/shadowAltar.ts) in sync if changing this footprint.

## Encounters

Coordinates are relative to the center of the base before rotation. All trial spawners use Bedrockâ€™s default player detection range. Groups activate independently as players approach. Normal and ominous trials use Bedrock defaults. A solo player faces six mobs total, with up to two active at once. Each additional player adds two to the total and one to the simultaneous limit.

| Room | Spawner X, Y, Z | Solo encounter | Reward | Vault X, Y, Z |
| --- | --- | --- | --- | --- |
| Wrapping House | -8, 39, 4 | Spiders | Key | Normal -14, 39, -3 |
| Fractured Colonnade | -12, 31, -3 | Mummies | Key | Normal -17, 31, -4 |
| Kiln Court | -12, 23, 9 | Slimes | Key | Ominous -19, 23, 26 |
| Hall of Monoliths | 6, 23, -21 | Stomps | Key | Normal 6, 23, -13 |
| Scorpion Run | 8, 23, 23 | Scorpions and spiders | Key | Normal 14, 23, 30 |
| Scorpion Run | 23, 23, 26 | Zombie crocmen | Supplies | Shared |
| Sun Procession | 3, 13, -32 | Necromancers and vampires | Key | Ominous -4, 13, -25 |
| Foundry | 32, 13, 23 | Demon skulls | Key | Normal 26, 13, 22 |
| Hall of Echoes | 31, 13, 15 | Mummies. Ominous waves draw demon skulls, vampires and necromancers with weights of 2, 1 and 1. | Key | Ominous 31, 13, 7 |
| Colossal Seals | 26, 5, 33 | Scorpions | Key | Normal 34, 5, 42 |
| The Last Watch | -33, 5, -32 | Stomps | Key | Normal -41, 5, -37 and ominous -25, 5, -37 |
| The Last Watch | -36, 5, -39 | Vampires | Supplies | Shared |
| The Last Watch | -30, 5, -39 | Ghosts and slimes | Supplies | Shared |

The mummyÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢s existing death behavior releases spirits. The spawner does not track these extra summons.

The 11 vaults stand on raised shelves. Copper marks normal vaults and blue terracotta marks ominous vaults. The Last Watch also has stepped platforms with supply chests on the east and west sides.

## Playtest

Generate a fresh pyramid with `/place structure minere:desert_pyramid ~ ~ ~`. Approach Scorpion Run from both ends in Survival. Test the Hall of Echoes with and without Trial Omen. Check that each key opens only the matching vault, including after a save and reload. Repeat with a second player to verify encounter scaling and separate vault claims.
