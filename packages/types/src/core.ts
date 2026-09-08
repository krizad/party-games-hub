import { TicTacToeState } from './tic-tac-toe';
import { RPSState } from './rps';
import { GobblerState } from './gobbler-tic-tac-toe';
import { WinningTeam, Role } from './who-know';
import { WhoAmIGameState } from './who-am-i';
import { WhoFirstState } from './who-first';
import { UltimateTicTacToeState } from './ultimate-tic-tac-toe';

export const APP_VERSION = 'v1.0.0';

export enum RoomStatus {
  LOBBY = 'LOBBY',
  PLAYING = 'PLAYING',
  WORD_SETTING = 'WORD_SETTING',
  QUESTIONING = 'QUESTIONING',
  VOTING = 'VOTING',
  RESULT = 'RESULT',
}

export enum GameType {
  WHO_KNOW = 'WHO_KNOW',
  TIC_TAC_TOE = 'TIC_TAC_TOE',
  RPS = 'RPS',
  GOBBLER_TIC_TAC_TOE = 'GOBBLER_TIC_TAC_TOE',
  WHO_AM_I = 'WHO_AM_I',
  WHO_FIRST = 'WHO_FIRST',
  ULTIMATE_TIC_TAC_TOE = 'ULTIMATE_TIC_TAC_TOE',
}

// Socket Constants
export const SOCKET_EVENTS = {
  CREATE_ROOM: 'create_room',
  LEAVE_ROOM: 'leave_room',
  JOIN_ROOM: 'join_room',
  SESSION_ASSIGNED: 'session_assigned',
  ROOM_STATE_UPDATED: 'room_state_updated',
  PRIVATE_STATE_UPDATED: 'private_state_updated',
  ROOM_DELETED: 'room_deleted',
  START_GAME: 'start_game',
  ROLE_ASSIGNED: 'role_assigned',
  SET_WORD: 'set_word',
  WORD_SETTING_COMPLETED: 'word_setting_completed',
  END_QUESTIONING: 'end_questioning',
  STOP_TIMER: 'stop_timer',
  TIMER_UPDATE: 'timer_update',
  SUBMIT_VOTE: 'submit_vote',
  RESET_GAME: 'reset_game',
  UPDATE_CONFIG: 'update_config',
  GET_AVAILABLE_ROOMS: 'get_available_rooms',
  AVAILABLE_ROOMS_UPDATED: 'available_rooms_updated',
  ERROR: 'error',
  // Tic-Tac-Toe specific events
  TTT_JOIN_SIDE: 'ttt_join_side',
  TTT_MAKE_MOVE: 'ttt_make_move',
  TTT_RESET: 'ttt_reset',
  // RPS specific events
  RPS_NEXT_ROUND: 'rps_next_round',
  RPS_MAKE_CHOICE: 'rps_make_choice',
  RPS_RESET: 'rps_reset',
  // Gobbler Tic-Tac-Toe specific events
  GOBBLER_JOIN_SIDE: 'gobbler_join_side',
  GOBBLER_PLACE: 'gobbler_place',
  GOBBLER_MOVE: 'gobbler_move',
  GOBBLER_RESET: 'gobbler_reset',
  // Who Am I specific events
  WHO_AM_I_SUBMIT_WORDS: 'who_am_i_submit_words',
  WHO_AM_I_SUBMIT_PLAYER_WORD: 'who_am_i_submit_player_word',
  WHO_AM_I_GET_CATEGORIES: 'who_am_i_get_categories',
  WHO_AM_I_CATEGORIES_LIST: 'who_am_i_categories_list',
  GAME_ACTION: 'game_action',
  // Spectator events
  SPECTATE_JOIN: 'spectate_join',
  // Ultimate Tic-Tac-Toe specific events
  UTTT_JOIN_SIDE: 'uttt_join_side',
  UTTT_MAKE_MOVE: 'uttt_make_move',
  UTTT_RESET: 'uttt_reset',
} as const;

export interface UserState {
  id: string;
  name: string;
  socketId: string;
  role?: Role;
  score: number;
  roomId: string;
  hasBeenHost?: boolean;
  connected?: boolean;
  /** True when the player joined after the game started: they watch but cannot play. */
  isViewer?: boolean;
  color?: string;
  avatar?: string;
}

export interface RoomConfig {
  hostSelection: 'ROUND_ROBIN' | 'RANDOM' | 'FIXED';
  timerMin: number;
  rpsBestOf?: number; // e.g., 1, 3, 5
  rpsMode?: '1V1_ROUND_ROBIN' | 'ALL_AT_ONCE';
  language?: 'en' | 'th';
  // Who Am I config
  maxRounds?: number;
  wordMode?: 'HOST_INPUT' | 'RANDOM' | 'PLAYER_INPUT' | 'AI_GENERATED';
  wordCategory?: string;
  // Who First config
  whoFirstPenalty?: boolean;
  whoFirstHostPlays?: boolean;
  whoFirstMinCountdownMs?: number;
  whoFirstMaxCountdownMs?: number;
  whoFirstInfiniteRounds?: boolean;
  whoFirstShowCounter?: boolean;
  whoFirstMaxRounds?: number;
}

export interface RoomState {
  id: string;
  gameType: GameType;
  code: string;
  status: RoomStatus;
  roomHostId: string;
  players: UserState[];
  createdAt: Date;
  endTime?: number;
  votes?: Record<string, string>;
  winner?: WinningTeam;
  hostPlayerId?: string;
  config: RoomConfig;
  ticTacToeState?: TicTacToeState;
  rpsState?: RPSState;
  gobblerState?: GobblerState;
  whoAmIState?: WhoAmIGameState;
  whoFirstState?: WhoFirstState;
  ultimateTicTacToeState?: UltimateTicTacToeState;
}

export interface AvailableRoom {
  code: string;
  gameType: GameType;
  hostName: string;
  playerCount: number;
}
