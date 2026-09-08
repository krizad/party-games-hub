import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger, UseFilters } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { GamesService } from './games.service';
import { RoomTimerService } from './room-timer.service';
import { PrivateStateService } from './private-state.service';
import { WsExceptionFilter } from './ws-exception.filter';
import { SOCKET_EVENTS, RoomState, RoomStatus, Role, GameType, RPSChoice } from '@repo/types';

@UseFilters(WsExceptionFilter)
@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()) ?? '*',
  },
  // Tolerate flaky mobile networks: give clients up to ~80s of silence
  // (interval + timeout) before the server declares the connection dead.
  pingInterval: 20_000,
  pingTimeout: 60_000,
})
export class GamesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(GamesGateway.name);

  constructor(
    private readonly gamesService: GamesService,
    private readonly roomTimerService: RoomTimerService,
    private readonly privateStateService: PrivateStateService,
  ) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
    client.use(([event, payload], next) => {
      if (this.isValidPayload(event, payload)) return next();
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Invalid request payload' });
      next(new Error('Invalid request payload'));
    });
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    const result = this.gamesService.leaveRoom(client.id, false);
    this.handleLeaveResult(client, result);
  }

  @SubscribeMessage(SOCKET_EVENTS.LEAVE_ROOM)
  handleLeaveRoom(@ConnectedSocket() client: Socket) {
    const result = this.gamesService.leaveRoom(client.id, true);
    this.handleLeaveResult(client, result);

    const roomCode =
      'room' in result ? result.room.code : 'code' in result ? result.code : undefined;
    if (roomCode) {
      client.leave(roomCode);
    }
    client.data.spectatingRoomCode = undefined;
  }

  /** Shared post-leave handling for both explicit leaves and disconnects. */
  private handleLeaveResult(
    client: Socket,
    result:
      | { outcome: 'ROOM_CLOSED'; code: string }
      | { outcome: 'ROOM_EMPTIED'; code: string }
      | { outcome: 'PLAYER_LEFT'; room: RoomState }
      | { outcome: 'NOT_IN_ROOM' },
  ): void {
    switch (result.outcome) {
      case 'ROOM_CLOSED':
        // Host left — the service already deleted the room and its timers.
        // Spectators may still be in the socket.io room; notify them.
        this.server.to(result.code).emit(SOCKET_EVENTS.ROOM_DELETED);
        break;
      case 'ROOM_EMPTIED':
      case 'PLAYER_LEFT':
        if (result.outcome === 'PLAYER_LEFT') {
          this.broadcastRoomState(result.room);
        }
        break;
      case 'NOT_IN_ROOM':
        break;
    }
    this.server.emit(SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED, this.gamesService.getAvailableRooms());
  }

  @SubscribeMessage(SOCKET_EVENTS.GET_AVAILABLE_ROOMS)
  handleGetAvailableRooms(@ConnectedSocket() client: Socket) {
    client.emit(SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED, this.gamesService.getAvailableRooms());
  }

  @SubscribeMessage(SOCKET_EVENTS.CREATE_ROOM)
  handleCreateRoom(
    @MessageBody() data: { name: string; gameType?: GameType },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.createRoom(client.id, data.gameType);
    const updatedRoom = this.gamesService.joinRoom(room.code, {
      id: client.id,
      name: data.name.trim(),
      socketId: client.id,
    });

    if (updatedRoom) {
      client.join(updatedRoom.code);
      this.emitSessionToken(client, updatedRoom.code);
      client.emit(SOCKET_EVENTS.ROOM_STATE_UPDATED, updatedRoom);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.JOIN_ROOM)
  handleJoinRoom(
    @MessageBody() data: { code: string; name: string; reconnectToken?: string },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.joinRoom(
      data.code.toUpperCase(),
      {
        id: client.id, // using socketId as temp ID
        name: data.name.trim(),
        socketId: client.id,
      },
      data.reconnectToken,
    );

    if (room) {
      client.join(room.code);
      this.emitSessionToken(client, room.code);
      this.broadcastRoomState(room);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );

      const player = room.players.find((p) => p.socketId === client.id);
      const playerRole = this.gamesService.getPlayerRole(room.code, client.id);
      if (player && playerRole) {
        if (room.status === RoomStatus.WORD_SETTING) {
          if (playerRole === Role.Host) {
            client.emit(SOCKET_EVENTS.ROLE_ASSIGNED, { role: playerRole });
          }
        } else if (room.status !== RoomStatus.LOBBY) {
          client.emit(SOCKET_EVENTS.ROLE_ASSIGNED, { role: playerRole });

          const secretWord = this.gamesService.getSecretWord(room.code);
          if (secretWord && (playerRole === Role.Host || playerRole === Role.Know)) {
            client.emit(SOCKET_EVENTS.WORD_SETTING_COMPLETED, { word: secretWord });
          }
        }
      }
    } else {
      client.emit(SOCKET_EVENTS.ERROR, {
        message: 'Room not found or player name is already in use',
      });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.START_GAME)
  async handleStartGame(@MessageBody() data: { code: string }, @ConnectedSocket() client: Socket) {
    const result = await this.gamesService.assignRoles(data.code, client.id);

    if (result) {
      // Broadcast updated room state
      this.broadcastRoomState(result.room);
      this.syncWhoFirstTimer(result.room);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );

      // ONLY dispatch the Host role upfront so they know they are the host to set the word
      const host = Object.entries(result.roles).find(([, role]) => role === Role.Host);
      if (host) {
        this.server.to(host[0]).emit(SOCKET_EVENTS.ROLE_ASSIGNED, { role: Role.Host });
      }
    } else {
      const roomInfo = this.gamesService.getRoom(data.code);
      const gameType = roomInfo?.gameType;
      let msg = 'Cannot start game.';
      if (gameType === GameType.WHO_KNOW) {
        msg = 'Cannot start game. Need at least 4 players (1 Host + 3 Players).';
      }
      client.emit(SOCKET_EVENTS.ERROR, { message: msg });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.SET_WORD)
  handleSetWord(
    @MessageBody() data: { code: string; word: string },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.setWord(data.code, data.word, client.id);

    if (room) {
      // Send the word ONLY to the Insider and Game Host
      const insider = room.players.find(
        (p) => this.gamesService.getPlayerRole(room.code, p.socketId) === Role.Know,
      );
      const gameHost = room.players.find(
        (p) => this.gamesService.getPlayerRole(room.code, p.socketId) === Role.Host,
      );

      if (insider)
        this.server
          .to(insider.socketId)
          .emit(SOCKET_EVENTS.WORD_SETTING_COMPLETED, { word: data.word });
      if (gameHost)
        this.server
          .to(gameHost.socketId)
          .emit(SOCKET_EVENTS.WORD_SETTING_COMPLETED, { word: data.word });

      // Now that the word is set, reveal everyone's roles to them privately
      room.players.forEach((player) => {
        const role = this.gamesService.getPlayerRole(room.code, player.socketId);
        if (role && role !== Role.Host) {
          this.server.to(player.socketId).emit(SOCKET_EVENTS.ROLE_ASSIGNED, { role });
        }
      });

      // Tell everyone else the phase changed
      this.broadcastRoomState(room);
      this.syncWhoKnowTimer(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, {
        message: 'Not authorized to set word or invalid room state.',
      });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.STOP_TIMER)
  handleStopTimer(@MessageBody() data: { code: string }, @ConnectedSocket() client: Socket) {
    const room = this.gamesService.stopTimer(data.code, client.id);

    if (room) {
      this.roomTimerService.cancel(room.code, 'who-know');
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, {
        message: 'Not authorized or invalid game state to stop timer.',
      });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.END_QUESTIONING)
  handleEndQuestioning(
    @MessageBody() data: { code: string; timeout?: boolean },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.endQuestioning(data.code, client.id, data.timeout);

    if (room) {
      // Transition to Voting phase for everyone
      this.roomTimerService.cancel(room.code, 'who-know');
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, {
        message: 'Not authorized or invalid game state to end questioning.',
      });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.SUBMIT_VOTE)
  handleSubmitVote(
    @MessageBody() data: { code: string; targetId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.submitVote(data.code, client.id, data.targetId);

    if (room) {
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Failed to submit vote.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.RESET_GAME)
  handleResetGame(@MessageBody() data: { code: string }, @ConnectedSocket() client: Socket) {
    const room = this.gamesService.resetGame(data.code, client.id);

    if (room) {
      this.roomTimerService.cancel(room.code, 'who-know');
      this.broadcastRoomState(room);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );
    } else {
      client.emit(SOCKET_EVENTS.ERROR, {
        message: 'Not authorized to reset game or invalid state.',
      });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.UPDATE_CONFIG)
  handleUpdateConfig(
    @MessageBody() data: { code: string; config: Partial<RoomState['config']> },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.updateConfig(data.code, client.id, data.config);

    if (room) {
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, {
        message: 'Not authorized to update config or invalid state.',
      });
    }
  }

  // --- Tic-Tac-Toe Game Actions ---

  @SubscribeMessage(SOCKET_EVENTS.TTT_JOIN_SIDE)
  handleTTTJoinSide(
    @MessageBody() data: { code: string; side: 'X' | 'O' },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.tttJoinSide(data.code, client.id, data.side);
    if (room) {
      this.broadcastRoomState(room);
      // If we transitioned to PLAYING, the available rooms list changed logic doesn't strictly need update
      // but safe to broadcast if lobby state changed.
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Not authorized or slot already taken.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.TTT_MAKE_MOVE)
  handleTTTMakeMove(
    @MessageBody() data: { code: string; index: number },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.tttMakeMove(data.code, client.id, data.index);
    if (room) {
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Invalid move.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.TTT_RESET)
  handleTTTReset(@MessageBody() data: { code: string }, @ConnectedSocket() client: Socket) {
    const room = this.gamesService.tttReset(data.code, client.id);
    if (room) {
      this.broadcastRoomState(room);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Not authorized to reset game.' });
    }
  }

  // --- Ultimate Tic-Tac-Toe Game Actions ---

  @SubscribeMessage(SOCKET_EVENTS.UTTT_JOIN_SIDE)
  handleUTTTJoinSide(
    @MessageBody() data: { code: string; side: 'X' | 'O' },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.utttJoinSide(data.code, client.id, data.side);
    if (room) {
      this.broadcastRoomState(room);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Not authorized or slot already taken.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.UTTT_MAKE_MOVE)
  handleUTTTMakeMove(
    @MessageBody() data: { code: string; macroIndex: number; microIndex: number },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.utttMakeMove(
      data.code,
      client.id,
      data.macroIndex,
      data.microIndex,
    );
    if (room) {
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Invalid move.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.UTTT_RESET)
  handleUTTTReset(@MessageBody() data: { code: string }, @ConnectedSocket() client: Socket) {
    const room = this.gamesService.utttReset(data.code, client.id);
    if (room) {
      this.broadcastRoomState(room);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Not authorized to reset game.' });
    }
  }

  // --- RPS Actions ---

  @SubscribeMessage(SOCKET_EVENTS.RPS_NEXT_ROUND)
  handleRPSNextRound(@MessageBody() data: { code: string }, @ConnectedSocket() client: Socket) {
    const room = this.gamesService.rpsNextRound(data.code, client.id);
    if (room) {
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Not authorized or slot already taken.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.RPS_MAKE_CHOICE)
  handleRPSMakeChoice(
    @MessageBody() data: { code: string; choice: RPSChoice },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.rpsMakeChoice(data.code, client.id, data.choice);
    if (room) {
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Invalid choice or not your turn.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.RPS_RESET)
  handleRPSReset(@MessageBody() data: { code: string }, @ConnectedSocket() client: Socket) {
    const room = this.gamesService.rpsReset(data.code, client.id);
    if (room) {
      this.broadcastRoomState(room);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Not authorized to reset game.' });
    }
  }

  // --- Gobbler Tic-Tac-Toe Actions ---

  @SubscribeMessage(SOCKET_EVENTS.GOBBLER_JOIN_SIDE)
  handleGobblerJoinSide(
    @MessageBody() data: { code: string; side: 'X' | 'O' },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.gobblerJoinSide(data.code, client.id, data.side);
    if (room) {
      this.broadcastRoomState(room);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Not authorized or slot already taken.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.GOBBLER_PLACE)
  handleGobblerPlace(
    @MessageBody() data: { code: string; pieceId: string; toIndex: number },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.gobblerPlacePiece(
      data.code,
      client.id,
      data.pieceId,
      data.toIndex,
    );
    if (room) {
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Invalid move or not your turn.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.GOBBLER_MOVE)
  handleGobblerMove(
    @MessageBody() data: { code: string; fromIndex: number; toIndex: number },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.gobblerMovePiece(
      data.code,
      client.id,
      data.fromIndex,
      data.toIndex,
    );
    if (room) {
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Invalid move or not your turn.' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.GOBBLER_RESET)
  handleGobblerReset(@MessageBody() data: { code: string }, @ConnectedSocket() client: Socket) {
    const room = this.gamesService.gobblerReset(data.code, client.id);
    if (room) {
      this.broadcastRoomState(room);
      this.server.emit(
        SOCKET_EVENTS.AVAILABLE_ROOMS_UPDATED,
        this.gamesService.getAvailableRooms(),
      );
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Not authorized to reset game.' });
    }
  }

  // --- Who Am I Actions ---
  @SubscribeMessage(SOCKET_EVENTS.WHO_AM_I_SUBMIT_WORDS)
  handleWhoAmISubmitWords(
    @MessageBody() data: { code: string; playerWords: Record<string, string> },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.whoAmIStartHostInput(data.code, client.id, data.playerWords);
    if (room) {
      this.broadcastRoomState(room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Cannot start Host Input mode' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.WHO_AM_I_SUBMIT_PLAYER_WORD)
  handleWhoAmISubmitPlayerWord(
    @MessageBody() data: { code: string; word: string },
    @ConnectedSocket() client: Socket,
  ) {
    const result = this.gamesService.whoAmISubmitPlayerWord(data.code, client.id, data.word);
    if (result && result.room) {
      if (result.error) {
        client.emit(SOCKET_EVENTS.ERROR, { message: result.error });
      }
      this.broadcastRoomState(result.room);
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Cannot submit word' });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.WHO_AM_I_GET_CATEGORIES)
  async handleWhoAmIGetCategories(
    @MessageBody() data: { lang?: string },
    @ConnectedSocket() client: Socket,
  ) {
    const categories = await this.gamesService.whoAmICategoriesList(data?.lang);
    client.emit(SOCKET_EVENTS.WHO_AM_I_CATEGORIES_LIST, categories);
  }

  @SubscribeMessage(SOCKET_EVENTS.GAME_ACTION)
  async handleGameAction(
    @MessageBody() data: { code: string; action: Record<string, unknown> },
    @ConnectedSocket() client: Socket,
  ) {
    if (!data?.action || typeof data.action !== 'object' || Array.isArray(data.action)) {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Invalid action' });
      return;
    }
    const roomInfo = this.gamesService.getRoom(data.code);
    if (roomInfo && roomInfo.gameType === GameType.WHO_AM_I) {
      const room = this.gamesService.whoAmIGameAction(data.code, client.id, data.action);
      if (room) {
        this.broadcastRoomState(room);
      } else {
        client.emit(SOCKET_EVENTS.ERROR, { message: 'Invalid action' });
      }
    } else if (roomInfo && roomInfo.gameType === GameType.WHO_FIRST) {
      const room = this.gamesService.whoFirstGameAction(
        data.code,
        client.id,
        data.action as { type: string; payload?: unknown },
      );
      if (room) {
        this.broadcastRoomState(room);
        this.syncWhoFirstTimer(room);
      } else {
        client.emit(SOCKET_EVENTS.ERROR, { message: 'Invalid action' });
      }
    } else if (!roomInfo) {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Room not found' });
    } else {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Game action not supported for this game type' });
    }
  }

  // --- Spectator ---

  @SubscribeMessage(SOCKET_EVENTS.SPECTATE_JOIN)
  handleSpectateJoin(
    @MessageBody() data: { code: string; name: string },
    @ConnectedSocket() client: Socket,
  ) {
    const room = this.gamesService.getRoom(data.code.toUpperCase());
    if (!room) {
      client.emit(SOCKET_EVENTS.ERROR, { message: 'Room not found' });
      return;
    }

    client.join(room.code);
    client.data.spectatingRoomCode = room.code;
    client.emit(SOCKET_EVENTS.ROOM_STATE_UPDATED, room);
  }

  // --- Private helpers ---

  private broadcastRoomState(room: RoomState): void {
    this.server.to(room.code).emit(SOCKET_EVENTS.ROOM_STATE_UPDATED, room);
    this.emitPrivateStates(room);
  }

  private emitPrivateStates(room: RoomState): void {
    for (const player of room.players) {
      const data = this.privateStateService.getSocketData(room.code, player.socketId);
      this.server.to(player.socketId).emit(SOCKET_EVENTS.PRIVATE_STATE_UPDATED, { data });
    }
  }

  private emitSessionToken(client: Socket, code: string): void {
    const reconnectToken = this.gamesService.getReconnectToken(code, client.id);
    const playerId = this.gamesService
      .getRoom(code)
      ?.players.find((player) => player.socketId === client.id)?.id;
    if (reconnectToken && playerId) {
      client.emit(SOCKET_EVENTS.SESSION_ASSIGNED, { code, reconnectToken, playerId });
    }
  }

  private syncWhoFirstTimer(room: RoomState): void {
    const deadline = room.whoFirstState?.countdownEndTime;
    if (room.whoFirstState?.phase !== 'COUNTDOWN' || !deadline) {
      this.roomTimerService.cancel(room.code, 'who-first');
      return;
    }

    this.roomTimerService.schedule(room.code, 'who-first', deadline, () => {
      const currentRoom = this.gamesService.getRoom(room.code);
      if (
        currentRoom?.whoFirstState?.phase !== 'COUNTDOWN' ||
        currentRoom.whoFirstState.countdownEndTime !== deadline
      ) {
        return;
      }

      const updatedRoom = this.gamesService.whoFirstSetActive(room.code);
      if (updatedRoom) {
        this.broadcastRoomState(updatedRoom);
        this.syncWhoFirstTimer(updatedRoom);
      }
    });
  }

  private syncWhoKnowTimer(room: RoomState): void {
    const deadline = room.endTime;
    if (room.status !== RoomStatus.QUESTIONING || !deadline) {
      this.roomTimerService.cancel(room.code, 'who-know');
      return;
    }

    this.roomTimerService.schedule(room.code, 'who-know', deadline, () => {
      const currentRoom = this.gamesService.getRoom(room.code);
      if (currentRoom?.status !== RoomStatus.QUESTIONING || currentRoom.endTime !== deadline) {
        return;
      }

      const updatedRoom = this.gamesService.whoKnowServerTimeout(room.code);
      if (updatedRoom) {
        this.broadcastRoomState(updatedRoom);
      }
    });
  }

  private isValidPayload(event: string, payload: unknown): boolean {
    if (event === SOCKET_EVENTS.LEAVE_ROOM || event === SOCKET_EVENTS.GET_AVAILABLE_ROOMS)
      return true;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;

    const data = payload as Record<string, unknown>;
    if (!this.hasSafeValues(data)) return false;
    if (event === SOCKET_EVENTS.CREATE_ROOM) {
      return (
        this.isValidName(data.name) &&
        (data.gameType === undefined || Object.values(GameType).includes(data.gameType as GameType))
      );
    }
    if (typeof data.code !== 'string' || !/^[a-z0-9]{6}$/i.test(data.code)) return false;
    if (event === SOCKET_EVENTS.JOIN_ROOM || event === SOCKET_EVENTS.SPECTATE_JOIN) {
      return (
        this.isValidName(data.name) &&
        (data.reconnectToken === undefined ||
          (typeof data.reconnectToken === 'string' && data.reconnectToken.length <= 100))
      );
    }
    if (event === SOCKET_EVENTS.UPDATE_CONFIG) {
      return !!data.config && typeof data.config === 'object' && !Array.isArray(data.config);
    }
    if (event === SOCKET_EVENTS.GAME_ACTION) {
      return !!data.action && typeof data.action === 'object' && !Array.isArray(data.action);
    }
    return true;
  }

  private isValidName(value: unknown): value is string {
    return typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 40;
  }

  private hasSafeValues(value: unknown, depth = 0): boolean {
    if (depth > 4) return false;
    if (typeof value === 'string') return value.length <= 500;
    if (typeof value === 'number') return Number.isFinite(value);
    if (typeof value === 'boolean' || value === null || value === undefined) return true;
    if (Array.isArray(value)) {
      return value.length <= 100 && value.every((item) => this.hasSafeValues(item, depth + 1));
    }
    if (typeof value === 'object') {
      const entries = Object.entries(value);
      return (
        entries.length <= 50 &&
        entries.every(([key, item]) => key.length <= 100 && this.hasSafeValues(item, depth + 1))
      );
    }
    return false;
  }
}