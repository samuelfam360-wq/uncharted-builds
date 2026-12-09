// ALL TEXT AND NAMES IN THIS FILE ARE PLACEHOLDERS. Samuel picks the real ones.

export const PLACEHOLDER_NOTE = "Placeholder text: Samuel will replace this.";

export const FORM_QUESTION = {
  text: "[PLACEHOLDER form question] Why do you want to be an adventurer?",
  options: ["[PLACEHOLDER answer A]", "[PLACEHOLDER answer B]", "[PLACEHOLDER answer C]"],
};

export const APTITUDE_TEST = [
  { text: "[PLACEHOLDER test question 1]", options: ["[PLACEHOLDER A]", "[PLACEHOLDER B]"] },
  { text: "[PLACEHOLDER test question 2]", options: ["[PLACEHOLDER A]", "[PLACEHOLDER B]"] },
  { text: "[PLACEHOLDER test question 3]", options: ["[PLACEHOLDER A]", "[PLACEHOLDER B]"] },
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
export const BASIC_TITLES: Title[] = MASTERIES.map((m) => ({ id: `basic-${m.id}`, name: `[PLACEHOLDER basic title: ${m.name}]`, mastery: m.id }));

export type Weapon = { id: string; name: string; mastery: MasteryId; damage: number; range: number; cooldown: number };

// Junk weapon pile: one junk weapon per mastery, placeholder stats. All attack as a short line for now (ranged and magic come later).
export const JUNK_WEAPONS: Weapon[] = MASTERIES.map((m, i) => ({
  id: `junk-${m.id}`,
  name: `[PLACEHOLDER junk ${m.name}]`,
  mastery: m.id,
  damage: 1 + (i % 3),
  range: 30 + (i % 4) * 6,
  cooldown: 0.35 + (i % 3) * 0.15,
}));

export const MASTER_REMARK = "[PLACEHOLDER] The Guild Master looks you over and says something about your future.";

export const TRIAL_QUEST = { title: "[PLACEHOLDER trial quest]", text: "[PLACEHOLDER] Defeat the placeholder monster in the field.", reward: { coins: 5, exp: 10 } };

export const MONSTER = { name: "[PLACEHOLDER monster]", hp: 6, damage: 1, speed: 40, exp: 4, coins: 1 };

export const BACKSTORY_CARDS = [
  { id: "b1", name: "[PLACEHOLDER backstory 1]", coins: 5 },
  { id: "b2", name: "[PLACEHOLDER backstory 2]", coins: 8 },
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

export type Skill = { id: string; name: string; mastery: MasteryId };
export const SKILLS: Skill[] = MASTERIES.map((m) => ({ id: `skill-${m.id}`, name: `[PLACEHOLDER skill: ${m.name}]`, mastery: m.id }));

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
export const mergeTitleName = (m: { note: string }) => `[PLACEHOLDER merge title: ${m.note}]`;
