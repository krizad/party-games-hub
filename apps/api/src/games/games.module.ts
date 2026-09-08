import { Module } from '@nestjs/common';
import { GamesGateway } from './games.gateway';
import { GamesService } from './games.service';
import { WhoKnowService } from './who-know/who-know.service';
import { TicTacToeService } from './tic-tac-toe/tic-tac-toe.service';
import { RPSService } from './rps/rps.service';
import { GobblerService } from './gobbler/gobbler.service';
import { WhoAmIService } from './who-am-i/who-am-i.service';
import { WhoFirstService } from './who-first/who-first.service';
import { UltimateTicTacToeService } from './ultimate-tic-tac-toe/ultimate-tic-tac-toe.service';
import { PlayerSessionService } from './player-session.service';
import { RoomTimerService } from './room-timer.service';
import { PrivateStateService } from './private-state.service';

@Module({
  providers: [
    GamesGateway,
    GamesService,
    WhoKnowService,
    TicTacToeService,
    RPSService,
    GobblerService,
    WhoAmIService,
    WhoFirstService,
    UltimateTicTacToeService,
    PlayerSessionService,
    RoomTimerService,
    PrivateStateService,
  ],
})
export class GamesModule {}