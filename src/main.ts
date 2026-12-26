import Phaser from 'phaser';
import './ui/styles/base.css';
import './ui/styles/ui.css';
import './ui/styles/debug.css';
import { gameConfig } from './game/config';
import { setupDev } from './dev/console';
import { loadGame, watchAutosave } from './core/state';
import { applyOffline, startClock } from './core/simulate';
import { mountTopbar } from './ui/topbar';
import { mountStatsPanel } from './ui/statsPanel';
import { mountPantry } from './ui/pantry';
import { mountDebugMenu } from './ui/debugMenu';
import { mountShortcuts } from './ui/shortcuts';

loadGame();
applyOffline();
watchAutosave();
startClock();
mountStatsPanel();
mountPantry();
mountTopbar();

const game = new Phaser.Game(gameConfig);
setupDev(game);
mountDebugMenu();
mountShortcuts();
