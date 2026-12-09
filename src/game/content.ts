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
