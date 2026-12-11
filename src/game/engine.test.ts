import { describe, expect, it } from "vitest";
import { unstickPlayer, spawnBoss, bribe, bribePrice, canBribe, workShift, profPay, profWait, rentDue, collectRent, buyProperty, sellProperty, combinedSkillName, setClock, seasonIdAt, applySeasonClaim, heartsOf, traitSlots, knownTraits, activeTraits, learnTrait, toggleTrait, canBreed, breedPets, petName, petMult, tryTame, setPetOut, activePet, petDamage, tameHint, spawnMonsters, availableRankQuests, activeRankQuest, skillPower, weaponDamage, loseLevelRoll, setRandom, rankQuestKills, enterField, leaveField, allyRankUp, canAllyRankUp, winChecks, canFreeMaster, freeMaster, addTip, mergePreview, canHire, guildProgress, healAtGuild, hireStaff, canEnterZone, cancelQuest, rankUp, rankUpReady, startQuest, travel, castSkill, combineSkills, doMerge, equipWeapon, equippedWeapons, mergeStatus, skillBar, slotsUnlocked, titleName, equipTitle, gainMastery, newMasteries } from "./engine";
import { migrate } from "./save";
import { JUNK_WEAPONS, MASTERY_TITLE_LEVEL, masteryXpNeeded, MASTERIES, SKILLS, ALLIES, MERGES, mergeTitleName, SEASONAL_TITLES } from "./content";
import { FTILE, GROUND_TOP, MH, PH } from "./field";
import { applyDeath, blocked, newState, nearbySpot, step, TILE } from "./engine";

describe("engine", () => {
  it("walls block movement", () => {
    const s = newState();
    expect(blocked(5, 5)).toBe(true);
    s.player.x = 1.5 * TILE; s.player.y = 1.5 * TILE;
    for (let i = 0; i < 100; i++) step(s, { dx: -1, dy: 0, attack: false }, 0.05);
    expect(s.player.x).toBeGreaterThan(TILE);
  });
  it("player can walk from hall to field through the door", () => {
    const s = newState();
    s.player.x = 5.5 * TILE; s.player.y = 7.5 * TILE;
    s.monsters = [];
    for (let i = 0; i < 300; i++) step(s, { dx: 1, dy: 0, attack: false }, 0.05);
    expect(s.mode).toBe("field"); // the east door leads to the side-scrolling field
    expect(s.monsters.length).toBeGreaterThan(0);
  });
  it("death takes 1 coin first", () => {
    const s = newState(); s.player.coins = 3; s.player.exp = 7;
    expect(applyDeath(s)).toBe("coin");
    expect(s.player.coins).toBe(2); expect(s.player.exp).toBe(7);
  });
  it("death takes 5 exp when no coins, never below 0", () => {
    const s = newState(); s.player.exp = 7;
    expect(applyDeath(s)).toBe("exp"); expect(s.player.exp).toBe(2);
    expect(applyDeath(s)).toBe("exp"); expect(s.player.exp).toBe(0);
    expect(applyDeath(s)).toBe("nothing");
  });
  it("killing the monster gives exp and coins and completes the quest", () => {
    const s = newState();
    s.weaponSlots[0] = "junk-sword"; s.flags.questTaken = true;
    s.player.x = 12 * TILE; s.player.y = 4.5 * TILE;
    s.monsters = [{ x: 12 * TILE + 20, y: 4.5 * TILE, hp: 1, hitCd: 5 }];
    s.player.facing = { x: 1, y: 0 };
    const ev = step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(ev.some((e) => e.type === "monster_killed")).toBe(true);
    expect(ev.some((e) => e.type === "quest_done")).toBe(true);
    expect(s.flags.questDone).toBe(true);
    expect(s.player.coins).toBeGreaterThan(0);
  });
  it("cannot attack without a weapon", () => {
    const s = newState();
    s.monsters = [{ x: s.player.x + 10, y: s.player.y, hp: 2, hitCd: 5 }];
    step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(s.monsters[0].hp).toBe(2);
  });
  it("monster hurts the player and a dead player respawns at start", () => {
    const s = newState(); s.player.hp = 1;
    s.monsters = [{ x: s.player.x + 5, y: s.player.y, hp: 6, hitCd: 0 }];
    const ev = step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    expect(ev.some((e) => e.type === "player_died")).toBe(true);
    expect(s.player.hp).toBe(s.player.maxHp);
    expect(s.monsters).toHaveLength(0); expect(s.mode).toBe("hall");
  });
  it("finds interaction spots", () => {
    const s = newState();
    s.player.x = 3.5 * TILE; s.player.y = 2.5 * TILE;
    expect(nearbySpot(s.player)).toBe("D");
  });

  it("hitting a monster grows that weapon's mastery", () => {
    const s = newState(); s.weaponSlots[0] = "junk-hammer";
    s.player.x = 12 * TILE; s.player.y = 4.5 * TILE; s.player.facing = { x: 1, y: 0 };
    s.monsters = [{ x: 12 * TILE + 15, y: 4.5 * TILE, hp: 99, hitCd: 99 }];
    step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(s.masteries.hammer.xp).toBe(1);
    expect(s.masteries.sword.xp).toBe(0);
  });
  it("mastery levels up and gives the basic title at level 10", () => {
    const s = newState(); const ev: ReturnType<typeof step> = [];
    for (let l = 1; l < MASTERY_TITLE_LEVEL; l++) gainMastery(s, "sword", masteryXpNeeded(l), ev);
    expect(s.masteries.sword.level).toBe(MASTERY_TITLE_LEVEL);
    expect(s.titles).toEqual(["basic-sword"]);
    expect(ev.filter((e) => e.type === "title_earned")).toHaveLength(1);
    expect(s.masteries.staff.level).toBe(1);
  });
  it("mastery stops at the cap", () => {
    const s = newState(); const ev: ReturnType<typeof step> = [];
    gainMastery(s, "gun", 1_000_000, ev);
    expect(s.masteries.gun.level).toBe(50);
  });
  it("equipping a title changes max HP and can be switched freely", () => {
    const s = newState(); s.titles = ["basic-sword"]; const before = s.player.maxHp;
    expect(equipTitle(s, "basic-sword")).toBe(true);
    expect(s.player.maxHp).toBe(before + 1);
    expect(equipTitle(s, null)).toBe(true);
    expect(s.player.maxHp).toBe(before);
    expect(equipTitle(s, "basic-dagger")).toBe(false);
  });
  it("old slice 1 saves load with the new fields", () => {
    const old = { ...newState(), version: 1 } as Record<string, unknown>;
    delete old.masteries; delete old.titles; delete old.equippedTitle; delete old.weaponSlots; delete old.skills; delete old.combined; delete old.skillCds;
    (old.flags as { weaponId: string }).weaponId = "junk-sword";
    const s = migrate(old);
    expect(s.version).toBe(2);
    expect(s.masteries).toEqual(newMasteries());
    expect(s.weaponSlots).toEqual(["junk-sword", null, null, null]);
  });

  it("slots unlock by character level and a weapon cannot sit in two slots", () => {
    const s = newState();
    expect(slotsUnlocked(1)).toBe(1); expect(slotsUnlocked(12)).toBe(2); expect(slotsUnlocked(36)).toBe(4);
    expect(equipWeapon(s, 1, "junk-sword")).toBe(false);
    s.player.level = 12;
    expect(equipWeapon(s, 0, "junk-sword")).toBe(true);
    expect(equipWeapon(s, 1, "junk-sword")).toBe(true);
    expect(s.weaponSlots.slice(0, 2)).toEqual([null, "junk-sword"]);
    expect(equipWeapon(s, 0, "nope")).toBe(false);
  });
  it("two equipped weapons both attack and both masteries grow", () => {
    const s = newState(); s.player.level = 12;
    equipWeapon(s, 0, "junk-sword"); equipWeapon(s, 1, "junk-hammer");
    s.player.x = 12 * TILE; s.player.y = 4.5 * TILE; s.player.facing = { x: 1, y: 0 };
    s.monsters = [{ x: 12 * TILE + 15, y: 4.5 * TILE, hp: 99, hitCd: 99 }];
    expect(equippedWeapons(s)).toHaveLength(2);
    step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(s.masteries.sword.xp).toBe(1); expect(s.masteries.hammer.xp).toBe(1);
  });
  it("mastery level 3 unlocks the mastery skill; skill appears on the bar only with that weapon equipped", () => {
    const s = newState(); const ev: ReturnType<typeof step> = [];
    gainMastery(s, "sword", 2 + 4, ev);
    expect(s.masteries.sword.level).toBe(3);
    expect(ev.some((e) => e.type === "skill_unlocked")).toBe(true);
    expect(skillBar(s)).toHaveLength(0);
    equipWeapon(s, 0, "junk-sword");
    expect(skillBar(s).map((x) => x.id)).toEqual(["skill-sword"]);
  });
  it("casting a skill hits monsters in range, has a cooldown and grows the skill", () => {
    const s = newState(); const ev: ReturnType<typeof step> = [];
    gainMastery(s, "sword", 6, ev); equipWeapon(s, 0, "junk-sword");
    s.monsters = [{ x: s.player.x + 20, y: s.player.y, hp: 50, hitCd: 99 }, { x: s.player.x + 500, y: s.player.y, hp: 50, hitCd: 99 }];
    const e1 = castSkill(s, 0);
    expect(e1[0]).toMatchObject({ type: "skill_used", hits: 1 });
    expect(s.monsters[0].hp).toBeLessThan(50); expect(s.monsters[1].hp).toBe(50);
    expect(castSkill(s, 0)).toHaveLength(0); // cooldown
    expect(s.skills["skill-sword"].xp).toBe(1);
    step(s, { dx: 0, dy: 0, attack: false }, 3.1);
    expect(castSkill(s, 0)).toHaveLength(1);
  });
  it("combining two skills makes a new skill and keeps the originals", () => {
    const s = newState(); const ev: ReturnType<typeof step> = [];
    gainMastery(s, "sword", 6, ev); gainMastery(s, "dagger", 6, ev);
    const c = combineSkills(s, "skill-sword", "skill-dagger");
    expect(c).not.toBeNull();
    expect(s.skills["skill-sword"]).toBeDefined(); expect(s.skills["skill-dagger"]).toBeDefined();
    expect(combineSkills(s, "skill-dagger", "skill-sword")).toBeNull(); // same pair
    expect(combineSkills(s, "skill-sword", "skill-staff")).toBeNull(); // staff skill not unlocked
    expect(skillBar(s).some((x) => x.id === c!.id)).toBe(true);
  });
  it("merge needs character level 30 and both masteries at 50", () => {
    const s = newState(); const ev: ReturnType<typeof step> = [];
    const m = { id: "sword-staff", a: "sword", b: "staff", note: "spellblade" } as const;
    expect(mergeStatus(s, m)).toBe("locked");
    s.masteries.sword.level = 50; s.masteries.staff.level = 50;
    expect(mergeStatus(s, m)).toBe("locked"); // char level 1
    s.player.level = 30;
    expect(mergeStatus(s, m)).toBe("ready");
    expect(doMerge(s, "sword-staff")).toHaveLength(1);
    expect(s.titles).toContain("merge-sword-staff");
    expect(mergeStatus(s, m)).toBe("done");
    expect(doMerge(s, "sword-staff")).toHaveLength(0);
    expect(s.masteries.sword.level).toBe(50); // originals kept
    expect(titleName("merge-sword-staff")).toContain("Spellblade");
    void ev;
  });
  it("a merge title gives a bigger placeholder bonus when equipped", () => {
    const s = newState(); s.titles = ["merge-sword-staff"]; const before = s.player.maxHp;
    equipTitle(s, "merge-sword-staff");
    expect(s.player.maxHp).toBe(before + 2);
  });
  it("old saves get the skills of masteries already at level 3 or more", () => {
    const old = { ...newState(), version: 2 } as Record<string, unknown>;
    delete old.skills; delete old.weaponSlots; delete old.combined;
    (old.masteries as Record<string, { level: number; xp: number }>).dagger = { level: 7, xp: 0 };
    const s = migrate(old);
    expect(Object.keys(s.skills)).toEqual(["skill-dagger"]);
  });

  it("rank quest counts kills and a rank-up needs quests, the special quest and the exam", () => {
    const s = newState();
    expect(rankUpReady(s)).toBe(false);
    expect(startQuest(s, "rank")).toBe(true);
    expect(startQuest(s, "special")).toBe(false); // one at a time
    s.weaponSlots[0] = "junk-sword";
    for (let n = 0; n < 6; n++) { // two rank quests of 3 kills
      if (!s.active) startQuest(s, "rank");
      s.player.x = 12 * TILE; s.player.y = 4.5 * TILE; s.player.facing = { x: 1, y: 0 };
      s.monsters = [{ x: 12 * TILE + 15, y: 4.5 * TILE, hp: 1, kind: "normal", hitCd: 99 }];
      step(s, { dx: 0, dy: 0, attack: true }, 0.4);
    }
    expect(s.rankProgress.quests).toBe(2);
    expect(rankUpReady(s)).toBe(false);
    s.rankProgress.special = true; expect(rankUpReady(s)).toBe(false);
    s.rankProgress.exam = true; expect(rankUpReady(s)).toBe(true);
    const ev = rankUp(s);
    expect(ev[0]).toMatchObject({ type: "rank_up", rank: "E" });
    expect(s.rank).toBe(1);
    expect(s.rankProgress).toEqual({ quests: 0, special: false, exam: false });
  });
  it("killing the special monster and the exam monster completes those tasks", () => {
    const s = newState(); s.weaponSlots[0] = "junk-sword";
    enterField(s);
    startQuest(s, "special");
    expect(s.monsters.some((m) => m.kind === "special")).toBe(true);
    s.player.x = 12 * TILE; s.player.y = GROUND_TOP - PH; s.player.facing = { x: 1, y: 0 };
    s.monsters = [{ x: 12 * TILE + 15, y: GROUND_TOP - MH, hp: 1, kind: "special", hitCd: 99 }];
    step(s, { dx: 0, dy: 0, attack: true }, 0.4);
    expect(s.rankProgress.special).toBe(true); expect(s.active).toBeNull();
    startQuest(s, "exam");
    expect(s.monsters.some((m) => m.kind === "exam")).toBe(true);
    s.monsters = [{ x: 12 * TILE + 15, y: GROUND_TOP - MH, hp: 1, kind: "exam", hitCd: 99 }];
    s.player.cds = [0, 0, 0, 0];
    step(s, { dx: 0, dy: 0, attack: true }, 0.4);
    expect(s.rankProgress.exam).toBe(true);
    expect(startQuest(s, "special")).toBe(false); // already done this rank
    cancelQuest(s);
  });
  it("reaching Rank A seals the master once", () => {
    const s = newState(); s.rank = 4; // B
    s.rankProgress = { quests: 99, special: true, exam: true };
    const ev = rankUp(s);
    expect(ev.map((e) => e.type)).toEqual(["rank_up", "guild_funds", "master_sealed"]);
    expect(s.sealed).toBe(true);
    s.rankProgress = { quests: 99, special: true, exam: true };
    expect(rankUp(s).map((e) => e.type)).toEqual(["rank_up", "guild_funds"]); // S: no second seal
  });
  it("cannot rank past SSS", () => {
    const s = newState(); s.rank = 8; s.rankProgress = { quests: 99, special: true, exam: true };
    expect(rankUpReady(s)).toBe(false);
    expect(startQuest(s, "rank")).toBe(false);
  });
  it("fields are gated by rank and travel picks the next field to enter", () => {
    const s = newState();
    expect(canEnterZone(s, 1)).toBe(false);
    expect(travel(s, 1)).toHaveLength(0);
    s.rank = 2; // D
    expect(canEnterZone(s, 1)).toBe(true); expect(canEnterZone(s, 2)).toBe(false);
    expect(travel(s, 1)[0]).toMatchObject({ type: "zone_changed", zone: 1 });
    expect(s.zone).toBe(1); expect(s.mode).toBe("hall");
    enterField(s);
    expect(s.monsters).toHaveLength(2); // zone 2 field has 2 monsters
    expect(travel(s, 0)).toHaveLength(0); // cannot pick a field from inside a field
  });
  it("death sends you back to the first zone", () => {
    const s = newState(); s.rank = 2; travel(s, 1); enterField(s); s.player.hp = 1;
    s.monsters = [{ x: s.player.x + 5, y: s.player.y, hp: 6, kind: "normal", hitCd: 0 }];
    step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    expect(s.zone).toBe(0); expect(s.mode).toBe("hall");
  });
  it("old saves get rank, zone and monster kinds", () => {
    const old = { ...newState(), version: 2 } as Record<string, unknown>;
    delete old.rank; delete old.zone; delete old.rankProgress; delete old.active; delete old.sealed;
    (old.monsters as { kind?: string }[]).forEach((m) => delete m.kind);
    const s = migrate(old);
    expect(s.rank).toBe(0); expect(s.zone).toBe(0); expect(s.sealed).toBe(false);
    expect(s.mode).toBe("hall"); expect(s.monsters).toHaveLength(0); // old top-down monsters are dropped
  });

  it("hiring opens only after the master is sealed and costs guild funds, not coins", () => {
    const s = newState(); s.guildFunds = 100; s.player.coins = 0;
    expect(canHire(s, "front-desk")).toBe(false);
    expect(hireStaff(s, "front-desk")).toHaveLength(0);
    s.sealed = true;
    expect(hireStaff(s, "front-desk")).toEqual([{ type: "staff_hired", id: "front-desk" }]);
    expect(s.guildFunds).toBe(95); expect(s.player.coins).toBe(0);
    expect(hireStaff(s, "front-desk")).toHaveLength(0); // not twice
    s.guildFunds = 0; expect(canHire(s, "healer")).toBe(false);
    expect(guildProgress(s)).toBeCloseTo(1 / 6);
  });
  it("the healer heals for free once hired", () => {
    const s = newState(); s.sealed = true; s.guildFunds = 100; s.player.hp = 1;
    expect(healAtGuild(s)).toBe(false);
    hireStaff(s, "healer");
    expect(healAtGuild(s)).toBe(true); expect(s.player.hp).toBe(s.player.maxHp);
  });
  it("the sealed door is only a spot after the seal, and hiring board is a spot", () => {
    const s = newState(); s.player.x = 5.5 * TILE; s.player.y = 2.5 * TILE;
    expect(nearbySpot(s.player, 0, false)).not.toBe("M");
    expect(nearbySpot(s.player, 0, true)).toBe("M");
    s.player.x = 5.5 * TILE; s.player.y = 11.5 * TILE;
    expect(nearbySpot(s.player, 0, false)).toBe("H");
  });
  it("old saves get an empty staff list", () => {
    const old = { ...newState(), version: 2 } as Record<string, unknown>; delete old.staff;
    expect(migrate(old).staff).toEqual([]);
  });

  it("tips only come after the seal, once each, when a task is taken", () => {
    const s = newState();
    expect(addTip(s, "rank")).toHaveLength(0);
    startQuest(s, "rank"); expect(s.tips).toEqual([]);
    cancelQuest(s);
    s.sealed = true;
    startQuest(s, "rank"); expect(s.tips).toEqual(["rank"]);
    cancelQuest(s); startQuest(s, "rank"); expect(s.tips).toEqual(["rank"]); // once
    cancelQuest(s); startQuest(s, "special"); expect(s.tips).toEqual(["rank", "special"]);
    expect(addTip(s, "nope")).toHaveLength(0);
  });
  it("the merge preview shows at most 2 examples per mastery", () => {
    expect(mergePreview("staff").examples).toHaveLength(2);
    expect(mergePreview("sword").examples).toHaveLength(2);
    expect(mergePreview("dagger").examples).toEqual([{ other: "staff", note: "silent witch / silent mage" }]);
    expect(mergePreview("gun").examples).toEqual([]);
  });
  it("old saves get an empty tip list", () => {
    const old = { ...newState(), version: 2 } as Record<string, unknown>; delete old.tips;
    expect(migrate(old).tips).toEqual([]);
  });

  it("finishing quests and ranking up adds guild funds, not coins", () => {
    const s = newState(); s.rankProgress = { quests: 2, special: true, exam: true };
    const before = s.player.coins;
    rankUp(s);
    expect(s.guildFunds).toBeGreaterThan(0); expect(s.player.coins).toBe(before);
  });
  it("old saves get guild funds and won defaults", () => {
    const old = JSON.parse(JSON.stringify(newState())); delete old.guildFunds; delete old.won;
    const m = migrate(old);
    expect(m.guildFunds).toBe(0); expect(m.won).toBe(false);
  });
  it("the master can be freed only when every requirement is met", () => {
    const s = newState(); s.sealed = true;
    expect(canFreeMaster(s)).toBe(false); expect(freeMaster(s)).toHaveLength(0);
    s.rank = 8; s.allies = [{ id: "ally-1", rank: 8 }, { id: "ally-2", rank: 8 }]; s.staff = ["front-desk", "quest-board-manager", "accountant", "healer", "cook", "pet-keeper"];
    s.titles.push("merge-sword-staff"); s.guildFunds = 120;
    expect(winChecks(s).every((c) => c.ok)).toBe(true);
    expect(freeMaster(s)).toEqual([{ type: "master_freed" }]);
    expect(s.won).toBe(true); expect(s.guildFunds).toBe(20);
    expect(freeMaster(s)).toHaveLength(0);
  });

  it("allies appear at Rank A when the master is sealed, and rank up with guild funds", () => {
    const s = newState(); s.rankProgress = { quests: 99, special: true, exam: true }; s.rank = 4;
    expect(s.allies).toHaveLength(0);
    rankUp(s);
    expect(s.sealed).toBe(true);
    expect(s.allies.map((a) => a.rank)).toEqual([5, 5]);
    s.guildFunds = 0; expect(canAllyRankUp(s, "ally-1")).toBe(false);
    s.guildFunds = 10;
    expect(allyRankUp(s, "ally-1")).toEqual([{ type: "ally_rank_up", id: "ally-1", rank: "S" }]);
    expect(s.guildFunds).toBe(0); expect(s.allies[0].rank).toBe(6); expect(s.allies[1].rank).toBe(5);
  });
  it("old sealed saves get allies; win needs both allies at SSS", () => {
    const old = JSON.parse(JSON.stringify(newState())); old.sealed = true; delete old.allies;
    const m = migrate(old);
    expect(m.allies.map((a) => a.rank)).toEqual([5, 5]);
    m.rank = 8; m.staff = ["front-desk", "quest-board-manager", "accountant", "healer", "cook", "pet-keeper"]; m.titles.push("merge-sword-staff"); m.guildFunds = 200;
    expect(canFreeMaster(m)).toBe(false);
    m.allies.forEach((a) => (a.rank = 8));
    expect(canFreeMaster(m)).toBe(true);
  });

  it("field: gravity lands the player on the ground and jumping reaches a platform two tiles up", () => {
    const s = newState(); s.weaponSlots[0] = "junk-sword";
    enterField(s); s.monsters = [];
    s.player.x = 8.5 * FTILE; s.player.y = 5 * FTILE; s.player.vy = 0; s.player.onGround = false;
    for (let i = 0; i < 60; i++) step(s, { dx: 0, dy: 0, attack: false }, 1 / 30);
    expect(s.player.y + PH).toBeCloseTo(11 * FTILE, 0); expect(s.player.onGround).toBe(true);
    s.player.x = 3.5 * FTILE; s.player.y = GROUND_TOP - PH; s.player.onGround = true;
    for (let i = 0; i < 40; i++) step(s, { dx: 0, dy: 0, attack: false, jump: i === 0 }, 1 / 30);
    expect(s.player.y + PH).toBeCloseTo(GROUND_TOP, 0);
    s.player.x = 8.5 * FTILE; s.player.y = GROUND_TOP - PH; s.player.onGround = true;
    for (let i = 0; i < 60; i++) step(s, { dx: 0, dy: 0, attack: false, jump: i === 0 }, 1 / 30);
    expect(s.player.y + PH).toBeCloseTo(11 * FTILE, 0);
  });
  it("field: a platform 4 tiles up is too high for one jump", () => {
    const s = newState(); enterField(s); s.monsters = [];
    s.player.x = 17 * FTILE; s.player.y = GROUND_TOP - PH; s.player.onGround = true;
    for (let i = 0; i < 60; i++) step(s, { dx: 0, dy: 0, attack: false, jump: i === 0 }, 1 / 30);
    expect(s.player.y + PH).toBeCloseTo(GROUND_TOP, 0);
  });
  it("field: attacks only hit monsters in front, and there is no double jump", () => {
    const s = newState(); s.weaponSlots[0] = "junk-sword"; enterField(s);
    const y = GROUND_TOP - MH;
    s.player.x = 20 * FTILE; s.player.y = GROUND_TOP - PH; s.player.onGround = true; s.player.facing = { x: 1, y: 0 };
    s.monsters = [{ x: s.player.x + 25, y, hp: 50, kind: "normal", hitCd: 99, dir: 1 }, { x: s.player.x - 25, y, hp: 50, kind: "normal", hitCd: 99, dir: 1 }];
    step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(s.monsters[0].hp).toBeLessThan(50); expect(s.monsters[1].hp).toBe(50);
    s.player.onGround = false; s.player.vy = 0;
    const y0 = s.player.y; step(s, { dx: 0, dy: 0, attack: false, jump: true }, 0.016);
    expect(s.player.y).toBeGreaterThanOrEqual(y0 - 0.01);
  });
  it("field: monsters stay on their platform", () => {
    const s = newState(); enterField(s);
    s.player.x = 35 * FTILE;
    s.monsters = [{ x: 24.5 * FTILE, y: 11 * FTILE - MH, hp: 6, kind: "normal", hitCd: 0, dir: 1 }];
    for (let i = 0; i < 600; i++) { step(s, { dx: 0, dy: 0, attack: false }, 1 / 30); s.player.invuln = 1; }
    const m = s.monsters[0];
    expect(m.y).toBe(11 * FTILE - MH);
    expect(m.x).toBeGreaterThan(23 * FTILE); expect(m.x).toBeLessThan(31.5 * FTILE);
  });
  it("field: walking off the left edge returns to the hall; field saves load as field saves", () => {
    const s = newState(); enterField(s);
    s.player.x = 12; s.monsters = [];
    for (let i = 0; i < 30; i++) step(s, { dx: -1, dy: 0, attack: false }, 1 / 30);
    expect(s.mode).toBe("hall"); expect(s.monsters).toHaveLength(0);
    const f = newState(); enterField(f);
    const m = migrate(JSON.parse(JSON.stringify(f)));
    expect(m.mode).toBe("field"); expect(m.monsters.length).toBeGreaterThan(0);
    leaveField(f); expect(f.mode).toBe("hall");
  });

  it("staff effects: front desk, board manager, accountant, cook and pet keeper (draft)", () => {
    const s = newState(); s.sealed = true; s.guildFunds = 1000;
    expect(rankQuestKills(s)).toBe(3);
    hireStaff(s, "front-desk");
    expect(rankQuestKills(s)).toBe(2);
    hireStaff(s, "quest-board-manager"); hireStaff(s, "accountant");
    const hp = s.player.maxHp;
    hireStaff(s, "cook");
    expect(s.player.maxHp).toBe(hp + 2);
    hireStaff(s, "pet-keeper");
    s.weaponSlots[0] = "junk-sword";
    startQuest(s, "rank");
    const funds = s.guildFunds, coins = s.player.coins;
    s.player.x = 12 * TILE; s.player.y = 4.5 * TILE; s.player.facing = { x: 1, y: 0 };
    let got = 0;
    for (let i = 0; i < 2; i++) {
      s.monsters = [{ x: 12 * TILE + 15, y: 4.5 * TILE, hp: 1, hitCd: 9 }];
      s.player.cds = [0, 0, 0, 0];
      for (const e of step(s, { dx: 0, dy: 0, attack: true }, 0.016)) if (e.type === "monster_killed") got += e.coins;
    }
    expect(got).toBe(4); // 1 coin per defeat + 1 from the guild cat
    expect(s.rankProgress.quests).toBe(1); // done after 2 defeats
    expect(s.guildFunds - funds).toBe(8); // 5 funds, +50% rounded up
    expect(s.player.coins - coins).toBe(4 + 3); // defeats plus the board manager's 3 coins
  });

  it("dying can cost a level (draft chance), never below level 1", () => {
    const s = newState(); s.player.level = 5; s.player.maxHp = 14; s.player.exp = 49;
    setRandom(() => 0.99);
    expect(loseLevelRoll(s)).toBe(false); expect(s.player.level).toBe(5);
    setRandom(() => 0);
    expect(loseLevelRoll(s)).toBe(true);
    expect(s.player.level).toBe(4); expect(s.player.maxHp).toBe(13); expect(s.player.exp).toBe(39);
    s.player.level = 1;
    expect(loseLevelRoll(s)).toBe(false);
    s.player.level = 3; s.player.hp = 1;
    s.monsters = [{ x: s.player.x + 5, y: s.player.y, hp: 6, hitCd: 0 }];
    const ev = step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    expect(ev.find((e) => e.type === "player_died")).toMatchObject({ levelLost: true });
    expect(s.player.level).toBe(2);
    setRandom(Math.random);
  });

  it("hidden titles: Slime Mercy after 20 slime defeats, Last Breath at 1 HP, Junk Connoisseur with all 10 junk weapons", () => {
    const s = newState(); s.player.coins = 99; setRandom(() => 0.99);
    for (let i = 0; i < 20; i++) {
      s.player.hp = 1; s.player.invuln = 0;
      s.monsters = [{ x: s.player.x + 5, y: s.player.y, hp: 6, hitCd: 0 }];
      step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    }
    expect(s.stats.slimeDeaths).toBe(20);
    expect(s.titles).toContain("hidden-slime-mercy");
    expect(titleName("hidden-slime-mercy")).toBe("Slime Mercy");
    // Last Breath: a defeat while at 1 HP
    s.weaponSlots[0] = "junk-sword"; s.player.hp = 1;
    s.player.x = 12 * TILE; s.player.y = 4.5 * TILE; s.player.facing = { x: 1, y: 0 };
    s.monsters = [{ x: 12 * TILE + 15, y: 4.5 * TILE, hp: 1, hitCd: 9 }];
    step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(s.titles).toContain("hidden-last-breath");
    equipTitle(s, "hidden-last-breath"); s.player.hp = 1;
    expect(weaponDamage(s, JUNK_WEAPONS[0])).toBe(JUNK_WEAPONS[0].damage + 2);
    // Junk Connoisseur
    s.stats.weaponsUsed = JUNK_WEAPONS.slice(1).map((w) => w.id);
    s.player.cds = [0, 0, 0, 0]; s.player.hp = 5;
    s.monsters = [{ x: 12 * TILE + 15, y: 4.5 * TILE, hp: 9, hitCd: 9 }];
    step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(s.titles).toContain("hidden-junk-connoisseur");
    setRandom(Math.random);
  });
  it("Slime Mercy makes some slime hits miss while equipped; old saves get stats", () => {
    const s = newState(); s.titles.push("hidden-slime-mercy"); equipTitle(s, "hidden-slime-mercy");
    setRandom(() => 0.1);
    const hp = s.player.hp;
    s.monsters = [{ x: s.player.x + 5, y: s.player.y, hp: 6, hitCd: 0 }];
    step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    expect(s.player.hp).toBe(hp);
    setRandom(Math.random);
    const raw = JSON.parse(JSON.stringify(newState())) as Record<string, unknown>;
    delete raw.stats;
    expect(migrate(raw).stats.slimeDeaths).toBe(0);
  });

  it("slice 14: draft monsters live in the deeper zones and pay their own rewards", () => {
    expect(spawnMonsters(0).map((m) => m.species)).toEqual(["slime"]);
    expect(spawnMonsters(1).map((m) => m.species)).toEqual(["cave-bat", "mushroom"]);
    expect(spawnMonsters(2).map((m) => m.species)).toEqual(["apple", "mushroom", "cave-bat"]);
    const s = newState(); s.weaponSlots[0] = "junk-sword";
    s.player.x = 12 * TILE; s.player.y = 4.5 * TILE; s.player.facing = { x: 1, y: 0 };
    s.monsters = [{ x: 12 * TILE + 15, y: 4.5 * TILE, hp: 1, hitCd: 9, species: "apple" }];
    const ev = step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    const k = ev.find((e) => e.type === "monster_killed");
    expect(k).toMatchObject({ name: "Rotcore Knight", exp: 8, coins: 2 });
  });

  it("slice 14: draft rank quests open with zones and only count their own monster", () => {
    const s = newState();
    expect(availableRankQuests(s).map((q) => q.id)).toEqual(["pest-control"]);
    expect(startQuest(s, "rank", "bat-problem")).toBe(false); // cave not open at Rank F
    s.rank = 2; // D opens the Damp Cave
    expect(availableRankQuests(s).map((q) => q.id)).toEqual(["pest-control", "bat-problem", "mushroom-harvest"]);
    expect(startQuest(s, "rank", "mushroom-harvest")).toBe(true);
    expect(activeRankQuest(s).title).toBe("Grudge Match");
    expect(rankQuestKills(s)).toBe(2);
    s.weaponSlots[0] = "junk-sword";
    s.player.x = 12 * TILE; s.player.y = 4.5 * TILE; s.player.facing = { x: 1, y: 0 };
    const kill = (species: string) => {
      s.monsters = [{ x: 12 * TILE + 15, y: 4.5 * TILE, hp: 1, hitCd: 9, species }];
      s.player.cds = [0, 0, 0, 0];
      step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    };
    kill("cave-bat");
    expect(s.active).toMatchObject({ kills: 0 }); // a bat is not a mushroom
    kill("mushroom"); kill("mushroom");
    expect(s.active).toBe(null);
    expect(s.rankProgress.quests).toBe(1);
    // old saves with a plain rank quest still read as Pest Control
    const old = newState(); startQuest(old, "rank");
    expect(old.active).toEqual({ type: "rank", kills: 0 });
    expect(activeRankQuest(migrate(JSON.parse(JSON.stringify(old)))).id).toBe("pest-control");
  });

  it("slice 14: a second, stronger skill unlocks per mastery (draft level 15)", () => {
    const s = newState(); s.weaponSlots[0] = "junk-sword";
    let xp = 0;
    for (let l = 1; l < 15; l++) xp += masteryXpNeeded(l);
    const ev: Parameters<typeof gainMastery>[3] = [];
    gainMastery(s, "sword", xp, ev);
    expect(ev.filter((e) => e.type === "skill_unlocked").map((e) => (e as { id: string }).id)).toEqual(["skill-sword", "skill2-sword"]);
    expect(skillBar(s).map((k) => k.id)).toEqual(["skill-sword", "skill2-sword"]);
    expect(skillPower(s, "skill2-sword")!.damage).toBeGreaterThan(skillPower(s, "skill-sword")!.damage);
    const raw = JSON.parse(JSON.stringify(newState()));
    raw.masteries.staff.level = 20;
    expect(Object.keys(migrate(raw).skills).sort()).toEqual(["skill-staff", "skill2-staff"]);
  });

  it("slice 15: arrow, gun and staff fire shots that fly; the staff bolt pierces (draft)", () => {
    const fire = (weapon: string, hp: number) => {
      const s = newState(); s.weaponSlots[0] = weapon;
      s.player.x = 4 * TILE; s.player.y = 4.5 * TILE; s.player.facing = { x: 1, y: 0 };
      s.monsters = [
        { x: 4 * TILE + 70, y: 4.5 * TILE, hp, hitCd: 9 },
        { x: 4 * TILE + 100, y: 4.5 * TILE, hp, hitCd: 9 },
      ];
      step(s, { dx: 0, dy: 0, attack: true }, 0.016);
      expect(s.monsters.every((m) => m.hp === hp)).toBe(true); // nothing hit yet, the shot is in the air
      expect(s.shots).toHaveLength(1);
      for (let i = 0; i < 60; i++) step(s, { dx: 0, dy: 0, attack: false }, 0.016);
      expect(s.shots).toHaveLength(0);
      return s.monsters.map((m) => m.hp);
    };
    expect(fire("junk-arrow", 50)[1]).toBe(50); // an arrow stops at the first monster
    expect(fire("junk-arrow", 50)[0]).toBeLessThan(50);
    expect(fire("junk-staff", 50).every((h) => h < 50)).toBe(true); // a magic bolt passes through both
    const sword = newState(); sword.weaponSlots[0] = "junk-sword";
    step(sword, { dx: 0, dy: 0, attack: true }, 0.016);
    expect(sword.shots).toHaveLength(0); // melee weapons still swing
    expect(migrate(JSON.parse(JSON.stringify(sword))).shots).toEqual([]);
  });

  it("slice 15: shots work in the side-scrolling field too", () => {
    const s = newState(); s.weaponSlots[0] = "junk-gun";
    enterField(s);
    const p = s.player;
    s.monsters = [{ x: p.x + 120, y: p.y, hp: 50, hitCd: 9, kind: "normal", species: "slime" }];
    step(s, { dx: 0, dy: 0, attack: true }, 0.016);
    for (let i = 0; i < 40; i++) step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    expect(s.monsters[0].hp).toBeLessThan(50);
  });
  it("slice 18: tame a weak monster with a Tamer weapon (old design: below 30% HP, hidden trick)", () => {
    const s = newState(); s.weaponSlots[0] = "junk-tamer";
    enterField(s);
    const p = s.player;
    const mon = (species: string, hp: number) => ({ x: p.x + 20, y: p.y, hp, maxHp: 10, hitCd: 9, kind: "normal" as const, species });
    // no Tamer weapon
    const noWeapon = newState(); enterField(noWeapon); noWeapon.monsters = [mon("slime", 1)];
    expect(tryTame(noWeapon)[0]).toMatchObject({ type: "tame_failed" });
    // too strong
    s.monsters = [mon("slime", 5)];
    expect(tryTame(s)[0]).toMatchObject({ type: "tame_failed" });
    // slime trick: only hit it with a Tamer weapon
    s.monsters = [{ ...mon("slime", 2), nonTamerHit: true }];
    expect(tryTame(s)[0]).toMatchObject({ type: "tame_failed" });
    expect(tameHint(s, "slime")).toBe("???");
    s.monsters = [mon("slime", 2)];
    const coins = p.coins;
    const ev = tryTame(s);
    expect(ev[0]).toMatchObject({ type: "pet_tamed" });
    expect(ev.some((e) => e.type === "monster_killed")).toBe(true); // counts as a kill
    expect(p.coins).toBeGreaterThan(coins);
    expect(s.monsters).toHaveLength(0);
    expect(s.pets).toHaveLength(1);
    expect(activePet(s)?.species).toBe("slime"); // first pet comes out
    expect(tameHint(s, "slime")).not.toBe("???");
    // mushroom trick: it has to hit you twice first
    s.monsters = [mon("mushroom", 2)];
    expect(tryTame(s)[0]).toMatchObject({ type: "tame_failed" });
    s.monsters[0].hitsOnPlayer = 2;
    expect(tryTame(s)[0]).toMatchObject({ type: "pet_tamed" });
    expect(s.pets.filter((x) => x.active)).toHaveLength(1); // still one pet out
    // no taming in the guild hall
    leaveField(s);
    expect(tryTame(s)[0]).toMatchObject({ type: "tame_failed" });
  });

  it("slice 18: the pet out bites monsters, levels up and earns pet points; saves keep pets", () => {
    const s = newState();
    s.pets = [{ id: "a", species: "mushroom", level: 1, exp: 0, petPoints: 0, kills: 0, active: false }, { id: "b", species: "slime", level: 1, exp: 0, petPoints: 0, kills: 0, active: false }];
    expect(setPetOut(s, "a")).toBe(true);
    expect(setPetOut(s, "b")).toBe(true);
    expect(s.pets.map((x) => x.active)).toEqual([false, true]);
    setPetOut(s, "a");
    enterField(s);
    const p = s.player;
    s.monsters = [{ x: p.x + 30, y: p.y, hp: 2, maxHp: 2, hitCd: 9, kind: "normal", species: "slime" }];
    for (let i = 0; i < 5 && s.monsters.length; i++) step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    expect(s.monsters).toHaveLength(0); // the mushroom bit it (2 damage)
    const pet = activePet(s)!;
    expect(pet.kills).toBe(1);
    expect(pet.petPoints).toBe(1);
    expect(pet.exp).toBeGreaterThan(0);
    pet.exp = 0; pet.level = 99;
    s.monsters = [{ x: p.x + 30, y: p.y, hp: 1, maxHp: 1, hitCd: 9, kind: "normal", species: "slime" }];
    pet.exp = 10 * 99 - 1;
    s.petCd = 0;
    for (let i = 0; i < 5 && s.monsters.length; i++) step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    expect(pet.level).toBe(100);
    expect(petDamage(pet)).toBeLessThanOrEqual(2 * 5 * petMult(pet).damage); // capped at 5x the species, then traits and hearts
    const back = migrate(JSON.parse(JSON.stringify(s)));
    expect(back.pets).toHaveLength(2);
    expect(back.petPos).toBeUndefined();
    const old = JSON.parse(JSON.stringify(newState())); delete old.pets; delete old.tamed;
    expect(migrate(old).pets).toEqual([]);
  });
  it("slice 19: bond hearts, traits and breeding follow the old design", () => {
    const s = newState();
    const pet = (id: string, species: string, level = 1) => ({ id, species, level, exp: 0, petPoints: 0, kills: 0, active: false });
    s.pets = [pet("a", "slime", 50), pet("b", "mushroom", 50), pet("c", "cave-bat")];
    const a = s.pets[0];
    // bond: +1 per kill while out, hearts at 30 and up, +2% per heart
    setPetOut(s, "a"); enterField(s);
    const dmg0 = petDamage(a);
    a.bond = 29;
    s.monsters = [{ x: s.player.x + 30, y: s.player.y, hp: 0.5, maxHp: 1, hitCd: 9, kind: "normal", species: "slime" }];
    const ev = step(s, { dx: 0, dy: 0, attack: false }, 0.016);
    expect(ev.some((e) => e.type === "pet_heart")).toBe(true);
    expect(heartsOf(a)).toBe(1);
    expect(petMult(a).damage).toBeCloseTo(1.02 + 0.05); // one heart plus the slime's own trait
    expect(petDamage(a)).toBeGreaterThanOrEqual(dmg0);
    // time out with you: 1 bond per 5 minutes
    const before = a.bond!;
    for (let i = 0; i < 301; i++) step(s, { dx: 0, dy: 0, attack: false }, 1);
    expect(a.bond).toBeGreaterThan(before);
    // traits: species own trait is on; learning costs 50 pet points; 1 slot until 3 hearts
    expect(activeTraits(a)).toEqual(["pack-snack"]);
    expect(learnTrait(s, "a", "sharp-teeth")).toMatch(/50/);
    a.petPoints = 60;
    expect(learnTrait(s, "a", "sharp-teeth")).toBe(null);
    expect(a.petPoints).toBe(10);
    expect(toggleTrait(s, "a", "sharp-teeth")).toMatch(/1 trait slot/);
    a.bond = 250;
    expect(traitSlots(a)).toBe(2);
    expect(toggleTrait(s, "a", "sharp-teeth")).toBe(null);
    expect(activeTraits(a)).toEqual(["pack-snack", "sharp-teeth"]);
    // breeding: both level 50 and Tamer mastery 2
    expect(canBreed(s, "a", "c")).toMatch(/level 50/);
    expect(canBreed(s, "a", "b")).toMatch(/mastery/);
    s.masteries.tamer.level = 2;
    expect(canBreed(s, "a", "b")).toBe(null);
    const out = breedPets(s, "a", "b");
    expect(out[0]).toMatchObject({ type: "pet_bred" });
    expect(s.pets).toHaveLength(4); // the parents stay
    const baby = s.pets[3];
    expect(baby.species).toBe("mushroom+slime");
    expect(petName(baby)).toBe("Grudgeshroom × Pigeon Slime".replace("Pigeon Slime", petName({ species: "slime" })));
    expect(baby.level).toBe(1);
    expect(knownTraits(baby).sort()).toEqual(["pack-snack", "sharp-teeth"]);
    expect(baby.cap).toBe(10); // the higher parent's cap (mushroom 2 x 5)
    expect(migrate(JSON.parse(JSON.stringify(s))).pets[3].parents).toEqual(["slime", "mushroom"]);
  });
  it("slice 20: seasonal titles are earned offline, claimed online, and a new season starts fresh", () => {
    expect(seasonIdAt(Date.UTC(2026, 11, 11))).toBe("2026-S4");
    expect(seasonIdAt(Date.UTC(2027, 0, 1))).toBe("2027-S1");
    expect(seasonIdAt(Date.UTC(2027, 3, 1))).toBe("2027-S2");
    setClock(() => Date.UTC(2026, 11, 11));
    const s = newState();
    expect(s.season.id).toBe("2026-S4");
    enterField(s);
    const kill = () => { s.monsters = [{ x: s.player.x + 400, y: s.player.y, hp: 0, maxHp: 1, hitCd: 9, kind: "normal", species: "slime" }]; return step(s, { dx: 0, dy: 0, attack: false }, 0.016); };
    for (let i = 0; i < 99; i++) kill();
    expect(s.season.earned).toEqual([]);
    expect(kill().some((e) => e.type === "seasonal_earned")).toBe(true);
    expect(s.season.earned).toEqual(["season-slayer"]);
    kill();
    expect(s.season.earned).toEqual(["season-slayer"]); // earned once
    // the server says it is full: the player is told, and it is no longer waiting
    const full = JSON.parse(JSON.stringify(s));
    expect(applySeasonClaim(full, "season-slayer", "full", 0)).toMatch(/fully claimed/);
    expect(full.season.earned).toEqual([]);
    // claimed: it becomes a title for this season
    expect(applySeasonClaim(s, "season-slayer", "claimed", 999)).toMatch(/999 chances left/);
    expect(s.titles).toContain("season-slayer@2026-S4");
    expect(titleName("season-slayer@2026-S4")).toBe("Season Reaper (2026 season 4)");
    kill();
    expect(s.season.earned).toEqual([]); // already claimed this season
    // a save carried into the next season starts its counters again; unclaimed titles from last season are gone
    s.season.earned = ["season-tamer"];
    setClock(() => Date.UTC(2027, 0, 2));
    const next = migrate(JSON.parse(JSON.stringify(s)));
    expect(next.season).toEqual({ id: "2027-S1", kills: 0, tames: 0, quests: 0, earned: [] });
    expect(next.titles).toContain("season-slayer@2026-S4"); // claimed titles stay
    const old = JSON.parse(JSON.stringify(newState())); delete old.season;
    expect(migrate(old).season.id).toBe("2027-S1");
    setClock(Date.now);
  });
});

describe("slice 21: names and full skill lists", () => {
  it("every mastery has 4 skills with unique names and growing power", () => {
    for (const m of MASTERIES) {
      const list = SKILLS.filter((k) => k.mastery === m.id);
      expect(list.map((k) => k.tier)).toEqual([1, 2, 3, 4]);
      expect(list.map((k) => k.unlockAt)).toEqual([3, 15, 30, 45]);
    }
    expect(new Set(SKILLS.map((k) => k.name)).size).toBe(SKILLS.length);
    expect(SKILLS.find((k) => k.id === "skill-sword")!.name).toBe("Rising Slash");
    const s = newState(); const ev: ReturnType<typeof step> = [];
    equipWeapon(s, 0, "junk-sword");
    for (let l = 1; l < 45; l++) gainMastery(s, "sword", masteryXpNeeded(l), ev);
    expect(ev.filter((e) => e.type === "skill_unlocked").map((e) => (e as { id: string }).id)).toEqual(["skill-sword", "skill2-sword", "skill3-sword", "skill4-sword"]);
    const dmg = ["skill-sword", "skill2-sword", "skill3-sword", "skill4-sword"].map((id) => skillPower(s, id)!.damage);
    expect(dmg[3]).toBeGreaterThan(dmg[2]); expect(dmg[2]).toBeGreaterThan(dmg[1]);
  });
  it("combined skills get a mixed name, and old placeholder names are fixed on load", () => {
    expect(combinedSkillName(["skill-sword", "skill-staff"])).toBe("Rising Flick");
    const s = newState(); const ev: ReturnType<typeof step> = [];
    gainMastery(s, "sword", 6, ev); gainMastery(s, "staff", 6, ev);
    const c = combineSkills(s, "skill-sword", "skill-staff")!;
    expect(c.name).not.toContain("PLACEHOLDER");
    c.name = "[PLACEHOLDER combined skill: x + y]";
    expect(migrate(JSON.parse(JSON.stringify(s))).combined[0].name).toBe(combinedSkillName(c.parts));
    // a save whose mastery is already past 30 gets the new third skill
    const old = JSON.parse(JSON.stringify(newState())); old.masteries.hammer.level = 31;
    expect(migrate(old).skills["skill3-hammer"]).toBeDefined();
  });
  it("allies, merges and seasonal titles use the new names", () => {
    expect(ALLIES.map((a) => a.name)).toEqual(["Dax Ironvow", "Sable Nightwhistle"]);
    expect(mergeTitleName(MERGES.find((m) => m.id === "holy-strength")!)).toBe("Divine Brawler");
    expect(MERGES.find((m) => m.id === "sword-staff")!.note).toBe("spellblade"); // Samuel's description is kept
    expect(SEASONAL_TITLES.map((t) => t.id)).toEqual(["season-slayer", "season-tamer", "season-climber"]);
  });
});

describe("slice 22: professions", () => {
  it("a shift pays coins, rests in real time and levels the job", () => {
    let now = 1_000_000; setClock(() => now);
    const s = newState(); s.player.coins = 0;
    const ev = workShift(s, "blacksmith");
    expect(ev[0]).toMatchObject({ type: "prof_work", coins: 6 });
    expect(s.player.coins).toBe(6);
    expect(workShift(s, "blacksmith")).toHaveLength(0); // resting
    expect(profWait(s, "blacksmith")).toBe(60);
    now += 60_000;
    for (let i = 0; i < 3; i++) { workShift(s, "blacksmith"); now += 60_000; }
    expect(s.professions.blacksmith.level).toBe(2);
    expect(profPay(s, "blacksmith")).toBe(7);
    setClock(Date.now);
  });
  it("merchant haggling can double or halve, and the cook heals", () => {
    let now = 5_000_000; setClock(() => now);
    const s = newState();
    setRandom(() => 0.1); expect(workShift(s, "merchant")[0]).toMatchObject({ coins: 8 });
    now += 30_000; setRandom(() => 0.3); expect(workShift(s, "merchant")[0]).toMatchObject({ coins: 2 });
    now += 30_000; setRandom(() => 0.9); expect(workShift(s, "merchant")[0]).toMatchObject({ coins: 4 });
    s.player.hp = 2; workShift(s, "cook"); expect(s.player.hp).toBe(5);
    setRandom(Math.random); setClock(Date.now);
  });
  it("homes pay rent up to a cap and can be flipped for a profit", () => {
    let now = 9_000_000; setClock(() => now);
    const s = newState(); s.player.coins = 30;
    expect(buyProperty(s, "slimeproof-cottage")).toHaveLength(0); // too poor
    expect(buyProperty(s, "leaky-shack")[0]).toMatchObject({ type: "property_bought" });
    expect(s.player.coins).toBe(5);
    expect(buyProperty(s, "leaky-shack")).toHaveLength(0); // own it already
    now += 2 * 3_600_000;
    expect(rentDue(s)).toBeGreaterThanOrEqual(12);
    const before = s.player.coins; collectRent(s);
    expect(s.player.coins - before).toBeGreaterThanOrEqual(12);
    expect(rentDue(s)).toBe(0);
    now += 48 * 3_600_000; // capped at 8 hours
    expect(rentDue(s)).toBeLessThanOrEqual(Math.ceil(8 * 6 * 1.15 ** 2));
    const sold = sellProperty(s, "leaky-shack")[0] as { coins: number };
    expect(sold.coins).toBeGreaterThan(25);
    expect(s.properties["leaky-shack"]).toBeUndefined();
    const loaded = migrate(JSON.parse(JSON.stringify({ ...newState(), professions: undefined, properties: undefined })));
    expect(loaded.professions.cook.level).toBe(1); expect(loaded.properties).toEqual({});
    setClock(Date.now);
  });
});

describe("slice 23: rank bribery", () => {
  it("a bribe skips the rest of the rank-up, or gets you caught", () => {
    const s = newState(); s.player.coins = 100;
    setRandom(() => 0.1); // caught
    const caught = bribe(s);
    expect(caught[0]).toMatchObject({ type: "bribe_caught", coins: 25 });
    expect(s.rank).toBe(0); expect(s.player.coins).toBe(75);
    expect(s.titles).toContain("hidden-caught-red-handed");
    equipTitle(s, "hidden-caught-red-handed");
    expect(bribePrice(s)).toBe(20);
    setRandom(() => 0.9); // not caught
    const ok = bribe(s);
    expect(ok.some((e) => e.type === "rank_up")).toBe(true);
    expect(s.rank).toBe(1); expect(s.player.coins).toBe(55);
    expect(s.titles).toContain("hidden-bought-and-paid-for");
    expect(bribePrice(s)).toBe(40); // price doubles each rank (with the 20% discount)
    s.player.coins = 10; expect(canBribe(s)).toBe(false);
    setRandom(Math.random);
  });
  it("Bought and Paid For adds a coin to every job shift", () => {
    let now = 1; setClock(() => now);
    const s = newState(); s.titles.push("hidden-bought-and-paid-for"); equipTitle(s, "hidden-bought-and-paid-for");
    expect(workShift(s, "blacksmith")[0]).toMatchObject({ coins: 7 });
    now += 1; setClock(Date.now);
  });
});

describe("slice 24: bosses and boss eggs", () => {
  const fieldWith = () => {
    const s = newState(); enterField(s); s.player.y = GROUND_TOP - PH; s.player.onGround = true;
    s.monsters = []; return s;
  };
  it("a boss appears after 10 kills in a visit and stomps players on the ground", () => {
    const s = fieldWith();
    const ev: ReturnType<typeof step> = [];
    for (let i = 0; i < 10; i++) { s.monsters = [{ x: 400, y: GROUND_TOP - MH, hp: 0, maxHp: 6, kind: "normal", hitCd: 0, species: "slime" }]; ev.push(...step(s, { dx: 0, dy: 0, attack: false }, 0.01)); }
    expect(ev.some((e) => e.type === "boss_appeared")).toBe(true);
    const boss = s.monsters.find((m) => m.kind === "boss")!;
    expect(boss.species).toBe("boss-coo"); expect(boss.maxHp).toBe(60);
    boss.x = s.player.x + 40; boss.atkCd = 0.005; s.player.invuln = 0; s.player.hp = 10;
    const ev2 = step(s, { dx: 0, dy: 0, attack: false }, 0.01);
    expect(ev2.find((e) => e.type === "boss_stomp")).toMatchObject({ hit: true });
    expect(s.player.hp).toBeLessThanOrEqual(8);
  });
  it("beating a boss in time gives its egg once, and the egg hatches in its field", () => {
    const s = fieldWith(); const ev: ReturnType<typeof step> = [];
    spawnBoss(s, ev);
    s.monsters[0].hp = 0;
    const ev2 = step(s, { dx: 0, dy: 0, attack: false }, 0.01);
    expect(ev2.some((e) => e.type === "boss_defeated")).toBe(true);
    expect(ev2.find((e) => e.type === "egg_found")).toMatchObject({ name: "King Coo's Egg" });
    expect(s.eggs).toHaveLength(1);
    spawnBoss(s, ev); s.monsters = s.monsters.filter((m) => m.kind === "boss"); s.monsters[0].hp = 0;
    expect(step(s, { dx: 0, dy: 0, attack: false }, 0.01).some((e) => e.type === "egg_found")).toBe(false); // once per boss
    s.monsters = [];
    s.masteries.tamer.level = 2;
    let hatched = false;
    for (let i = 0; i < 601 && !hatched; i++) hatched = step(s, { dx: 0, dy: 0, attack: false }, 1).some((e) => e.type === "egg_hatched");
    expect(hatched).toBe(true);
    expect(s.pets[0].species).toBe("boss-coo"); expect(petName(s.pets[0])).toBe("King Coo");
    expect(petDamage(s.pets[0])).toBeGreaterThanOrEqual(2);
  });
  it("a slow boss fight gives no egg, and old saves get empty egg lists", () => {
    const s = fieldWith(); const ev: ReturnType<typeof step> = [];
    spawnBoss(s, ev); s.bossTimer = 301; s.monsters[0].hp = 0;
    expect(step(s, { dx: 0, dy: 0, attack: false }, 0.01).some((e) => e.type === "egg_found")).toBe(false);
    const old = JSON.parse(JSON.stringify(newState())); delete old.eggs; delete old.eggsGot;
    expect(migrate(old).eggs).toEqual([]);
  });
});

describe("slice 27: hero never stuck in the floor", () => {
  it("puts a hero loaded inside the cave floor back on the ground, and they can walk", () => {
    const s = newState(); s.zone = 1; enterField(s);
    s.player.x = 10 * FTILE; s.player.y = GROUND_TOP + 20; // inside the solid floor rows
    const loaded = migrate(JSON.parse(JSON.stringify(s)));
    expect(loaded.mode).toBe("field");
    expect(loaded.player.y).toBe(GROUND_TOP - PH);
    const x0 = loaded.player.x;
    for (let i = 0; i < 20; i++) step(loaded, { dx: 1, dy: 0, attack: false, jump: false }, 0.05);
    expect(loaded.player.x).toBeGreaterThan(x0 + 50);
    expect(loaded.player.y).toBe(GROUND_TOP - PH);
  });
  it("fixes a broken position during play and leaves a normal one alone", () => {
    const s = newState(); s.zone = 1; enterField(s);
    expect(unstickPlayer(s)).toBe(false);
    s.player.y = Number.NaN;
    step(s, { dx: 0, dy: 0, attack: false, jump: false }, 0.05);
    expect(s.player.y).toBe(GROUND_TOP - PH);
    s.mode = "hall"; s.player.y = 9999;
    expect(unstickPlayer(s)).toBe(false);
  });
});

describe("slice 28: server progress check answers", () => {
  it("keeps the title ready to claim when the server can't see believable progress", () => {
    for (const r of ["nosave", "notyet", "flagged"] as const) {
      const s = newState(); s.season.earned = ["season-slayer"];
      const msg = applySeasonClaim(s, "season-slayer", r, null);
      expect(msg).toMatch(/Season Reaper/);
      expect(s.season.earned).toEqual(["season-slayer"]);
      expect(s.titles.some((t) => t.startsWith("season-slayer"))).toBe(false);
    }
  });
});
