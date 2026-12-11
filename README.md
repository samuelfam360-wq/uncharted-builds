# Uncharted Builds (Guild Master rebuild)

Slice 1: a walkable start. Slice 2: 10 weapon masteries and basic titles. Slice 3: 4 weapon slots, skills (own mastery, combining), merge titles. Slice 4: ranks (F to SSS), rank-up quests and exam, 3 zones gated by rank, master sealed at Rank A. Slice 5: guild rebuild by hiring staff. Slice 6: sealed master hologram (tips, merge preview). Slices 7 to 10: guild funds and the win condition, pixel sprites, 2 allies, side-scrolling fields. Slice 11: draft effects for every staff member. Slice 12: dying can also cost a level (draft 20% chance). Slice 13: hidden and joke titles (Slime Mercy plus 2 drafts). Slice 14: draft monsters per zone (Damp Bat, Grumpy Mushroom, Rotten Apple Knight), 3 more rank quests and a second skill per mastery. Slice 15: the junk arrow and gun shoot, and the junk staff fires a magic bolt that pierces (draft speeds and ranges). Pixel top-down map, placeholder squares for sprites, placeholder text everywhere (see `src/game/content.ts`). Save and a player action log live in the browser (localStorage). Slice 16 adds an optional online save: sign in with an email link (Supabase auth) and the save is also kept in `public.guild_master_saves` (one row per player, row level security, see `supabase/migrations`). The game still works fully offline. Slice 18: Tamer pets from the old design (tame below 30% HP with a Tamer weapon, press T; hidden taming tricks per monster are drafts; one pet out at a time; it bites once a second, levels to 100 and earns pet points). Slice 19: pet bond hearts, traits and breeding from the old design (trait names and how the old stat traits map to bite damage, speed and reach are drafts). Slice 20: seasonal titles. Seasons last 3 months; titles are earned offline and claimed online, and only the first 1,000 players get each one (checked on the server by `claim_seasonal_title()`). The three titles and their goals are drafts.

The old game's code is on the `archive/pre-guild-master-rebuild` branch. Design: the Guild Master design doc.

```bash
npm install
npm run dev
npm test
```
