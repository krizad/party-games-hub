import { GameType } from './core';

export type TTTVariantId = 'normal' | 'gobbler' | 'ultimate';

/**
 * A playable variant of a game. Variants reuse the parent entry's lobby
 * identity but resolve to their own engine (api service + web view).
 */
export interface GameVariant {
  id: string;
  gameType: GameType;
  nameKey: string;
  slug: string;
  apiService: string;
  webView: string;
}

/**
 * Central game registry — single source of truth for everything the web
 * lobby and the API need to know about a game. Adding a new game = adding
 * one entry here plus the engine/view files it points at.
 */
export interface GameRegistryEntry {
  gameType: GameType;
  slug: string;
  nameKey: string;
  rulesTabKey: string;
  descKey?: string;
  icon: string;
  color: string;
  hoverColor: string;
  textColor: 'text-black' | 'text-white';
  order: number;
  minPlayers: number;
  hasSettings: boolean;
  apiService: string;
  webView: string;
  webSettings?: string;
  rulesComponent: string;
  variants?: GameVariant[];
}

export const GAME_REGISTRY: GameRegistryEntry[] = [
  {
    gameType: GameType.WHO_KNOW,
    slug: 'who-know',
    nameKey: 'whoKnow',
    rulesTabKey: 'whoKnow',
    descKey: 'whoKnowDesc',
    icon: '🕵️',
    color: '#818CF8',
    hoverColor: '#6366F1',
    textColor: 'text-white',
    order: 0,
    minPlayers: 4,
    hasSettings: true,
    apiService: 'WhoKnowService',
    webView: 'WhoKnowView',
    webSettings: 'WhoKnowSettings',
    rulesComponent: 'WhoKnowRules',
  },
  {
    gameType: GameType.TIC_TAC_TOE,
    slug: 'tic-tac-toe',
    nameKey: 'ticTacToe',
    rulesTabKey: 'ticTacToe',
    descKey: 'ticTacToeDesc',
    icon: '❌⭕️',
    color: '#A1A1AA',
    hoverColor: '#71717A',
    textColor: 'text-white',
    order: 1,
    minPlayers: 2,
    hasSettings: false,
    apiService: 'TicTacToeService',
    webView: 'TicTacToeView',
    rulesComponent: 'TicTacToeRules',
    variants: [
      {
        id: 'normal',
        gameType: GameType.TIC_TAC_TOE,
        nameKey: 'ticTacToe',
        slug: 'tic-tac-toe',
        apiService: 'TicTacToeService',
        webView: 'TicTacToeView',
      },
      {
        id: 'gobbler',
        gameType: GameType.GOBBLER_TIC_TAC_TOE,
        nameKey: 'gobbler',
        slug: 'gobbler',
        apiService: 'GobblerService',
        webView: 'GobblerView',
      },
      {
        id: 'ultimate',
        gameType: GameType.ULTIMATE_TIC_TAC_TOE,
        nameKey: 'ultimateTTT',
        slug: 'ultimate-tic-tac-toe',
        apiService: 'UltimateTicTacToeService',
        webView: 'UltimateTicTacToeView',
      },
    ],
  },
  {
    gameType: GameType.RPS,
    slug: 'rps',
    nameKey: 'handDuel',
    rulesTabKey: 'handDuel',
    descKey: 'handDuelDesc',
    icon: '✌️✊✋',
    color: '#FBBF24',
    hoverColor: '#F59E0B',
    textColor: 'text-black',
    order: 2,
    minPlayers: 2,
    hasSettings: true,
    apiService: 'RPSService',
    webView: 'RPSView',
    webSettings: 'RpsSettings',
    rulesComponent: 'RPSRules',
  },
  {
    gameType: GameType.WHO_AM_I,
    slug: 'who-am-i',
    nameKey: 'whoAmI',
    rulesTabKey: 'whoAmI',
    descKey: 'whoAmIDesc',
    icon: '🤔❓',
    color: '#F472B6',
    hoverColor: '#EC4899',
    textColor: 'text-white',
    order: 3,
    minPlayers: 2,
    hasSettings: true,
    apiService: 'WhoAmIService',
    webView: 'WhoAmIView',
    webSettings: 'WhoAmISettings',
    rulesComponent: 'WhoAmIRules',
  },
  {
    gameType: GameType.WHO_FIRST,
    slug: 'who-first',
    nameKey: 'whoFirst',
    rulesTabKey: 'whoFirst',
    descKey: 'whoFirstDesc',
    icon: '🛎️',
    color: '#34D399',
    hoverColor: '#10B981',
    textColor: 'text-white',
    order: 4,
    minPlayers: 2,
    hasSettings: false,
    apiService: 'WhoFirstService',
    webView: 'WhoFirstView',
    rulesComponent: 'WhoFirstRules',
  },
];

export function getLobbyGames(): GameRegistryEntry[] {
  return [...GAME_REGISTRY].sort((a, b) => a.order - b.order);
}

/**
 * Resolve the registry entry that owns a game type — either the entry whose
 * gameType matches, or the entry that declares the game type as a variant.
 */
export function getGameEntry(gameType: GameType): GameRegistryEntry | undefined {
  return GAME_REGISTRY.find((entry) => {
    if (entry.gameType === gameType) return true;
    return entry.variants?.some((variant) => variant.gameType === gameType);
  });
}

export function getVariantForGameType(gameType: GameType): GameVariant | undefined {
  for (const entry of GAME_REGISTRY) {
    const variant = entry.variants?.find((v) => v.gameType === gameType);
    if (variant) return variant;
  }
  return undefined;
}

/** View component name for a specific engine game type (handles variants). */
export function getGameViewName(gameType: GameType): string | undefined {
  const entry = getGameEntry(gameType);
  if (!entry) return undefined;
  if (entry.gameType === gameType) return entry.webView;
  return getVariantForGameType(gameType)?.webView;
}

/** API service class name for a specific engine game type (handles variants). */
export function getGameServiceName(gameType: GameType): string | undefined {
  const entry = getGameEntry(gameType);
  if (!entry) return undefined;
  if (entry.gameType === gameType) return entry.apiService;
  return getVariantForGameType(gameType)?.apiService;
}