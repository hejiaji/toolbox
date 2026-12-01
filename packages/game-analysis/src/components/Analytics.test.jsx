import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Analytics } from './Analytics';
import { loadData, syncFromSheets } from '../data/storage';

jest.mock('../data/storage', () => ({
  loadData: jest.fn(),
  syncFromSheets: jest.fn(),
}));

jest.mock('../data/sheetsConfig', () => ({ isGoogleSheetsEnabled: () => true }));

const fixture = {
  players: ['Alice', 'Bob', 'Carol', 'Old Player'],
  customRoles: [{ key: 'custom_oracle', name: '星语者', faction: 'god' }],
  games: [
    {
      id: 'old-game', date: '2025-03-02', mode: 'standard', winner: 'village',
      players: [
        { name: 'Alice', role: 'seer' },
        { name: 'Bob', role: 'werewolf' },
        { name: 'Old Player', role: 'hunter' },
      ],
      mvps: ['Old Player'], scapegoats: ['Bob'],
    },
    {
      id: 'double-game', date: '2026-02-11T19:30:00', mode: 'double_identity', winner: 'wolf',
      players: [
        { name: 'Alice', role: 'villager', role2: 'werewolf' },
        { name: 'Bob', role: 'half_blood', role2: 'witch', side: 'village' },
        { name: 'Carol', role: 'custom_oracle', role2: 'villager', side: 'wolf' },
      ],
      mvps: ['Alice', 'Carol'], scapegoats: ['Bob'],
    },
    {
      id: 'standard-game', date: '2026-05-12', mode: 'standard', winner: 'village',
      players: [
        { name: 'Alice', role: 'custom_oracle', side: 'wolf' },
        { name: 'Bob', role: 'seer' },
      ],
      mvps: ['Bob'], scapegoats: ['Alice'],
    },
  ],
};

beforeEach(() => {
  loadData.mockReset().mockReturnValue(fixture);
  syncFromSheets.mockReset().mockResolvedValue(fixture);
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: query === '(prefers-reduced-motion: reduce)', media: query,
    addEventListener: jest.fn(), removeEventListener: jest.fn(),
    addListener: jest.fn(), removeListener: jest.fn(), dispatchEvent: jest.fn(),
  }));
});

async function openAnalytics() {
  render(<MemoryRouter><Analytics /></MemoryRouter>);
  await act(async () => {});
}

function selectYear(year) {
  fireEvent.change(screen.getByLabelText('统计年度'), { target: { value: year } });
}

function openTab(name) {
  fireEvent.click(screen.getByRole('tab', { name }));
}

test('one year filter scopes roles and game history across view changes', async () => {
  await openAnalytics();
  selectYear('2025');
  openTab('角色');
  expect(screen.getByText('猎人')).toBeInTheDocument();
  expect(screen.queryByText('星语者')).not.toBeInTheDocument();

  openTab('对局');
  expect(screen.getByRole('button', { name: /2025.*3.*2/ })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /2026/ })).not.toBeInTheDocument();

  selectYear('2026');
  expect(screen.queryByRole('button', { name: /2025/ })).not.toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /2026/ })).toHaveLength(2);
  openTab('角色');
  expect(screen.getByText('星语者')).toBeInTheDocument();
  expect(screen.queryByText('猎人')).not.toBeInTheDocument();
});

test('player selection preserves double-identity and explicit-side statistics with custom role names', async () => {
  await openAnalytics();
  selectYear('2026');
  fireEvent.change(screen.getByLabelText('选择玩家'), { target: { value: 'Alice' } });
  const dossier = within(screen.getByRole('complementary', { name: '玩家档案' }));
  expect(dossier.getByRole('heading', { name: 'Alice' })).toBeInTheDocument();
  expect(dossier.getByText('2 局 · 1 胜 1 负')).toBeInTheDocument();
  expect(dossier.getByText('星语者')).toBeInTheDocument();
  expect(dossier.getByText('狼人阵营').parentElement).toHaveTextContent('50%');
  expect(dossier.getByText('狼人阵营').parentElement).toHaveTextContent('1 胜 / 2 局');
  expect(dossier.getByText('好人阵营').parentElement).toHaveTextContent('0 胜 / 0 局');

  fireEvent.click(dossier.getByRole('button', { name: '更多表现 · 模式与队友' }));
  const modes = within(dossier.getByRole('region', { name: '游戏模式表现' }));
  expect(modes.getByText('双身份模式').parentElement).toHaveTextContent('100%');
  expect(modes.getByText('标准模式').parentElement).toHaveTextContent('0%');
  const partners = within(dossier.getByRole('region', { name: '常见队友' }));
  expect(partners.getByText('Carol').parentElement).toHaveTextContent('同阵营 1 局，100% 胜率');
});

test('failed sync preserves cached analytics and leaves filters usable', async () => {
  syncFromSheets.mockRejectedValue(new Error('offline'));
  await openAnalytics();
  await waitFor(() => expect(syncFromSheets).toHaveBeenCalledTimes(1));
  expect(screen.getByRole('status')).toHaveTextContent('同步失败');
  selectYear('2026');
  openTab('角色');
  expect(screen.getByText('星语者')).toBeInTheDocument();
  expect(screen.getByLabelText('统计年度')).toHaveValue('2026');
});

test('a search with no matches can be recovered through the player picker', async () => {
  await openAnalytics();
  openTab('玩家');
  fireEvent.change(screen.getByLabelText('搜索玩家'), { target: { value: 'Nobody here' } });
  expect(screen.getByText('没有找到这位玩家')).toBeInTheDocument();
  expect(screen.getByLabelText('统计年度')).toBeEnabled();
  expect(screen.getByLabelText('玩家排序')).toBeEnabled();

  fireEvent.change(screen.getByLabelText('选择玩家'), { target: { value: 'Alice' } });
  expect(screen.getByLabelText('搜索玩家')).toHaveValue('');
  expect(screen.queryByText('没有找到这位玩家')).not.toBeInTheDocument();
  expect(within(screen.getByRole('complementary', { name: '玩家档案' }))
    .getByRole('heading', { name: 'Alice' })).toBeInTheDocument();
});

test('an empty dataset keeps navigation and year controls available', async () => {
  const empty = { players: [], games: [], customRoles: [] };
  loadData.mockReturnValue(empty);
  syncFromSheets.mockResolvedValue(empty);
  await openAnalytics();
  expect(screen.getByRole('heading', { name: '暂无游戏数据' })).toBeInTheDocument();
  expect(screen.getByLabelText('统计年度')).toHaveValue('all');
  openTab('对局');
  expect(screen.getByRole('tab', { name: '对局' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('heading', { name: '暂无游戏数据' })).toBeInTheDocument();
});

test('history exposes both identities, side overrides and awards when expanded', async () => {
  await openAnalytics();
  selectYear('2026');
  openTab('对局');
  const toggle = screen.getByRole('button', { name: /2026.*2.*11/ });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const roster = within(document.getElementById(toggle.getAttribute('aria-controls')));
  expect(roster.getByText('村民 / 狼人')).toBeInTheDocument();
  expect(roster.getByText('混血儿 / 女巫')).toBeInTheDocument();
  expect(roster.getByText('星语者 / 村民')).toBeInTheDocument();
  expect(roster.getByText('好人阵营')).toBeInTheDocument();
  expect(roster.getByText('狼阵营')).toBeInTheDocument();
  expect(roster.getAllByText('MVP')).toHaveLength(2);
  expect(roster.getByText('背锅侠')).toBeInTheDocument();
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(document.getElementById(toggle.getAttribute('aria-controls'))).toHaveAttribute('aria-hidden', 'true');
});
