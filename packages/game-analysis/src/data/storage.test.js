import { loadData, syncFromSheets } from './storage';
import { fetchAllData } from './sheetsApi';

jest.mock('./sheetsConfig', () => ({ isGoogleSheetsEnabled: () => true }));
jest.mock('./sheetsApi', () => ({ fetchAllData: jest.fn() }));

const cached = {
  players: ['Cached player'], customRoles: [],
  games: [{ id: 'cached', date: '2026-03-01', winner: 'village', players: [{ name: 'Cached player', role: 'seer' }] }],
};

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('werewolf_game_data', JSON.stringify(cached));
  fetchAllData.mockReset();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

test('default sync retains the existing fallback-to-cache behavior on fetch failure', async () => {
  fetchAllData.mockRejectedValue(new Error('offline'));
  await expect(syncFromSheets()).resolves.toEqual(cached);
  expect(loadData()).toEqual(cached);
});

test('strict sync rejects remote errors without changing cached records', async () => {
  fetchAllData.mockRejectedValue(new Error('offline'));
  await expect(syncFromSheets({ throwOnError: true })).rejects.toThrow('offline');
  expect(loadData()).toEqual(cached);
});

test('an absent remote response is reported in strict mode and still falls back by default', async () => {
  fetchAllData.mockResolvedValue(null);
  await expect(syncFromSheets({ throwOnError: true })).rejects.toThrow();
  await expect(syncFromSheets()).resolves.toEqual(cached);
  expect(loadData()).toEqual(cached);
});
