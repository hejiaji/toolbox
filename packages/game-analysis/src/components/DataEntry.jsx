import React, { useState, useRef, useEffect } from "react";
import styled from "styled-components";
import { Link } from "react-router-dom";
import { NightfallFrame, NightfallSky } from "./NightfallFrame";
import { message } from "antd";
import { PlusOutlined, DeleteOutlined, DownloadOutlined, UploadOutlined, EditOutlined, CheckOutlined, CloseOutlined, HistoryOutlined, SettingOutlined } from "@ant-design/icons";
import { DEFAULT_ROLES, FACTIONS, WINNING_FACTIONS, WINNING_FACTION_COLORS, GAME_MODES, GAME_MODE_LABELS, FACTION_LABELS, DEFAULT_ROLE_KEYS, getRoleByKey, getAllRoles, generateRoleKey } from "../constants/roles";
import { loadData, syncFromSheets, addGame, updateGame, deleteGame, addPlayer, removePlayer, addRole, removeRole, exportData, importData } from "../data/storage";
import { getOverallWinRate } from "../data/analytics";
import "./DataEntry.css";

const ENTRY_VIEWS = [
  { key: "record", label: "记录对局", icon: EditOutlined },
  { key: "history", label: "历史对局", icon: HistoryOutlined },
  { key: "manage", label: "管理", icon: SettingOutlined },
];

const FormGroup = styled.div`
  margin-bottom: 16px;

  &:last-child {
    margin-bottom: 0;
  }
`;

const FormColumns = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  gap: 16px;
  & > ${FormGroup} { margin: 0; }
`;

const Label = styled.label`
  display: block;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--nf-ink);
  margin-bottom: 8px;
`;

const Input = styled.input`
  width: 100%;
`;

const Select = styled.select`
  width: 100%;
`;

const Button = styled.button.attrs({ className: "nf-button", type: "button" })`
  flex-shrink: 0;
  &.nf-button {
    ${props => !props.secondary && `
      background: var(--nf-night);
      border-color: var(--nf-night);
      color: var(--nf-night-ink);
      &:hover { background: var(--nf-night); color: var(--nf-gold); border-color: var(--nf-accent); }
    `}
  }
`;

const PlayerRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  background: var(--nf-bg);
  border-radius: 12px;
  padding: 10px 14px;
  margin-bottom: 8px;
  align-items: center;

  & > ${Select} {
    flex: 1 1 120px;
    width: auto;
    min-width: 0;
    padding: 6px 10px;
    font-size: 0.85rem;
  }
`;

const PlayerName = styled.div`
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--nf-ink);
  flex: 0 0 auto;
  min-width: 60px;
  max-width: 100%;
`;

const SwitchContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const SwitchCheckbox = styled.input`
  width: 40px;
  height: 24px;
  cursor: pointer;
  accent-color: var(--nf-accent);
`;

const SwitchLabel = styled.label`
  font-size: 0.85rem;
  color: var(--nf-muted);
  cursor: pointer;
`;

const DeleteButton = styled.button.attrs({ type: "button" })`
  && {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 36px;
    min-width: 36px;
    padding: 6px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--nf-wolf);
  }
  &:hover { background: var(--nf-bg); }
`;

const factionColors = {
  [FACTIONS.WOLF]: "var(--nf-wolf)",
  [FACTIONS.VILLAGER]: "var(--nf-village)",
  [FACTIONS.GOD]: "var(--nf-accent)",
};

const Chip = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
  border: 1px solid var(--nf-border);
  border-radius: 7px;
  padding: 5px 10px;
  background: var(--nf-bg);
  color: ${props => factionColors[props.$faction] || "var(--nf-ink)"};
  font-size: .8125rem;
  font-weight: 500;
`;

const ChoiceChip = styled.button.attrs({ type: "button", className: "nf-button" })`
  &.nf-button {
    min-height: 40px;
    padding: 6px 12px;
    font-size: .875rem;
  }
  &.nf-button[data-tone="wolf"][aria-pressed="true"] {
    color: var(--nf-wolf);
    border-color: var(--nf-wolf);
    background: color-mix(in srgb, var(--nf-wolf) 12%, var(--nf-panel));
  }
`;

const ChipRemove = styled.button.attrs({ type: "button" })`
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  min-height: 24px;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  &:hover { color: var(--nf-wolf); }
`;

const ChipsContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
`;

const GameHistoryList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const GameHistoryCard = styled.div`
  background: var(--nf-panel);
  border-radius: 12px;
  padding: 16px;
  border: 1px solid var(--nf-border);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 12px 8px;
  overflow-wrap: anywhere;
`;

const GameHistoryEditor = styled.div`
  grid-column: 1 / -1;
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;

  input, select { min-width: 0; max-width: 100%; }
`;

const GameMeta = styled.div`
  grid-area: 1 / 1;
  display: flex;
  align-items: center;
  gap: 6px 10px;
  flex-wrap: wrap;
  min-width: 0;
`;

const GameDate = styled.div`
  font-size: 0.85rem;
  color: var(--nf-muted);
`;

const GameWinner = styled.div`
  border-radius: 6px;
  padding: 4px 8px;
  font-size: .8125rem;
  font-weight: 600;
  white-space: nowrap;
  color: ${props => props.winner === "wolf" ? "var(--nf-wolf)" : "var(--nf-village)"};
  background: var(--nf-bg);
  background: color-mix(in srgb, currentColor 12%, var(--nf-panel));
`;

const GamePlayers = styled.div`
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const PlayerChip = styled.div`
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  max-width: 100%;
  gap: 4px;
  background: var(--nf-bg);
  border-radius: 8px;
  padding: 4px 8px;
  font-size: 0.8rem;
`;

const PlayerChipName = styled.span`
  color: var(--nf-ink);
  font-weight: 500;
`;

const PlayerChipRole = styled.span`
  color: ${(props) => props.color || "var(--nf-accent)"};
  font-weight: 600;
  font-size: 0.75rem;
`;

const GameActionsContainer = styled.div`
  grid-area: 1 / 2;
  display: flex;
  gap: 2px;
  align-items: center;
`;

const GameDeleteButton = styled(DeleteButton)`
  &&[data-action="edit"] { color: var(--nf-accent); }
`;

const StatCard = styled.div`
  background: var(--nf-panel);
  border: 1px solid var(--nf-border);
  border-radius: 12px;
  padding: 14px;
  text-align: center;
`;

const StatValue = styled.div`
  font-family: Georgia, serif;
  font-variant-numeric: tabular-nums;
  font-size: 1.75rem;
  font-weight: 400;
  color: ${(props) => props.color || "var(--nf-accent)"};
  margin-bottom: 4px;
`;

const StatLabel = styled.div`
  font-size: 0.75rem;
  color: var(--nf-muted);
  font-weight: 500;
`;

const StatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
`;

const EmptyState = styled.div`
  text-align: center;
  color: var(--nf-muted);
  padding: 32px 16px;
  font-size: 0.9rem;
`;

const DatePickerInput = styled(Input)`
  width: 100%;
`;

// ============================================================================
const formatGameDate = (dateStr) => {
  if (!dateStr) return "无日期";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hours = d.getHours().toString().padStart(2, "0");
  const mins = d.getMinutes().toString().padStart(2, "0");
  const year = d.getFullYear();
  const hasTime = dateStr.includes("T") || dateStr.includes(" ") || hours !== "00" || mins !== "00";
  return hasTime ? `${year}/${month}/${day} ${hours}:${mins}` : `${year}/${month}/${day}`;
};

// MAIN COMPONENT
// ============================================================================

export const DataEntry = () => {
  // State
  const [data, setData] = useState(loadData());
  const [activeTab, setActiveTab] = useState("record");
  const [gameDate, setGameDate] = useState(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [gameMode, setGameMode] = useState(GAME_MODES.STANDARD);
  const [gameWinner, setGameWinner] = useState(WINNING_FACTIONS.WOLF);
  const [gamePlayers, setGamePlayers] = useState([]);
  const [gameMvps, setGameMvps] = useState([]);
  const [gameScapegoats, setGameScapegoats] = useState([]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleFaction, setNewRoleFaction] = useState(FACTIONS.VILLAGER);

  // Edit game state
  const [editingGameId, setEditingGameId] = useState(null);
  const [editDate, setEditDate] = useState("");
  const [editWinner, setEditWinner] = useState("");
  const [editMode, setEditMode] = useState(GAME_MODES.STANDARD);
  const [editPlayers, setEditPlayers] = useState([]);
  const [editMvps, setEditMvps] = useState([]);
  const [editScapegoats, setEditScapegoats] = useState([]);

  const startEditGame = (game) => {
    setEditingGameId(game.id);
    setEditDate(game.date || "");
    setEditWinner(game.winner);
    setEditMode(game.mode || GAME_MODES.STANDARD);
    setEditPlayers(game.players.map((p) => ({ ...p })));
    setEditMvps(game.mvps || []);
    setEditScapegoats(game.scapegoats || []);
  };

  const cancelEditGame = () => {
    setEditingGameId(null);
  };

  const removeEditPlayer = (index) => {
    const removed = editPlayers[index];
    setEditPlayers((prev) => prev.filter((_, i) => i !== index));
    setEditMvps((prev) => prev.filter((name) => name !== removed.name));
    setEditScapegoats((prev) => prev.filter((name) => name !== removed.name));
  };

  const saveEditGame = () => {
    if (editPlayers.length === 0) {
      message.error("请至少保留一名玩家");
      return;
    }

    const newData = updateGame(editingGameId, {
      date: editDate,
      winner: editWinner,
      mode: editMode,
      players: editPlayers,
      mvps: editMvps,
      scapegoats: editScapegoats,
    });
    setData(newData);
    setEditingGameId(null);
    message.success("游戏记录已更新");
  };
  const fileInputRef = useRef(null);

  // Sync status: "idle" | "syncing" | "synced" | "error"
  const [syncStatus, setSyncStatus] = useState("idle");

  // Sync from Google Sheets on mount (if configured)
  useEffect(() => {
    setSyncStatus("syncing");
    syncFromSheets()
      .then((fresh) => { setData(fresh); setSyncStatus("synced"); })
      .catch(() => setSyncStatus("error"));
  }, []);

  // Derived data
  const games = data.games || [];
  const customRoles = data.customRoles || [];
  const allRoles = getAllRoles(customRoles);
  const overallWin = getOverallWinRate(games);

  // Functions
  const reload = () => {
    setData(loadData());
  };

  const handleAddKnownPlayer = () => {
    if (newPlayerName.trim()) {
      const newData = addPlayer(newPlayerName);
      setData(newData);
      setNewPlayerName("");
      message.success(`Added player: ${newPlayerName}`);
    }
  };

  const handleRemoveKnownPlayer = (name) => {
    const newData = removePlayer(name);
    setData(newData);
    message.success(`Removed player: ${name}`);
  };

  const addPlayerToGame = () => {
    const availablePlayers = data.players.filter(
      (p) => !gamePlayers.some((gp) => gp.name === p)
    );
    if (availablePlayers.length === 0) {
      message.warning("All known players already added");
      return;
    }
    const playerName = availablePlayers[0];
    const newPlayer = { name: playerName, role: "villager" };
    if (gameMode === GAME_MODES.DOUBLE_IDENTITY) {
      newPlayer.role2 = "villager";
    }
    setGamePlayers([...gamePlayers, newPlayer]);
  };

  const updateGamePlayer = (index, field, value) => {
    const updated = [...gamePlayers];
    updated[index] = { ...updated[index], [field]: value };
    setGamePlayers(updated);
  };

  const removeGamePlayer = (index) => {
    const removed = gamePlayers[index];
    setGamePlayers(gamePlayers.filter((_, i) => i !== index));
    if (removed) {
      setGameMvps((prev) => prev.filter((name) => name !== removed.name));
      setGameScapegoats((prev) => prev.filter((name) => name !== removed.name));
    }
  };

  const handleSubmitGame = () => {
    if (!gameDate || gamePlayers.length === 0) {
      message.error("Please select a date and add at least one player");
      return;
    }

    const gameRecord = {
      date: gameDate,
      mode: gameMode,
      winner: gameWinner,
      players: gamePlayers,
      mvps: gameMvps,
      scapegoats: gameScapegoats,
    };

    const newData = addGame(gameRecord);
    setData(newData);
    const now = new Date();
    setGameDate(new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
    setGameMode(GAME_MODES.STANDARD);
    setGameWinner(WINNING_FACTIONS.WOLF);
    setGamePlayers([]);
    setGameMvps([]);
    setGameScapegoats([]);
    message.success("Game recorded successfully");
  };

  const handleDeleteGame = (gameId) => {
    const newData = deleteGame(gameId);
    setData(newData);
    message.success("Game deleted");
  };

  const handleExport = () => {
    const jsonStr = exportData();
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `werewolf_games_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    message.success("Data exported");
  };

  const handleImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const jsonStr = e.target?.result;
        const newData = importData(jsonStr);
        setData(newData);
        message.success("Data imported and merged");
      } catch (error) {
        message.error("Failed to import data");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  const syncText = { idle: "本地记录", syncing: "同步中…", synced: "已同步", error: "同步失败" }[syncStatus];

  return (
    <NightfallFrame className="nf-entry-page" actions={<>
      <Link to="/game-analysis/analytics">数据分析</Link>
      <span className={`nf-status is-${syncStatus}`} role="status">{syncText}</span>
    </>}>
      <div className="nf-hero nf-entry-hero">
        <div className="nf-hero-copy">
          <h1 className="nf-title">狼人杀对局记录</h1>
          <div className="nf-hero-stats">
            <div className="nf-hero-stat"><strong>{games.length}</strong><span>场已记录对局</span></div>
            <div className="nf-hero-stat"><strong>{data.players.length}</strong><span>位已登记玩家</span></div>
          </div>
        </div>
        <NightfallSky />
      </div>

      <div className="nf-toolbar">
        <nav className="nf-nav" aria-label="对局记录视图">
          {ENTRY_VIEWS.map(({ key, label, icon: Icon }) => (
            <button type="button" key={key} aria-pressed={activeTab === key} onClick={() => setActiveTab(key)}>
              <Icon aria-hidden="true" />{label}
            </button>
          ))}
        </nav>
      </div>

      <div className={`nf-body nf-entry-${activeTab}${activeTab === "history" ? "" : " nf-main"}`}>
        {/* ====== RECORD TAB ====== */}
        {activeTab === "record" && (
          <>
            <section className="nf-board nf-dossier nf-entry-settings">
              <h2 className="nf-section-title">游戏信息</h2>

              <FormGroup>
                <Label htmlFor="nf-game-date">日期</Label>
                <DatePickerInput
                  id="nf-game-date"
                  type="datetime-local"
                  lang="zh-CN"
                  value={gameDate}
                  onChange={(e) => setGameDate(e.target.value)}
                />
              </FormGroup>

              <FormColumns>
                <FormGroup>
                  <Label htmlFor="nf-game-mode">游戏模式</Label>
                  <Select
                    id="nf-game-mode"
                    value={gameMode}
                    onChange={(e) => {
                      const newMode = e.target.value;
                      setGameMode(newMode);
                      // Reset players when mode changes to update role fields
                      if (newMode === GAME_MODES.DOUBLE_IDENTITY) {
                        setGamePlayers(gamePlayers.map(p => ({ ...p, role2: p.role2 || "villager" })));
                      } else {
                        setGamePlayers(gamePlayers.map(({ role2, ...p }) => p));
                      }
                    }}
                  >
                    <option value={GAME_MODES.STANDARD}>{GAME_MODE_LABELS[GAME_MODES.STANDARD]}</option>
                    <option value={GAME_MODES.DOUBLE_IDENTITY}>{GAME_MODE_LABELS[GAME_MODES.DOUBLE_IDENTITY]}</option>
                  </Select>
                </FormGroup>

                <FormGroup>
                  <Label htmlFor="nf-game-winner">获胜阵营</Label>
                  <Select
                    id="nf-game-winner"
                    value={gameWinner}
                    onChange={(e) => setGameWinner(e.target.value)}
                  >
                    <option value={WINNING_FACTIONS.WOLF}>🐺 狼人阵营</option>
                    <option value={WINNING_FACTIONS.VILLAGE}>🏘️ 好人阵营</option>
                  </Select>
                </FormGroup>
              </FormColumns>
            </section>

            <div className="nf-entry-roster">
              <section className="nf-board">
                <h2 className="nf-section-title">玩家</h2>

                {gamePlayers.length === 0 ? (
                  <EmptyState>还没有添加玩家</EmptyState>
                ) : (
                  gamePlayers.map((player, idx) => (
                    <PlayerRow key={idx}>
                      <PlayerName>{player.name}</PlayerName>
                      <Select
                        value={player.role}
                        onChange={(e) =>
                          updateGamePlayer(idx, "role", e.target.value)
                        }
                      >
                        {allRoles.map((role) => (
                          <option key={role.key} value={role.key}>
                            {role.name}
                          </option>
                        ))}
                      </Select>
                      {gameMode === GAME_MODES.DOUBLE_IDENTITY && (
                        <Select
                          value={player.role2 || "villager"}
                          onChange={(e) =>
                            updateGamePlayer(idx, "role2", e.target.value)
                          }
                        >
                          {allRoles.map((role) => (
                            <option key={role.key} value={role.key}>
                              {role.name}
                            </option>
                          ))}
                        </Select>
                      )}
                      {(() => {
                        const r1 = getAllRoles(customRoles).find((r) => r.key === player.role);
                        const r2 = player.role2 ? getAllRoles(customRoles).find((r) => r.key === player.role2) : null;
                        const needsSide = (r1 && r1.needsSideOverride) || (r2 && r2.needsSideOverride);
                        if (!needsSide) return null;
                        return (
                          <Select
                            value={player.side || "village"}
                            onChange={(e) => updateGamePlayer(idx, "side", e.target.value)}
                            style={{ fontSize: "0.8rem", minWidth: "90px" }}
                          >
                            <option value="village">好人阵营</option>
                            <option value="wolf">狼人阵营</option>
                          </Select>
                        );
                      })()}
                      <DeleteButton onClick={() => removeGamePlayer(idx)}>
                        <DeleteOutlined />
                      </DeleteButton>
                    </PlayerRow>
                  ))
                )}

                <FormGroup style={{ marginTop: "16px" }}>
                  <Label>{"添加玩家（点击选择）"}</Label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {data.players.map((player) => {
                      const isAdded = gamePlayers.some((gp) => gp.name === player);
                      return (
                        <ChoiceChip
                          key={player}
                          aria-pressed={isAdded}
                          onClick={() => {
                            if (isAdded) {
                              setGamePlayers(gamePlayers.filter((gp) => gp.name !== player));
                              setGameMvps(gameMvps.filter((n) => n !== player));
                              setGameScapegoats(gameScapegoats.filter((n) => n !== player));
                            } else {
                              const newPlayer = { name: player, role: "villager" };
                              if (gameMode === GAME_MODES.DOUBLE_IDENTITY) {
                                newPlayer.role2 = "villager";
                              }
                              setGamePlayers([...gamePlayers, newPlayer]);
                            }
                          }}
                        >
                          {isAdded ? "\u2713 " : "+ "}{player}
                        </ChoiceChip>
                      );
                    })}
                  </div>
                </FormGroup>
              </section>

              {gamePlayers.length > 0 && (
                <section className="nf-board">
                  <h2 className="nf-section-title">🏅 MVP</h2>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {gamePlayers.map((p) => {
                      const isMvp = gameMvps.includes(p.name);
                      return (
                        <ChoiceChip
                          key={p.name}
                          aria-pressed={isMvp}
                          onClick={() => {
                            if (isMvp) {
                              setGameMvps(gameMvps.filter((n) => n !== p.name));
                            } else {
                              setGameMvps([...gameMvps, p.name]);
                            }
                          }}
                        >
                          {isMvp && "⭐ "}{p.name}
                        </ChoiceChip>
                      );
                    })}
                  </div>
                  <span style={{ fontSize: "0.8rem", color: "var(--nf-muted)", marginTop: "8px", display: "block" }}>
                    点击选择本局 MVP（可多选）
                  </span>
                  <div style={{ marginTop: "16px" }}>
                    <h2 className="nf-section-title">🫣 背锅侠</h2>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {gamePlayers.map((p) => {
                        const isScapegoat = gameScapegoats.includes(p.name);
                        return (
                          <ChoiceChip
                            key={p.name}
                            aria-pressed={isScapegoat}
                            data-tone="wolf"
                            onClick={() => {
                              if (isScapegoat) {
                                setGameScapegoats(gameScapegoats.filter((n) => n !== p.name));
                              } else {
                                setGameScapegoats([...gameScapegoats, p.name]);
                              }
                            }}
                          >
                            {isScapegoat && "💀 "}{p.name}
                          </ChoiceChip>
                        );
                      })}
                    </div>
                    <span style={{ fontSize: "0.8rem", color: "var(--nf-muted)", marginTop: "8px", display: "block" }}>
                      点击选择本局背锅侠（可多选）
                    </span>
                  </div>
                </section>
              )}

              <ButtonGroup>
                <Button onClick={handleSubmitGame}>
                  <PlusOutlined /> 保存游戏
                </Button>
              </ButtonGroup>
            </div>
          </>
        )}

        {/* ====== HISTORY TAB ====== */}
        {activeTab === "history" && (
          <>
            {overallWin && (
              <StatGrid>
                <StatCard>
                  <StatValue color="var(--nf-wolf)">
                    {overallWin.wolf.wins}
                  </StatValue>
                  <StatLabel>狼人胜场</StatLabel>
                </StatCard>
                <StatCard>
                  <StatValue color="var(--nf-village)">
                    {overallWin.village.wins}
                  </StatValue>
                  <StatLabel>好人胜场</StatLabel>
                </StatCard>
                <StatCard>
                  <StatValue color="var(--nf-wolf)">
                    {(overallWin.wolf.rate * 100).toFixed(1)}%
                  </StatValue>
                  <StatLabel>狼人胜率</StatLabel>
                </StatCard>
                <StatCard>
                  <StatValue color="var(--nf-village)">
                    {(overallWin.village.rate * 100).toFixed(1)}%
                  </StatValue>
                  <StatLabel>好人胜率</StatLabel>
                </StatCard>
              </StatGrid>
            )}

            <section className="nf-board">
              <h2 className="nf-section-title">近期游戏</h2>
              {games.length === 0 ? (
                <EmptyState>暂无游戏记录</EmptyState>
              ) : (
                <GameHistoryList>
                  {[...games]
                    .sort((a, b) => {
                      if (a.date && b.date) return b.date.localeCompare(a.date);
                      return 0;
                    })
                    .map((game) => {
                      const winnerLabel =
                        game.winner === WINNING_FACTIONS.WOLF
                          ? "🐺 狼人胜"
                          : "🏘️ 好人胜";
                      const modeLabel =
                        game.mode === GAME_MODES.DOUBLE_IDENTITY ? "双身份" : "";
                      return (
                        <GameHistoryCard key={game.id}>
                          {editingGameId === game.id ? (
                            /* ---- EDIT MODE ---- */
                            <GameHistoryEditor>
                              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                                <DatePickerInput
                                  type="datetime-local"
                                  lang="zh-CN"
                                  value={editDate}
                                  onChange={(e) => setEditDate(e.target.value)}
                                  style={{ fontSize: "0.85rem", padding: "4px 8px", borderRadius: "8px", width: "auto", flex: "0 0 auto" }}
                                />
                                <Select value={editWinner} onChange={(e) => setEditWinner(e.target.value)} style={{ fontSize: "0.85rem", padding: "4px 8px", borderRadius: "8px" }}>
                                  <option value={WINNING_FACTIONS.WOLF}>🐺 狼人胜</option>
                                  <option value={WINNING_FACTIONS.VILLAGE}>🏘️ 好人胜</option>
                                </Select>
                                <Select value={editMode} onChange={(e) => setEditMode(e.target.value)} style={{ fontSize: "0.85rem", padding: "4px 8px", borderRadius: "8px" }}>
                                  <option value={GAME_MODES.STANDARD}>标准</option>
                                  <option value={GAME_MODES.DOUBLE_IDENTITY}>双身份</option>
                                </Select>
                              </div>
                              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                {editPlayers.map((p, idx) => (
                                  <div key={idx} style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center", background: "var(--nf-bg)", borderRadius: "8px", padding: "6px 10px" }}>
                                    <span style={{ fontWeight: 500, minWidth: "60px", fontSize: "0.85rem" }}>{p.name}</span>
                                    <Select
                                      value={p.role}
                                      onChange={(e) => {
                                        const copy = [...editPlayers];
                                        copy[idx] = { ...copy[idx], role: e.target.value };
                                        setEditPlayers(copy);
                                      }}
                                      style={{ flex: "1 1 7rem" }}
                                    >
                                      {!allRoles.some((r) => r.key === p.role) && (
                                        <option value={p.role}>{p.role} (未知角色)</option>
                                      )}
                                      {allRoles.map((r) => (
                                        <option key={r.key} value={r.key}>{r.name}</option>
                                      ))}
                                    </Select>
                                    {editMode === GAME_MODES.DOUBLE_IDENTITY && (
                                      <Select
                                        value={p.role2 || "villager"}
                                        onChange={(e) => {
                                          const copy = [...editPlayers];
                                          copy[idx] = { ...copy[idx], role2: e.target.value };
                                          setEditPlayers(copy);
                                        }}
                                        style={{ fontSize: "0.8rem", padding: "2px 6px", borderRadius: "6px", flex: "1 1 7rem" }}
                                      >
                                        {allRoles.map((r) => (
                                          <option key={r.key} value={r.key}>{r.name}</option>
                                        ))}
                                      </Select>
                                    )}
                                    {(() => {
                                      const r1 = allRoles.find((r) => r.key === p.role);
                                      const r2 = p.role2 ? allRoles.find((r) => r.key === p.role2) : null;
                                      const needsSide = (r1 && r1.needsSideOverride) || (r2 && r2.needsSideOverride);
                                      if (!needsSide) return null;
                                      return (
                                        <Select
                                          value={p.side || "village"}
                                          onChange={(e) => {
                                            const copy = [...editPlayers];
                                            copy[idx] = { ...copy[idx], side: e.target.value };
                                            setEditPlayers(copy);
                                          }}
                                          style={{ fontSize: "0.75rem", padding: "2px 6px", borderRadius: "6px", flex: "1 1 6rem" }}
                                        >
                                          <option value="village">好人</option>
                                          <option value="wolf">狼人</option>
                                        </Select>
                                      );
                                    })()}
                                    <DeleteButton
                                      type="button"
                                      onClick={() => removeEditPlayer(idx)}
                                      aria-label={`从本局移除 ${p.name}`}
                                      title={`从本局移除 ${p.name}`}
                                    >
                                      <DeleteOutlined />
                                    </DeleteButton>
                                  </div>
                                ))}
                              </div>
                              <div>
                                <Label style={{ fontSize: "0.8rem", marginBottom: "4px" }}>🏅 MVP</Label>
                                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                  {editPlayers.map((p) => {
                                    const isMvp = editMvps.includes(p.name);
                                    return (
                                      <ChoiceChip
                                        key={p.name}
                                        aria-pressed={isMvp}
                                        onClick={() => {
                                          if (isMvp) {
                                            setEditMvps(editMvps.filter((n) => n !== p.name));
                                          } else {
                                            setEditMvps([...editMvps, p.name]);
                                          }
                                        }}
                                      >
                                        {isMvp && "⭐ "}{p.name}
                                      </ChoiceChip>
                                    );
                                  })}
                                </div>
                              </div>
                              <div>
                                <Label style={{ fontSize: "0.8rem", marginBottom: "4px" }}>🫣 背锅侠</Label>
                                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                  {editPlayers.map((p) => {
                                    const isSg = editScapegoats.includes(p.name);
                                    return (
                                      <ChoiceChip
                                        key={p.name}
                                        aria-pressed={isSg}
                                        data-tone="wolf"
                                        onClick={() => {
                                          if (isSg) {
                                            setEditScapegoats(editScapegoats.filter((n) => n !== p.name));
                                          } else {
                                            setEditScapegoats([...editScapegoats, p.name]);
                                          }
                                        }}
                                      >
                                        {isSg && "💀 "}{p.name}
                                      </ChoiceChip>
                                    );
                                  })}
                                </div>
                              </div>
                              <div style={{ display: "flex", gap: "8px" }}>
                                <Button onClick={saveEditGame}>
                                  <CheckOutlined /> 保存
                                </Button>
                                <Button secondary onClick={cancelEditGame}>
                                  <CloseOutlined /> 取消
                                </Button>
                              </div>
                            </GameHistoryEditor>
                          ) : (
                            /* ---- VIEW MODE ---- */
                            <>
                              <GameMeta>
                                <GameDate>{formatGameDate(game.date)}</GameDate>
                                <GameWinner winner={game.winner}>
                                  {winnerLabel}
                                </GameWinner>
                                {modeLabel && (
                                  <span className="nf-pill">
                                    {modeLabel}
                                  </span>
                                )}
                                <span style={{ color: "var(--nf-muted)", fontSize: "0.85rem" }}>
                                  {game.players.length} 人
                                </span>
                                {game.mvps && game.mvps.length > 0 && (
                                  <span className="nf-pill">
                                    🏅 MVP: {game.mvps.join(", ")}
                                  </span>
                                )}
                                {game.scapegoats && game.scapegoats.length > 0 && (
                                  <span className="nf-pill" style={{ color: "var(--nf-wolf)", background: "var(--nf-bg)" }}>
                                    💀 背锅侠: {game.scapegoats.join(", ")}
                                  </span>
                                )}
                              </GameMeta>
                              <GamePlayers>
                                {game.players.map((p, idx) => {
                                  const role = getRoleByKey(p.role, customRoles);
                                  const role2 = p.role2 ? getRoleByKey(p.role2, customRoles) : null;
                                  return (
                                    <PlayerChip key={idx}>
                                      <PlayerChipName>{p.name}</PlayerChipName>
                                      <PlayerChipRole color={factionColors[role?.faction]}>
                                        {role?.name}
                                      </PlayerChipRole>
                                      {role2 && (
                                        <PlayerChipRole color={factionColors[role2.faction]}>
                                          {role2.name}
                                        </PlayerChipRole>
                                      )}
                                    </PlayerChip>
                                  );
                                })}
                              </GamePlayers>
                              <GameActionsContainer>
                                <GameDeleteButton
                                  onClick={() => startEditGame(game)}
                                  data-action="edit"
                                >
                                  <EditOutlined />
                                </GameDeleteButton>
                                <GameDeleteButton
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        "确认删除此局游戏记录？"
                                      )
                                    ) {
                                      handleDeleteGame(game.id);
                                    }
                                  }}
                                >
                                  <DeleteOutlined />
                                </GameDeleteButton>
                              </GameActionsContainer>
                            </>
                          )}
                        </GameHistoryCard>
                      );
                    })}
                </GameHistoryList>
              )}
            </section>
          </>
        )}

        {/* ====== MANAGE TAB ====== */}
        {activeTab === "manage" && (
          <>
            <section className="nf-board">
              <h2 className="nf-section-title">已知玩家</h2>

              <FormGroup>
                <Label>添加玩家</Label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <Input
                    type="text"
                    placeholder="玩家名称..."
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleAddKnownPlayer();
                      }
                    }}
                  />
                  <Button onClick={handleAddKnownPlayer}>
                    <PlusOutlined />
                  </Button>
                </div>
              </FormGroup>

              {data.players.length === 0 ? (
                <EmptyState>暂无玩家</EmptyState>
              ) : (
                <ChipsContainer>
                  {data.players.map((player) => (
                    <Chip key={player}>
                      <span>{player}</span>
                      <ChipRemove onClick={() => handleRemoveKnownPlayer(player)}>
                        ✕
                      </ChipRemove>
                    </Chip>
                  ))}
                </ChipsContainer>
              )}
            </section>

            <section className="nf-board">
              <h2 className="nf-section-title">角色管理</h2>

              <FormGroup>
                <Label>添加自定义角色</Label>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <Input
                    type="text"
                    placeholder="角色名称..."
                    value={newRoleName}
                    onChange={(e) => setNewRoleName(e.target.value)}
                    style={{ flex: "1 1 140px" }}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        const trimmed = newRoleName.trim();
                        if (!trimmed) return;
                        const key = generateRoleKey(trimmed);
                        const newData = addRole({ key, name: trimmed, faction: newRoleFaction });
                        setData(newData);
                        setNewRoleName("");
                        message.success(`已添加角色: ${trimmed}`);
                      }
                    }}
                  />
                  <Select
                    value={newRoleFaction}
                    onChange={(e) => setNewRoleFaction(e.target.value)}
                    style={{ flex: "0 0 140px" }}
                  >
                    <option value={FACTIONS.WOLF}>{FACTION_LABELS[FACTIONS.WOLF]}</option>
                    <option value={FACTIONS.VILLAGER}>{FACTION_LABELS[FACTIONS.VILLAGER]}</option>
                    <option value={FACTIONS.GOD}>{FACTION_LABELS[FACTIONS.GOD]}</option>
                  </Select>
                  <Button onClick={() => {
                    const trimmed = newRoleName.trim();
                    if (!trimmed) return;
                    const key = generateRoleKey(trimmed);
                    const newData = addRole({ key, name: trimmed, faction: newRoleFaction });
                    setData(newData);
                    setNewRoleName("");
                    message.success(`已添加角色: ${trimmed}`);
                  }}>
                    <PlusOutlined />
                  </Button>
                </div>
              </FormGroup>

              <Label style={{ marginTop: "12px", marginBottom: "8px" }}>默认角色</Label>
              <ChipsContainer>
                {DEFAULT_ROLES.map((role) => {
                  return (
                    <Chip key={role.key} $faction={role.faction}>
                      <span>{role.name}</span>
                    </Chip>
                  );
                })}
              </ChipsContainer>

              {customRoles.length > 0 && (
                <>
                  <Label style={{ marginTop: "16px", marginBottom: "8px" }}>自定义角色</Label>
                  <ChipsContainer>
                    {customRoles.map((role) => {
                      return (
                        <Chip key={role.key} $faction={role.faction}>
                          <span>{role.name}</span>
                          <ChipRemove onClick={() => {
                            const newData = removeRole(role.key);
                            setData(newData);
                            message.success(`已删除角色: ${role.name}`);
                          }}>
                            ✕
                          </ChipRemove>
                        </Chip>
                      );
                    })}
                  </ChipsContainer>
                </>
              )}
            </section>

            <section className="nf-board nf-entry-data">
              <h2 className="nf-section-title">数据管理</h2>

              <ButtonGroup>
                <Button onClick={handleExport}>
                  <DownloadOutlined /> 导出数据
                </Button>
                <Button secondary onClick={() => fileInputRef.current?.click()}>
                  <UploadOutlined /> 导入数据
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  style={{ display: "none" }}
                />
              </ButtonGroup>
            </section>
          </>
        )}
      </div>
    </NightfallFrame>
  );
};

export default DataEntry;
