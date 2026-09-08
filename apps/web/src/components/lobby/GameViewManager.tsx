'use client';

import type { ComponentType } from 'react';
import { RoomStatus } from '@repo/types';
import { getGameEntry, getGameViewName } from '@repo/types';
import { useGameStore } from '@/store/useGameStore';
import { GobblerView } from '@/components/games/gobbler/GobblerView';
import { TicTacToeView } from '@/components/games/tic-tac-toe/TicTacToeView';
import { RPSView } from '@/components/games/rps/RPSView';
import { WhoAmIView } from '@/components/games/who-am-i/WhoAmIView';
import { WhoFirstView } from '@/components/games/who-first/WhoFirstView';
import { UltimateTicTacToeView } from '@/components/games/ultimate-tic-tac-toe/UltimateTicTacToeView';
import { WhoKnowView } from '@/components/games/who-know/WhoKnowView';
import { PlayerGrid } from '@/components/lobby/PlayerGrid';
import { GameSettingsManager } from '@/components/lobby/GameSettingsManager';
import { LobbyStartButton } from '@/components/lobby/LobbyStartButton';
import { useTranslate } from '@/hooks/useTranslate';

const VIEW_COMPONENTS: Record<string, ComponentType> = {
  WhoKnowView,
  GobblerView,
  TicTacToeView,
  RPSView,
  WhoAmIView,
  WhoFirstView,
  UltimateTicTacToeView,
};

export function GameViewManager() {
  const { room } = useGameStore();
  const { t } = useTranslate();

  if (!room) return null;

  const renderGameView = () => {
    const entry = getGameEntry(room.gameType);
    const viewName = getGameViewName(room.gameType);
    const View = viewName ? VIEW_COMPONENTS[viewName] : undefined;

    const isLobbyWaiting = entry?.hasSettings && room.status === RoomStatus.LOBBY;

    if (View && !isLobbyWaiting) {
      return <View />;
    }

    return (
      <div className="flex-1 flex flex-col bg-white border-4 border-black p-2 sm:p-4 shadow-[4px_4px_0_0_#000] min-h-[300px] overflow-y-auto">
        {room.status === RoomStatus.LOBBY && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 min-h-[150px]">
            <h4 className="text-lg font-black uppercase text-black tracking-widest bg-white px-4 py-2 rounded-lg border-4 border-black shadow-[4px_4px_0_0_#000]">
              {t('lobby.waitingRoom')}
            </h4>
            <GameSettingsManager />
            <LobbyStartButton />
          </div>
        )}
        {room.status !== RoomStatus.LOBBY && <WhoKnowView />}
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2 sm:gap-4 relative w-full">
      {/* Left: Players Table (Hidden on mobile/tablet during active game, visible on PC always) */}
      <div
        className={`${room.status === RoomStatus.LOBBY ? 'flex' : 'hidden lg:flex'} lg:flex-none lg:w-72 xl:w-80 flex-col min-h-0 h-fit max-h-[40vh] lg:max-h-full`}
      >
        <PlayerGrid />
      </div>

      {/* Right: Game Area */}
      <div className="flex-1 flex flex-col min-w-0">{renderGameView()}</div>
    </div>
  );
}