"""Courtflow extractor: NBL teams, players, assist networks and shot origins as compact JSON.
Reads ESPN-layout game summaries and official NBL (Rosetta) match files, keeps on-court fields
only, links each field-goal assist to its made shot and maps shots to one half-court frame.
Usage: python -m pipeline.extract_courtflow --espn-dir D --rosetta-dir D [--rosetta-dir D] --out F
"""

from __future__ import annotations

import argparse
import gzip
import json
import os
import re
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

from pipeline.config import DEFAULT_SEASON, NBL_SEASONS, NBL_TEAMS, is_kiwi_player

ESPN_KEEP = {"header", "boxscore", "plays", "format", "gameInfo"}
RIM_FT, HALF_LEN_FT, WIDTH_FT = 5.17, 45.93, 50.0  # FIBA rim offset and half-court length
ASSIST_TEXT = re.compile(r"^(?P<scorer>.+?) makes .*\((?P<passer>.+?) assists\)")
EDGE_SUMS = ("count", "pts_generated", "two_pt", "three_pt", "shots")
CANONICAL_NAME_MAP = {"rob loe": "Robert Loe", "finn delany": "Finn Delaney"}


def canonical_name(name: str) -> str:
    cleaned = " ".join(name.strip().split())
    return CANONICAL_NAME_MAP.get(cleaned.lower(), cleaned)


def team_code(name: str) -> str | None:
    return next((str(t["code"]) for t in NBL_TEAMS if str(t["short_name"]).lower() in name.lower()),
                None)


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def clamp(v: float) -> float:
    return round(min(100.0, max(0.0, v)), 1)


def espn_xy(c: dict | None) -> tuple[float, float] | None:  # x: ft across (0-50), y: ft from rim
    if not c or c.get("x") is None or abs(c["x"]) > 1000 or abs(c.get("y", 1e9)) > 1000:
        return None
    return clamp(c["x"] / WIDTH_FT * 100), clamp((c["y"] + RIM_FT) / HALF_LEN_FT * 100)


def rosetta_xy(c: dict | None) -> tuple[float, float] | None:  # x: % length, y: % width
    if not c or "x" not in c:
        return None
    x, y = float(c["x"]), float(c["y"])
    if x > 50:  # far end: rotate 180 degrees so every shot faces the same basket
        x, y = 100 - x, 100 - y
    return clamp(y), clamp(x * 2)


def minutes(v: object) -> float:
    s = str(v or "0")
    if ":" in s:
        return int(s.split(":")[0]) + int(s.split(":")[1]) / 60
    return float(s) if s.replace(".", "", 1).isdigit() else 0.0


class Season:
    def __init__(self, name: str):
        self.name, self.sources, self.seen = name, set(), set()
        self.games = self.events = self.box_ast = self.linked = self.fg_ast_events = 0
        self.ft_ast = self.fga = self.fga_xy = self.checks_ok = self.checks = self.dropped = 0
        self.teams = defaultdict(lambda: {"games": 0, "wins": 0, "losses": 0})
        self.players, self.edges = {}, {}  # keyed (team, player) and (team, from, to)

    def player(self, code: str, name: str, jersey: object = "", pos: object = "") -> dict:
        name = canonical_name(name)
        key = (code, slug(name))
        if key not in self.players:
            self.players[key] = {
                "id": key[1], "name": name, "short_name": name.split(" ")[-1],
                "jersey": str(jersey or ""), "position": str(pos or ""),
                "is_kiwi": is_kiwi_player(name), "games": 0, "minutes": 0.0, "pts": 0,
                "ast_box": 0, "ast_given_linked": 0, "ast_received_linked": 0, "fg3m": 0,
                "reb": 0, "oreb": 0, "dreb": 0, "stl": 0, "blk": 0, "tov": 0,
                "fgm": 0, "fga": 0, "fg3a": 0, "ftm": 0, "fta": 0, "pf": 0, "plus_minus": 0}
        return self.players[key]

    def box(
        self, code: str, name: str, jersey, pos, mins, pts, ast, fg3m, *,
        reb=0, oreb=0, dreb=0, stl=0, blk=0, tov=0,
        fgm=0, fga=0, fg3a=0, ftm=0, fta=0, pf=0, plus_minus=0,
    ) -> None:
        p = self.player(code, name, jersey, pos)
        p["games"] += 1
        p["minutes"] += minutes(mins)
        for field, v in (
            ("pts", pts), ("ast_box", ast), ("fg3m", fg3m),
            ("reb", reb), ("oreb", oreb), ("dreb", dreb),
            ("stl", stl), ("blk", blk), ("tov", tov),
            ("fgm", fgm), ("fga", fga), ("fg3a", fg3a),
            ("ftm", ftm), ("fta", fta), ("pf", pf), ("plus_minus", plus_minus),
        ):
            p[field] += int(v or 0)
        self.box_ast += int(ast or 0)

    def result(self, scores: dict[str, int], source: str, key: tuple) -> None:
        self.seen.add(key)
        self.games += 1
        self.sources.add(source)
        (a, sa), (b, sb) = scores.items()
        for code, mine, theirs in ((a, sa, sb), (b, sb, sa)):
            self.teams[code]["games"] += 1
            self.teams[code]["wins" if mine > theirs else "losses"] += 1

    def link(self, code: str, passer: str, scorer: str, pts: int, xy, q: int) -> None:
        passer, scorer = canonical_name(passer), canonical_name(scorer)
        if slug(passer) == slug(scorer):  # source glitch: nobody can assist their own shot
            return
        self.linked += 1
        self.player(code, passer)["ast_given_linked"] += 1
        self.player(code, scorer)["ast_received_linked"] += 1
        e = self.edges.setdefault((code, slug(passer), slug(scorer)), {
            "from": slug(passer), "to": slug(scorer), "count": 0, "pts_generated": 0,
            "two_pt": 0, "three_pt": 0, "shots": []})
        kind = "three_pt" if pts == 3 else "two_pt"
        for field, v in (("count", 1), ("pts_generated", pts), (kind, 1)):
            e[field] += v
        if xy:
            e["shots"].append({"x": xy[0], "y": xy[1], "pts": pts, "q": q})


def _made_att(raw: object) -> tuple[int, int]:
    """Parse 'M-A' shooting splits cleanly into (made, attempted)."""
    text = str(raw or "0-0").strip()
    if "-" in text:
        left, right = text.split("-", 1)
        return (int(left) if left.isdigit() else 0, int(right) if right.isdigit() else 0)
    return (int(text) if text.isdigit() else 0, 0)


def _stat_int(st: list, ix: dict[str, int], key: str) -> int:
    pos = ix.get(key)
    if pos is None or pos >= len(st):
        return 0
    val = str(st[pos] or "0").strip()
    try:
        return int(float(val))
    except ValueError:
        return 0


def load_espn(path: Path, s: Season, need_plays: bool) -> None:
    raw = json.load(gzip.open(path))
    d = {k: v for k, v in raw.items() if k in ESPN_KEEP}
    comp = d["header"]["competitions"][0]
    codes = {c["team"]["id"]: team_code(c["team"]["displayName"]) for c in comp["competitors"]}
    scores = {codes[c["team"]["id"]]: int(c["score"]) for c in comp["competitors"]}
    key = (comp["date"][:10], frozenset(scores))
    if None in scores or key in s.seen or need_plays != bool(d.get("plays")):
        return
    s.dropped += len(raw) - len(d)
    s.result(scores, "espn_summary", key)
    box_pts, names, roster = defaultdict(int), {}, defaultdict(set)
    for side in d["boxscore"].get("players", []):
        code = team_code(side["team"]["displayName"])
        block = side["statistics"][0]
        ix = {k: i for i, k in enumerate(block.get("labels") or block.get("names"))}
        for a in block["athletes"]:
            ath, st = a["athlete"], a.get("stats")
            if a.get("didNotPlay") or not st:
                continue
            name = names[ath.get("id")] = ath.get("displayName") or ath.get("shortName", "?")
            roster[code].add(slug(name))
            fgm, fga = _made_att(st[ix["FG"]] if "FG" in ix else "0-0")
            fg3m, fg3a = _made_att(st[ix["3PT"]] if "3PT" in ix else "0-0")
            ftm, fta = _made_att(st[ix["FT"]] if "FT" in ix else "0-0")
            pts = _stat_int(st, ix, "PTS")
            s.box(
                code, name, ath.get("jersey"), (ath.get("position") or {}).get("abbreviation"),
                st[ix["MIN"]], pts, _stat_int(st, ix, "AST"), fg3m,
                reb=_stat_int(st, ix, "REB"),
                oreb=_stat_int(st, ix, "OREB"),
                dreb=_stat_int(st, ix, "DREB"),
                stl=_stat_int(st, ix, "STL"),
                blk=_stat_int(st, ix, "BLK"),
                tov=_stat_int(st, ix, "TO"),
                fgm=fgm,
                fga=fga,
                fg3a=fg3a,
                ftm=ftm,
                fta=fta,
                pf=_stat_int(st, ix, "PF"),
                plus_minus=_stat_int(st, ix, "+/-"),
            )
            box_pts[code] += pts
    plays = d.get("plays") or []
    home = next(codes[c["team"]["id"]] for c in comp["competitors"] if c["homeAway"] == "home")
    s.events += len(plays)
    s.checks += 1
    s.checks_ok += dict(box_pts) == scores and (not plays or plays[-1]["homeScore"] == scores[home])
    for p in plays:
        if not p.get("shootingPlay") or "Free Throw" in p["type"]["text"]:
            continue
        xy = espn_xy(p.get("coordinate"))
        s.fga, s.fga_xy = s.fga + 1, s.fga_xy + (xy is not None)
        hit = ASSIST_TEXT.match(p.get("text", "")) if p.get("scoringPlay") else None
        code = codes.get((p.get("team") or {}).get("id"))
        ids = [x["athlete"].get("id") for x in p.get("participants") or []][:2]
        if hit and len(ids) == 2 and all(i in names for i in ids):  # ids beat text spellings
            hit = {"scorer": names[ids[0]], "passer": names[ids[1]]}
        if hit and code:
            s.fg_ast_events += 1
            if {slug(hit["scorer"]), slug(hit["passer"])} <= roster[code]:  # same-team box only
                s.link(code, hit["passer"], hit["scorer"], int(p["scoreValue"]), xy,
                       int(p["period"]["number"]))


def load_rosetta(path: Path, s: Season) -> None:
    m = json.load(gzip.open(path))["data"][0]
    if m["season"]["competition"]["name"] != "NBL" or m["match_status"] != "complete":
        return
    home, away = team_code(m["home_team"]["name"]), team_code(m["away_team"]["name"])
    scores = {home: int(m["home_score"]), away: int(m["away_score"])}
    key = (m["start_time"][:10], frozenset(scores))
    if None in scores or key in s.seen:
        return
    s.result(scores, "nbl_rosetta", key)
    box_pts: dict[str, int] = defaultdict(int)
    for ps in (x for x in m["player_match_statistics"] if x.get("participated")):
        code = team_code(ps["team"]["name"])
        s.box(
            code, ps["player"]["full_name"], ps.get("jersey_number"), ps.get("playing_position"),
            ps.get("minutes"), ps.get("points"), ps.get("assists"), ps.get("three_points_made"),
            reb=ps.get("rebounds"),
            oreb=ps.get("offensive_rebounds"),
            dreb=ps.get("defensive_rebounds"),
            stl=ps.get("steals"),
            blk=ps.get("blocks"),
            tov=ps.get("turnovers"),
            fgm=ps.get("field_goals_made"),
            fga=ps.get("field_goals_attempted"),
            fg3a=ps.get("three_points_attempted"),
            ftm=ps.get("free_throws_made"),
            fta=ps.get("free_throws_attempted"),
            pf=ps.get("personal_fouls"),
            plus_minus=ps.get("plus_minus"),
        )
        box_pts[code] += int(ps.get("points") or 0)
    ev = sorted(m["play_by_play"], key=lambda e: e["action_id"])
    s.events, s.checks, s.checks_ok = s.events + len(ev), s.checks + 1, s.checks_ok + (
        dict(box_pts) == scores)

    def made(e: dict, tid: str, pid: str, kinds=("2pt", "3pt", "freeThrow")) -> bool:
        return (e["action_type"] in kinds and bool(e.get("success")) and bool(e.get("player"))
                and (e.get("team") or {}).get("id") == tid and e.get("personId") != pid)

    for i, e in enumerate(ev):
        if e["action_type"] in ("2pt", "3pt"):
            s.fga, s.fga_xy = s.fga + 1, s.fga_xy + (rosetta_xy(e.get("coordinates")) is not None)
        if e["action_type"] != "assist" or not e.get("player"):
            continue
        tid, pid = (e.get("team") or {}).get("id"), e.get("personId")
        back = [x for x in ev[max(0, i - 8):i] if made(x, tid, pid)]
        if back and back[-1]["action_type"] == "freeThrow":
            s.ft_ast += 1  # assist credited on a shooting foul: no shot location to draw
            continue
        s.fg_ast_events += 1
        fwd = [x for x in ev[i + 1:i + 7] if made(x, tid, pid, ("2pt", "3pt"))]
        shot = back[-1] if back else (fwd[0] if fwd else None)
        if shot:
            s.link(team_code(e["team"]["name"]), e["player"]["full_name"],
                   shot["player"]["full_name"], 3 if shot["action_type"] == "3pt" else 2,
                   rosetta_xy(shot.get("coordinates")), int(shot["period"]))


def team_json(s: Season, code: str) -> dict:
    """Fold play-text names into their box-score record (same team, same surname)."""
    roster, alias, edges = {k[1]: p for k, p in s.players.items() if k[0] == code}, {}, {}
    for pid, p in roster.items():
        same = [q for q in roster.values() if q["games"] and q["short_name"] == p["short_name"]]
        if not p["games"] and len(same) == 1:
            q, alias[pid] = same[0], same[0]["id"]
            q["ast_given_linked"] += p["ast_given_linked"]
            q["ast_received_linked"] += p["ast_received_linked"]
            q["name"] = p["name"] if " " not in q["name"] else q["name"]
    for (c, a, b), e in s.edges.items():
        if c == code:
            k = (alias.get(a, a), alias.get(b, b))
            m = edges.setdefault(k, {"from": k[0], "to": k[1], "count": 0, "pts_generated": 0,
                                     "two_pt": 0, "three_pt": 0, "shots": []})
            for f in EDGE_SUMS:
                m[f] += e[f]
    from pipeline.player_metrics import enrich_team_players
    players = sorted((dict(p, minutes=round(p["minutes"], 1))
                      for p in roster.values() if p["games"]), key=lambda p: -p["minutes"])
    ranked = sorted(edges.values(), key=lambda e: -e["count"])
    team = dict(s.teams[code], total_linked_assists=sum(e["count"] for e in ranked),
                players=players, edges=ranked)
    return enrich_team_players(team)


def quality(s: Season) -> dict:
    return {"season": s.name, "source": "+".join(sorted(s.sources)), "games": s.games,
            "events": s.events, "box_assists": s.box_ast, "linked_assists": s.linked,
            "assist_linkage_pct": round(100 * s.linked / max(1, s.fg_ast_events), 1),
            "box_assist_coverage_pct": round(100 * s.linked / max(1, s.box_ast), 1),
            "fg_assist_events": s.fg_ast_events, "ft_assists_no_shot": s.ft_ast,
            "valid_shot_coords_pct": round(100 * s.fga_xy / max(1, s.fga), 1),
            "checksums_passed": s.checks_ok, "checksums_run": s.checks,
            "third_party_commercial_blocks_dropped": s.dropped}


def build(espn_dir: Path | None, rosetta_dirs: list[Path]) -> dict:
    seasons = [Season(name) for name in NBL_SEASONS]
    for s in seasons:
        espn = sorted((espn_dir / s.name).glob("*.json.gz")) if espn_dir else []
        for f in espn:  # pass 1: games with full play-by-play
            load_espn(f, s, need_plays=True)
        for root in rosetta_dirs:  # pass 2: official match files fill the gaps
            for f in sorted((root / s.name).glob("[!_]*.json.gz")):
                load_rosetta(f, s)
        for f in espn:  # pass 3: box-score-only games nobody else covered
            load_espn(f, s, need_plays=False)
    return {
        "meta": {
            "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "league": "NBL (Trans-Tasman)", "seasons": list(NBL_SEASONS),
            "default_season": DEFAULT_SEASON, "total_games": sum(s.games for s in seasons),
            "total_events_processed": sum(s.events for s in seasons),
            "breakers_games": sum(s.teams["NZB"]["games"] for s in seasons),
            "shot_frame": "half court: x 0-100 sideline to sideline, y 0-100 baseline to halfway",
            "data_quality": {"checksums_passed": sum(s.checks_ok for s in seasons),
                             "checksums_run": sum(s.checks for s in seasons),
                             "by_season": [quality(s) for s in seasons]}},
        "teams": NBL_TEAMS,
        "by_season": {s.name: {"games": s.games, "teams": {str(t["code"]): team_json(
            s, str(t["code"])) for t in NBL_TEAMS}} for s in seasons},
    }


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--espn-dir", type=Path, default=os.environ.get("COURTFLOW_ESPN_DIR"))
    ap.add_argument("--rosetta-dir", type=Path, action="append", default=None)
    ap.add_argument("--out", type=Path, default=Path("web/data/courtflow_nbl.json"))
    a = ap.parse_args()
    env = os.environ.get("COURTFLOW_ROSETTA_DIRS", "")
    out = build(a.espn_dir, a.rosetta_dir or [Path(p) for p in env.split(os.pathsep) if p])
    a.out.parent.mkdir(parents=True, exist_ok=True)
    a.out.write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False))
    print(f"wrote {a.out} ({a.out.stat().st_size / 1e6:.2f} MB)",
          *out["meta"]["data_quality"]["by_season"], sep="\n")


if __name__ == "__main__":
    main()
