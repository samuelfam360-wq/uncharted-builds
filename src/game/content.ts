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

export type Weapon = { id: string; name: string; damage: number; range: number; cooldown: number };

// Junk weapon pile. Real weapons come from the 10 masteries later.
export const JUNK_WEAPONS: Weapon[] = [
  { id: "junk1", name: "[PLACEHOLDER junk weapon 1]", damage: 2, range: 34, cooldown: 0.45 },
  { id: "junk2", name: "[PLACEHOLDER junk weapon 2]", damage: 3, range: 28, cooldown: 0.7 },
  { id: "junk3", name: "[PLACEHOLDER junk weapon 3]", damage: 1, range: 48, cooldown: 0.35 },
];

export const MASTER_REMARK = "[PLACEHOLDER] The Guild Master looks you over and says something about your future.";

export const TRIAL_QUEST = { title: "[PLACEHOLDER trial quest]", text: "[PLACEHOLDER] Defeat the placeholder monster in the field.", reward: { coins: 5, exp: 10 } };

export const MONSTER = { name: "[PLACEHOLDER monster]", hp: 6, damage: 1, speed: 40, exp: 4, coins: 1 };

export const BACKSTORY_CARDS = [
  { id: "b1", name: "[PLACEHOLDER backstory 1]", coins: 5 },
  { id: "b2", name: "[PLACEHOLDER backstory 2]", coins: 8 },
];
