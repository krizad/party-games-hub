import * as fs from 'fs';
import * as path from 'path';
import { GAME_REGISTRY, getGameEntry, getGameViewName, getGameServiceName, GameType } from '@repo/types';

const repoRoot = path.resolve(__dirname, '../../../../');

function webViewPath(slug: string, view: string): string {
  return path.join(repoRoot, 'apps/web/src/components/games', slug, `${view}.tsx`);
}

function apiServicePath(slug: string): string {
  return path.join(repoRoot, 'apps/api/src/games', slug, `${slug}.service.ts`);
}

function extractObjectKeys(source: string, objectName: string): string[] {
  const idx = source.indexOf(`${objectName}:`);
  if (idx === -1) return [];
  const open = source.indexOf('{', idx);
  if (open === -1) return [];
  let depth = 0;
  let end = open;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const body = source.slice(open + 1, end);
  return body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('//') && line.includes(':'))
    .map((line) => line.split(':')[0].trim())
    .filter((key) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(key));
}

describe('game registry integrity', () => {
  const enSource = fs.readFileSync(
    path.join(repoRoot, 'apps/web/src/i18n/dictionaries/en.ts'),
    'utf-8',
  );
  const schemaSource = fs.readFileSync(
    path.join(repoRoot, 'apps/web/src/i18n/dictionaries/schema.ts'),
    'utf-8',
  );

  it('registers every GameType enum value', () => {
    const enumValues = Object.values(GameType) as string[];
    for (const gameType of enumValues) {
      expect(getGameEntry(gameType as GameType)).toBeDefined();
    }
  });

  it('has a unique gameType and slug for every entry', () => {
    const gameTypes = GAME_REGISTRY.map((e) => e.gameType);
    const slugs = GAME_REGISTRY.map((e) => e.slug);
    expect(new Set(gameTypes).size).toBe(gameTypes.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('every registered game has web view + api service files', () => {
    for (const entry of GAME_REGISTRY) {
      const view = webViewPath(entry.slug, entry.webView);
      const service = apiServicePath(entry.slug);
      expect(fs.existsSync(view)).toBe(true);
      expect(fs.existsSync(service)).toBe(true);
    }
  });

  it('every game declaring settings has a web settings component', () => {
    for (const entry of GAME_REGISTRY) {
      if (!entry.hasSettings) continue;
      expect(entry.webSettings).toBeDefined();
      const settingsPath = webViewPath(entry.slug, entry.webSettings!);
      expect(fs.existsSync(settingsPath)).toBe(true);
    }
  });

  it('every game has a rules component', () => {
    for (const entry of GAME_REGISTRY) {
      const rules = webViewPath(entry.slug, entry.rulesComponent);
      expect(fs.existsSync(rules)).toBe(true);
    }
  });

  it('every declared variant resolves to a real engine', () => {
    for (const entry of GAME_REGISTRY) {
      if (!entry.variants) continue;
      for (const variant of entry.variants) {
        const resolved = getGameEntry(variant.gameType);
        expect(resolved).toBeDefined();
        const view = webViewPath(variant.slug, variant.webView);
        const service = apiServicePath(variant.slug);
        expect(fs.existsSync(view)).toBe(true);
        expect(fs.existsSync(service)).toBe(true);
      }
    }
  });

  it('variant-aware helpers return correct component/service names', () => {
    const variants = GAME_REGISTRY.find((e) => e.slug === 'tic-tac-toe')!.variants!;
    for (const variant of variants) {
      expect(getGameViewName(variant.gameType)).toBe(variant.webView);
      expect(getGameServiceName(variant.gameType)).toBe(variant.apiService);
    }
    expect(getGameViewName(GameType.GOBBLER_TIC_TAC_TOE)).toBe('GobblerView');
    expect(getGameServiceName(GameType.ULTIMATE_TIC_TAC_TOE)).toBe('UltimateTicTacToeService');
  });

  it('every entry has matching i18n name/rules-tab keys in en + schema', () => {
    const enNames = extractObjectKeys(enSource, 'gameNames');
    const schemaNames = extractObjectKeys(schemaSource, 'gameNames');
    const enTabs = extractObjectKeys(enSource, 'tabs');
    const schemaTabs = extractObjectKeys(schemaSource, 'tabs');

    for (const entry of GAME_REGISTRY) {
      expect(enNames).toContain(entry.nameKey);
      expect(schemaNames).toContain(entry.nameKey);
      expect(enTabs).toContain(entry.rulesTabKey);
      expect(schemaTabs).toContain(entry.rulesTabKey);
    }
  });

  it('every entry with a descKey has it in en + schema rules.lobby', () => {
    for (const entry of GAME_REGISTRY) {
      if (!entry.descKey) continue;
      expect(enSource).toMatch(new RegExp(`\\b${entry.descKey}\\s*:`));
      expect(schemaSource).toMatch(new RegExp(`\\b${entry.descKey}\\s*:`));
    }
  });

  it('i18n schema gameNames has no key missing from the en dictionary', () => {
    const schemaNames = extractObjectKeys(schemaSource, 'gameNames');
    const enNames = extractObjectKeys(enSource, 'gameNames');
    for (const key of schemaNames) {
      expect(enNames).toContain(key);
    }
  });
});