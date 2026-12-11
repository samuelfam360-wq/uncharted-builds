"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BOSSES, BRIBE_CLERK, BRIBE_CAUGHT_CHANCE, PROFESSIONS, PROF_CAP, profXpNeeded, PROPERTIES, RENT_CAP_HOURS, SEASONAL_TITLES, SEASON_CAP, BOND_HEARTS, TRAIT_COST, BREED_LEVEL, PET_TRAITS, LEARNABLE_TRAITS, PET_LEVEL_CAP, PET_LIMIT, petExpNeeded, APTITUDE_TEST, BACKSTORY_CARDS, FORM_QUESTION, JUNK_WEAPONS, MASTERIES, MASTERY_CAP, MASTERY_TITLE_LEVEL, MASTER_REMARK, MERGES, MERGE_CHAR_LEVEL, MERGE_MASTERY_LEVEL, EXAM, MONSTER, PLACEHOLDER_NOTE, RANKS, SEAL_TEXT, SEALED_DOOR_TEXT, HOLOGRAM_INTRO, PREVIEW_MORE, TIPS, ALLIES, allyRankCost, WIN_TEXT, RANK_NAMES, HIDDEN_TITLES, STAFF, STAFF_EFFECTS, HEALER_ID, SKILLS, SPECIAL_QUEST, ZONES, rankReq, SKILL_CAP, SLOT_UNLOCK_LEVELS, TITLE_BONUS_HP, TRIAL_QUEST, mergeTitleName, masteryXpNeeded, skillXpNeeded } from "@/game/content";
import {
  GRIDS, eggHatchNote, bribe, bribePrice, canBribe, workShift, profPay, profWait, rentDue, collectRent, buyProperty, sellProperty, flipPrice, seasonLabel, seasonTitleId, rollSeason, petName, heartsOf, traitSlots, knownTraits, activeTraits, learnTrait, toggleTrait, canBreed, breedPets, petBiteSeconds, tryTame, setPetOut, activePet, petDamage, tameHint, hasTamerWeapon, speciesById, MAP_H, MAP_W, SPOT_LABEL, TILE, addTip, allyRankUp, canAllyRankUp, canEnterZone, canFreeMaster, freeMaster, winChecks, canHire, cancelQuest, mergePreview, guildProgress, healAtGuild, hireStaff, castSkill, combineSkills, doMerge, equipTitle, equipWeapon, equippedWeapons, expNeeded, mergeStatus, nearbySpot, rankUp, rankUpReady, respawnIfEmpty, rankQuestKills, activeRankQuest, availableRankQuests, startQuest, travel, skillBar, slotsUnlocked, step, titleName,
  type GameEvent, type GameState, type Spot,
} from "@/game/engine";
import { loadState, logAction, resetSave, saveState } from "@/game/save";
import { newState } from "@/game/engine";
import CloudBar from "./CloudBar";
import { getPrefs, loadPrefs, playArea, setPrefs, sfx, unlockAudio } from "./audio";
import { cloud } from "@/game/cloud";
import { COOP_SEND_MS, PARTY_BONUS, channelName, cleanName, livePeers, parsePeer, partyMult, roomCode, samePlace, type Peer } from "@/game/coop";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { areaFor, type SfxName } from "@/game/music";
import { ART_SCALE, artReady, drawFieldArt, drawHallArt, drawPartners, heroClass, loadArt } from "./art";
import { drawFieldBackdrop, drawFieldTile, drawGuildDoor, drawMonster, drawPlayer, drawTile } from "./sprites";
import { FIELDS, FIELD_PX_W, FIELD_H, FTILE, GROUND_TOP, fieldTile } from "@/game/field";

const W = MAP_W * TILE, H = MAP_H * TILE;

type TouchMode = "auto" | "on" | "off";
const TOUCH_PREF = "guild-master-touch";
const TOUCH_NEXT: Record<TouchMode, TouchMode> = { auto: "on", on: "off", off: "auto" };
const TOUCH_LABEL: Record<TouchMode, string> = { auto: "auto (touch screens)", on: "always on", off: "off" };

type Panel = null | { kind: Spot } | { kind: "msg"; text: string } | { kind: "masteries" } | { kind: "titles" } | { kind: "skills" } | { kind: "pets" } | { kind: "jobs" };

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const touch = useRef({ dx: 0, dy: 0, attack: false, jump: false });
  const panelRef = useRef<Panel>(null);
  const [panel, setPanelState] = useState<Panel>(null);
  const [, force] = useState(0);
  const [toast, setToast] = useState("");
  const [prompt, setPrompt] = useState<Spot | null>(null);
  const [testStep, setTestStep] = useState(0);
  const [ready, setReady] = useState(false);
  const promptRef = useRef<Spot | null>(null);
  const castRef = useRef<(i: number) => void>(() => undefined);
  const tameRef = useRef<() => void>(() => undefined);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setPanel = useCallback((p: Panel) => { if (p && !panelRef.current) sfx("menu"); panelRef.current = p; setPanelState(p); }, []);
  const [sound, setSound] = useState({ sound: true, music: true });
  const [touchMode, setTouchMode] = useState<TouchMode>("auto");
  const knobRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  // Slice 30: co-op room (Supabase Realtime broadcast)
  const coop = useRef<{ ch: RealtimeChannel | null; id: string; peers: Map<string, Peer>; sentAt: number; name: string }>({ ch: null, id: "", peers: new Map(), sentAt: 0, name: "" });
  const [coopRoom, setCoopRoom] = useState<string | null>(null);
  const [coopForm, setCoopForm] = useState({ name: "", room: "" });
  const [coopNames, setCoopNames] = useState<string[]>([]);
  const [coopMsg, setCoopMsg] = useState("");
  const startedRef = useRef(false);
  const leaveCoop = useCallback(() => {
    const co = coop.current;
    if (co.ch) void cloud()?.removeChannel(co.ch);
    co.ch = null; co.peers.clear(); setCoopRoom(null); setCoopNames([]); setCoopMsg("");
  }, []);
  const joinCoop = useCallback((rawName: string, rawRoom: string) => {
    const c = cloud();
    if (!c) return;
    leaveCoop();
    const co = coop.current, code = roomCode(rawRoom);
    co.id = co.id || Math.random().toString(36).slice(2, 12);
    co.name = cleanName(rawName);
    try { localStorage.setItem("guild-master-coop", JSON.stringify({ name: co.name, room: code })); } catch { /* private mode */ }
    const ch = c.channel(channelName(code), { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "pos" }, ({ payload }) => { const p = parsePeer(payload, co.id, Date.now()); if (p) co.peers.set(p.id, p); });
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") { setCoopMsg(""); logAction("coop_join", { room: code }); }
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setCoopMsg("Could not reach the co-op server. Your game keeps going on its own; try again in a moment.");
    });
    co.ch = ch; setCoopRoom(code);
  }, [leaveCoop]);
  useEffect(() => {
    if (!coopRoom) return;
    const t = setInterval(() => setCoopNames(livePeers(coop.current.peers, Date.now()).map((p) => p.name)), 1000);
    return () => clearInterval(t);
  }, [coopRoom]);
  useEffect(() => () => leaveCoop(), [leaveCoop]);
  const start = useCallback(() => { if (startedRef.current) return; startedRef.current = true; unlockAudio(); sfx("level"); setStarted(true); logAction("title_start"); }, []);
  const say = useCallback((t: string) => {
    setToast(t);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  }, []);
  const commit = useCallback(() => { if (stateRef.current) saveState(stateRef.current); force((n) => n + 1); }, []);
  const getState = useCallback(() => stateRef.current, []);
  const replaceState = useCallback((ns: GameState) => { stateRef.current = ns; setPanel(null); force((n) => n + 1); }, [setPanel]);

  useEffect(() => {
    stateRef.current = loadState();
    setSound(loadPrefs());
    try { const c = JSON.parse(localStorage.getItem("guild-master-coop") ?? "{}"); setCoopForm({ name: String(c.name ?? ""), room: String(c.room ?? "") }); } catch { /* none saved */ }
    try { const t = localStorage.getItem(TOUCH_PREF); if (t === "on" || t === "off" || t === "auto") setTouchMode(t); } catch { /* private mode */ }
    logAction("session_start");
    const wake = () => unlockAudio();
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    setReady(true);
  }, []);

  const interact = useCallback(() => {
    const s = stateRef.current;
    if (!s || panelRef.current || s.mode !== "hall") return;
    const spot = nearbySpot(s.player, s.zone, s.sealed);
    if (spot) { logAction("interact", { spot }); setTestStep(0); setPanel({ kind: spot }); }
  }, [setPanel]);

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0, last = performance.now(), respawnAt = 0;
    loadArt();
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return; // typing a name or email
      const k = e.key.toLowerCase();
      if (!startedRef.current) { if (k === "enter" || k === " ") { e.preventDefault(); start(); } return; }
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === "e" && !keys.current.has("e")) interact();
      if (k === "escape") setPanel(null);
      if (/^[1-8]$/.test(k) && !panelRef.current) castRef.current(Number(k) - 1);
      if (k === "t" && !keys.current.has("t") && !panelRef.current) tameRef.current();
      keys.current.add(k);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    const SOUND: Partial<Record<GameEvent["type"], SfxName>> = {
      monster_killed: "kill", player_hit: "hurt", player_died: "die", level_up: "level", skill_used: "skill", mastery_level_up: "level",
      skill_level_up: "level", rank_up: "level", title_earned: "coin", guild_funds: "coin", boss_appeared: "boss", egg_found: "egg", egg_hatched: "egg",
      pet_tamed: "egg", boss_defeated: "level", quest_done: "coin", rank_quest_done: "coin", staff_hired: "coin",
    };
    let prevFlash = 0, prevMonHp = -1;
    const handle = (events: GameEvent[]) => {
      for (const e of events) {
        const snd = e.type === "boss_stomp" ? "stomp" : SOUND[e.type];
        if (snd) sfx(snd);
        if (e.type === "zone_changed") prevMonHp = -1;
        logAction(e.type, "type" in e ? { ...e } : undefined);
        if (e.type === "monster_killed") { say(`Defeated ${e.name ?? MONSTER.name}: +${e.exp} EXP, +${e.coins} coin`); respawnAt = performance.now() + 4000; }
        if (e.type === "level_up") say(`Level up! Level ${e.level}`);
        if (e.type === "pet_tamed") say(`Tamed a ${e.name}! It joins you as a pet.`);
        if (e.type === "tame_failed") say(e.reason);
        if (e.type === "boss_appeared") say(`The ground shakes. ${e.name} appears! Jump to dodge its stomp.`);
        if (e.type === "boss_defeated") say(`${e.name} is defeated!`);
        if (e.type === "egg_found") say(`You found ${e.name}! Carry it through this field to hatch it (Pets panel).`);
        if (e.type === "egg_hatched") say(`The egg hatched! A baby ${e.name} joins your pets.`);
        if (e.type === "pet_level_up") say(`Your ${e.name} is now level ${e.level}`);
        if (e.type === "seasonal_earned") say(`Seasonal title earned: ${SEASONAL_TITLES.find((x) => x.id === e.id)?.name}. Claim it online while chances last.`);
        if (e.type === "pet_heart") say(`Your ${e.name} now has ${e.hearts} bond heart${e.hearts === 1 ? "" : "s"}`);
        if (e.type === "mastery_level_up") say(`${MASTERIES.find((m) => m.id === e.mastery)?.name} mastery level ${e.level}`);
        if (e.type === "title_earned") say(`New title: ${titleName(e.id)}`);
        if (e.type === "skill_unlocked") say(`Skill unlocked: ${SKILLS.find((x) => x.id === e.id)?.name}`);
        if (e.type === "skill_level_up") say(`Skill level ${e.level}`);
        if (e.type === "rank_quest_done") say("Rank quest done.");
        if (e.type === "special_done") say("Special quest done.");
        if (e.type === "exam_passed") say("Exam passed.");
        if (e.type === "staff_hired") say(`Hired: ${STAFF.find((x) => x.id === e.id)?.name}`);
        if (e.type === "ally_rank_up") say(`${ALLIES.find((x) => x.id === e.id)?.name} is now Rank ${e.rank}`);
        if (e.type === "guild_funds") say(`Guild funds +${e.amount}`);
        if (e.type === "tip_added") say("The hologram flickers: a new tip.");
        if (e.type === "zone_changed") say(stateRef.current?.mode === "field" ? `Entered ${ZONES[e.zone].name}. Walk left to go back to the guild.` : `Next field: ${ZONES[e.zone].name}`);
        if (e.type === "quest_done") say(`Quest done: ${TRIAL_QUEST.title}`);
        if (e.type === "player_died") say((e.lost === "coin" ? "You died. Lost 1 coin." : e.lost === "exp" ? "You died. Lost 5 EXP." : "You died.") + (e.levelLost ? ` You also lost a level (now level ${stateRef.current?.player.level}).` : ""));
      }
      if (events.length) commit();
    };

    tameRef.current = () => { if (!panelRef.current && stateRef.current) handle(tryTame(stateRef.current)); };
    castRef.current = (i: number) => { if (!panelRef.current && stateRef.current) handle(castSkill(stateRef.current, i)); };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = stateRef.current!;
      if (!panelRef.current && startedRef.current) {
        const k = keys.current;
        let dx = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0);
        let dy = (k.has("s") || k.has("arrowdown") ? 1 : 0) - (k.has("w") || k.has("arrowup") ? 1 : 0);
        dx += touch.current.dx; dy += touch.current.dy;
        const attack = k.has(" ") || touch.current.attack;
        const jump = k.has("w") || k.has("arrowup") || k.has("k") || touch.current.jump;
        const co = coop.current, live = co.ch ? livePeers(co.peers, Date.now()) : [];
        s.partyMult = partyMult(live, s.mode, s.zone, s.player.x);
        handle(step(s, { dx, dy, attack, jump }, dt));
        if (co.ch && now - co.sentAt > COOP_SEND_MS) {
          co.sentAt = now;
          void co.ch.send({ type: "broadcast", event: "pos", payload: { id: co.id, name: co.name, x: Math.round(s.player.x), y: Math.round(s.player.y), zone: s.zone, mode: s.mode, face: s.player.facing.x < 0 ? -1 : 1, cls: heroClass(s), atk: s.player.atkFlash > 0 } });
        }
        if (s.player.atkFlash > prevFlash) sfx("swing");
        prevFlash = s.player.atkFlash;
        const monHp = s.monsters.reduce((a, m) => a + m.hp, 0);
        if (prevMonHp >= 0 && monHp < prevMonHp && s.monsters.length) sfx("hit");
        prevMonHp = monHp;
        playArea(areaFor(s.mode, s.zone, s.monsters.some((m) => m.kind === "boss")));
        if (s.monsters.length === 0 && respawnAt && now > respawnAt) { respawnIfEmpty(s); respawnAt = 0; }
        const sp = s.mode === "hall" ? nearbySpot(s.player, s.zone, s.sealed) : null;
        if (sp !== promptRef.current) { promptRef.current = sp; setPrompt(sp); }
      }
      ctx.setTransform(ART_SCALE, 0, 0, ART_SCALE, 0, 0);
      ctx.imageSmoothingEnabled = false;
      draw(ctx, s);
      if (coop.current.ch && artReady()) {
        const here = livePeers(coop.current.peers, Date.now()).filter((p) => samePlace(p, s.mode, s.zone));
        const camX = s.mode === "field" ? Math.max(0, Math.min(FIELD_PX_W - W, s.player.x - W / 2)) : 0;
        drawPartners(ctx, here, s.mode === "field", camX);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [ready, interact, say, commit, setPanel, start]);

  const s = stateRef.current;
  if (!s) return <div className="p-6 text-muted">Loading...</div>;
  const eq = equippedWeapons(s);
  const bar = skillBar(s);

  const joy = (e: React.PointerEvent<HTMLDivElement>, end = false) => {
    const knob = knobRef.current;
    if (end) { touch.current.dx = 0; touch.current.dy = 0; if (knob) knob.style.transform = "translate(-50%, -50%)"; return; }
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(x, y) || 1;
    if (knob) { const k = Math.min(1, l) / l * (r.width / 2 - 20); knob.style.transform = `translate(calc(-50% + ${x * k}px), calc(-50% + ${y * k}px))`; }
    touch.current.dx = Math.abs(x) < 0.2 ? 0 : x / Math.max(l, 1);
    touch.current.dy = Math.abs(y) < 0.2 ? 0 : y / Math.max(l, 1);
  };

  return (
    <div className="game-ui mx-auto flex max-w-[680px] flex-col gap-2 p-2 text-text select-none">
      {!started && <TitleScreen s={s} onStart={start} />}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-panel p-2 text-sm">
        <span>HP {s.player.hp}/{s.player.maxHp}</span>
        <span>Rank {RANKS[s.rank]} ({RANK_NAMES[s.rank]})</span>
        <span>Lv {s.player.level} ({s.player.exp}/{expNeeded(s.player.level)} EXP)</span>
        <span>Coins {s.player.coins}</span>
        <span>Guild funds {s.guildFunds}</span>
        <span>{s.mode === "field" ? "Field" : "Guild hall"}</span>
        <span>Weapons: {eq.length ? eq.map((x) => x.weapon.name).join(", ") : "none"}</span>
        <span className="flex gap-2">
          <button className="rounded bg-panel-2 px-2 py-1" onClick={() => { logAction("open_masteries"); setPanel({ kind: "masteries" }); }}>Masteries</button>
          <button className="rounded bg-panel-2 px-2 py-1" onClick={() => { logAction("open_titles"); setPanel({ kind: "titles" }); }}>Titles ({s.titles.length})</button>
          <button className="rounded bg-panel-2 px-2 py-1" onClick={() => { logAction("open_skills"); setTestStep(0); setPanel({ kind: "skills" }); }}>Skills</button>
          <button className="rounded bg-panel-2 px-2 py-1" onClick={() => { logAction("open_jobs"); setPanel({ kind: "jobs" }); }}>Jobs</button>
          <button className="rounded bg-panel-2 px-2 py-1" onClick={() => { logAction("open_pets"); setTestStep(0); setPanel({ kind: "pets" }); }}>Pets ({s.pets.length})</button>
        </span>
      </div>
      {eq.map(({ weapon: w }) => <div key={w.id} className="rounded bg-panel px-2 py-1 text-xs text-muted">{MASTERIES.find((m) => m.id === w.mastery)?.name} mastery Lv {s.masteries[w.mastery].level}/{MASTERY_CAP} ({s.masteries[w.mastery].xp}/{masteryXpNeeded(s.masteries[w.mastery].level)})</div>)}
      {s.sealed && <div className="rounded bg-panel px-2 py-1 text-xs text-muted">Guild rebuilt: {s.staff.length}/{STAFF.length} staff · {s.won ? "Guild Master freed!" : "Guild Master sealed"}</div>}
      <div className="rounded bg-panel px-2 py-1 text-xs text-muted">
        {ZONES[s.zone].name} · rank progress: {s.rankProgress.quests}/{rankReq(s.rank).quests} quests, special {s.rankProgress.special ? "done" : "no"}, exam {s.rankProgress.exam ? "passed" : "no"}
        {s.active ? ` · active: ${s.active.type}${s.active.type === "rank" ? ` ${s.active.kills}/${rankQuestKills(s)}` : ""}` : ""}
      </div>
      {bar.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {bar.map((sk, i) => <button key={sk.id} className="rounded bg-panel-2 px-2 py-1 text-xs" onClick={() => castRef.current(i)}>{i + 1}: {sk.name} (Lv {s.skills[sk.id]?.level ?? 1})</button>)}
        </div>
      )}
      <div className="relative">
        <canvas ref={canvasRef} width={W * ART_SCALE} height={H * ART_SCALE} className="w-full rounded-md border-2 border-line bg-black shadow-[0_0_24px_rgba(140,90,255,0.25)] [image-rendering:pixelated]" />
        {toast && <div className="absolute left-2 right-2 top-2 rounded bg-black/70 p-2 text-sm">{toast}</div>}
        {prompt && !panel && (
          <button onClick={interact} className="absolute bottom-[9%] left-1/2 -translate-x-1/2 rounded border-2 border-ink bg-gold px-3 py-2 text-sm font-semibold text-ink shadow-[0_3px_0_#0c0818]">
            E: {SPOT_LABEL[prompt]}
          </button>
        )}
        {panel && <PanelView panel={panel} s={s} step={testStep} setStep={setTestStep} close={() => setPanel(null)} commit={commit} say={say} openMsg={(t) => setPanel({ kind: "msg", text: t })} />}
      </div>
      <div className={`touch-pad items-end justify-between ${touchMode === "on" ? "flex" : touchMode === "off" ? "hidden" : "hidden pointer-coarse:flex"}`}>
        <div
          className="relative h-28 w-28 shrink-0 touch-none rounded-full border-2 border-line bg-panel-2"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); joy(e); }}
          onPointerMove={(e) => e.buttons && joy(e)}
          onPointerUp={(e) => joy(e, true)}
          onPointerCancel={(e) => joy(e, true)}
        >
          <div ref={knobRef} className="pointer-events-none absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-line text-[10px] text-muted">Move</div>
        </div>
        <div className="flex gap-3">
          <button onClick={interact} className="h-16 w-16 touch-manipulation rounded-full bg-panel-2 text-sm">Use</button>
          {s.mode === "field" && hasTamerWeapon(s) && <button onClick={() => tameRef.current()} className="h-16 w-16 touch-manipulation rounded-full bg-panel-2 text-sm">Tame</button>}
          <button
            className="h-16 w-16 touch-none rounded-full bg-panel-2 text-sm"
            onPointerDown={() => (touch.current.jump = true)}
            onPointerUp={() => (touch.current.jump = false)}
            onPointerLeave={() => (touch.current.jump = false)}
            onPointerCancel={() => (touch.current.jump = false)}
          >Jump</button>
          <button
            className="h-20 w-20 touch-none rounded-full bg-blood text-sm font-semibold"
            onPointerDown={() => (touch.current.attack = true)}
            onPointerUp={() => (touch.current.attack = false)}
            onPointerLeave={() => (touch.current.attack = false)}
            onPointerCancel={() => (touch.current.attack = false)}
          >Attack</button>
        </div>
      </div>
      <div className="rounded bg-panel p-2 text-xs">
        <b>Co-op</b> <span className="text-muted">(two players in one room see each other in the hall and fields; fighting near your partner gives +{Math.round(PARTY_BONUS * 100)}% EXP and coins [DRAFT]. Each of you fights your own monsters for now.)</span>
        {coopRoom ? (
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span>Room <b>{coopRoom}</b> · {coopNames.length ? `with ${coopNames.join(", ")}` : "waiting for a partner to join this room code"}</span>
            <button className="rounded bg-panel-2 px-2 py-1" onClick={leaveCoop}>Leave</button>
          </div>
        ) : (
          <div className="mt-1 flex flex-wrap gap-2">
            <input className="w-32 rounded bg-panel-2 px-2 py-1" placeholder="your name" maxLength={16} value={coopForm.name} onChange={(e) => setCoopForm({ ...coopForm, name: e.target.value })} />
            <input className="w-28 rounded bg-panel-2 px-2 py-1 uppercase" placeholder="room code" maxLength={8} value={coopForm.room} onChange={(e) => setCoopForm({ ...coopForm, room: e.target.value })} />
            <button className="rounded bg-gold px-2 py-1 text-ink" onClick={() => joinCoop(coopForm.name, coopForm.room)}>Join co-op</button>
          </div>
        )}
        {coopMsg && <p className="mt-1 text-blood">{coopMsg}</p>}
      </div>
      <CloudBar getState={getState} replaceState={replaceState} commit={commit} />
      <p className="text-xs text-muted">
        Dying costs 1 coin (or 5 EXP), and sometimes a level [DRAFT chance]. PC: A/D or left/right to move, W/up/K to jump (in fields), Space to attack, 1-8 skills, E to use, T to tame (Tamer weapon equipped, monster below 30% HP). Walk through the east door of the hall to reach the field; walk left in a field to return. {PLACEHOLDER_NOTE}{" "}
        <button className="underline" onClick={() => { resetSave(); stateRef.current = newState(); force((n) => n + 1); }}>Reset save</button>
      </p>
      <div className="flex flex-wrap gap-2 text-xs">
        <button className="rounded bg-panel-2 px-2 py-1" onClick={() => { setPrefs({ sound: !getPrefs().sound }); setSound(getPrefs()); }}>Sound: {sound.sound ? "on" : "off"}</button>
        <button className="rounded bg-panel-2 px-2 py-1" onClick={() => { setPrefs({ music: !getPrefs().music }); setSound(getPrefs()); }}>Music: {sound.music ? "on" : "off"}</button>
        <button className="rounded bg-panel-2 px-2 py-1" onClick={() => { const n = TOUCH_NEXT[touchMode]; setTouchMode(n); try { localStorage.setItem(TOUCH_PREF, n); } catch { /* private mode */ } }}>Touch controls: {TOUCH_LABEL[touchMode]}</button>
      </div>
    </div>
  );
}

function PanelView({ panel, s, step: st, setStep, close, commit, say, openMsg }: {
  panel: NonNullable<Panel>; s: GameState; step: number; setStep: (n: number) => void; close: () => void; commit: () => void; say: (t: string) => void; openMsg: (t: string) => void;
}) {
  const box = "absolute inset-2 overflow-auto rounded bg-panel/95 p-3 text-sm";
  const btn = "mt-2 block w-full rounded bg-panel-2 p-2 text-left hover:bg-line";
  const closeBtn = <button className="mt-3 rounded bg-line px-3 py-1" onClick={close}>Close</button>;
  const kind = panel.kind;
  if (kind === "jobs") return <div className={box}><JobsPanel s={s} commit={commit} say={say} />{closeBtn}</div>;
  if (kind === "pets") {
    const out = activePet(s);
    const pick = st > 0 ? s.pets[st - 1] : null; // first parent picked for breeding
    const done = (msg: string | null, ok: string) => { say(msg ?? ok); commit(); };
    return (
      <div className={box}><b>Pets</b> <span className="text-muted">({s.pets.length}/{PET_LIMIT} [PLACEHOLDER limit]; tame with a Tamer weapon equipped once a monster is below 30% HP, press T or Tame; one pet out at a time; each kind has a hidden taming trick [DRAFT])</span>
        {s.pets.length === 0 && <p className="mt-2 text-muted">No pets yet.</p>}
        {s.pets.map((p, i) => {
          const known = knownTraits(p), on = activeTraits(p), h = heartsOf(p);
          return (
            <div key={p.id} className="mt-1 rounded bg-panel-2 px-2 py-1">
              <div className="flex justify-between"><span>{petName(p)}{p.active ? " (out)" : ""}{p.parents ? " [bred]" : ""}</span><span>Lv {p.level}/{PET_LEVEL_CAP} ({p.level >= PET_LEVEL_CAP ? "max" : `${p.exp}/${petExpNeeded(p.level)}`})</span></div>
              <div className="text-xs text-muted">Bite {petDamage(p)} damage every {petBiteSeconds(p)}s · {p.kills} kills · {p.petPoints} pet points · {"♥".repeat(h)}{"♡".repeat(BOND_HEARTS.length - h)} bond {p.bond ?? 0}{h < BOND_HEARTS.length ? `/${BOND_HEARTS[h]}` : ""}</div>
              <div className="text-xs">Traits ({on.length}/{traitSlots(p)} on): {known.map((t) => {
                const tr = PET_TRAITS.find((x) => x.id === t)!;
                return <button key={t} className={`mr-1 mt-1 rounded px-1 ${on.includes(t) ? "bg-gold text-ink" : "bg-line"}`} title={tr.text} onClick={() => done(toggleTrait(s, p.id, t), `${tr.name} ${on.includes(t) ? "off" : "on"}`)}>{tr.name}</button>;
              })}</div>
              <div className="text-xs">{LEARNABLE_TRAITS.filter((t) => !known.includes(t)).map((t) => {
                const tr = PET_TRAITS.find((x) => x.id === t)!;
                return <button key={t} className="mr-1 mt-1 rounded bg-line px-1 disabled:opacity-50" disabled={p.petPoints < TRAIT_COST} onClick={() => done(learnTrait(s, p.id, t), `Learned ${tr.name}`)}>Learn {tr.name} ({tr.text}, {TRAIT_COST} pts)</button>;
              })}</div>
              <button className="mt-1 mr-1 rounded bg-line px-2 py-0.5 text-xs" onClick={() => { setPetOut(s, p.active ? null : p.id); logAction("pet_out", { id: p.active ? null : p.id }); commit(); }}>{p.active ? "Call back" : "Send out"}</button>
              {!pick && <button className="mt-1 rounded bg-line px-2 py-0.5 text-xs" onClick={() => setStep(i + 1)}>Breed with...</button>}
              {pick && pick.id !== p.id && (
                <button className="mt-1 rounded bg-gold px-2 py-0.5 text-xs text-ink disabled:opacity-50" disabled={!!canBreed(s, pick.id, p.id)} title={canBreed(s, pick.id, p.id) ?? ""} onClick={() => {
                  for (const e of breedPets(s, pick.id, p.id)) { logAction(e.type, { ...e }); if (e.type === "pet_bred") say(`A baby ${e.name} hatched!`); }
                  setStep(0); commit();
                }}>Breed with {petName(pick)}</button>
              )}
            </div>
          );
        })}
        {pick && <p className="mt-2 text-muted">Pick the second parent. {canBreed(s, pick.id, s.pets.find((x) => x.id !== pick.id)?.id ?? pick.id) ?? ""} <button className="underline" onClick={() => setStep(0)}>Cancel</button></p>}
        {out && <p className="mt-2 text-muted">Your {petName(out)} follows you and bites the nearest monster.</p>}
        <p className="mt-2 text-muted">Bond grows from fights while a pet is out and from time out with you; each heart adds 2%, and 3 and 5 hearts open trait slots. Breeding needs two level {BREED_LEVEL} pets; the parents stay and the baby mixes both. [Trait names and effects are DRAFT]</p>
        <p className="mt-3"><b>Boss eggs</b> <span className="text-muted">(beat a field&apos;s boss within 5 minutes of it appearing to get its egg, once per boss; a boss appears after 10 kills in one visit)</span></p>
        {s.eggs.length === 0 && <p className="mt-1 text-muted">No eggs yet. {s.eggsGot.length}/{BOSSES.length} found.</p>}
        {s.eggs.map((e) => <div key={e.boss} className="mt-1 rounded bg-panel-2 px-2 py-1"><span>{BOSSES.find((b) => b.id === e.boss)?.egg}</span> <span className="text-xs text-muted">{eggHatchNote(s, e)}</span></div>)}
        <p className="mt-3"><b>Taming tricks</b> <span className="text-muted">(shown after you tame that kind once)</span></p>
        {["slime", "cave-bat", "mushroom", "apple"].map((id) => <div key={id} className="mt-1 flex justify-between rounded bg-panel-2 px-2 py-1"><span>{speciesById(id).name}</span><span>{tameHint(s, id)}</span></div>)}
        {closeBtn}
      </div>
    );
  }
  if (kind === "masteries") {
    return (
      <div className={box}><b>Masteries</b> <span className="text-muted">(grow by hitting with that weapon; Lv {MASTERY_TITLE_LEVEL} gives a basic title)</span>
        {MASTERIES.map((m) => {
          const ms = s.masteries[m.id];
          return <div key={m.id} className="mt-1 flex justify-between rounded bg-panel-2 px-2 py-1"><span>{m.name}</span><span>Lv {ms.level}/{MASTERY_CAP} ({ms.xp}/{masteryXpNeeded(ms.level)})</span></div>;
        })}
        <p className="mt-3"><b>Merges</b> <span className="text-muted">(need character level {MERGE_CHAR_LEVEL} and both masteries at {MERGE_MASTERY_LEVEL}; you keep both masteries)</span></p>
        {MERGES.map((m) => {
          const st2 = mergeStatus(s, m);
          const nm = (id: string) => MASTERIES.find((x) => x.id === id)?.name;
          return (
            <button key={m.id} disabled={st2 !== "ready"} className={`${btn} disabled:opacity-50`} onClick={() => { for (const e of doMerge(s, m.id)) { logAction(e.type, { ...e }); if (e.type === "title_earned") say(`New title: ${titleName(e.id)}`); } commit(); }}>
              {nm(m.a)} + {nm(m.b)}: {mergeTitleName(m)} [{st2 === "done" ? "merged" : st2 === "ready" ? "tap to merge" : "locked"}]
            </button>
          );
        })}
        <p className="mt-1 text-muted">Other pairs are not defined yet.</p>
        {closeBtn}
      </div>
    );
  }
  if (kind === "skills") {
    const base = SKILLS.filter((k) => s.skills[k.id]);
    const pick = st > 0 ? base[st - 1] : null;
    return (
      <div className={box}><b>Skills</b> <span className="text-muted">(4 per mastery, unlocking at mastery levels 3, 15, 30 and 45 [PLACEHOLDER levels]; grow by use up to level {SKILL_CAP}; keys 1-8 cast skills of your equipped weapons plus combined skills)</span>
        {base.length === 0 && <p className="mt-2">No skills yet. Reach mastery level 3 in a weapon.</p>}
        {base.map((k) => <div key={k.id} className="mt-1 flex justify-between rounded bg-panel-2 px-2 py-1"><span>{k.name}</span><span>Lv {s.skills[k.id].level}/{SKILL_CAP} ({s.skills[k.id].xp}/{skillXpNeeded(s.skills[k.id].level)})</span></div>)}
        {s.combined.map((c) => <div key={c.id} className="mt-1 flex justify-between rounded bg-panel-2 px-2 py-1"><span>{c.name}</span><span>Lv {s.skills[c.id]?.level ?? 1}/{SKILL_CAP}</span></div>)}
        {base.length >= 2 && (
          <>
            <p className="mt-3"><b>Combine</b> <span className="text-muted">(originals are kept)</span> {pick ? `First: ${pick.name}. Pick the second.` : "Pick the first."}</p>
            {base.map((k, i) => (
              <button key={k.id} className={btn} onClick={() => {
                if (!pick) { setStep(i + 1); return; }
                const c = combineSkills(s, pick.id, k.id);
                if (c) { logAction("skill_combined", { id: c.id }); say(`New skill: ${c.name}`); commit(); } else say("Cannot combine those (same skill, or already combined).");
                setStep(0);
              }}>{k.name}</button>
            ))}
          </>
        )}
        {closeBtn}
      </div>
    );
  }
  if (kind === "titles") {
    rollSeason(s);
    return (
      <div className={box}><b>Titles</b> <span className="text-muted">(equip one; free to switch; equipped title gives +{TITLE_BONUS_HP} max HP, merge titles +2 [PLACEHOLDER bonuses])</span>
        {s.titles.length === 0 && <p className="mt-2">No titles yet. Reach mastery level {MASTERY_TITLE_LEVEL} in a weapon.</p>}
        {s.titles.map((id) => (
          <button key={id} className={btn} onClick={() => { equipTitle(s, s.equippedTitle === id ? null : id); logAction("equip_title", { id: s.equippedTitle }); commit(); }}>
            {titleName(id)}{s.equippedTitle === id ? " [equipped, tap to unequip]" : ""}
          </button>
        ))}
        {s.equippedTitle?.startsWith("hidden-") && <p className="mt-2">Perk: {HIDDEN_TITLES.find((h) => h.id === s.equippedTitle)?.perk} [DRAFT]</p>}
        <p className="mt-2 text-muted">Hidden titles: {HIDDEN_TITLES.filter((h) => s.titles.includes(h.id)).length}/{HIDDEN_TITLES.length} found. The rest are ???.</p>
        <p className="mt-3"><b>Seasonal titles, {seasonLabel(s.season.id)}</b> <span className="text-muted">(seasons last 3 months; earn them offline, claim them online; only the first {SEASON_CAP} players get each one; titles and goals are DRAFT)</span></p>
        {SEASONAL_TITLES.map((t) => {
          const have = s.titles.includes(seasonTitleId(t.id, s.season.id)), ready = s.season.earned.includes(t.id);
          return <div key={t.id} className="mt-1 flex justify-between rounded bg-panel-2 px-2 py-1"><span>{t.name}: {t.how}</span><span>{have ? "claimed" : ready ? "ready to claim online" : `${Math.min(s.season[t.stat], t.goal)}/${t.goal}`}</span></div>;
        })}
        {closeBtn}
      </div>
    );
  }
  if (kind === "msg") return <div className={box}>{panel.text}<br />{closeBtn}</div>;

  if (kind === "D") {
    if (s.flags.registered) return (
      <div className={box}><b>{SPOT_LABEL.D}</b><p className="mt-2">Registered as {s.name}.</p>
        {s.staff.includes(HEALER_ID) && <button className={btn} onClick={() => { healAtGuild(s); logAction("guild_heal"); commit(); say("Healed."); }}>Heal (healer)</button>}
        {closeBtn}
      </div>
    );
    if (s.backstoryId === null) {
      return (
        <div className={box}><b>{SPOT_LABEL.D}</b><p className="mt-2">Pick a backstory card.</p>
          {BACKSTORY_CARDS.map((c) => (
            <button key={c.id} className={btn} onClick={() => { s.backstoryId = c.id; s.player.coins += c.coins; logAction("backstory", { id: c.id }); commit(); say(`+${c.coins} starting coins`); setStep(0); }}>
              {c.name} (+{c.coins} coins)
            </button>
          ))}
          {closeBtn}
        </div>
      );
    }
    return (
      <div className={box}><b>{SPOT_LABEL.D}</b><p className="mt-2">{FORM_QUESTION.text}</p>
        {FORM_QUESTION.options.map((o, i) => (
          <button key={o} className={btn} onClick={() => { s.formAnswer = i; s.flags.registered = true; logAction("registered", { answer: i }); commit(); say(MASTER_REMARK); close(); }}>{o}</button>
        ))}
        {closeBtn}
      </div>
    );
  }
  if (kind === "T") {
    if (s.flags.tested) return <div className={box}><b>{SPOT_LABEL.T}</b><p className="mt-2">Test finished. [PLACEHOLDER] Result is recorded; it does not change stats yet.</p>{closeBtn}</div>;
    const q = APTITUDE_TEST[st];
    return (
      <div className={box}><b>{SPOT_LABEL.T}</b> ({st + 1}/{APTITUDE_TEST.length})<p className="mt-2">{q.text}</p>
        {q.options.map((o, i) => (
          <button key={o} className={btn} onClick={() => {
            s.testAnswers[st] = i;
            if (st + 1 >= APTITUDE_TEST.length) { s.flags.tested = true; logAction("tested", { answers: s.testAnswers }); commit(); say("Aptitude test done."); close(); }
            else setStep(st + 1);
          }}>{o}</button>
        ))}
        {closeBtn}
      </div>
    );
  }
  if (kind === "P") {
    const n = slotsUnlocked(s.player.level);
    const slot = Math.min(st, n - 1);
    return (
      <div className={box}><b>{SPOT_LABEL.P}</b>
        <p className="mt-2">Weapon slots: {n} of {SLOT_UNLOCK_LEVELS.length}{n < SLOT_UNLOCK_LEVELS.length ? ` (more at character level ${SLOT_UNLOCK_LEVELS.slice(n).join(", ")} [PLACEHOLDER levels])` : ""}. Pick a slot, then a weapon.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {s.weaponSlots.map((id, i) => i < n ? (
            <button key={i} className={`rounded px-2 py-1 ${i === slot ? "bg-gold text-ink" : "bg-panel-2"}`} onClick={() => setStep(i)}>Slot {i + 1}: {id ? JUNK_WEAPONS.find((x) => x.id === id)?.name : "empty"}</button>
          ) : <span key={i} className="rounded bg-panel-2 px-2 py-1 text-muted">Slot {i + 1}: locked (Lv {SLOT_UNLOCK_LEVELS[i]})</span>)}
        </div>
        {JUNK_WEAPONS.map((jw) => {
          const inSlot = s.weaponSlots.indexOf(jw.id);
          return (
            <button key={jw.id} className={btn} onClick={() => { equipWeapon(s, slot, s.weaponSlots[slot] === jw.id ? null : jw.id); logAction("weapon", { slot, id: s.weaponSlots[slot] }); commit(); }}>
              {jw.name} (damage {jw.damage}, range {jw.range}, speed {jw.cooldown.toFixed(2)}s{jw.shot ? (jw.shot.pierce ? ", magic bolt that pierces" : ", shoots") : ""}){inSlot >= 0 ? ` [slot ${inSlot + 1}]` : ""}
            </button>
          );
        })}
        {closeBtn}
      </div>
    );
  }
  if (kind === "M") {
    const nm = (id: string) => MASTERIES.find((x) => x.id === id)?.name;
    return (
      <div className={box}><b>{SPOT_LABEL.M}</b><p className="mt-2">{SEALED_DOOR_TEXT} {HOLOGRAM_INTRO}</p>
        <p className="mt-3"><b>Tips</b></p>
        {s.tips.length === 0 ? <p className="text-muted">No tips yet. Take a quest and come back.</p> : s.tips.map((id) => <div key={id} className="mt-1 rounded bg-panel-2 px-2 py-1">{TIPS[id]}</div>)}
        <p className="mt-3"><b>Merge preview</b> <span className="text-muted">(2 examples per mastery)</span></p>
        {MASTERIES.map((m) => {
          const pv = mergePreview(m.id);
          return (
            <div key={m.id} className="mt-1 rounded bg-panel-2 px-2 py-1">
              <b>{m.name}</b>
              {pv.examples.length === 0 ? <div>???</div> : pv.examples.map((e) => <div key={e.other}>+ {nm(e.other)}: {e.note}</div>)}
              <div className="text-muted">{PREVIEW_MORE}</div>
            </div>
          );
        })}
        <p className="mt-3"><b>Hidden titles</b></p>
        {HIDDEN_TITLES.map((h) => <div key={h.id} className="mt-1 rounded bg-panel-2 px-2 py-1">{s.titles.includes(h.id) ? `${h.name}: ${h.perk}` : "???"}</div>)}
        <p className="mt-3"><b>Free the Guild Master</b> <span className="text-muted">(draft requirements)</span></p>
        {s.won ? <p className="mt-1">{WIN_TEXT}</p> : (
          <>
            {winChecks(s).map((c) => <div key={c.label} className="mt-1 rounded bg-panel-2 px-2 py-1">{c.ok ? "[x]" : "[ ]"} {c.label}</div>)}
            <button disabled={!canFreeMaster(s)} className={`${btn} disabled:opacity-50`} onClick={() => { for (const e of freeMaster(s)) logAction(e.type, { ...e }); commit(); }}>Break the seal</button>
          </>
        )}
        {closeBtn}
      </div>
    );
  }
  if (kind === "H") {
    return (
      <div className={box}><b>{SPOT_LABEL.H}</b>
        {!s.sealed ? <p className="mt-2">The guild is running fine. Nothing to rebuild yet.</p> : (
          <>
            <p className="mt-2">Rebuild the guild by hiring staff. Rebuilt: {s.staff.length}/{STAFF.length} Staff are paid from guild funds (you have {s.guildFunds}); quests and rank-ups add to the funds, your coins stay yours.</p>
            {STAFF.map((st) => (
              <button key={st.id} disabled={s.staff.includes(st.id) || !canHire(s, st.id)} className={`${btn} disabled:opacity-50`} onClick={() => { for (const e of hireStaff(s, st.id)) logAction(e.type, { ...e }); say(`Hired: ${st.name}`); commit(); }}>
                {st.name} (cost {st.cost}){s.staff.includes(st.id) ? " [hired]" : ""} - {STAFF_EFFECTS[st.id]} [DRAFT effect]
              </button>
            ))}
            <p className="mt-3"><b>Your allies</b> <span className="text-muted">(draft names; ranked up with guild funds)</span></p>
            {s.allies.map((a) => {
              const al = ALLIES.find((x) => x.id === a.id);
              const top = a.rank >= RANKS.length - 1;
              return (
                <button key={a.id} disabled={top || !canAllyRankUp(s, a.id)} className={`${btn} disabled:opacity-50`} onClick={() => { for (const e of allyRankUp(s, a.id)) logAction(e.type, { ...e }); commit(); }}>
                  {al?.name}: Rank {RANKS[a.rank]}{top ? " (top rank)" : ` → ${RANKS[a.rank + 1]} (cost ${allyRankCost(a.rank + 1)} funds)`}
                </button>
              );
            })}
          </>
        )}
        {closeBtn}
      </div>
    );
  }
  if (kind === "G") {
    return (
      <div className={box}><b>{SPOT_LABEL.G}</b><p className="mt-2">Rank gates fields. Your rank: {RANKS[s.rank]}. Pick the next field, then leave through the east door of the hall.</p>
        {ZONES.map((z) => {
          const ok = canEnterZone(s, z.id);
          return (
            <button key={z.id} disabled={!ok || z.id === s.zone} className={`${btn} disabled:opacity-50`} onClick={() => { for (const e of travel(s, z.id)) logAction(e.type, { ...e }); say(`Next field: ${z.name}. Go through the east door of the hall.`); commit(); close(); }}>
              {z.name} (needs rank {z.minRank} [PLACEHOLDER]){z.id === s.zone ? " [next field]" : !ok ? " [locked]" : ""}
            </button>
          );
        })}
        {closeBtn}
      </div>
    );
  }
  // quest board
  return (
    <div className={box}><b>{SPOT_LABEL.S}</b><p className="mt-2"><b>{TRIAL_QUEST.title}</b></p><p>{TRIAL_QUEST.text}</p>
      <p className="mt-1">Reward: {TRIAL_QUEST.reward.coins} coins, {TRIAL_QUEST.reward.exp} EXP</p>
      {s.flags.questDone ? <p className="mt-2">Done.</p>
        : s.flags.questTaken ? <p className="mt-2">Taken. Go to the field (east, through the door).</p>
        : <button className={btn} onClick={() => { s.flags.questTaken = true; logAction("quest_taken"); addTip(s, "trial"); commit(); close(); }}>Take quest</button>}
      <RankSection s={s} commit={commit} say={say} openMsg={openMsg} btn={btn} />
      {closeBtn}
    </div>
  );
}

function RankSection({ s, commit, say, openMsg, btn }: { s: GameState; commit: () => void; say: (t: string) => void; openMsg: (t: string) => void; btn: string }) {
  const last = s.rank >= RANKS.length - 1;
  const req = rankReq(s.rank);
  const take = (type: "rank" | "special" | "exam", questId?: string) => { if (startQuest(s, type, questId)) { logAction("rank_task_taken", { type, ...(questId ? { questId } : {}) }); commit(); say("Task taken. Go through the east door to the field."); } };
  return (
    <div className="mt-4 border-t border-line pt-2">
      <b>Rank {RANKS[s.rank]}</b>{last ? " (top rank)" : ` → ${RANKS[s.rank + 1]}`}
      {!last && <p className="mt-1">Needs {req.quests} rank quests ({s.rankProgress.quests} done), the special quest ({s.rankProgress.special ? "done" : "not done"}) and the exam ({s.rankProgress.exam ? "passed" : "not passed"}).</p>}
      {s.active && <p className="mt-1">Active: {s.active.type === "rank" ? activeRankQuest(s).title : s.active.type === "special" ? SPECIAL_QUEST.title : EXAM.title}. <button className="underline" onClick={() => { cancelQuest(s); commit(); }}>Cancel</button></p>}
      {!last && !s.active && (
        <>
          {availableRankQuests(s).map((q) => (
            <button key={q.id} className={btn} onClick={() => take("rank", q.id)}>{q.title}: Defeat {rankQuestKills(s, q.id)} {q.target} {q.where}.{q.id !== "pest-control" ? " [DRAFT]" : ""}</button>
          ))}
          {!s.rankProgress.special && <button className={btn} onClick={() => take("special")}>{SPECIAL_QUEST.title}: {SPECIAL_QUEST.text}</button>}
          {!s.rankProgress.exam && <button className={btn} onClick={() => take("exam")}>{EXAM.title}: {EXAM.text}</button>}
        </>
      )}
      {rankUpReady(s) && (
        <button className={`${btn} bg-gold text-ink`} onClick={() => {
          for (const e of rankUp(s)) { logAction(e.type, { ...e }); if (e.type === "rank_up") say(`Rank up! Rank ${e.rank}`); if (e.type === "master_sealed") openMsg(SEAL_TEXT); }
          commit();
        }}>Rank up</button>
      )}
      {!last && !rankUpReady(s) && (
        <button className={`${btn} disabled:opacity-50`} disabled={!canBribe(s)} title={s.active ? "Finish or drop your quest first" : ""} onClick={() => {
          for (const e of bribe(s)) {
            logAction(e.type, { ...e });
            if (e.type === "bribe_caught") say(`Caught! The guild keeps your ${e.coins} coins and your rank stays.`);
            if (e.type === "rank_up") say(`${BRIBE_CLERK} winks. Rank ${e.rank}!`);
            if (e.type === "master_sealed") openMsg(SEAL_TEXT);
            if (e.type === "title_earned") say(`New title: ${titleName(e.id)}`);
          }
          commit();
        }}>Slip {BRIBE_CLERK} {bribePrice(s)} coins to skip the rest of this rank-up ({Math.round(BRIBE_CAUGHT_CHANCE * 100)}% chance you get caught) [DRAFT]</button>
      )}
    </div>
  );
}

function drawField(ctx: CanvasRenderingContext2D, s: GameState) {
  const p = s.player;
  const camX = Math.max(0, Math.min(FIELD_PX_W - W, p.x - W / 2));
  drawFieldBackdrop(ctx, s.zone, camX, W, H);
  ctx.save(); ctx.translate(-Math.round(camX), 0);
  const c0 = Math.floor(camX / FTILE), c1 = Math.min(FIELDS[0][0].length - 1, c0 + Math.ceil(W / FTILE) + 1);
  for (let r = 0; r < FIELD_H; r++) for (let c = c0; c <= c1; c++) {
    const ch = fieldTile(s.zone, c, r);
    if (ch !== ".") drawFieldTile(ctx, ch, c * FTILE, r * FTILE, FTILE, c, r, fieldTile(s.zone, c, r - 1), s.zone);
  }
  drawGuildDoor(ctx, GROUND_TOP);
  const t = performance.now() / 1000;
  for (const m of s.monsters) {
    drawMonster(ctx, m.x, m.y, m.kind ?? "normal", t, m.species);
    const boss = m.kind === "boss", bw = boss ? 48 : 20, by = boss ? m.y - 52 : m.y - 24;
    ctx.fillStyle = "#400"; ctx.fillRect(m.x - bw / 2, by, bw, boss ? 4 : 3);
    ctx.fillStyle = boss ? "#e05050" : "#6c6"; ctx.fillRect(m.x - bw / 2, by, bw * Math.max(0, m.hp) / (m.maxHp ?? MONSTER.hp), boss ? 4 : 3);
    if (boss) { ctx.fillStyle = "#ffd23a"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center"; ctx.fillText(speciesById(m.species).name, m.x, by - 3); ctx.textAlign = "left"; }
  }
  drawPet(ctx, s, t);
  ctx.globalAlpha = p.invuln > 0 && Math.floor(p.invuln * 20) % 2 ? 0.4 : 1;
  drawPlayer(ctx, p.x, p.y + 2, p.facing.x, 0);
  ctx.globalAlpha = 1;
  drawShots(ctx, s);
  if (p.atkFlash > 0 && p.flashRange > 0) {
    const fx = p.facing.x >= 0 ? 1 : -1;
    ctx.fillStyle = "rgba(255,255,120,0.75)";
    ctx.fillRect(fx > 0 ? p.x + 8 : p.x - 8 - p.flashRange, p.y - 6, p.flashRange, 6);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillRect(fx > 0 ? p.x + 8 : p.x - 8 - p.flashRange, p.y - 4, p.flashRange, 2);
  }
  ctx.restore();
}

// The pet that is out: its monster drawn smaller, with a small heart over it.
function drawPet(ctx: CanvasRenderingContext2D, s: GameState, t: number) {
  const pet = activePet(s);
  if (!pet || !s.petPos) return;
  const { x, y } = s.petPos;
  ctx.save(); ctx.translate(x, y); ctx.scale(0.75, 0.75);
  const parts = pet.species.split("+");
  drawMonster(ctx, 0, 0, "normal", t, parts[0]);
  if (parts[1]) { ctx.scale(0.55, 0.55); drawMonster(ctx, 14, -22, "normal", t, parts[1]); } // a bred pet carries a little of its other parent
  ctx.restore();
  ctx.fillStyle = "#ff6b8a"; ctx.fillRect(x - 3, y - 20, 2, 2); ctx.fillRect(x + 1, y - 20, 2, 2); ctx.fillRect(x - 3, y - 18, 6, 2); ctx.fillRect(x - 1, y - 16, 2, 2);
}

// Slice 15 placeholder shot looks: arrow, bullet, magic bolt.
function drawShots(ctx: CanvasRenderingContext2D, s: GameState) {
  for (const sh of s.shots) {
    const sp = Math.hypot(sh.vx, sh.vy) || 1, ux = sh.vx / sp, uy = sh.vy / sp;
    if (sh.mastery === "staff") {
      ctx.fillStyle = "rgba(160,110,255,0.45)"; ctx.fillRect(sh.x - 6, sh.y - 6, 12, 12);
      ctx.fillStyle = "#d8c0ff"; ctx.fillRect(sh.x - 3, sh.y - 3, 6, 6);
    } else if (sh.mastery === "gun") {
      ctx.fillStyle = "#ffe14a"; ctx.fillRect(sh.x - 2, sh.y - 2, 4, 4);
      ctx.fillStyle = "rgba(255,225,74,0.4)"; ctx.fillRect(sh.x - ux * 10 - 1, sh.y - uy * 10 - 1, 2 + Math.abs(ux) * 8, 2 + Math.abs(uy) * 8);
    } else {
      ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(sh.x - ux * 12, sh.y - uy * 12); ctx.lineTo(sh.x, sh.y); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = "#ddd"; ctx.fillRect(sh.x - 2, sh.y - 2, 4, 4);
    }
  }
}

function draw(ctx: CanvasRenderingContext2D, s: GameState) {
  const GRID = GRIDS[s.zone] ?? GRIDS[0];
  if (artReady()) { // the pixel art from Samuel's Canva designs
    const t = performance.now() / 1000;
    if (s.mode === "field") drawFieldArt(ctx, s, Math.max(0, Math.min(FIELD_PX_W - W, s.player.x - W / 2)), W, H, t);
    else drawHallArt(ctx, s, GRID, TILE, W, H, t, s.sealed ? 0.28 * (1 - guildProgress(s)) : 0);
    return;
  }
  if (s.mode === "field") { drawField(ctx, s); return; }
  for (let r = 0; r < MAP_H; r++) for (let c = 0; c < MAP_W; c++) {
    drawTile(ctx, GRID[r][c], c, r, TILE, s.sealed);
  }
  if (s.sealed) { // damaged guild hall, repaired as staff are hired
    ctx.fillStyle = `rgba(150,30,30,${0.28 * (1 - guildProgress(s))})`;
    ctx.fillRect(0, 0, W, H);
  }
  for (const m of s.monsters) {
    drawMonster(ctx, m.x, m.y, m.kind ?? "normal", performance.now() / 1000, m.species);
    ctx.fillStyle = "#400"; ctx.fillRect(m.x - 10, m.y - 22, 20, 3);
    ctx.fillStyle = "#6c6"; ctx.fillRect(m.x - 10, m.y - 22, 20 * Math.max(0, m.hp) / (m.maxHp ?? MONSTER.hp), 3);
  }
  const p = s.player;
  drawPet(ctx, s, performance.now() / 1000);
  ctx.globalAlpha = p.invuln > 0 && Math.floor(p.invuln * 20) % 2 ? 0.4 : 1;
  drawPlayer(ctx, p.x, p.y, p.facing.x, p.facing.y);
  ctx.globalAlpha = 1;
  drawShots(ctx, s);
  if (p.atkFlash > 0 && p.flashRange > 0) {
    ctx.strokeStyle = "#ff6"; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.facing.x * p.flashRange, p.y + p.facing.y * p.flashRange); ctx.stroke(); ctx.lineWidth = 1;
  }
}

// Slice 22: professions. Everything here is a DRAFT (names, pay, cooldowns, homes).
function JobsPanel({ s, commit, say }: { s: GameState; commit: () => void; say: (t: string) => void }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const run = (events: GameEvent[]) => {
    for (const e of events) {
      logAction(e.type, { ...e });
      const job = (id: string) => PROFESSIONS.find((p) => p.id === id)?.name;
      if (e.type === "prof_work") say(`+${e.coins} coins from your ${job(e.id)} shift. ${e.note}`.trim());
      if (e.type === "prof_level_up") say(`${job(e.id)} level ${e.level}`);
      if (e.type === "rent_collected") say(`Collected ${e.coins} coins of rent`);
      if (e.type === "property_bought") say(`You bought the ${PROPERTIES.find((p) => p.id === e.id)?.name}`);
      if (e.type === "property_sold") say(`Sold the ${PROPERTIES.find((p) => p.id === e.id)?.name} for ${e.coins} coins`);
    }
    if (events.length) commit();
  };
  const due = rentDue(s);
  return (
    <>
      <b>Jobs</b> <span className="text-muted">(earn coins without fighting; each job has its own level up to {PROF_CAP} and pays more as it grows; shifts rest in real time [DRAFT])</span>
      {PROFESSIONS.map((p) => {
        const st = s.professions[p.id], wait = profWait(s, p.id);
        return (
          <div key={p.id} className="mt-2 rounded bg-panel-2 px-2 py-1">
            <div className="flex justify-between"><span>{p.name} at {p.shop}</span><span>Lv {st.level}/{PROF_CAP} ({st.level >= PROF_CAP ? "max" : `${st.xp}/${profXpNeeded(st.level)}`})</span></div>
            <div className="text-xs text-muted">{p.text}</div>
            <button className="mt-1 rounded bg-line px-2 py-0.5 text-xs disabled:opacity-50" disabled={wait > 0} onClick={() => run(workShift(s, p.id))}>{p.work} (+{profPay(s, p.id)} coins){wait > 0 ? ` · ready in ${wait}s` : ""}</button>
          </div>
        );
      })}
      <p className="mt-3"><b>Shady Acres listings</b> <span className="text-muted">(homes pay rent by the hour, even offline, up to {RENT_CAP_HOURS} hours; sell for the price plus a Property Seller profit)</span></p>
      <button className="mt-1 rounded bg-gold px-2 py-0.5 text-xs text-ink disabled:opacity-50" disabled={due <= 0} onClick={() => run(collectRent(s))}>Collect rent ({due} coins waiting)</button>
      {PROPERTIES.map((pr) => {
        const owned = !!s.properties[pr.id];
        return (
          <div key={pr.id} className="mt-1 flex items-center justify-between rounded bg-panel-2 px-2 py-1">
            <span>{pr.name} <span className="text-xs text-muted">({pr.rentPerHour} coins an hour)</span></span>
            {owned
              ? <button className="rounded bg-line px-2 py-0.5 text-xs" onClick={() => run(sellProperty(s, pr.id))}>Sell ({flipPrice(s, pr.id)})</button>
              : <button className="rounded bg-line px-2 py-0.5 text-xs disabled:opacity-50" disabled={s.player.coins < pr.cost} onClick={() => run(buyProperty(s, pr.id))}>Buy ({pr.cost})</button>}
          </div>
        );
      })}
    </>
  );
}

// Slice 29: the game's name and a title screen (the link and repo keep their names).
export const GAME_NAME = "Rank F Rising";
export const GAME_TAGLINE = "Rebuild the guild. Climb from F to SSS. Unseal the master.";
function TitleScreen({ s, onStart }: { s: GameState; onStart: () => void }) {
  const fresh = s.player.level === 1 && s.player.exp === 0 && s.rank === 0 && !s.flags.registered;
  return (
    <div className="title-screen fixed inset-0 z-40 flex flex-col items-center justify-center gap-5 bg-ink/95 p-6 text-center">
      <div className="text-xs tracking-[0.4em] text-muted">A GUILD MASTER STORY</div>
      <h1 className="title-logo text-5xl leading-none text-gold sm:text-7xl">{GAME_NAME}</h1>
      <p className="max-w-md text-sm text-text">{GAME_TAGLINE}</p>
      <button autoFocus onClick={onStart} className="rounded border-2 border-ink bg-gold px-8 py-3 text-lg font-semibold text-ink shadow-[0_4px_0_#0c0818]">
        {fresh ? "Start" : "Continue"}
      </button>
      {!fresh && <p className="text-xs text-muted">Level {s.player.level} · Rank {RANKS[s.rank]} ({RANK_NAMES[s.rank]}) · {s.player.coins} coins</p>}
      <p className="text-[10px] text-muted">Tap or press Enter. Sound and music start when you play.</p>
    </div>
  );
}
