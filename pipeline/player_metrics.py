"""Deterministic per-minute, shooting, Game Score, and Estimated Win Shares metrics."""

from __future__ import annotations

VALID_POS_SLOTS = ("PG", "SG", "SF", "PF", "C")


def compute_total_game_score(p: dict) -> float:
    """Compute cumulative Hollinger Game Score from raw player box totals."""
    pts = float(p.get("pts") or 0)
    fgm = float(p.get("fgm") or 0)
    fga = float(p.get("fga") or 0)
    ftm = float(p.get("ftm") or 0)
    fta = float(p.get("fta") or 0)
    oreb = float(p.get("oreb") or 0)
    dreb = float(p.get("dreb") or 0)
    reb = float(p.get("reb") or 0)
    if oreb == 0.0 and dreb == 0.0 and reb > 0.0:
        dreb = reb
    stl = float(p.get("stl") or 0)
    ast = float(p.get("ast_box") or 0)
    blk = float(p.get("blk") or 0)
    pf = float(p.get("pf") or 0)
    tov = float(p.get("tov") or 0)
    return (
        pts
        + 0.4 * fgm
        - 0.7 * fga
        - 0.4 * max(fta - ftm, 0.0)
        + 0.7 * oreb
        + 0.3 * dreb
        + stl
        + 0.7 * ast
        + 0.7 * blk
        - 0.4 * pf
        - tov
    )


def assign_pos_slot(p: dict) -> str:
    """Map raw position labels plus per-minute rate signals to PG/SG/SF/PF/C."""
    raw = str(p.get("position") or "").upper().strip()
    if raw in VALID_POS_SLOTS:
        return raw

    mins = max(float(p.get("minutes") or 0.0), 1.0)
    ast_pm = float(p.get("ast_box") or 0) / mins
    reb_pm = float(p.get("reb") or 0) / mins
    blk_pm = float(p.get("blk") or 0) / mins
    fg3a_pm = float(p.get("fg3a") or 0) / mins

    if "PG" in raw and "SG" not in raw:
        return "PG"
    if raw in ("F/C", "C/F", "PF/C", "C/PF", "FC"):
        return "C" if (blk_pm >= 0.025 or reb_pm >= 0.22) else "PF"
    if raw in ("G/F", "F/G", "SG/SF", "SF/SG", "GF", "FG"):
        if ast_pm >= 0.115:
            return "PG"
        if reb_pm >= 0.15 or fg3a_pm < 0.14:
            return "SF"
        return "SG"
    if "C" in raw and "PF" not in raw and "F" not in raw:
        return "C"
    if raw in ("G", "G/SG", "SG/G", "G/PG", "PG/G", "PG/SG", "SG/PG"):
        if ast_pm >= 0.11:
            return "PG"
        if reb_pm >= 0.175 and fg3a_pm < 0.18:
            return "SF"
        return "SG"
    if raw in ("F", "SF/PF", "PF/SF"):
        if (reb_pm >= 0.235 and fg3a_pm < 0.10) or blk_pm >= 0.03:
            return "C"
        if fg3a_pm >= 0.135 or reb_pm < 0.185:
            return "SF"
        return "PF"

    if blk_pm >= 0.03 or reb_pm >= 0.25:
        return "C"
    if ast_pm >= 0.11:
        return "PG"
    if reb_pm >= 0.18:
        return "PF"
    if fg3a_pm >= 0.14 or ast_pm >= 0.06:
        return "SG"
    return "SF"


def enrich_team_players(team_dict: dict) -> dict:
    """Attach per-minute, shooting, Game Score, Win Shares, and pos_slot to every player."""
    players = team_dict.get("players") or []
    team_wins = float(team_dict.get("wins") or 0)

    weights: list[float] = []
    for p in players:
        total_gs = compute_total_game_score(p)
        weights.append(max(total_gs, 0.0))
        games = max(int(p.get("games") or 0), 1)
        mins = float(p.get("minutes") or 0.0)

        p["pts_per_min"] = round(float(p.get("pts") or 0) / mins, 3) if mins > 0 else 0.0
        p["ast_per_min"] = round(float(p.get("ast_box") or 0) / mins, 3) if mins > 0 else 0.0
        p["reb_per_min"] = round(float(p.get("reb") or 0) / mins, 3) if mins > 0 else 0.0

        p["ppg"] = round(float(p.get("pts") or 0) / games, 1)
        p["rpg"] = round(float(p.get("reb") or 0) / games, 1)
        p["apg"] = round(float(p.get("ast_box") or 0) / games, 1)
        p["spg"] = round(float(p.get("stl") or 0) / games, 1)
        p["bpg"] = round(float(p.get("blk") or 0) / games, 1)

        fgm = float(p.get("fgm") or 0)
        fga = float(p.get("fga") or 0)
        fg3m = float(p.get("fg3m") or 0)
        fg3a = float(p.get("fg3a") or 0)
        fta = float(p.get("fta") or 0)
        pts = float(p.get("pts") or 0)

        p["fg_pct"] = round(fgm / fga, 3) if fga > 0 else 0.0
        p["fg3_pct"] = round(fg3m / fg3a, 3) if fg3a > 0 else 0.0
        ts_denom = 2.0 * (fga + 0.44 * fta)
        p["ts_pct"] = round(pts / ts_denom, 3) if ts_denom > 0 else 0.0

        p["game_score_pg"] = round(total_gs / games, 1)
        p["pos_slot"] = assign_pos_slot(p)

    total_weight = sum(weights)
    for p, w in zip(players, weights):
        mins = float(p.get("minutes") or 0.0)
        if total_weight > 0 and team_wins > 0:
            ws = team_wins * (w / total_weight)
        else:
            ws = 0.0
        p["win_shares"] = round(ws, 2)
        p["ws_per_40"] = round(ws / (mins / 40.0), 2) if mins > 0 else 0.0

    return team_dict
