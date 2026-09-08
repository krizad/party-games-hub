'use client';

import type { ComponentType } from 'react';
import { useGameStore } from '@/store/useGameStore';
import { getGameEntry } from '@repo/types';

import { WhoKnowSettings } from '@/components/games/who-know/WhoKnowSettings';
import { RpsSettings } from '@/components/games/rps/RpsSettings';
import { WhoAmISettings } from '@/components/games/who-am-i/WhoAmISettings';

const SETTINGS_COMPONENTS: Record<string, ComponentType> = {
  WhoKnowSettings,
  RpsSettings,
  WhoAmISettings,
};

export function GameSettingsManager() {
  const { room } = useGameStore();

  if (!room) return null;

  const entry = getGameEntry(room.gameType);
  if (!entry?.hasSettings || !entry.webSettings) return null;

  const Settings = SETTINGS_COMPONENTS[entry.webSettings];
  if (!Settings) return null;

  return (
    <div className="w-full max-w-sm bg-amber-50 border border-amber-200 p-4 space-y-4">
      <Settings />
    </div>
  );
}