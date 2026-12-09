/* ============================================================
   GOD OF SYSTEMS — ABSOLUTE PROTOCOL
   Real-world Protagonist System Engine
   ============================================================ */

const STORAGE_KEY = 'god_of_systems_v1';

// Rank thresholds (level required)
const RANK_THRESHOLDS = [
  { rank: 'E', min: 1, title: 'Novice Host' },
  { rank: 'D', min: 5, title: 'Awakened' },
  { rank: 'C', min: 12, title: 'Adept' },
  { rank: 'B', min: 25, title: 'Elite' },
  { rank: 'A', min: 40, title: 'Master' },
  { rank: 'S', min: 60, title: 'Sovereign' },
  { rank: 'SS', min: 85, title: 'Transcendent' },
  { rank: 'SSS', min: 120, title: 'Mythic' },
  { rank: 'GOD', min: 200, title: 'Absolute' }
];

const DEFAULT_STATE = {
  level: 1,
  xp: 0,
  freePoints: 0,
  systemPoints: 0,
  streak: 0,
  lastDailyReset: null,
  attributes: {
    vitality: 10,
    discipline: 10,
    intelligence: 10,
    focus: 10,
    charisma: 10,
    wealth: 10,
    insight: 10
  },
  skills: {
    physical: { name: 'Physical Conditioning', level: 1, xp: 0, icon: '⚡' },
    mental: { name: 'Mental Mastery', level: 1, xp: 0, icon: '🧠' },
    social: { name: 'Social Dominance', level: 1, xp: 0, icon: '🗣' },
    financial: { name: 'Financial Engine', level: 1, xp: 0, icon: '💎' },
    creative: { name: 'Creative Force', level: 1, xp: 0, icon: '✨' },
    strategic: { name: 'Strategic Command', level: 1, xp: 0, icon: '♟' }
  },
  dailyQuests: [],
  weeklyQuests: [],
  mainQuests: [
    {
      id: 'main_1',
      name: 'Establish Foundation',
      desc: 'Complete 7 daily quests in total',
      progress: 0,
      target: 7,
      reward: 'Title: Foundation Builder + 50 System Points',
      completed: false
    }
  ],
  inventory: [
    { id: 'starter', name: 'System Core', icon: '💠', desc: 'The origin of your power' }
  ],
  history: [],
  titles: ['Novice Host']
};

// ---------- STATE ----------
let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...JSON.parse(JSON.stringify(DEFAULT_STATE)), ...parsed };
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---------- CORE CALCULATIONS ----------
function xpForLevel(level) {
  return Math.floor(100 * Math.pow(1.35, level - 1));
}

function getRankInfo(level) {
  let current = RANK_THRESHOLDS[0];
  for (const r of RANK_THRESHOLDS) {
    if (level >= r.min) current = r;
  }
  return current;
}

function skillXpForLevel(level) {
  return 50 + (level - 1) * 30;
}

// ---------- QUEST GENERATION ----------
const DAILY_POOL = [
  { name: 'Morning Protocol', desc: 'Complete a focused morning routine (movement + planning)', xp: 40, attr: 'discipline', skill: 'physical' },
  { name: 'Deep Work Session', desc: 'Perform 60+ minutes of uninterrupted focused work', xp: 55, attr: 'focus', skill: 'mental' },
  { name: 'Physical Training', desc: 'Complete a deliberate training session', xp: 50, attr: 'vitality', skill: 'physical' },
  { name: 'Knowledge Intake', desc: 'Study or learn something meaningful for 30+ minutes', xp: 45, attr: 'intelligence', skill: 'mental' },
  { name: 'Social Action', desc: 'Initiate a valuable conversation or connection', xp: 40, attr: 'charisma', skill: 'social' },
  { name: 'Financial Move', desc: 'Take one concrete action toward income or wealth growth', xp: 50, attr: 'wealth', skill: 'financial' },
  { name: 'Creative Output', desc: 'Produce something creative (write, design, build, ideate)', xp: 45, attr: 'insight', skill: 'creative' },
  { name: 'Reflection Log', desc: 'Write a short reflection on the day and extract one insight', xp: 35, attr: 'insight', skill: 'strategic' },
  { name: 'Discipline Stack', desc: 'Complete all planned tasks for the day without major deviation', xp: 60, attr: 'discipline', skill: 'strategic' },
  { name: 'Recovery Protocol', desc: 'Prioritize quality sleep and recovery (track it)', xp: 30, attr: 'vitality', skill: 'physical' }
];

function generateDailyQuests() {
  const shuffled = [...DAILY_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 4).map((q, i) => ({
    id: `daily_${Date.now()}_${i}`,
    ...q,
    completed: false
  }));
}

function checkDailyReset() {
  const today = new Date().toDateString();
  if (state.lastDailyReset !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (state.lastDailyReset === yesterday.toDateString()) {
      state.streak += 1;
    } else if (state.lastDailyReset !== null) {
      state.streak = 0;
    }
    state.dailyQuests = generateDailyQuests();
    state.lastDailyReset = today;
    saveState();
    return true;
  }
  return false;
}

// ---------- LEVEL & REWARD ENGINE ----------
function addXP(amount, source = '') {
  const mult = 1 + Math.min(state.streak * 0.03, 0.5);
  const final = Math.floor(amount * mult);
  state.xp += final;

  let leveled = false;
  while (state.xp >= xpForLevel(state.level)) {
    state.xp -= xpForLevel(state.level);
    state.level += 1;
    state.freePoints += 3;
    leveled = true;

    const rank = getRankInfo(state.level);
    if (!state.titles.includes(rank.title)) {
      state.titles.push(rank.title);
      showToast(`TITLE UNLOCKED: ${rank.title}`);
    }
  }

  if (leveled) {
    showToast(`LEVEL UP → ${state.level}`);
    addHistory(`Level Up! Now Level ${state.level}`);
  }

  if (source) addHistory(`+${final} XP (${source})`);
  saveState();
  render();
  return final;
}

function completeQuest(questId, type = 'daily') {
  let quests = type === 'daily' ? state.dailyQuests : type === 'weekly' ? state.weeklyQuests : state.mainQuests;
  const quest = quests.find(q => q.id === questId);
  if (!quest || quest.completed) return;

  quest.completed = true;

  const gained = addXP(quest.xp || 50, quest.name);

  if (quest.attr && state.attributes[quest.attr] !== undefined) {
    state.attributes[quest.attr] += 1;
  }

  if (quest.skill && state.skills[quest.skill]) {
    const sk = state.skills[quest.skill];
    sk.xp += 25;
    while (sk.xp >= skillXpForLevel(sk.level)) {
      sk.xp -= skillXpForLevel(sk.level);
      sk.level += 1;
      showToast(`Skill Up: ${sk.name} → Lv.${sk.level}`);
    }
  }

  state.systemPoints += 10;

  if (type === 'daily') {
    const main = state.mainQuests.find(m => m.id === 'main_1' && !m.completed);
    if (main) {
      main.progress += 1;
      if (main.progress >= main.target) {
        main.completed = true;
        state.systemPoints += 50;
        state.titles.push('Foundation Builder');
        showToast('MAIN QUEST COMPLETE');
        addHistory('Main Quest Completed: Establish Foundation');
      }
    }
  }

  addHistory(`Quest Complete: ${quest.name}`);
  saveState();
  render();
  showToast(`Quest Complete • +${gained} XP`);
}

function allocatePoint(attr) {
  if (state.freePoints <= 0) return;
  if (!state.attributes[attr]) return;
  state.attributes[attr] += 1;
  state.freePoints -= 1;
  saveState();
  render();
}

// ---------- HISTORY & HUB ----------
function addHistory(text) {
  const entry = {
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text
  };
  state.history.unshift(entry);
  if (state.history.length > 50) state.history.pop();
}

function processCommand(input) {
  const cmd = input.trim().toLowerCase();
  if (!cmd) return;

  addHistory(`> ${input}`);

  let response = '';

  if (cmd.includes('status') || cmd === 'stats' || cmd === 'status window') {
    const rank = getRankInfo(state.level);
    response = `STATUS WINDOW\nLevel: ${state.level} | Rank: ${rank.rank}\nTitle: ${rank.title}\nXP: ${state.xp}/${xpForLevel(state.level)}\nFree Points: ${state.freePoints}\nStreak: ${state.streak} days`;
  } else if (cmd.includes('quest') || cmd.includes('daily')) {
    const pending = state.dailyQuests.filter(q => !q.completed);
    if (pending.length === 0) {
      response = 'All daily quests completed. Excellent work, Host.';
    } else {
      response = 'ACTIVE DAILY QUESTS:\n' + pending.map(q => `• ${q.name} (+${q.xp} XP)`).join('\n');
    }
  } else if (cmd.includes('level') || cmd.includes('progress')) {
    response = `Current Level ${state.level}. Next level requires ${xpForLevel(state.level) - state.xp} more XP.`;
  } else if (cmd.includes('help') || cmd === '?') {
    response = `COMMANDS:\n• status / stats\n• quests / daily\n• level / progress\n• skills\n• inventory\n• allocate [attribute]\n• Or speak naturally — the System will adapt.`;
  } else if (cmd.includes('skill')) {
    response = Object.values(state.skills).map(s => `${s.icon} ${s.name} Lv.${s.level}`).join('\n');
  } else if (cmd.includes('inventory') || cmd.includes('inv')) {
    response = state.inventory.map(i => `${i.icon} ${i.name}`).join('\n') || 'Inventory empty.';
  } else if (cmd.startsWith('allocate ')) {
    const attr = cmd.replace('allocate ', '').trim();
    if (state.attributes[attr] !== undefined) {
      if (state.freePoints > 0) {
        allocatePoint(attr);
        response = `+1 ${attr.toUpperCase()} allocated. Remaining free points: ${state.freePoints}`;
      } else {
        response = 'No free attribute points available.';
      }
    } else {
      response = `Unknown attribute. Available: ${Object.keys(state.attributes).join(', ')}`;
    }
  } else if (cmd.includes('plan') || cmd.includes('strategy') || cmd.includes('optimize')) {
    response = `STRATEGY PROTOCOL INITIATED.\n\nPriority focus based on current stats:\n1. Raise your lowest attributes through targeted daily quests.\n2. Maintain streak for XP multiplier (current: +${Math.min(state.streak * 3, 50)}%).\n3. Complete Main Quest for major rewards.\n\nRecommend: Select 2–3 daily quests that target your weakest attributes and execute with full focus.`;
  } else {
    response = `Acknowledged, Host.\n\nThe System has registered your input. Continue executing quests and growing. Type "help" for available commands or speak your goal for strategic breakdown.`;
  }

  addHistory(response);
  saveState();
  renderHub();
}

// ---------- UI RENDER ----------
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2800);
}

function render() {
  const rank = getRankInfo(state.level);
  const xpNeeded = xpForLevel(state.level);
  const xpPct = Math.min(100, (state.xp / xpNeeded) * 100);

  document.getElementById('levelBadge').textContent = `LV.${state.level}`;
  document.getElementById('xpBar').style.width = xpPct + '%';
  document.getElementById('xpText').textContent = `${state.xp} / ${xpNeeded} XP`;

  document.getElementById('rankDisplay').textContent = rank.rank;
  document.getElementById('rankDisplay').style.color = getRankColor(rank.rank);
  document.getElementById('titleDisplay').textContent = rank.title;
  document.getElementById('statLevel').textContent = state.level;
  document.getElementById('statStreak').textContent = state.streak;
  document.getElementById('statPoints').textContent = state.systemPoints;
  document.getElementById('statFree').textContent = state.freePoints;

  const attrContainer = document.getElementById('attrList');
  attrContainer.innerHTML = '';
  if (state.freePoints > 0) {
    attrContainer.innerHTML += `<div class="free-points">✦ ${state.freePoints} Free Attribute Points available</div>`;
  }
  for (const [key, val] of Object.entries(state.attributes)) {
    const row = document.createElement('div');
    row.className = 'attr-row';
    row.innerHTML = `
      <div class="attr-name">${capitalize(key)}</div>
      <div class="attr-value">${val}</div>
      <button class="attr-btn" onclick="allocatePoint('${key}')" ${state.freePoints <= 0 ? 'disabled' : ''}>+</button>
    `;
    attrContainer.appendChild(row);
  }

  const dailyContainer = document.getElementById('dailyQuests');
  dailyContainer.innerHTML = '';
  if (state.dailyQuests.length === 0) {
    dailyContainer.innerHTML = '<div class="empty">No daily quests generated yet.</div>';
  } else {
    state.dailyQuests.forEach(q => {
      const div = document.createElement('div');
      div.className = 'quest-item' + (q.completed ? ' completed' : '');
      div.innerHTML = `
        <div class="quest-header">
          <div class="quest-name">${q.name}</div>
          <div class="quest-reward">+${q.xp} XP</div>
        </div>
        <div class="quest-desc">${q.desc}</div>
        <div class="quest-actions">
          ${q.completed
            ? '<button class="btn btn-success" disabled>COMPLETED</button>'
            : `<button class="btn btn-primary" onclick="completeQuest('${q.id}', 'daily')">COMPLETE</button>`}
        </div>
      `;
      dailyContainer.appendChild(div);
    });
  }

  const mainContainer = document.getElementById('mainQuests');
  mainContainer.innerHTML = '';
  state.mainQuests.forEach(q => {
    const div = document.createElement('div');
    div.className = 'quest-item' + (q.completed ? ' completed' : '');
    div.innerHTML = `
      <div class="quest-header">
        <div class="quest-name">${q.name}</div>
        <div class="quest-reward">${q.progress}/${q.target}</div>
      </div>
      <div class="quest-desc">${q.desc}</div>
      <div class="quest-desc" style="color:var(--accent)">${q.reward}</div>
    `;
    mainContainer.appendChild(div);
  });

  const skillContainer = document.getElementById('skillList');
  skillContainer.innerHTML = '';
  for (const sk of Object.values(state.skills)) {
    const pct = Math.min(100, (sk.xp / skillXpForLevel(sk.level)) * 100);
    const div = document.createElement('div');
    div.className = 'skill-item';
    div.innerHTML = `
      <div class="skill-icon">${sk.icon}</div>
      <div class="skill-info">
        <div class="skill-name">${sk.name}</div>
        <div class="skill-level">Level ${sk.level}</div>
        <div class="skill-xp-bar"><div class="skill-xp-fill" style="width:${pct}%"></div></div>
      </div>
    `;
    skillContainer.appendChild(div);
  }

  const invContainer = document.getElementById('invGrid');
  invContainer.innerHTML = '';
  state.inventory.forEach(item => {
    const div = document.createElement('div');
    div.className = 'inv-item';
    div.innerHTML = `<div class="icon">${item.icon}</div><div class="name">${item.name}</div>`;
    invContainer.appendChild(div);
  });

  renderHub();
}

function renderHub() {
  const log = document.getElementById('hubLog');
  log.innerHTML = state.history.slice(0, 30).map(h => {
    const isUser = h.text.startsWith('>');
    return `<div class="hub-msg ${isUser ? 'user' : 'system'}"><span class="time">${h.time}</span>${escapeHtml(h.text).replace(/\n/g, '<br>')}</div>`;
  }).join('');
  log.scrollTop = 0;
}

function getRankColor(rank) {
  const map = {
    E: 'var(--rank-e)', D: 'var(--rank-d)', C: 'var(--rank-c)',
    B: 'var(--rank-b)', A: 'var(--rank-a)', S: 'var(--rank-s)',
    SS: 'var(--rank-ss)', SSS: 'var(--rank-sss)', GOD: 'var(--rank-god)'
  };
  return map[rank] || 'var(--accent)';
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ---------- NAVIGATION ----------
function switchTab(tabId) {
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
  document.getElementById(`panel-${tabId}`).classList.add('active');
}

// ---------- INIT ----------
function init() {
  checkDailyReset();
  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const input = document.getElementById('commandInput');
  const sendBtn = document.getElementById('commandSend');
  const send = () => {
    const val = input.value;
    if (val.trim()) {
      processCommand(val);
      input.value = '';
    }
  };
  sendBtn.addEventListener('click', send);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') send();
  });

  if (state.history.length === 0) {
    addHistory('SYSTEM ONLINE.\nGod of Systems — Absolute Protocol initialized.\nHost recognized. Daily quests generated.\nType "help" or begin completing quests.');
    saveState();
    renderHub();
  }
}

// Expose for onclick
window.allocatePoint = allocatePoint;
window.completeQuest = completeQuest;
window.switchTab = switchTab;

document.addEventListener('DOMContentLoaded', init);
