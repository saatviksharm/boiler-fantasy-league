// Requirement 2: choose filters, then show matching players and statistics.
// The report itself comes from the stored procedure PlayerReport.
import { useEffect, useState } from "react";
import { api, loadLookups } from "./api";

const NO_FILTERS = {
  team_id: "",
  position_code: "",
  pro_team_id: "",
  min_points: "",
  max_points: "",
  min_rank: "",
  max_rank: "",
};

export default function ReportPage() {
  const [lookups, setLookups] = useState({ positions: [], proTeams: [], fantasyTeams: [] });
  const [filters, setFilters] = useState(NO_FILTERS);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadLookups().then(setLookups).catch((e) => setError(e.message));
  }, []);

  function change(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

  async function run(e) {
    e.preventDefault();
    try {
      const params = new URLSearchParams(filters).toString();
      setReport(await api(`/api/report?${params}`));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  const s = report && report.stats;

  return (
    <div>
      <h2>Player report</h2>
      <form className="report-form" onSubmit={run}>
        {/* Dropdowns filled from the database */}
        <label>Fantasy team
          <select name="team_id" value={filters.team_id} onChange={change}>
            <option value="">All teams</option>
            <option value="0">Free agents only</option>
            {lookups.fantasyTeams.map((t) => (
              <option key={t.team_id} value={t.team_id}>{t.team_name}</option>
            ))}
          </select>
        </label>
        <label>Position
          <select name="position_code" value={filters.position_code} onChange={change}>
            <option value="">All positions</option>
            {lookups.positions.map((pos) => (
              <option key={pos.position_code} value={pos.position_code}>{pos.position_name}</option>
            ))}
          </select>
        </label>
        <label>Pro team
          <select name="pro_team_id" value={filters.pro_team_id} onChange={change}>
            <option value="">All pro teams</option>
            {lookups.proTeams.map((t) => (
              <option key={t.pro_team_id} value={t.pro_team_id}>{t.city} {t.nickname}</option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend>Total points</legend>
          <input name="min_points" type="number" step="0.1" placeholder="min" value={filters.min_points} onChange={change} />
          <span>to</span>
          <input name="max_points" type="number" step="0.1" placeholder="max" value={filters.max_points} onChange={change} />
        </fieldset>
        <fieldset>
          <legend>Draft rank</legend>
          <input name="min_rank" type="number" placeholder="from" value={filters.min_rank} onChange={change} />
          <span>to</span>
          <input name="max_rank" type="number" placeholder="to" value={filters.max_rank} onChange={change} />
        </fieldset>

        <div className="form-buttons">
          <button type="submit">Run report</button>
          <button type="button" className="secondary" onClick={() => { setFilters(NO_FILTERS); setReport(null); }}>
            Clear
          </button>
        </div>
      </form>

      {error && <p className="message">Error: {error}</p>}

      {report && (
        <>
          <div className="stats">
            <div><span>{s.num_players}</span>players</div>
            <div><span>{s.avg_points ?? "-"}</span>avg points</div>
            <div><span>{s.avg_points_per_game ?? "-"}</span>avg points / game</div>
            <div><span>{s.max_points ?? "-"}</span>highest points</div>
            <div><span>{s.min_points ?? "-"}</span>lowest points</div>
            <div><span>{s.avg_draft_rank ?? "-"}</span>avg draft rank</div>
            <div><span>{s.num_with_stats}</span>with stats loaded</div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Rank</th><th>Player</th><th>Pos</th><th>Pro team</th><th>Fantasy team</th>
                <th>Games</th><th>Points</th><th>Pts / game</th>
              </tr>
            </thead>
            <tbody>
              {report.players.length === 0 && (
                <tr><td colSpan="8"><em>No players match these filters.</em></td></tr>
              )}
              {report.players.map((p) => (
                <tr key={p.player_id}>
                  <td>{p.draft_rank}</td>
                  <td>{p.player_name}</td>
                  <td>{p.position_code}</td>
                  <td>{p.pro_team}</td>
                  <td>{p.fantasy_team}</td>
                  <td>{p.games_played ?? "-"}</td>
                  <td>{p.total_points ?? "-"}</td>
                  <td>{p.points_per_game ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
