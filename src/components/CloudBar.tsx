"use client";
// Slice 16: online save panel. The game keeps working offline; this only adds an online copy once signed in.
import { useCallback, useEffect, useRef, useState } from "react";
import { claimSeasonalTitle, fetchSeasonCounts, chancesLeft, cloud, compareSaves, fetchCloudSave, needsPush, pushCloudSave, saveSummary, sendSignInLink, signOut, type CloudSave } from "@/game/cloud";
import { localSavedAt, logAction, migrate, saveJson, saveState } from "@/game/save";
import { applySeasonClaim, rollSeason, type GameState } from "@/game/engine";
import { SEASONAL_TITLES } from "@/game/content";

type Props = { getState: () => GameState | null; replaceState: (s: GameState) => void; commit: () => void };
const PUSH_EVERY_MS = 20000;

export default function CloudBar({ getState, replaceState, commit }: Props) {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [choice, setChoice] = useState<CloudSave | null>(null);
  const [ready, setReady] = useState(false); // true once local and online saves agree on which one to keep
  const [lastUpload, setLastUpload] = useState<number | null>(null);
  const lastPushed = useRef<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [claiming, setClaiming] = useState(false);

  const push = useCallback(async (force = false) => {
    const s = getState();
    if (!user || !s || !ready) return;
    const json = saveJson(s);
    if (!force && !needsPush(lastPushed.current, json)) return;
    try {
      await pushCloudSave(user.id, JSON.parse(json), localSavedAt() ?? Date.now());
      lastPushed.current = json; setLastUpload(Date.now()); setMsg("");
    } catch {
      setMsg("Could not reach the online save. Your game is still saved on this device, and I will try again.");
    }
  }, [getState, user, ready]);

  // Follow the sign-in state (also picks up the email link when the page opens from it).
  useEffect(() => {
    const c = cloud();
    if (!c) return;
    c.auth.getSession().then(({ data }) => { const u = data.session?.user; setUser(u ? { id: u.id, email: u.email ?? "" } : null); });
    const { data } = c.auth.onAuthStateChange((_e, session) => {
      const u = session?.user;
      setUser(u ? { id: u.id, email: u.email ?? "" } : null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // After sign-in: compare this device's save with the online one.
  useEffect(() => {
    if (!user) { setReady(false); setChoice(null); lastPushed.current = null; return; }
    let gone = false;
    (async () => {
      const s = getState();
      if (!s) return;
      try {
        const online = await fetchCloudSave(user.id);
        if (gone) return;
        const how = compareSaves(saveJson(s), localSavedAt() ?? 0, online);
        if (how === "choose") { setChoice(online); return; }
        if (how === "same") lastPushed.current = saveJson(s);
        setReady(true);
        logAction("cloud_signed_in", { how });
      } catch {
        if (!gone) setMsg("Signed in, but the online save could not be read. Playing on this device for now.");
      }
    })();
    return () => { gone = true; };
  }, [user, getState]);

  useEffect(() => { if (ready) push(); }, [ready, push]);

  // Seasonal titles: chances left this season.
  const s0 = getState();
  const earnedKey = s0?.season?.earned.join(",") ?? "";
  useEffect(() => {
    const st = getState();
    if (!user || !ready || !st) return;
    rollSeason(st);
    fetchSeasonCounts(st.season.id).then(setCounts).catch(() => undefined);
  }, [user, ready, getState, earnedKey]);

  const claim = useCallback(async (title: string) => {
    const st = getState();
    if (!st || claiming) return;
    setClaiming(true);
    rollSeason(st);
    try {
      await push(true); // slice 28: the server checks the online save, so send the newest one first
      const { result, remaining } = await claimSeasonalTitle(st.season.id, title);
      setMsg(applySeasonClaim(st, title, result, remaining));
      logAction("seasonal_claim", { title, result });
      commit(); push(true);
      fetchSeasonCounts(st.season.id).then(setCounts).catch(() => undefined);
    } catch {
      setMsg("Could not reach the server to claim. Your title stays ready to claim; try again in a moment.");
    } finally { setClaiming(false); }
  }, [getState, claiming, commit, push]);

  useEffect(() => {
    if (!ready) return;
    const t = setInterval(() => { push(); }, PUSH_EVERY_MS);
    const hide = () => { if (document.visibilityState === "hidden") push(); };
    document.addEventListener("visibilitychange", hide);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", hide); };
  }, [ready, push]);

  const s = getState();
  const box = "rounded bg-panel p-2 text-xs";
  const btn = "rounded bg-panel-2 px-2 py-1";

  if (choice && s) {
    return (
      <div className={box}>
        <b>You have two saves.</b> Pick the one to keep. The other one is replaced.
        <div className="mt-2 flex flex-col gap-1">
          <button className={btn} onClick={() => {
            const loaded = migrate(choice.save);
            replaceState(loaded); saveState(loaded);
            lastPushed.current = saveJson(loaded); logAction("cloud_choice", { kept: "online" });
            setChoice(null); setReady(true);
          }}>Use the online save ({saveSummary(choice.save, choice.savedAt)})</button>
          <button className={btn} onClick={() => { logAction("cloud_choice", { kept: "device" }); setChoice(null); setReady(true); }}>
            Keep this device&apos;s save ({saveSummary(s, localSavedAt())})
          </button>
        </div>
      </div>
    );
  }

  if (user) {
    const earned = s?.season?.earned ?? [];
    return (
      <div className={box}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>Online save on for {user.email}.{lastUpload ? ` Last upload ${new Date(lastUpload).toLocaleTimeString()}.` : ""} {msg}</span>
          <span className="flex gap-2">
            <button className={btn} onClick={() => push(true)}>Save online now</button>
            <button className={btn} onClick={async () => { await push(true); await signOut(); setMsg(""); }}>Sign out</button>
          </span>
        </div>
        {ready && earned.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <b>Seasonal titles to claim:</b>
            {earned.map((id) => {
              const t = SEASONAL_TITLES.find((x) => x.id === id);
              const left = chancesLeft(counts, id);
              return <button key={id} disabled={claiming} className={`${btn} bg-gold text-ink disabled:opacity-50`} onClick={() => claim(id)}>Claim {t?.name ?? id} ({left > 0 ? `${left} chances left` : "fully claimed"})</button>;
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={box}>
      <b>Online save</b> <span className="text-muted">(optional; the game always saves on this device)</span>
      {(s?.season?.earned.length ?? 0) > 0 && <p className="mt-1">You have {s!.season.earned.length} seasonal title{s!.season.earned.length === 1 ? "" : "s"} ready. Sign in to claim {s!.season.earned.length === 1 ? "it" : "them"} online, while chances last.</p>}
      <form className="mt-1 flex flex-wrap gap-2" onSubmit={async (e) => {
        e.preventDefault();
        if (!email.includes("@")) { setMsg("Type your email first."); return; }
        setMsg("Sending...");
        const err = await sendSignInLink(email);
        setMsg(err ? `Could not send the link: ${err}` : "Check your email and open the link on this device to turn on online save.");
      }}>
        <input className="min-w-0 flex-1 rounded bg-panel-2 px-2 py-1" type="email" placeholder="your email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className={btn} type="submit">Send sign-in link</button>
      </form>
      {msg && <p className="mt-1">{msg}</p>}
    </div>
  );
}
