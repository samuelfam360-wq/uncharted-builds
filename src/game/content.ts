// DRAFT text and names (Claude's suggestions, Samuel said "just do it"). Samuel changes whatever he wants after playing.
// Items marked PLACEHOLDER are still number/effect guesses.

export const PLACEHOLDER_NOTE = "Placeholder text: Samuel will replace this.";

export const FORM_QUESTION = {
  text: "What is your greatest strength?",
  options: ["Enthusiasm", "Hiding", "Eating", "Falling over on purpose"],
};

export const APTITUDE_TEST = [
  { text: "A goblin steals your lunch. You...", options: ["Chase it", "Order another lunch"] },
  { text: "You find a glowing sword in a cave. You...", options: ["Take it", "Ask who left it there"] },
  { text: "The Guild Master sneezes. You...", options: ["Say bless you", "Pretend you saw nothing"] },
];

export type MasteryId = "sword" | "staff" | "dagger" | "arrow" | "holy" | "strength" | "shield" | "hammer" | "gun" | "tamer";

// The 10 weapon masteries (names from Samuel).
export const MASTERIES: { id: MasteryId; name: string }[] = [
  { id: "sword", name: "Sword" },
  { id: "staff", name: "Staff" },
  { id: "dagger", name: "Dagger" },
  { id: "arrow", name: "Arrow" },
  { id: "holy", name: "Holy Bracelet" },
  { id: "strength", name: "Strength Bracelet" },
  { id: "shield", name: "Shield" },
  { id: "hammer", name: "Hammer" },
  { id: "gun", name: "Gun" },
  { id: "tamer", name: "Tamer" },
];

// Decided: mastery level 10 gives the basic title. PLACEHOLDER: level cap, xp per level, title bonus size.
export const MASTERY_TITLE_LEVEL = 10;
export const MASTERY_CAP = 50; // placeholder (50 is the merge level; cap itself is still an open question)
export const masteryXpNeeded = (level: number) => 2 * level; // placeholder: hits needed for the next level
export const TITLE_BONUS_HP = 1; // placeholder bonus for the equipped title

export type Title = { id: string; name: string; mastery: MasteryId };
export const BASIC_TITLES: Title[] = MASTERIES.map((m) => ({ id: `basic-${m.id}`, name: `${m.name} Rookie`, mastery: m.id }));

export type Weapon = { id: string; name: string; mastery: MasteryId; damage: number; range: number; cooldown: number; shot?: { speed: number; pierce: boolean } };

// Slice 15: ranged and magic weapons fire a shot that flies up to the weapon's range. Speeds, ranges and the
// piercing magic bolt are PLACEHOLDERS. Every other mastery still attacks as a short line.
export const RANGED: Partial<Record<MasteryId, { speed: number; range: number; pierce: boolean }>> = {
  arrow: { speed: 320, range: 200, pierce: false },
  gun: { speed: 480, range: 240, pierce: false },
  staff: { speed: 200, range: 160, pierce: true },
};

// Junk weapon pile: one junk weapon per mastery, placeholder stats.
export const JUNK_WEAPONS: Weapon[] = MASTERIES.map((m, i) => {
  const r = RANGED[m.id];
  return {
    id: `junk-${m.id}`,
    name: `Junk ${m.name}`,
    mastery: m.id,
    damage: 1 + (i % 3),
    range: r ? r.range : 30 + (i % 4) * 6,
    cooldown: 0.35 + (i % 3) * 0.15,
    ...(r ? { shot: { speed: r.speed, pierce: r.pierce } } : {}),
  };
});

export const MASTER_REMARK = "The Guild Master looks you over and says: \"Hm. You will either be a legend or a very funny story.\"";

export const TRIAL_QUEST = { title: "Trial: The Hungry Slime", text: "Defeat the slime in the field.", reward: { coins: 5, exp: 10 } };

export const MONSTER = { name: "Pigeon Slime", hp: 6, damage: 1, speed: 40, exp: 4, coins: 1 };

export const BACKSTORY_CARDS = [
  { id: "b1", name: "Farm kid (more coins, no perk)", coins: 5 },
  { id: "b2", name: "Failed noble (fewer coins, proud)", coins: 8 },
];

// ---- Slice 3 (weapon slots, skills, merges) ----

// PLACEHOLDER (carried over from the old game's idea, not confirmed for this one): weapon slots unlock at these character levels.
export const SLOT_UNLOCK_LEVELS = [1, 12, 24, 36];

// PLACEHOLDER skills: one generic active skill per mastery. Real skills come from Samuel.
export const SKILL_UNLOCK_MASTERY = 3; // placeholder: mastery level that unlocks the mastery's skill
export const SKILL_CAP = 10; // placeholder: skill mastery cap
export const skillXpNeeded = (level: number) => 3 * level; // placeholder: uses needed for the next skill level
export const SKILL_DAMAGE_MULT = 2; // placeholder
export const SKILL_COOLDOWN = 3; // placeholder seconds
export const SKILL_BONUS_PER_LEVEL = 0.1; // placeholder: +10% damage per skill level

export type SkillTier = 1 | 2 | 3 | 4;
export type Skill = { id: string; name: string; mastery: MasteryId; unlockAt: number; tier: SkillTier };
// Slice 21: Samuel said "you can create the name, make sure sounds cool". Every mastery now has 4 skills.
// The names are Claude's picks (cool with a wink). Unlock levels and power are still PLACEHOLDERS.
// Ids stay skill-, skill2-, skill3-, skill4- so old saves keep their skills.
export const SKILL2_UNLOCK_MASTERY = 15;
export const SKILL2_DAMAGE_MULT = 3;
export const SKILL_TIER_UNLOCK: Record<SkillTier, number> = { 1: SKILL_UNLOCK_MASTERY, 2: SKILL2_UNLOCK_MASTERY, 3: 30, 4: 45 };
export const SKILL_TIER_DAMAGE: Record<SkillTier, number> = { 1: SKILL_DAMAGE_MULT, 2: SKILL2_DAMAGE_MULT, 3: 4, 4: 6 };
export const SKILL_TIER_RANGE: Record<SkillTier, number> = { 1: 1.2, 2: 1.5, 3: 1.8, 4: 2.2 };
export const SKILL_NAMES: Record<MasteryId, [string, string, string, string]> = {
  sword: ["Rising Slash", "Crescent Cleave", "Spinning Mistake", "Skyfall Edge"],
  staff: ["Ember Flick", "Arc Lash", "Thunder Tantrum", "Meteor Hissy Fit"],
  dagger: ["Back Poke", "Pocket Sand", "Shadow Stitch", "Thousand Paper Cuts"],
  arrow: ["Lucky Shot", "Arrow Drizzle", "Comet Piercer", "Hail of Regret"],
  holy: ["Halo Tap", "Polite Smite", "Radiant Verdict", "Heaven's Uppercut"],
  strength: ["Iron Knuckle", "Suplex Attempt", "Mountain Breaker", "One Punch Problem"],
  shield: ["Iron Stance", "Shield Bonk", "Bulwark Slam", "Wall of Nope"],
  hammer: ["Big Whack", "Earth Tickle", "Quake Smash", "Worldsplitter"],
  gun: ["Quickdraw", "Double Tap", "Buckshot Barrage", "Big Iron Finale"],
  tamer: ["Treat Throw", "Call the Big Dog", "Stampede", "Beast King's Roar"],
};
const TIERS: SkillTier[] = [1, 2, 3, 4];
const skillId = (t: SkillTier, m: MasteryId) => (t === 1 ? `skill-${m}` : `skill${t}-${m}`);
export const SKILLS: Skill[] = TIERS.flatMap((t) => MASTERIES.map((m) => ({ id: skillId(t, m.id), name: SKILL_NAMES[m.id][t - 1], mastery: m.id, unlockAt: SKILL_TIER_UNLOCK[t], tier: t })));

// Decided: merge needs character level 30 and mastery level 50 in both masteries.
export const MERGE_CHAR_LEVEL = 30;
export const MERGE_MASTERY_LEVEL = 50;
export const MERGE_TITLE_BONUS_HP = 2; // placeholder

// Samuel's merge examples. The description is his wording; the title name is a PLACEHOLDER.
// Other pairs are not defined yet.
export const MERGES: { id: string; a: MasteryId; b: MasteryId; note: string }[] = [
  { id: "sword-staff", a: "sword", b: "staff", note: "spellblade" },
  { id: "sword-shield", a: "sword", b: "shield", note: "sword knight" },
  { id: "staff-dagger", a: "staff", b: "dagger", note: "silent witch / silent mage" },
  { id: "staff-holy", a: "staff", b: "holy", note: "holy mage" },
  { id: "arrow-staff", a: "arrow", b: "staff", note: "elemental rogue" },
  { id: "arrow-strength", a: "arrow", b: "strength", note: "good at long and short range" },
  { id: "holy-strength", a: "holy", b: "strength", note: "(not described yet)" },
  { id: "holy-shield", a: "holy", b: "shield", note: "support / tank / heal" },
  { id: "hammer-staff", a: "hammer", b: "staff", note: "crafts temporary magical weapons" },
];
// Slice 21: merge title names are Claude's picks. Samuel's descriptions above stay as they are.
export const MERGE_TITLE_NAMES: Record<string, string> = {
  "sword-staff": "Spellblade",
  "sword-shield": "Sword Knight",
  "staff-dagger": "Silent Witch",
  "staff-holy": "Holy Mage",
  "arrow-staff": "Elemental Rogue",
  "arrow-strength": "Point-Blank Sniper",
  "holy-strength": "Divine Brawler",
  "holy-shield": "Bastion Saint",
  "hammer-staff": "Runesmith",
};
export const mergeTitleName = (m: { id?: string; note: string }) => (m.id && MERGE_TITLE_NAMES[m.id]) || m.note;

// ---- Slice 4 (ranks and zones) ----

// Rank ladder. Samuel gave only F (start), A (the attack happens) and SSS (top). The ranks between are PLACEHOLDERS.
export const RANKS = ["F", "E", "D", "C", "B", "A", "S", "SS", "SSS"];
// Slice 21: rank nicknames are Claude's picks (the letters are Samuel's).
export const RANK_NAMES = ["Fresh Meat", "Dungeon Intern", "Pest Hunter", "Blade for Hire", "Ironclad", "Guild Vanguard", "Living Legend", "Mythbreaker", "Walking Catastrophe"];
export const SEAL_RANK = "A"; // decided: the master is sealed when the main character reaches Rank A
export const SEAL_TEXT = "The guild is attacked! The Guild Master seals himself inside the guild building with a forbidden skill. The hall is a mess.";

// Decided: a rank-up needs quest count + special quests + an exam. All numbers and quest/exam content are PLACEHOLDERS.
export const rankReq = (rankIndex: number) => ({ quests: 2 + rankIndex, special: 1, exam: true });
export const RANK_QUEST = { title: "Pest Control", text: "Defeat 3 monsters.", kills: 3 };
export const SPECIAL_QUEST = { title: "The Suspicious Big One", text: "Defeat the special monster in the field." };
export const EXAM = { title: "Rank Exam", text: "Defeat the exam monster in the field." };
export const SPECIAL_HP_MULT = 3; // placeholder
export const EXAM_HP_MULT = 5; // placeholder
export const EXAM_DAMAGE = 2; // placeholder

// Decided: rank gates zones. Zone names, count and which rank opens each are PLACEHOLDERS.
export const ZONES: { id: number; name: string; minRank: string; hpMult: number; monsters: number }[] = [
  { id: 0, name: "Pigeon Meadow", minRank: "F", hpMult: 1, monsters: 1 },
  { id: 1, name: "Damp Cave", minRank: "D", hpMult: 2, monsters: 2 },
  { id: 2, name: "Cursed Orchard", minRank: "B", hpMult: 4, monsters: 3 },
];

// ---- Slice 5 (guild rebuild) ----

// Decided: after the attack you rebuild the guild by hiring staff. Samuel named these roles and said "etc".
// The role list is his (partial); the name text, costs and effects are PLACEHOLDERS.
export const STAFF: { id: string; role: string; name: string; cost: number }[] = [["Front desk", "Mina"], ["Quest board manager", "Old Bort"], ["Accountant", "Penny"], ["Healer", "Sister Lumi"], ["Cook", "Chef Gorm"], ["Pet keeper", "Tuffy"]].map(([role, who], i) => ({
  id: role.toLowerCase().replace(/ /g, "-"),
  role,
  name: `${who} (${role})`,
  cost: 5 * (i + 1),
}));
export const HEALER_ID = "healer"; // placeholder effect: free full heal at the registration desk

// ---- Slice 11 (staff effects) ----
// Samuel has not decided what each staff member does. All effects and numbers below are Claude's DRAFT (PLACEHOLDER).
export const STAFF_EFFECTS: Record<string, string> = {
  "front-desk": "Rank quests need 1 fewer defeat (she sorts the paperwork)",
  "quest-board-manager": "Rank quests also pay you 3 coins",
  accountant: "Guild funds from quests and rank-ups +50%",
  healer: "Free full heal at the registration desk",
  cook: "A hearty meal: +2 max HP",
  "pet-keeper": "The guild cat finds 1 extra coin per defeat",
};
export const FRONT_DESK_KILL_CUT = 1;
export const BOARD_MANAGER_COINS = 3;
export const ACCOUNTANT_MULT = 1.5;
export const COOK_MAX_HP = 2;
export const PET_KEEPER_COINS = 1;
export const SEALED_DOOR_TEXT = "The sealed door of the Guild Master. Something glows inside.";

// ---- Slice 6 (sealed master hologram) ----
// Decided: the sealed master gives hologram tips when a quest triggers. Tips are always vague with "?".
// The merge preview shows only 2 examples per mastery, then "and more, you'll know when you reach it". Hidden titles show as ???.
// All tip wording is a PLACEHOLDER.
export const TIPS: Record<string, string> = {
  hidden: "Not every title is on the board. Some come from failing in style?",
  trial: "A first step is just a first step... or is it?",
  rank: "Some monsters remember who beat them.",
  special: "Some opponents stand out for a reason?",
  exam: "The master is watching. Do something interesting.",
};
export const PREVIEW_MAX_EXAMPLES = 2;
export const PREVIEW_MORE = "and more, you'll know when you reach it";
export const HOLOGRAM_INTRO = "A hologram of the Guild Master flickers on at the sealed door.";

// ---- Slice 7 (guild funds, win condition) ----
// Decided: guild funds are SEPARATE from player coins. Amounts are PLACEHOLDERS.
// Funds grow when quests are finished (the guild takes a cut). Staff are paid from funds.
export const FUNDS_PER_QUEST = { trial: 5, rank: 5, special: 10, exam: 15, rankUp: 20 };
// Win condition. Samuel said: 3 SSS members including the main character, plus other requirements. Allies are not built yet.
// The other requirements below are Claude's DRAFT (Samuel to change): all staff hired, one merge done, the ritual costs guild funds.
// Allies (Samuel: main character + 2 allies are the top 3 A-ranks when the guild is attacked; whoever meets the conditions becomes master).
// Slice 21: ally names are Claude's picks (replacing the Rook and Pip drafts). Allies start at the seal rank and are ranked up with guild funds (cost is a PLACEHOLDER).
// Dax Ironvow: a huge, serious knight who is secretly scared of slimes. Sable Nightwhistle: a thief who swears she is retired.
export const ALLIES = [{ id: "ally-1", name: "Dax Ironvow" }, { id: "ally-2", name: "Sable Nightwhistle" }];
export const allyRankCost = (toRankIndex: number) => 5 * (toRankIndex - 4); // S 10, SS 15, SSS 20 (placeholder)
export const WIN_RANK = "SSS";
export const WIN_FUNDS = 100; // placeholder
export const WIN_TEXT = "You break the seal. The Guild Master steps out, looks at the rebuilt guild, and says: \"...Who ate my snacks?\" The guild is whole again. (More of the story is coming soon.)";

// ---- Slice 12 (level loss on death) ----
// Decided: dying can also lose a level. The condition is not decided; this chance is Claude's DRAFT (PLACEHOLDER).
// You never drop below level 1. Your EXP inside the level is kept (capped), and the +1 max HP from that level goes away.
export const LEVEL_LOSS_CHANCE = 0.2;

// ---- Slice 13 (hidden and joke titles) ----
// Decided: hidden and joke titles unlock from odd actions, show as ??? until earned, and can grant a perk.
// "Slime Mercy" (defeated by slimes 20 times) is Samuel's example. The other two titles, every perk and every number are Claude's DRAFT.
// A hidden title's perk works while it is the equipped title (like any title bonus).
export type HiddenTitle = { id: string; name: string; how: string; perk: string };
export const HIDDEN_TITLES: HiddenTitle[] = [
  { id: "hidden-slime-mercy", name: "Slime Mercy", how: "Be defeated by slimes 20 times", perk: "Slime hits miss 1 time in 4" },
  { id: "hidden-last-breath", name: "Last Breath", how: "Defeat a monster while you have 1 HP", perk: "+2 attack damage while you have 1 HP" },
  { id: "hidden-junk-connoisseur", name: "Junk Connoisseur", how: "Hit monsters with all 10 junk weapons", perk: "+1 damage with every junk weapon" },
  { id: "hidden-bought-and-paid-for", name: "Bought and Paid For", how: "Bribe your way up a rank", perk: "+1 coin from every job shift" },
  { id: "hidden-caught-red-handed", name: "Caught Red-Handed", how: "Get caught bribing the night clerk", perk: "Bribes cost 20% less (the clerk feels bad)" },
];
export const SLIME_MERCY_DEATHS = 20;
export const SLIME_MERCY_MISS = 0.25;
export const LAST_BREATH_DAMAGE = 2;
export const JUNK_CONNOISSEUR_DAMAGE = 1;

// ---- Slice 14 (more monsters and rank quests) ----

// DRAFT monsters. Only the Pigeon Slime is Samuel's; the others, their stats and where they live are PLACEHOLDERS.
export type Species = { id: string; name: string; hpMult: number; damage: number; speedMult: number; exp: number; coins: number };
export const SPECIES: Species[] = [
  { id: "slime", name: MONSTER.name, hpMult: 1, damage: MONSTER.damage, speedMult: 1, exp: MONSTER.exp, coins: MONSTER.coins },
  { id: "cave-bat", name: "Gloom Bat", hpMult: 0.7, damage: 1, speedMult: 1.6, exp: 5, coins: 1 },
  { id: "mushroom", name: "Grudgeshroom", hpMult: 1.5, damage: 2, speedMult: 0.6, exp: 6, coins: 2 },
  { id: "apple", name: "Rotcore Knight", hpMult: 1.3, damage: 2, speedMult: 0.9, exp: 8, coins: 2 },
];
export const ZONE_SPECIES: string[][] = [["slime"], ["cave-bat", "mushroom"], ["apple", "mushroom", "cave-bat"]];

// DRAFT rank quests. Pest Control is the original one; the rest are PLACEHOLDERS. Each counts toward the rank-up.
export type RankQuest = { id: string; title: string; target: string; where: string; kills: number; species?: string; zone: number };
export const RANK_QUESTS: RankQuest[] = [
  { id: "pest-control", title: RANK_QUEST.title, target: "monsters", where: "anywhere", kills: RANK_QUEST.kills, zone: 0 },
  { id: "bat-problem", title: "Batpocalypse", target: "Gloom Bats", where: "in the Damp Cave", kills: 3, species: "cave-bat", zone: 1 },
  { id: "mushroom-harvest", title: "Grudge Match", target: "Grudgeshrooms", where: "in the cave or the orchard", kills: 2, species: "mushroom", zone: 1 },
  { id: "apple-picking", title: "Apple Picking (Violent)", target: "Rotcore Knights", where: "in the Cursed Orchard", kills: 2, species: "apple", zone: 2 },
];

// ---- Slice 18 (Tamer pets) ----
// Decided: "Pets same as old design". Taken from the old game: tame a monster once it is below 30% HP with a Tamer weapon in hand,
// each species has a hidden taming condition, one pet out at a time, it attacks once a second, levels to 100,
// earns 1 pet point per kill while out, and its stats grow to at most 5 times the species' own.
// The hidden conditions below are for the NEW monsters, so they are Claude's DRAFT. Pet damage growth, range, follow distance and the pet limit are PLACEHOLDERS.
export const TAME_HP_SHARE = 0.3;
export const TAME_REACH = 40; // placeholder: how close you must stand to tame
export const PET_LEVEL_CAP = 100;
export const PET_ATTACK_SECONDS = 1;
export const PET_POINTS = { kill: 1, boss: 10 } as const;
export const PET_CAP_MULT = 5;
export const PET_RANGE = 70; // placeholder
export const PET_LIMIT = 10; // placeholder: how many pets you can keep
export const petExpNeeded = (level: number) => 10 * level; // placeholder, same curve as yours
export type TameCondition = { text: string };
export const TAME_CONDITIONS: Record<string, TameCondition> = {
  slime: { text: "Only hit it with a Tamer weapon" },
  "cave-bat": { text: "Tame it in mid-air" },
  mushroom: { text: "Let it hit you twice first" },
  apple: { text: "Tame it while you have 3 HP or less" },
};

// ---- Slice 19 (pet bond, traits, breeding) ----
// Decided: "Pets same as old design". From the old game: bond hearts at 30/100/250/500/1000 bond, +2% to the pet's stats per heart;
// bond from kills while out (+1), special fights (+10) and every 5 minutes out; traits learned for 50 pet points; 1 trait slot,
// another at 3 hearts and at 5; each species has its own trait. Breeding: both pets level 50 and Taming mastery level 2;
// the parents stay; the baby is a mix of both species, starts from the average of the parents and can grow to the higher parent's cap;
// it knows both parents' own traits and what they learned.
// New pets only have bite damage, bite speed and reach, so the old stat traits are mapped onto those three. That mapping,
// the trait names and each new monster's own trait are Claude's DRAFT.
export const BOND_HEARTS = [30, 100, 250, 500, 1000] as const;
export const BOND_PER_HEART = 0.02;
export const BOND_GAIN = { kill: 1, boss: 10, outMinutes: 5 } as const;
export const TRAIT_COST = 50;
export const TRAIT_SLOT_HEARTS = [3, 5] as const;
export const BREED_LEVEL = 50;
export const BREED_TAMING_LEVEL = 2;
export type PetTrait = { id: string; name: string; text: string; damage?: number; speed?: number; reach?: number };
export const PET_TRAITS: PetTrait[] = [
  { id: "sharp-teeth", name: "Doomfang", text: "+10% bite damage", damage: 0.1 },
  { id: "quick-bite", name: "Blitz Chomp", text: "Bites 10% faster", speed: 0.1 },
  { id: "long-leash", name: "Shadow Lunge", text: "+10% reach", reach: 0.1 },
  { id: "pack-snack", name: "Pack Frenzy", text: "+5% bite damage and bites 5% faster", damage: 0.05, speed: 0.05 },
];
export const LEARNABLE_TRAITS = ["sharp-teeth", "quick-bite", "long-leash"];
export const SPECIES_TRAIT: Record<string, string> = { slime: "pack-snack", "cave-bat": "quick-bite", mushroom: "sharp-teeth", apple: "long-leash" };

// ---- Slice 20 (seasonal titles) ----
// Decided: seasonal or limited titles can be earned offline but only claimed online; the game says how many chances are left
// or "sorry, fully claimed". Samuel picked option 2: seasons last 3 months and only the first 1,000 players can claim each title.
// The three titles, their names and goals are Claude's DRAFT. Keep the ids in step with claim_seasonal_title() in supabase/migrations.
export const SEASON_MONTHS = 3;
export const SEASON_CAP = 1000;
export type SeasonStat = "kills" | "tames" | "quests";
export type SeasonalTitle = { id: string; name: string; how: string; stat: SeasonStat; goal: number };
export const SEASONAL_TITLES: SeasonalTitle[] = [
  { id: "season-slayer", name: "Season Reaper", how: "Defeat 100 monsters this season", stat: "kills", goal: 100 },
  { id: "season-tamer", name: "Beast Whisperer", how: "Tame 3 pets this season", stat: "tames", goal: 3 },
  { id: "season-climber", name: "Ladder Breaker", how: "Finish 5 rank quests this season", stat: "quests", goal: 5 },
];

// ---- Slice 22 (professions) ----
// Design doc 7.2: blacksmith, merchant, property seller and cook earn money without fighting.
// How each one works, every name and every number below are Claude's DRAFT (Samuel said Claude may name the open pieces).
// Shifts run on the real clock, so a cooldown keeps going while you fight or close the game.
export type ProfessionId = "blacksmith" | "merchant" | "cook" | "property";
export type Profession = { id: ProfessionId; name: string; shop: string; work: string; coins: number; seconds: number; text: string };
export const PROFESSIONS: Profession[] = [
  { id: "blacksmith", name: "Blacksmith", shop: "The Angry Anvil", work: "Hammer out a blade", coins: 6, seconds: 60, text: "Slow work, best pay." },
  { id: "merchant", name: "Merchant", shop: "Totally Legit Goods", work: "Haggle at the stall", coins: 4, seconds: 30, text: "1 in 4 deals pays double, 1 in 10 pays half." },
  { id: "cook", name: "Cook", shop: "The Burnt Ladle", work: "Cook a hearty stew", coins: 3, seconds: 45, text: "Sells the stew and you eat a bowl (heals 3 HP)." },
  { id: "property", name: "Property Seller", shop: "Shady Acres Realty", work: "Show a house", coins: 2, seconds: 30, text: "Buy homes for rent, or flip them for a profit." },
];
export const PROF_CAP = 20;
export const profXpNeeded = (level: number) => 3 * level;
export const PROF_BONUS_PER_LEVEL = 0.15; // +15% pay (and rent, and flip profit) per profession level
export const MERCHANT_ROLL = { double: 0.25, half: 0.1 };
export const COOK_HEAL = 3;
// Properties pay rent by the hour while you are away, up to RENT_CAP_HOURS. Selling pays the price back plus a flip profit.
export type Property = { id: string; name: string; cost: number; rentPerHour: number };
export const PROPERTIES: Property[] = [
  { id: "leaky-shack", name: "Leaky Shack", cost: 25, rentPerHour: 6 },
  { id: "slimeproof-cottage", name: "Slime-Proof Cottage", cost: 80, rentPerHour: 24 },
  { id: "haunted-manor", name: "Haunted Manor (Discount)", cost: 200, rentPerHour: 70 },
  { id: "dragon-penthouse", name: "Dragon's Penthouse", cost: 600, rentPerHour: 240 },
];
export const RENT_CAP_HOURS = 8;
export const FLIP_PROFIT = 0.05; // per Property Seller level

// ---- Slice 23 (rank bribery) ----
// Design doc 12.1: rank is status only, and "It can even be bribed". Smudge the night clerk takes coins to skip what is
// left of your current rank-up (quests, special quest and exam). The clerk, the price, the chance of getting caught and
// the two joke titles are Claude's DRAFT. The price doubles every rank. If you are caught you lose the coins and keep your rank.
export const BRIBE_CLERK = "Smudge, the night clerk";
export const bribeCost = (rankIndex: number) => 25 * 2 ** rankIndex; // F to E 25, ... SS to SSS 3200
export const BRIBE_CAUGHT_CHANCE = 0.25;
export const BRIBE_DISCOUNT = 0.2; // with Caught Red-Handed equipped
export const BOUGHT_TITLE_COINS = 1; // with Bought and Paid For equipped

// ---- Slice 24 (bosses and boss eggs) ----
// Samuel asked for bosses and boss eggs (his old pet design). One boss per field. The bosses, their names, looks and numbers
// are Claude's picks. A boss appears after BOSS_SUMMON_KILLS kills in one visit to a field. It stomps the ground every few
// seconds: jump to dodge. From the old design: beat a boss within 5 minutes of it appearing to get its egg (once per boss);
// the egg hatches after you carry it through the boss's own field for 10 minutes in total, if your Tamer mastery is level 2.
// The old boss pet stats (10% to 50% of the real boss) were for much bigger numbers, so a boss pet here starts at the boss's
// own bite and can grow to 5 times it, like any pet (DRAFT).
export type Boss = Species & { zone: number; look: string; egg: string };
export const BOSSES: Boss[] = [
  { id: "boss-coo", name: "King Coo", zone: 0, look: "slime", hpMult: 10, damage: 2, speedMult: 0.6, exp: 30, coins: 10, egg: "King Coo's Egg" },
  { id: "boss-gloom", name: "Mother Gloom", zone: 1, look: "cave-bat", hpMult: 10, damage: 3, speedMult: 0.8, exp: 40, coins: 12, egg: "Mother Gloom's Egg" },
  { id: "boss-monarch", name: "The Rotten Monarch", zone: 2, look: "apple", hpMult: 10, damage: 4, speedMult: 0.5, exp: 50, coins: 15, egg: "The Rotten Monarch's Seed" },
];
export const BOSS_SUMMON_KILLS = 10;
export const BOSS_STOMP_SECONDS = 4;
export const BOSS_STOMP_RANGE = 90;
export const BOSS_SCALE = 2;
export const BOSS_EGG_SECONDS = 5 * 60;
export const EGG_HATCH_SECONDS = 10 * 60;
export const EGG_TAMING_LEVEL = 2;
