import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppstoreOutlined, TeamOutlined, IdcardOutlined, HistoryOutlined, ReloadOutlined } from '@ant-design/icons';
import { FACTIONS, GAME_MODES, WINNING_FACTIONS, getRoleByKey } from '../constants/roles';
import { loadData, syncFromSheets } from '../data/storage';
import { isGoogleSheetsEnabled } from '../data/sheetsConfig';
import { getOverallWinRate, getPlayerStats, getRoleStats, getGameHistory, getAvailableYears, filterGamesByYear, getPlayerDetailedStats } from '../data/analytics';
import NightfallPlayerDetail from './NightfallPlayerDetail';
import { MotionSwap } from './NightfallMotion';
import './Analytics.css';

const TABS = [
  { id: 'overview', label: '总览', icon: AppstoreOutlined },
  { id: 'players', label: '玩家', icon: TeamOutlined },
  { id: 'roles', label: '角色', icon: IdcardOutlined },
  { id: 'history', label: '对局', icon: HistoryOutlined },
];
const SORTS = [['winRate', '胜率'], ['gamesPlayed', '场次'], ['wins', '胜场'], ['losses', '负场'], ['mvpCount', 'MVP'], ['scapegoatCount', '背锅侠'], ['name', '姓名']];
const rate = value => `${Number((value * 100).toFixed(1))}%`;
const roleName = (key, customRoles) => getRoleByKey(key, customRoles)?.name || key;

function formatGameDate(value) {
  if (!value) return '无日期';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  // Date-only records should not shift days when viewed in a different timezone.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.replace(/-/g, '/');
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function RoleReport({ roles, customRoles }) {
  return <div className="nf-role-report">
    <div className="nf-role-summary nf-list-head" aria-hidden="true"><span>角色</span><span>出场</span><span>胜率分布</span><span>胜率</span></div>
    {roles.map(role => <div className="nf-role-summary" key={role.roleKey}>
      <span>{roleName(role.roleKey, customRoles)}<small className="nf-muted">{role.wins} 胜 · {role.timesPlayed - role.wins} 负</small></span>
      <span>{role.timesPlayed} 次</span>
      <span className="nf-track" aria-hidden="true"><span className="nf-bar" style={{ width: rate(role.winRate) }} /></span>
      <strong>{rate(role.winRate)}</strong>
    </div>)}
    {!roles.length && <p className="nf-empty">暂无角色数据</p>}
  </div>;
}

function GameHistory({ games, customRoles }) {
  const [expandedId, setExpandedId] = useState(null);
  const [limit, setLimit] = useState(12);
  return <>
    <div className="nf-heading"><h2>对局档案</h2><span className="nf-muted">{games.length} 场对局</span></div>
    <div className="nf-history-list">
      {games.slice(0, limit).map((game, index) => {
        const open = expandedId === game.id;
        const wolf = game.winner === WINNING_FACTIONS.WOLF;
        const date = formatGameDate(game.date);
        const panelId = `nightfall-game-${index}`;
        return <article className="nf-match" key={game.id}>
          <button type="button" className="nf-match-toggle" aria-expanded={open} aria-controls={panelId} onClick={() => setExpandedId(open ? null : game.id)}>
            <span className="nf-match-date">{date}</span>
            <span className="nf-match-meta"><strong className={wolf ? 'nf-wolf-text' : 'nf-village-text'}>{wolf ? '狼人阵营获胜' : '好人阵营获胜'}</strong><span className="nf-pill">{game.mode === GAME_MODES.DOUBLE_IDENTITY ? '双身份' : '标准'}</span><span className="nf-muted">{game.players.length} 人</span>
              {!!game.mvps?.length && <span className="nf-award">MVP · {game.mvps.join('、')}</span>}
              {!!game.scapegoats?.length && <span className="nf-award nf-scapegoat">背锅侠 · {game.scapegoats.join('、')}</span>}
            </span><span className="nf-chevron" aria-hidden="true">⌄</span>
          </button>
          <div id={panelId} className={`nf-disclosure${open ? ' is-open' : ''}`} aria-hidden={!open}>
            <div className="nf-disclosure-inner"><div className="nf-roster">
              {game.players.map((player, playerIndex) => <div className="nf-roster-player" key={`${player.name}-${playerIndex}`}>
                <strong>{player.name}</strong>
                <span className="nf-roster-role">{roleName(player.role, customRoles)}{player.role2 ? ` / ${roleName(player.role2, customRoles)}` : ''}</span>
                {player.side && <span className={player.side === FACTIONS.WOLF ? 'nf-wolf-text' : 'nf-village-text'}>{player.side === FACTIONS.WOLF ? '狼阵营' : '好人阵营'}</span>}
                {game.mvps?.includes(player.name) && <span className="nf-award">MVP</span>}
                {game.scapegoats?.includes(player.name) && <span className="nf-award nf-scapegoat">背锅侠</span>}
              </div>)}
            </div></div>
          </div>
        </article>;
      })}
    </div>
    {limit < games.length && <button className="nf-button nf-more" type="button" onClick={() => setLimit(value => value + 12)}>查看更多对局（剩余 {games.length - limit} 场）</button>}
  </>;
}

export const Analytics = () => {
  const [data, setData] = useState(() => loadData());
  const [view, setView] = useState('overview');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedName, setSelectedName] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('winRate');
  const [ascending, setAscending] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle');
  const mounted = useRef(false);
  const syncing = useRef(false);
  const sync = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    setSyncStatus('syncing');
    try {
      const fresh = await syncFromSheets({ throwOnError: true });
      if (mounted.current) { setData(fresh); setSyncStatus(isGoogleSheetsEnabled() ? 'synced' : 'local'); }
    } catch {
      if (mounted.current) setSyncStatus('error');
    } finally { syncing.current = false; }
  }, []);
  useEffect(() => { mounted.current = true; sync(); return () => { mounted.current = false; }; }, [sync]);

  const allGames = useMemo(() => data.games || [], [data]);
  const customRoles = useMemo(() => data.customRoles || [], [data]);
  const years = useMemo(() => getAvailableYears(allGames), [allGames]);
  const games = useMemo(() => filterGamesByYear(allGames, selectedYear), [allGames, selectedYear]);
  const overall = useMemo(() => getOverallWinRate(games), [games]);
  const playerStats = useMemo(() => getPlayerStats(games), [games]);
  const roles = useMemo(() => getRoleStats(games), [games]);
  const history = useMemo(() => getGameHistory(games), [games]);
  const sortedPlayers = useMemo(() => [...playerStats].sort((a, b) => {
    const difference = typeof a[sort] === 'string' ? a[sort].localeCompare(b[sort]) : a[sort] - b[sort];
    return (ascending ? difference : -difference) || b.gamesPlayed - a.gamesPlayed || a.name.localeCompare(b.name);
  }), [playerStats, sort, ascending]);
  const filteredPlayers = useMemo(() => sortedPlayers.filter(player => player.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())), [sortedPlayers, search]);
  const currentPlayer = filteredPlayers.find(player => player.name === selectedName) || filteredPlayers[0];
  const currentName = currentPlayer?.name;
  const detail = useMemo(() => currentName ? getPlayerDetailedStats(games, currentName) : null, [games, currentName]);

  const changeView = next => { setView(next); if (next === 'overview') setSearch(''); };
  const selectPlayer = name => { setSelectedName(name); setSearch(''); };
  const handleTabKey = (event, index) => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') next = (index + TABS.length - 1) % TABS.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = TABS.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    changeView(TABS[next].id);
    document.getElementById(`nightfall-tab-${TABS[next].id}`)?.focus();
  };

  const playerWorkspace = (overview = false) => <div className="nf-main">
    <section className={`nf-board nf-ranking${overview ? ' nf-overview-ranking' : ''}`} aria-label="玩家排行榜">
      <div className="nf-heading"><h2>{overview ? '谁是关键玩家？' : '玩家排行榜'}</h2><span className="nf-muted">{filteredPlayers.length} 位玩家</span></div>
      <div className="nf-list-tools"><label className="nf-search"><span className="nf-sr-only">搜索玩家</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="搜索玩家…" /></label>
        <label className="nf-sort"><span className="nf-sr-only">玩家排序</span><select value={sort} onChange={event => { setSort(event.target.value); setAscending(event.target.value === 'name'); }}>{SORTS.map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        <button type="button" className="nf-button nf-sort-direction" onClick={() => setAscending(value => !value)} aria-label={ascending ? '改为降序' : '改为升序'}>{ascending ? '升序 ↑' : '降序 ↓'}</button>
      </div>
      <div className="nf-list-head" aria-hidden="true"><span>#</span><span>玩家</span><span>场次</span><span>胜率</span></div>
      <div className="nf-player-list">
        {filteredPlayers.slice(0, overview ? 6 : undefined).map((player, index) => <button type="button" className="nf-player-row" key={player.name} onClick={() => setSelectedName(player.name)} aria-pressed={currentName === player.name} aria-label={`查看 ${player.name} 的战绩，${player.gamesPlayed} 局，${player.wins} 胜 ${player.losses} 负，胜率 ${rate(player.winRate)}，MVP ${player.mvpCount} 次`}>
          <span className="nf-rank">{String(index + 1).padStart(2, '0')}</span><span className="nf-person"><span className="nf-avatar" aria-hidden="true">{Array.from(player.name)[0]}</span><span>{player.name}<small>{player.wins} 胜 · {player.losses} 负{player.mvpCount > 0 ? ` · MVP ${player.mvpCount}` : ''}</small></span></span><span className="nf-row-games">{player.gamesPlayed}</span><strong className="nf-row-rate">{rate(player.winRate)}</strong>
        </button>)}
        {!filteredPlayers.length && <p className="nf-empty">没有找到这位玩家</p>}
      </div>
      {overview && playerStats.length > 6 && <button type="button" className="nf-all" onClick={() => changeView('players')}>探索全部玩家</button>}
    </section>
    <aside className="nf-dossier" aria-label="玩家档案">
      <div className="nf-dossier-label"><span aria-hidden="true">✧</span> PLAYER DOSSIER</div>
      <label className="nf-mobile-picker">选择玩家<select aria-label="选择玩家" value={currentName || ''} onChange={event => selectPlayer(event.target.value)}>{!currentName && <option value="">选择一位玩家</option>}{sortedPlayers.map(player => <option key={player.name} value={player.name}>{player.name} · {rate(player.winRate)} 胜率</option>)}</select></label>
      <MotionSwap transitionKey={`${currentName}-${selectedYear}`} aria-live="polite">
        {detail ? <NightfallPlayerDetail detail={detail} customRoles={customRoles} /> : <p className="nf-empty">选择一位玩家查看战绩</p>}
      </MotionSwap>
    </aside>
  </div>;

  const syncText = { idle: '本地记录', local: '本地记录', syncing: '同步中…', synced: '已同步', error: '同步失败 · 显示本地记录' }[syncStatus];
  return <div className="nightfall-analytics">
    <div className="nf-shell">
      <header className="nf-header"><Link to="/" className="nf-brand" aria-label="NIGHTFALL，返回工具箱"><span className="nf-logo" aria-hidden="true">☾</span><span>NIGHTFALL<small>狼人杀 · 对局档案</small></span></Link><div className="nf-header-actions"><Link to="/game-analysis/entry" className="nf-entry-link">记录对局</Link><span className={`nf-status is-${syncStatus}`} role="status">{syncText}</span><button type="button" className="nf-refresh" onClick={sync} disabled={syncStatus === 'syncing'} aria-label="刷新数据"><ReloadOutlined /></button></div></header>
      <div className="nf-hero"><div className="nf-hero-copy"><div className="nf-eyebrow">EVERY NIGHT TELLS A STORY</div><h1 className="nf-title">天黑之后，<br />数据说话。</h1><p className="nf-subtitle">每一次推理，每一场逆转，都有迹可循。</p><div className="nf-hero-stats"><div className="nf-hero-stat"><strong>{games.length}</strong><span>场对局</span></div><div className="nf-hero-stat"><strong>{playerStats.length}</strong><span>位玩家</span></div></div></div><div className="nf-sky" aria-hidden="true"><div className="nf-orbit" /><div className="nf-moon" /><div className="nf-sky-label">THE NIGHT ARCHIVE</div></div></div>
      <div className="nf-toolbar"><nav className="nf-nav" role="tablist" aria-label="分析视图">{TABS.map(({ id, label, icon: Icon }, index) => <button type="button" id={`nightfall-tab-${id}`} role="tab" key={id} aria-selected={view === id} aria-controls="nightfall-content" tabIndex={view === id ? 0 : -1} onKeyDown={event => handleTabKey(event, index)} onClick={() => changeView(id)}><Icon aria-hidden="true" />{label}</button>)}</nav><label className="nf-year">统计年度<select value={selectedYear} onChange={event => setSelectedYear(event.target.value)}><option value="all">全部年份</option>{years.map(year => <option value={year} key={year}>{year} 年</option>)}{selectedYear !== 'all' && !years.includes(selectedYear) && <option value={selectedYear}>{selectedYear} 年</option>}</select></label></div>
      <main className="nf-body">
        {overall && <section className="nf-balance" aria-label="阵营胜负"><div className="nf-side"><span className="nf-side-icon" aria-hidden="true">☾</span><div><strong>{rate(overall.wolf.rate)}</strong><small>狼人阵营</small></div></div><div className="nf-balance-center"><div className="nf-balance-note"><span>{overall.wolf.wins} 胜</span><span>阵营胜负</span><span>{overall.village.wins} 胜</span></div><div className="nf-balance-track" role="img" aria-label={`狼人 ${overall.wolf.wins} 胜，好人 ${overall.village.wins} 胜`}><span className="nf-wolf-bar" style={{ width: rate(overall.wolf.rate) }} /><span className="nf-village-bar" style={{ width: rate(overall.village.rate) }} /></div></div><div className="nf-side"><div><strong>{rate(overall.village.rate)}</strong><small>好人阵营</small></div><span className="nf-side-icon" aria-hidden="true">☼</span></div></section>}
        <MotionSwap className="nf-view" id="nightfall-content" role="tabpanel" aria-labelledby={`nightfall-tab-${view}`} transitionKey={`${view}-${selectedYear}`}>
          {!games.length ? <div className="nf-board nf-empty-state"><h2>{syncStatus === 'syncing' ? '正在加载对局…' : '暂无游戏数据'}</h2><p>{selectedYear === 'all' ? '记录第一场对局，开启你们的牌桌档案。' : `${selectedYear} 年还没有对局记录，可切换年份查看。`}</p>{selectedYear !== 'all' ? <button type="button" className="nf-button" onClick={() => setSelectedYear('all')}>查看全部年份</button> : <Link className="nf-button" to="/game-analysis/entry">记录对局</Link>}</div> : <>
            {(view === 'overview' || view === 'players') && playerWorkspace(view === 'overview')}
            {view === 'roles' && <section className="nf-board"><div className="nf-heading"><h2>每个身份的表现</h2><span className="nf-muted">胜率 · 出场次数</span></div><RoleReport roles={roles} customRoles={customRoles} /></section>}
            {view === 'history' && <section className="nf-board"><GameHistory key={selectedYear} games={history} customRoles={customRoles} /></section>}
          </>}
        </MotionSwap>
        <footer className="nf-footer"><span>NIGHTFALL · 狼人杀数据分析</span><span>每一场对局，值得被记住。</span></footer>
      </main>
    </div>
  </div>;
};
