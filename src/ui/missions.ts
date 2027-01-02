import { ACHIEVEMENT_DEFS } from '../content/achievements';
import { STREAK_BONUS_CAP } from '../content/economy';
import type { MissionView } from '../core/daily';
import { activeMissions, claimMission, ensureDaily, streakBonusFor } from '../core/daily';
import { on } from '../core/events';
import { getState } from '../core/state';
import { createSheet, type Sheet } from './sheet';

const FLAME_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.4 3.2c.5 3.4 4.8 4.4 4.8 9.2A5.2 5.2 0 0 1 12 17.6a5.2 5.2 0 0 1-5.2-5.2c0-2 1-3.4 2.2-4.4.4 1.4 1.2 2.2 2.2 2.4-0.4-2.8.2-5.2 1.2-7.2Z"/><path d="M12 20.4h.01"/></svg>';
const CHECK_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.6 4.4 4.4L19 7.4"/></svg>';
const LOCK_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.4" y="10.6" width="13.2" height="9.4" rx="2.2"/><path d="M8.4 10.4V8a3.6 3.6 0 0 1 7.2 0v2.4"/></svg>';
const COIN_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.6l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"/></svg>';

let sheet: Sheet | null = null;
let body: HTMLElement | null = null;

function section(title: string): { section: HTMLElement; content: HTMLElement } {
  const node = document.createElement('section');
  node.className = 'missions-section';
  const heading = document.createElement('h3');
  heading.className = 'missions-section__title';
  heading.textContent = title;
  const content = document.createElement('div');
  content.className = 'missions-section__content';
  node.append(heading, content);
  return { section: node, content };
}

function missionRow(mission: MissionView): HTMLElement {
  const row = document.createElement('article');
  row.className = `mission${mission.claimed ? ' is-claimed' : mission.progress >= mission.target ? ' is-ready' : ''}`;
  row.dataset.missionId = mission.id;
  const head = document.createElement('div');
  head.className = 'mission__head';
  const title = document.createElement('h4');
  title.className = 'mission__title';
  title.textContent = mission.title;
  const reward = document.createElement('span');
  reward.className = 'mission__reward';
  reward.innerHTML = `<span class="mission__coin">${COIN_ICON}</span>+${mission.reward}`;
  head.append(title, reward);
  const bar = document.createElement('div');
  bar.className = 'mission__bar';
  const fill = document.createElement('span');
  fill.className = 'mission__bar-fill';
  fill.style.width = `${Math.min(100, (mission.progress / mission.target) * 100)}%`;
  bar.append(fill);
  const foot = document.createElement('div');
  foot.className = 'mission__foot';
  const count = document.createElement('span');
  count.className = 'mission__count';
  count.textContent = `${Math.min(mission.progress, mission.target)}/${mission.target}`;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mission__claim';
  if (mission.claimed) {
    button.textContent = 'Reclamada';
    button.disabled = true;
    button.classList.add('is-claimed');
  } else if (mission.progress >= mission.target) {
    button.textContent = 'Reclamar';
    button.addEventListener('click', () => {
      const result = claimMission(mission.id);
      if (result.ok) render();
    });
  } else {
    button.textContent = 'En progreso';
    button.disabled = true;
  }
  foot.append(count, button);
  row.append(head, bar, foot);
  return row;
}

function achievementRow(def: (typeof ACHIEVEMENT_DEFS)[number]): HTMLElement {
  const state = getState();
  const unlockedAt = state.achievements[def.id];
  const unlocked = typeof unlockedAt === 'number';
  const current = Math.min(state.lifetime[def.metric], def.goal);
  const row = document.createElement('article');
  row.className = `achievement${unlocked ? ' is-unlocked' : ''}`;
  const icon = document.createElement('span');
  icon.className = 'achievement__icon';
  icon.innerHTML = unlocked ? CHECK_ICON : LOCK_ICON;
  const info = document.createElement('div');
  info.className = 'achievement__info';
  const head = document.createElement('div');
  head.className = 'achievement__head';
  const name = document.createElement('h4');
  name.className = 'achievement__name';
  name.textContent = def.name;
  const reward = document.createElement('span');
  reward.className = 'achievement__reward';
  reward.innerHTML = `<span class="achievement__coin">${COIN_ICON}</span>+${def.reward}`;
  head.append(name, reward);
  const desc = document.createElement('p');
  desc.className = 'achievement__desc';
  desc.textContent = def.description;
  info.append(head, desc);
  if (!unlocked) {
    const bar = document.createElement('div');
    bar.className = 'achievement__bar';
    const fill = document.createElement('span');
    fill.style.width = `${Math.min(100, (current / def.goal) * 100)}%`;
    bar.append(fill);
    const count = document.createElement('span');
    count.className = 'achievement__count';
    count.textContent = `${current}/${def.goal}`;
    info.append(bar, count);
  }
  row.append(icon, info);
  return row;
}

function render(): void {
  if (!body) return;
  ensureDaily();
  const state = getState();
  body.replaceChildren();

  const streak = section('Racha de cuidado');
  const streakCard = document.createElement('div');
  streakCard.className = 'streak';
  const flame = document.createElement('span');
  flame.className = 'streak__flame';
  flame.innerHTML = FLAME_ICON;
  const streakInfo = document.createElement('div');
  streakInfo.className = 'streak__info';
  const streakTitle = document.createElement('strong');
  streakTitle.className = 'streak__title';
  streakTitle.textContent = state.streak.count > 0 ? `Racha de ${state.streak.count} día${state.streak.count === 1 ? '' : 's'}` : 'Aún sin racha';
  const today = state.daily.day;
  const doneToday = state.streak.lastDay === today;
  const streakNote = document.createElement('p');
  streakNote.className = 'streak__note';
  streakNote.textContent = doneToday
    ? `Hoy ya cuenta. La primera acción del día te dio +${streakBonusFor(state.streak.count)} monedas (tope ${STREAK_BONUS_CAP}).`
    : `Cuida a Any hoy para mantenerla. La primera acción del día regala hasta ${STREAK_BONUS_CAP} monedas.`;
  streakInfo.append(streakTitle, streakNote);
  streakCard.append(flame, streakInfo);
  streak.content.append(streakCard);
  body.append(streak.section);

  const missions = section('Misiones de hoy');
  for (const mission of activeMissions()) missions.content.append(missionRow(mission));
  body.append(missions.section);

  const achievements = section('Logros');
  const list = document.createElement('div');
  list.className = 'achievements';
  for (const def of ACHIEVEMENT_DEFS) list.append(achievementRow(def));
  achievements.content.append(list);
  body.append(achievements.section);
}

export function openMissions(): void {
  if (!sheet) {
    sheet = createSheet({ title: 'Misiones y logros', className: 'sheet--missions' });
    body = document.createElement('div');
    body.className = 'missions';
    sheet.body.append(body);
    const refresh = (): void => {
      if (sheet?.isOpen()) render();
    };
    on('daily:changed', refresh);
    on('coins:changed', refresh);
    on('achievement:unlocked', refresh);
  }
  render();
  if (!sheet.isOpen()) sheet.open();
}
