/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { GamesService } from './games.service';
import { WhoKnowService } from './who-know/who-know.service';
import { TicTacToeService } from './tic-tac-toe/tic-tac-toe.service';
import { RPSService } from './rps/rps.service';
import { GobblerService } from './gobbler/gobbler.service';
import { WhoAmIService } from './who-am-i/who-am-i.service';
import { WhoFirstService } from './who-first/who-first.service';
import { UltimateTicTacToeService } from './ultimate-tic-tac-toe/ultimate-tic-tac-toe.service';
import { PlayerSessionService } from './player-session.service';
import { PrivateStateService } from './private-state.service';
import { RoomTimerService } from './room-timer.service';
import {
  RoomState,
  RoomStatus,
  GameType,
  Role,
  getGameEntry,
  getGameViewName,
} from '@repo/types';

describe('GamesService', () => {
  let service: GamesService;
  let whoKnowService: WhoKnowService;
  let ticTacToeService: TicTacToeService;
  let rpsService: RPSService;
  let gobblerService: GobblerService;
  let whoAmIService: WhoAmIService;
  let whoFirstService: WhoFirstService;
  let ultimateTicTacToeService: UltimateTicTacToeService;
  let playerSessionService: PlayerSessionService;
  let privateStateService: PrivateStateService;
  let roomTimerService: RoomTimerService;

  const mockGameServices: Record<string, any> = {
    whoKnow: {
      remapVotes: jest.fn(),
      assignRoles: jest.fn(),
      setWord: jest.fn(),
      stopTimer: jest.fn(),
      endQuestioning: jest.fn(),
      submitVote: jest.fn(),
      checkVoteResolution: jest.fn(),
      resetGame: jest.fn(),
      handleQuestioningTimeout: jest.fn(),
    },
    ticTacToe: {
      remapSocketId: jest.fn(),
      joinSide: jest.fn(),
      makeMove: jest.fn(),
      reset: jest.fn(),
    },
    rps: {
      remapSocketId: jest.fn(),
      assignRoles: jest.fn(),
      makeChoice: jest.fn(),
      nextRound: jest.fn(),
      reset: jest.fn(),
    },
    gobbler: {
      remapSocketId: jest.fn(),
      createInitialInventory: jest.fn(),
      joinSide: jest.fn(),
      placePiece: jest.fn(),
      movePiece: jest.fn(),
      reset: jest.fn(),
    },
    whoAmI: {
      remapSocketId: jest.fn(),
      startGameAwaitHostInput: jest.fn(),
      startGameRandom: jest.fn(),
      startGameAiGenerated: jest.fn(),
      startGamePlayerInput: jest.fn(),
      submitPlayerWord: jest.fn(),
      handleGameAction: jest.fn(),
      getCategories: jest.fn(),
      startGameHostInput: jest.fn(),
      resetGame: jest.fn(),
    },
    whoFirst: {
      remapSocketId: jest.fn(),
      startGame: jest.fn(),
      handleGameAction: jest.fn(),
      setActive: jest.fn(),
      resetGame: jest.fn(),
    },
    ultimateTicTacToe: {
      remapSocketId: jest.fn(),
      createInitialState: jest.fn(),
      joinSide: jest.fn(),
      makeMove: jest.fn(),
      reset: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockGameServices.whoKnow.remapVotes.mockImplementation(
      (votes: any, oldSocket: string, newSocket: string) => {
        if (votes[oldSocket]) {
          votes[newSocket] = votes[oldSocket];
          delete votes[oldSocket];
        }
        for (const key of Object.keys(votes)) {
          if (votes[key] === oldSocket) votes[key] = newSocket;
        }
      },
    );
    mockGameServices.ticTacToe.remapSocketId.mockImplementation((state: any, oldS: string, newS: string) => {
      if (state.playerXId === oldS) state.playerXId = newS;
      if (state.playerOId === oldS) state.playerOId = newS;
    });
    mockGameServices.rps.remapSocketId.mockImplementation((state: any, oldS: string, newS: string) => {
      if (state.activePlayers) {
        const idx = state.activePlayers.indexOf(oldS);
        if (idx !== -1) state.activePlayers[idx] = newS;
      }
    });
    mockGameServices.gobbler.remapSocketId.mockImplementation((state: any, oldS: string, newS: string) => {
      if (state.playerXId === oldS) state.playerXId = newS;
      if (state.playerOId === oldS) state.playerOId = newS;
    });
    mockGameServices.whoAmI.remapSocketId.mockImplementation((state: any, oldS: string, newS: string) => {
      if (state.players) {
        for (const p of state.players) {
          if (p.socketId === oldS) p.socketId = newS;
        }
      }
    });
    mockGameServices.whoFirst.remapSocketId.mockImplementation((state: any, oldS: string, newS: string) => {
      if (state.activePlayers) {
        const idx = state.activePlayers.indexOf(oldS);
        if (idx !== -1) state.activePlayers[idx] = newS;
      }
      if (state.players) {
        for (const p of state.players) {
          if (p.socketId === oldS) p.socketId = newS;
        }
      }
    });
    mockGameServices.ultimateTicTacToe.remapSocketId.mockImplementation(
      (state: any, oldS: string, newS: string) => {
        if (state.playerXId === oldS) state.playerXId = newS;
        if (state.playerOId === oldS) state.playerOId = newS;
      },
    );
    mockGameServices.gobbler.createInitialInventory.mockReturnValue(
      Array.from({ length: 6 }, (_, i) => ({ id: `piece${i}`, size: (i % 3) + 1 })),
    );
    mockGameServices.ultimateTicTacToe.createInitialState.mockReturnValue({
      subBoards: Array.from({ length: 9 }, () => ({ cells: Array(9).fill(null) })),
      macroBoard: Array(9).fill(null),
      currentTurn: 'X',
      activeMacroIndex: null,
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamesService,
        { provide: WhoKnowService, useValue: mockGameServices.whoKnow },
        { provide: TicTacToeService, useValue: mockGameServices.ticTacToe },
        { provide: RPSService, useValue: mockGameServices.rps },
        { provide: GobblerService, useValue: mockGameServices.gobbler },
        { provide: WhoAmIService, useValue: mockGameServices.whoAmI },
        { provide: WhoFirstService, useValue: mockGameServices.whoFirst },
        { provide: UltimateTicTacToeService, useValue: mockGameServices.ultimateTicTacToe },
        PlayerSessionService,
        PrivateStateService,
        RoomTimerService,
      ],
    }).compile();

    service = module.get<GamesService>(GamesService);
    whoKnowService = module.get<WhoKnowService>(WhoKnowService);
    ticTacToeService = module.get<TicTacToeService>(TicTacToeService);
    rpsService = module.get<RPSService>(RPSService);
    gobblerService = module.get<GobblerService>(GobblerService);
    whoAmIService = module.get<WhoAmIService>(WhoAmIService);
    whoFirstService = module.get<WhoFirstService>(WhoFirstService);
    ultimateTicTacToeService = module.get<UltimateTicTacToeService>(UltimateTicTacToeService);
    playerSessionService = module.get<PlayerSessionService>(PlayerSessionService);
    privateStateService = module.get<PrivateStateService>(PrivateStateService);
    roomTimerService = module.get<RoomTimerService>(RoomTimerService);
    playerSessionService.clearAll();
    (service as any).rooms = new Map();
    (service as any).secretWords = new Map();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createRoom', () => {
    it('creates a Who Know? room by default', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      expect(room).toBeDefined();
      expect(room.code).toHaveLength(6);
      expect(room.gameType).toBe(GameType.WHO_KNOW);
      expect(room.config).toMatchObject({
        hostSelection: 'ROUND_ROBIN',
        timerMin: 5,
        rpsBestOf: 3,
        rpsMode: '1V1_ROUND_ROBIN',
        language: 'th',
      });
    });

    it('creates a Tic-Tac-Toe room', () => {
      const room = service.createRoom('host1', GameType.TIC_TAC_TOE);
      expect(room.ticTacToeState).toBeDefined();
      expect(room.ticTacToeState.board).toHaveLength(9);
      expect(room.ticTacToeState.board.every((cell: any) => cell === null)).toBe(true);
      expect(room.ticTacToeState.currentTurn).toBe('X');
    });

    it('creates an RPS room', () => {
      const room = service.createRoom('host1', GameType.RPS);
      expect(room.rpsState).toBeDefined();
      expect(room.rpsState.activePlayers).toEqual([]);
      expect(room.rpsState.queue).toEqual([]);
      expect(room.rpsState.choices).toEqual({});
      expect(room.rpsState.scores).toEqual({});
    });

    it('creates a Gobbler room', () => {
      const room = service.createRoom('host1', GameType.GOBBLER_TIC_TAC_TOE);
      expect(room.gobblerState).toBeDefined();
      expect(room.gobblerState.board).toHaveLength(9);
      expect(room.gobblerState.currentTurn).toBe('X');
      expect(room.gobblerState.inventory.X).toHaveLength(6);
      expect(room.gobblerState.inventory.O).toHaveLength(6);
      expect(room.gobblerState.scores).toEqual({ X: 0, O: 0 });
    });

    it('creates a Who Am I room', () => {
      const room = service.createRoom('host1', GameType.WHO_AM_I);
      expect(room.config.maxRounds).toBe(3);
      expect(room.config.wordMode).toBe('RANDOM');
    });

    it('creates an Ultimate Tic-Tac-Toe room', () => {
      const room = service.createRoom('host1', GameType.ULTIMATE_TIC_TAC_TOE);
      expect(room.ultimateTicTacToeState).toBeDefined();
      expect(room.ultimateTicTacToeState.subBoards).toHaveLength(9);
    });

    it('creates a Who First room', () => {
      const room = service.createRoom('host1', GameType.WHO_FIRST);
      expect(room.gameType).toBe(GameType.WHO_FIRST);
    });

    it('stores the room and returns it via getRoom', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      expect(service.getRoom(room.code)).toEqual(room);
    });
  });

  describe('findRoomCodeBySocketId', () => {
    it('finds the room code by socket id', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      expect(service.findRoomCodeBySocketId('host1')).toBe(room.code);
    });

    it('returns null for an unknown socket', () => {
      expect(service.findRoomCodeBySocketId('nobody')).toBeNull();
    });
  });

  describe('getRoom', () => {
    it('returns the room for an existing code', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      expect(service.getRoom(room.code)).toBeDefined();
    });

    it('returns undefined for a missing code', () => {
      expect(service.getRoom('XXXXXX')).toBeUndefined();
    });
  });

  describe('joinRoom', () => {
    it('returns null for a non-existent room', () => {
      const result = service.joinRoom('XXXXXX', { id: 'nobody', name: 'player1', socketId: 'nobody' });
      expect(result).toBeNull();
    });

    it('adds a player to the room', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      service.joinRoom(room.code, { id: 'host1', name: 'Host', socketId: 'host1' });
      const result = service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      expect(result).not.toBeNull();
      expect(result!.players).toHaveLength(2);
      const alice = result!.players.find((p) => p.name === 'Alice');
      expect(alice).toBeDefined();
      expect(alice!.socketId).toBe('p1');
      expect(alice!.score).toBe(0);
      expect(alice!.connected).toBe(true);
    });

    it('rejects a duplicate name', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      const result = service.joinRoom(room.code, { id: 'p2', name: 'Alice', socketId: 'p2' });
      expect(result).toBeNull();
    });

    it('reconnects a player using the pending session token', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      const token = playerSessionService.takePendingToken('p1');
      expect(token).not.toBeNull();
      const result = service.joinRoom(
        room.code,
        { id: 'p1New', name: 'Alice', socketId: 'p1New' },
        token!,
      );
      expect(result).not.toBeNull();
      expect(result!.players).toHaveLength(2);
      const alice = result!.players.find((p) => p.name === 'Alice');
      expect(alice!.socketId).toBe('p1New');
      expect(alice!.connected).toBe(true);
    });

    it('updates the host socket id on reconnect', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      const token = playerSessionService.takePendingToken('host1');
      const result = service.joinRoom(
        room.code,
        { id: 'host1New', name: 'Host', socketId: 'host1New' },
        token!,
      );
      expect(result!.roomHostId).toBe('host1New');
    });

    it('migrates who-know votes on reconnect', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      service.joinRoom(room.code, { id: 'p2', name: 'Bob', socketId: 'p2' });
      const stored = service.getRoom(room.code)!;
      stored.votes = { p1: 'p2', p2: 'p1' };
      const token = playerSessionService.takePendingToken('p1');
      const result = service.joinRoom(
        room.code,
        { id: 'p1New', name: 'Alice', socketId: 'p1New' },
        token!,
      );
      expect(result!.votes!['p1New']).toBe('p2');
      expect(result!.votes!['p1']).toBeUndefined();
      expect(result!.votes!['p2']).toBe('p1New');
    });

    it('rejects a reconnect attempt that hijacks a name', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      service.joinRoom(room.code, { id: 'host1', name: 'Host', socketId: 'host1' });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      const result = service.joinRoom(room.code, { id: 'attacker', name: 'Host', socketId: 'attacker' });
      expect(result).toBeNull();
    });

    it('persists the joined room in the store', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      const stored = service.getRoom(room.code)!;
      expect(stored.players.some((p) => p.name === 'Alice')).toBe(true);
    });
  });

  describe('leaveRoom', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('returns NOT_IN_ROOM for a player not in any room', () => {
      const result = service.leaveRoom('nobody', true);
      expect(result.outcome).toBe('NOT_IN_ROOM');
    });

    it('closes the room when the host explicitly leaves', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      const result = service.leaveRoom('host1', true);
      expect(result.outcome).toBe('ROOM_CLOSED');
      expect(service.getRoom(room.code)).toBeUndefined();
      expect(roomTimerService.clearRoom).toBeDefined();
    });

    it('keeps the room alive for a grace period on host disconnect', () => {
      jest.useFakeTimers();
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      const result = service.leaveRoom('host1', false);
      expect(result.outcome).toBe('PLAYER_LEFT');
      const stored = service.getRoom(room.code)!;
      expect(stored.players.find((p) => p.socketId === 'host1')!.connected).toBe(false);
      jest.advanceTimersByTime(60_000);
      expect(service.getRoom(room.code)).toBeUndefined();
    });

    it('transfers host to a connected player when the host disconnects in LOBBY', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
service.joinRoom(room.code, { id: "host1", name: "Host", socketId: "host1" });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      service.joinRoom(room.code, { id: 'p2', name: 'Bob', socketId: 'p2' });
      service.leaveRoom('host1', false);
      const stored = service.getRoom(room.code)!;
      expect(stored.roomHostId).toBe('p1');
      expect(stored.players[0].connected).toBe(false);
    });

    it('transfers host mid-game on disconnect', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      room.status = RoomStatus.PLAYING;
      service.joinRoom(room.code, { id: 'host1', name: 'Host', socketId: 'host1' });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      service.leaveRoom('host1', false);
      const stored = service.getRoom(room.code)!;
      expect(stored.roomHostId).toBe('p1');
    });

    it('does not transfer host to a disconnected player', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      jest.useFakeTimers();
      service.joinRoom(room.code, { id: 'host1', name: 'Host', socketId: 'host1' });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      service.leaveRoom('p1', false);
      service.leaveRoom('host1', false);
      jest.advanceTimersByTime(60_000);
      expect(service.getRoom(room.code)).toBeUndefined();
    });

    it('removes the player on explicit leave', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      service.joinRoom(room.code, { id: 'host1', name: 'Host', socketId: 'host1' });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      const result = service.leaveRoom('p1', true);
      expect(result.outcome).toBe('PLAYER_LEFT');
      const stored = service.getRoom(room.code)!;
      expect(stored.players.some((p) => p.socketId === 'p1')).toBe(false);
    });

    it('marks a player disconnected on non-explicit leave during PLAYING', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      room.status = RoomStatus.PLAYING;
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      const result = service.leaveRoom('p1', false);
      expect(result.outcome).toBe('PLAYER_LEFT');
      const stored = service.getRoom(room.code)!;
      expect(stored.players.find((p) => p.socketId === 'p1')!.connected).toBe(false);
    });

    it('preserves private state on a transient disconnect', () => {
      const room = service.createRoom('host1', GameType.WHO_AM_I);
      jest.useFakeTimers();
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      privateStateService.set(room.code, 'p1', 'waiMyWord', 'Apple');
      service.leaveRoom('p1', false);
      expect(privateStateService.get(room.code, 'p1', 'waiMyWord')).toBe('Apple');
      jest.advanceTimersByTime(60_000);
      expect(privateStateService.get(room.code, 'p1', 'waiMyWord')).toBeUndefined();
    });

    it('clears private state on an explicit leave', () => {
      const room = service.createRoom('host1', GameType.WHO_AM_I);
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      privateStateService.set(room.code, 'p1', 'waiMyWord', 'Apple');
      service.leaveRoom('p1', true);
      expect(privateStateService.get(room.code, 'p1', 'waiMyWord')).toBeUndefined();
    });
  });

  describe('viewer mode', () => {
    const startPlayingRoom = (gameType: GameType = GameType.TIC_TAC_TOE) => {
      const room = service.createRoom('host1', gameType);
      room.status = RoomStatus.PLAYING;
      return room;
    };

    it('marks players who join mid-game as viewers', () => {
      const room = startPlayingRoom(GameType.TIC_TAC_TOE);
      const result = service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      expect(result!.players.find((p) => p.socketId === 'p1')!.isViewer).toBe(true);
    });

    it('does not mark lobby joiners as viewers', () => {
      const room = service.createRoom('host1', GameType.TIC_TAC_TOE);
      const result = service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      expect(result!.players.find((p) => p.socketId === 'p1')!.isViewer).toBeUndefined();
    });

    it('blocks gameplay actions from viewers', () => {
      const room = startPlayingRoom(GameType.ULTIMATE_TIC_TAC_TOE);
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      const result = service.utttMakeMove(room.code, 'p1', 0, 0);
      expect(result).toBeNull();
    });

    it('still allows the same actions for regular players', () => {
      const room = service.createRoom('host1', GameType.ULTIMATE_TIC_TAC_TOE);
      service.joinRoom(room.code, { id: 'host1', name: 'Host', socketId: 'host1' });
      mockGameServices.ultimateTicTacToe.makeMove.mockReturnValue(room);
      const result = service.utttMakeMove(room.code, 'host1', 0, 0);
      expect(ultimateTicTacToeService.makeMove).toHaveBeenCalledWith(room, 'host1', 0, 0);
      expect(result).toBeDefined();
    });

    it('hands the host role to a viewer when no one else is available', () => {
      const room = startPlayingRoom(GameType.TIC_TAC_TOE);
      service.joinRoom(room.code, { id: 'host1', name: 'Host', socketId: 'host1' });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      service.leaveRoom('host1', false);
      const stored = service.getRoom(room.code)!;
      expect(stored.roomHostId).toBe('p1');
    });

    it('prefers a non-viewer for host transfer', () => {
      const room = startPlayingRoom(GameType.TIC_TAC_TOE);
      service.joinRoom(room.code, { id: 'host1', name: 'Host', socketId: 'host1' });
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      service.joinRoom(room.code, { id: 'p2', name: 'Bob', socketId: 'p2' });
      const p1 = service.getRoom(room.code)!.players.find((p) => p.socketId === 'p1')!;
      p1.isViewer = false;
      service.leaveRoom('host1', false);
      const stored = service.getRoom(room.code)!;
      expect(stored.roomHostId).toBe('p1');
    });

    it('clears viewer flags when returning to LOBBY', () => {
      const room = startPlayingRoom(GameType.TIC_TAC_TOE);
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      room.status = RoomStatus.LOBBY;
      mockGameServices.ticTacToe.reset.mockReturnValue(room);
      service.resetGame(room.code, 'host1');
      const stored = service.getRoom(room.code)!;
      for (const p of stored.players) {
        expect(p.isViewer).toBeUndefined();
      }
    });
  });

  describe('getAvailableRooms', () => {
    it('lists only LOBBY rooms', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      room.status = RoomStatus.PLAYING;
      service.createRoom('host2', GameType.RPS);
      const rooms = service.getAvailableRooms();
      expect(rooms.some((r) => r.code === room.code)).toBe(false);
      expect(rooms.some((r) => r.code !== room.code)).toBe(true);
    });
  });

  describe('updateConfig', () => {
    it('updates the config for the host in LOBBY', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      const result = service.updateConfig(room.code, 'host1', { timerMin: 10 });
      expect(result).not.toBeNull();
      expect(service.getRoom(room.code)!.config.timerMin).toBe(10);
    });

    it('rejects non-host updates', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      const result = service.updateConfig(room.code, 'p1', { timerMin: 10 });
      expect(result).toBeNull();
    });

    it('discards unknown and out-of-range config values', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      service.updateConfig(room.code, 'host1', {
        timerMin: 999,
        language: 'en',
        unknown: 'value',
      } as any);
      const config = service.getRoom(room.code)!.config;
      expect(config.timerMin).toBe(5);
      expect(config.language).toBe('en');
      expect((config as any).unknown).toBeUndefined();
    });
  });

  describe('assignRoles', () => {
    it('returns null for a non-existent room', async () => {
      const result = await service.assignRoles('XXXXXX', 'host1');
      expect(result).toBeNull();
    });

    it('delegates to RPSService', async () => {
      const room = service.createRoom('host1', GameType.RPS);
      const updated = { ...room, status: RoomStatus.PLAYING };
      mockGameServices.rps.assignRoles.mockReturnValue({ room: updated, roles: {} });
      const result = await service.assignRoles(room.code, 'host1');
      expect(mockGameServices.rps.assignRoles).toHaveBeenCalled();
      expect(result!.room.status).toBe(RoomStatus.PLAYING);
    });

    it('routes WHO_AM_I RANDOM mode to startGameRandom', async () => {
      const room = service.createRoom('host1', GameType.WHO_AM_I);
      const result = await service.assignRoles(room.code, 'host1');
      expect(mockGameServices.whoAmI.startGameRandom).toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('routes WHO_AM_I HOST_INPUT mode to startGameAwaitHostInput', async () => {
      const room = service.createRoom('host1', GameType.WHO_AM_I);
      service.updateConfig(room.code, 'host1', { wordMode: 'HOST_INPUT' } as any);
      await service.assignRoles(room.code, 'host1');
      expect(mockGameServices.whoAmI.startGameAwaitHostInput).toHaveBeenCalled();
    });

    it('defaults to WhoKnowService', async () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      mockGameServices.whoKnow.assignRoles.mockReturnValue({ room, roles: {} });
      const result = await service.assignRoles(room.code, 'host1');
      expect(mockGameServices.whoKnow.assignRoles).toHaveBeenCalled();
      expect(result!.room).toBe(room);
    });
  });

  describe('setWord', () => {
    it('delegates to WhoKnowService', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      service.setWord(room.code, 'apple', 'host1');
      expect(mockGameServices.whoKnow.setWord).toHaveBeenCalled();
    });
  });

  describe('stopTimer', () => {
    it('delegates to WhoKnowService', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      service.stopTimer(room.code, 'host1');
      expect(mockGameServices.whoKnow.stopTimer).toHaveBeenCalled();
    });
  });

  describe('endQuestioning', () => {
    it('delegates to WhoKnowService', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      service.endQuestioning(room.code, 'host1');
      expect(mockGameServices.whoKnow.endQuestioning).toHaveBeenCalled();
    });
  });

  describe('submitVote', () => {
    it('delegates to WhoKnowService', () => {
      const room = service.createRoom('host1', GameType.WHO_KNOW);
      service.joinRoom(room.code, { id: 'p1', name: 'Alice', socketId: 'p1' });
      service.submitVote(room.code, 'p1', 'host1');
      expect(mockGameServices.whoKnow.submitVote).toHaveBeenCalled();
    });
  });

  describe('resetGame', () => {
    const resettableRoom = (gameType: GameType) => {
      const room = service.createRoom('host1', gameType);
      room.status = RoomStatus.RESULT;
      return room;
    };

    it('delegates WHO_AM_I to WhoAmIService', () => {
      const room = resettableRoom(GameType.WHO_AM_I);
      service.resetGame(room.code, 'host1');
      expect(mockGameServices.whoAmI.resetGame).toHaveBeenCalled();
    });

    it('delegates WHO_KNOW to WhoKnowService with secret words map', () => {
      const room = resettableRoom(GameType.WHO_KNOW);
      service.resetGame(room.code, 'host1');
      expect(mockGameServices.whoKnow.resetGame).toHaveBeenCalledWith(
        room,
        'host1',
        expect.any(Map),
      );
    });

    it('delegates TIC_TAC_TOE to TicTacToeService', () => {
      const room = resettableRoom(GameType.TIC_TAC_TOE);
      service.resetGame(room.code, 'host1');
      expect(mockGameServices.ticTacToe.reset).toHaveBeenCalled();
    });

    it('delegates RPS to RPSService', () => {
      const room = resettableRoom(GameType.RPS);
      service.resetGame(room.code, 'host1');
      expect(mockGameServices.rps.reset).toHaveBeenCalled();
    });

    it('delegates GOBBLER to GobblerService', () => {
      const room = resettableRoom(GameType.GOBBLER_TIC_TAC_TOE);
      service.resetGame(room.code, 'host1');
      expect(mockGameServices.gobbler.reset).toHaveBeenCalled();
    });

    it('delegates WHO_FIRST to WhoFirstService', () => {
      const room = resettableRoom(GameType.WHO_FIRST);
      service.resetGame(room.code, 'host1');
      expect(mockGameServices.whoFirst.resetGame).toHaveBeenCalled();
    });

    it('delegates ULTIMATE_TIC_TAC_TOE to UltimateTicTacToeService', () => {
      const room = resettableRoom(GameType.ULTIMATE_TIC_TAC_TOE);
      service.resetGame(room.code, 'host1');
      expect(mockGameServices.ultimateTicTacToe.reset).toHaveBeenCalled();
    });

    it('returns null for an unknown game type', () => {
      const room = resettableRoom('UNKNOWN' as GameType);
      const result = service.resetGame(room.code, 'host1');
      expect(result).toBeNull();
    });

    it('returns null for a missing room', () => {
      const result = service.resetGame('XXXXXX', 'host1');
      expect(result).toBeNull();
    });
  });

  describe('getSecretWord', () => {
    it('returns undefined when no word set', () => {
      expect(service.getSecretWord('TEST')).toBeUndefined();
    });
  });

  describe('ticTacToe delegation', () => {
    it('joins a side', () => {
      const room = service.createRoom('host1', GameType.TIC_TAC_TOE);
      const updated = { ...room, status: RoomStatus.PLAYING };
      mockGameServices.ticTacToe.joinSide.mockReturnValue(updated);
      const result = service.tttJoinSide(room.code, 'host1', 'X');
      expect(mockGameServices.ticTacToe.joinSide).toHaveBeenCalledWith(room, 'host1', 'X');
      expect(result).not.toBeNull();
      expect(service.getRoom(room.code)!.status).toBe(RoomStatus.PLAYING);
    });

    it('makes a move', () => {
      const room = service.createRoom('host1', GameType.TIC_TAC_TOE);
      mockGameServices.ticTacToe.makeMove.mockReturnValue(room);
      service.tttMakeMove(room.code, 'host1', 0);
      expect(mockGameServices.ticTacToe.makeMove).toHaveBeenCalledWith(room, 'host1', 0);
    });

    it('resets', () => {
      const room = service.createRoom('host1', GameType.TIC_TAC_TOE);
      service.tttReset(room.code, 'host1');
      expect(mockGameServices.ticTacToe.reset).toHaveBeenCalled();
    });

    it('returns null for a missing room', () => {
      expect(service.tttJoinSide('XXXXXX', 'p1', 'X')).toBeNull();
      expect(service.tttMakeMove('XXXXXX', 'p1', 0)).toBeNull();
      expect(service.tttReset('XXXXXX', 'p1')).toBeNull();
    });
  });

  describe('RPS delegation', () => {
    it('makes a choice', () => {
      const room = service.createRoom('host1', GameType.RPS);
      mockGameServices.rps.makeChoice.mockReturnValue(room);
      service.rpsMakeChoice(room.code, 'host1', 'ROCK' as any);
      expect(mockGameServices.rps.makeChoice).toHaveBeenCalledWith(room, 'host1', 'ROCK');
    });

    it('advances to the next round', () => {
      const room = service.createRoom('host1', GameType.RPS);
      service.rpsNextRound(room.code, 'host1');
      expect(mockGameServices.rps.nextRound).toHaveBeenCalled();
    });

    it('resets', () => {
      const room = service.createRoom('host1', GameType.RPS);
      service.rpsReset(room.code, 'host1');
      expect(mockGameServices.rps.reset).toHaveBeenCalled();
    });
  });

  describe('Gobbler delegation', () => {
    it('joins a side', () => {
      const room = service.createRoom('host1', GameType.GOBBLER_TIC_TAC_TOE);
      service.gobblerJoinSide(room.code, 'host1', 'X');
      expect(mockGameServices.gobbler.joinSide).toHaveBeenCalled();
    });

    it('places a piece', () => {
      const room = service.createRoom('host1', GameType.GOBBLER_TIC_TAC_TOE);
      service.gobblerPlacePiece(room.code, 'host1', 'piece1', 0);
      expect(mockGameServices.gobbler.placePiece).toHaveBeenCalledWith(room, 'host1', 'piece1', 0);
    });

    it('moves a piece', () => {
      const room = service.createRoom('host1', GameType.GOBBLER_TIC_TAC_TOE);
      service.gobblerMovePiece(room.code, 'host1', 0, 4);
      expect(mockGameServices.gobbler.movePiece).toHaveBeenCalledWith(room, 'host1', 0, 4);
    });
  });

  describe('Ultimate Tic-Tac-Toe delegation', () => {
    it('joins a side', () => {
      const room = service.createRoom('host1', GameType.ULTIMATE_TIC_TAC_TOE);
      service.utttJoinSide(room.code, 'host1', 'X');
      expect(mockGameServices.ultimateTicTacToe.joinSide).toHaveBeenCalled();
    });

    it('makes a move', () => {
      const room = service.createRoom('host1', GameType.ULTIMATE_TIC_TAC_TOE);
      mockGameServices.ultimateTicTacToe.makeMove.mockReturnValue(room);
      service.utttMakeMove(room.code, 'host1', 0, 1);
      expect(mockGameServices.ultimateTicTacToe.makeMove).toHaveBeenCalledWith(
        room,
        'host1',
        0,
        1,
      );
    });

    it('resets', () => {
      const room = service.createRoom('host1', GameType.ULTIMATE_TIC_TAC_TOE);
      service.utttReset(room.code, 'host1');
      expect(mockGameServices.ultimateTicTacToe.reset).toHaveBeenCalled();
    });
  });

  describe('WhoAmI delegation', () => {
    it('submits a player word', () => {
      const room = service.createRoom('host1', GameType.WHO_AM_I);
      const updated = { ...room, whoAmIState: room.whoAmIState };
      mockGameServices.whoAmI.submitPlayerWord.mockReturnValue({ room: updated, error: undefined });
      const result = service.whoAmISubmitPlayerWord(room.code, 'p1', 'Apple');
      expect(mockGameServices.whoAmI.submitPlayerWord).toHaveBeenCalled();
      expect(result).toEqual({ room: updated, error: undefined });
    });

    it('returns null for a missing room', () => {
      expect(service.whoAmISubmitPlayerWord('XXXXXX', 'p1', 'Apple')).toBeNull();
    });

    it('handles a game action', () => {
      const room = service.createRoom('host1', GameType.WHO_AM_I);
      mockGameServices.whoAmI.handleGameAction.mockReturnValue(room);
      service.whoAmIGameAction(room.code, 'p1', { type: 'SUBMIT_GUESS', guess: 'test' });
      expect(mockGameServices.whoAmI.handleGameAction).toHaveBeenCalled();
    });

    it('returns categories as a promise', () => {
      const room = service.createRoom('host1', GameType.WHO_AM_I);
      mockGameServices.whoAmI.getCategories.mockResolvedValue([{ name: 'Animals', count: 5 }]);
      const result = service.whoAmICategoriesList('en');
      expect(result).toBeInstanceOf(Promise);
    });

    it('starts a host-input game', () => {
      const room = service.createRoom('host1', GameType.WHO_AM_I);
      mockGameServices.whoAmI.startGameHostInput.mockReturnValue(room);
      service.whoAmIStartHostInput(room.code, 'host1', { p1: 'Apple' });
      expect(mockGameServices.whoAmI.startGameHostInput).toHaveBeenCalled();
    });
  });

  describe('WhoFirst delegation', () => {
    it('handles a game action', () => {
      const room = service.createRoom('host1', GameType.WHO_FIRST);
      mockGameServices.whoFirst.handleGameAction.mockReturnValue(room);
      service.whoFirstGameAction(room.code, 'host1', { type: 'READY' });
      expect(mockGameServices.whoFirst.handleGameAction).toHaveBeenCalled();
    });
  });

  describe('TTT variant routing via registry', () => {
    it('resolves each TTT variant to its own engine view', () => {
      expect(getGameEntry(GameType.TIC_TAC_TOE)).toBeDefined();
      expect(getGameEntry(GameType.GOBBLER_TIC_TAC_TOE)).toBeDefined();
      expect(getGameEntry(GameType.ULTIMATE_TIC_TAC_TOE)).toBeDefined();
      expect(getGameViewName(GameType.TIC_TAC_TOE)).toBe('TicTacToeView');
      expect(getGameViewName(GameType.GOBBLER_TIC_TAC_TOE)).toBe('GobblerView');
      expect(getGameViewName(GameType.ULTIMATE_TIC_TAC_TOE)).toBe('UltimateTicTacToeView');
    });

    it('routes Gobbler reset through the Gobbler engine', () => {
      const room = service.createRoom('host1', GameType.GOBBLER_TIC_TAC_TOE);
      room.status = RoomStatus.RESULT;
      service.resetGame(room.code, 'host1');
      expect(mockGameServices.gobbler.reset).toHaveBeenCalled();
    });
  });
});