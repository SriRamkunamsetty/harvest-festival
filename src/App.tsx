import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { InventoryModal } from './components/InventoryModal';
import { KolamModal } from './components/KolamModal';
import {
  CreditsModal,
  DialogueBox,
  GameOverModal,
  PauseModal,
  SettingsModal,
  VictoryModal,
} from './components/Overlays';
import { PongalPotModal } from './components/PongalPotModal';
import { StoryIntro } from './components/StoryIntro';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapModal } from './components/WorldMapModal';
import { gameAudio } from './game/audio';
import { HarvestGameEngine } from './game/engine';
import type {
  AbilityId,
  ActiveModal,
  AudioSettings,
  DialogueState,
  HudSnapshot,
} from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<HarvestGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [kolamInfo, setKolamInfo] = useState<{ puzzleId: string; unlocksMechanism?: string } | null>(null);
  const [dialogue, setDialogue] = useState<DialogueState | null>(null);
  const [audio, setAudio] = useState<AudioSettings>(() => gameAudio.getSettings());

  const openModal = useCallback((next: ActiveModal) => {
    setModal(next);
    engineRef.current?.setModalPaused(next !== null);
  }, []);

  const closeModal = useCallback(() => {
    setModal(null);
    setDialogue(null);
    setKolamInfo(null);
    engineRef.current?.setModalPaused(false);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new HarvestGameEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onOpenKolam: (puzzleId, unlocksMechanism) => {
        setKolamInfo({ puzzleId, unlocksMechanism });
        setModal('kolam');
        engine.setModalPaused(true);
      },
      onOpenPongal: () => {
        setModal('pongal');
        engine.setModalPaused(true);
      },
      onDialogue: (dlg) => {
        setDialogue(dlg);
        setModal(dlg ? 'dialogue' : null);
        engine.setModalPaused(Boolean(dlg));
      },
      onScreenChange: (scr) => {
        if (scr === 'paused' || scr === 'title' || scr === 'victory' || scr === 'gameover') {
          setDialogue(null);
          setKolamInfo(null);
          setModal(null);
          engine.setModalPaused(false);
        }
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewGame(true);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleUpdateAudio = (partial: Partial<AudioSettings>) => {
    const next = gameAudio.updateSettings(partial);
    setAudio(next);
  };

  const handleCastAbility = (id: AbilityId) => {
    if (id === 'lifePulse') engineRef.current?.castLifePulse();
    else if (id === 'natureGrowth') engineRef.current?.castNatureGrowth();
    else if (id === 'sunlightBurst') engineRef.current?.castSunlightBurst();
  };

  const screen = hud?.screen ?? 'title';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#1b140d]">
      {/* Isolated Canvas surface mounted once */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block h-full w-full"
        aria-label="Festival Fantasy Kingdom of Golden Harvest game world"
      />

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          hasSave={Boolean(hud?.hasSave)}
          onPlay={() => engineRef.current?.startNewGame(false)}
          onContinue={() => engineRef.current?.continueGame()}
          onOpenSettings={() => openModal('settings')}
          onOpenCredits={() => openModal('credits')}
        />
      )}

      {/* Skippable Story Intro */}
      {screen === 'intro' && (
        <StoryIntro onComplete={() => engineRef.current?.finishIntro()} />
      )}

      {/* Active Gameplay HUD */}
      {screen === 'playing' && hud && (
        <GameHUD
          hud={hud}
          muted={audio.muted}
          onToggleMute={() => handleUpdateAudio({ muted: !audio.muted })}
          onPause={() => engineRef.current?.setPaused(true)}
          onOpenInventory={() => openModal('inventory')}
          onOpenMap={() => openModal('map')}
          onCastAbility={handleCastAbility}
          onInteract={() => engineRef.current?.interact()}
          onTouchMove={(dir) => engineRef.current?.setTouchMove(dir)}
          onTouchJumpStart={() => engineRef.current?.triggerJump()}
          onTouchJumpEnd={() => engineRef.current?.releaseJump()}
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          onResume={() => engineRef.current?.setPaused(false)}
          onRestartCheckpoint={() => engineRef.current?.restartCheckpoint()}
          onOpenSettings={() => setModal('settings')}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Victory Celebration */}
      {screen === 'victory' && hud && (
        <VictoryModal
          hud={hud}
          onPlayAgain={() => engineRef.current?.startNewGame(true)}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Game Over */}
      {screen === 'gameover' && hud && (
        <GameOverModal
          hud={hud}
          onRetry={() => engineRef.current?.restartCheckpoint()}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* In-Game & Title Modals */}
      {modal === 'inventory' && hud && (
        <InventoryModal hud={hud} onClose={closeModal} />
      )}

      {modal === 'map' && hud && (
        <WorldMapModal
          currentZone={hud.zoneId}
          unlockedZones={hud.unlockedZones}
          onTravel={(zoneId) => {
            engineRef.current?.travelToZone(zoneId);
            closeModal();
          }}
          onClose={closeModal}
        />
      )}

      {modal === 'kolam' && kolamInfo && (
        <KolamModal
          puzzleId={kolamInfo.puzzleId}
          onSolved={() => {
            engineRef.current?.completeKolamPuzzle(kolamInfo.puzzleId, kolamInfo.unlocksMechanism);
            closeModal();
          }}
          onClose={closeModal}
        />
      )}

      {modal === 'pongal' && hud && (
        <PongalPotModal
          inventory={hud.inventory}
          alreadyCooked={hud.cookedPongal}
          onCooked={(quality, bonusEnergy, bonusCrystals) => {
            engineRef.current?.completePongalCook(quality, bonusEnergy, bonusCrystals);
          }}
          onClose={closeModal}
        />
      )}

      {modal === 'dialogue' && dialogue && (
        <DialogueBox
          dialogue={dialogue}
          onNext={() => {
            if (dialogue.index < dialogue.lines.length - 1) {
              setDialogue({ ...dialogue, index: dialogue.index + 1 });
            } else {
              closeModal();
            }
          }}
        />
      )}

      {modal === 'settings' && (
        <SettingsModal
          audio={audio}
          onUpdateAudio={handleUpdateAudio}
          onResetSave={() => engineRef.current?.resetAllSaveData()}
          onClose={() => {
            if (screen === 'paused') setModal(null);
            else closeModal();
          }}
        />
      )}

      {modal === 'credits' && <CreditsModal onClose={closeModal} />}
    </main>
  );
}
