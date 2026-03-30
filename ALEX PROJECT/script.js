// ========== GLOBAL WAVE GAME SAVE (UPGRADES / BEST WAVE) ==========

const WAVE_SAVE_KEY = 'rru_wave_game_v1';

let gameData = {
  waveUpgrades: {
    dmgLevel: 1,
    hpLevel: 1,
    spdLevel: 1,
    stmLevel: 1,
    gold: 0
  },
  waveBestWave: 0
};

(function loadWaveGameData() {
  const raw = localStorage.getItem(WAVE_SAVE_KEY);
  if (!raw) return;
  try {
    const obj = JSON.parse(raw);
    if (obj && obj.waveUpgrades) gameData.waveUpgrades = obj.waveUpgrades;
    if (typeof obj.waveBestWave === 'number') gameData.waveBestWave = obj.waveBestWave;
  } catch (e) {
    // ignore broken save
  }
})();

function saveWaveGameData() {
  localStorage.setItem(WAVE_SAVE_KEY, JSON.stringify(gameData));
}

function getWaveUpgrades() {
  return gameData.waveUpgrades;
}
function updateWaveBestWave(wave) {
  if (wave > gameData.waveBestWave) {
    gameData.waveBestWave = wave;
    saveWaveGameData();
  }
}

// ========== PLAYER ID & COINS ==========

function getOrCreatePlayerId() {
  let id = localStorage.getItem('rru_playerId');
  if (!id) {
    id = 'RRU-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    localStorage.setItem('rru_playerId', id);
  }
  return id;
}

function displayPlayerIds() {
  const id = getOrCreatePlayerId();
  [
    document.getElementById('playerIdValue'),
    document.getElementById('playerIdGame'),
    document.getElementById('playerIdPass')
  ].forEach(el => { if (el) el.textContent = id; });
}

function getCoins() {
  return parseInt(localStorage.getItem('rru_coins') || '0', 10);
}
function setCoins(v) {
  const val = Math.max(0, Math.floor(v || 0));
  localStorage.setItem('rru_coins', String(val));
  updateCoinsUI();
}
function addCoins(a) {
  if (!a) return;
  setCoins(getCoins() + a);
}
function updateCoinsUI() {
  const el = document.getElementById('coinsValue');
  if (el) el.textContent = getCoins();
}

// ========== SEASON PASS DATA (20 levels, 0–2000 XP) ==========

function getSeasonData() {
  const xp = parseInt(localStorage.getItem('rru_seasonXp') || '0', 10);
  const best = parseInt(localStorage.getItem('rru_bestScore') || '0', 10);
  const level = Math.min(20, 1 + Math.floor(xp / 100)); // 100 xp per level
  const label = xp >= 2000 ? 'MAX LEVEL' : `${level} / 20`;
  return { xp, best, level, label };
}
function addSeasonXp(amount) {
  if (!amount || amount <= 0) return;
  const cur = parseInt(localStorage.getItem('rru_seasonXp') || '0', 10);
  let xp = cur + amount;
  if (xp > 2000) xp = 2000;
  localStorage.setItem('rru_seasonXp', String(xp));
}

// ========== INVENTORY FLAGS (CUBES / BG) ==========

function unlockItem(type, id) {
  const key = `rru_inv_${type}_${id}`;
  localStorage.setItem(key, 'unlocked');
}
function isUnlocked(type, id) {
  const key = `rru_inv_${type}_${id}`;
  return localStorage.getItem(key) === 'unlocked';
}
function setEquipped(type, id) {
  localStorage.setItem(`rru_equipped_${type}`, id);
}
function getEquipped(type, fallback) {
  return localStorage.getItem(`rru_equipped_${type}`) || fallback;
}

// ========== UPGRADES (SHOP) ==========

function getUpgradeLevel(key) {
  return parseInt(localStorage.getItem('rru_upg_' + key) || '0', 10);
}
function setUpgradeLevel(key, lvl) {
  localStorage.setItem('rru_upg_' + key, String(lvl));
}

// ========== POWER‑UP POPUP + SOUNDS ==========

const shieldSound = new Audio('shield.mp3');
const slowmoSound = new Audio('slow.mp3');
const sonicSound = new Audio('sonic.mp3');

function playSoundSafe(audio) {
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

function showPowerupPopup(text) {
  let box = document.getElementById('powerupPopup');
  if (!box) {
    box = document.createElement('div');
    box.id = 'powerupPopup';
    box.style.position = 'fixed';
    box.style.left = '50%';
    box.style.top = '18%';
    box.style.transform = 'translate(-50%, -50%)';
    box.style.padding = '0.6rem 1.2rem';
    box.style.borderRadius = '999px';
    box.style.background = 'rgba(15,23,42,0.96)';
    box.style.border = '1px solid rgba(250, 204, 21, 0.8)';
    box.style.color = '#fde68a';
    box.style.fontSize = '0.9rem';
    box.style.zIndex = '9999';
    box.style.boxShadow = '0 0 22px rgba(250,204,21,0.7)';
    box.style.pointerEvents = 'none';
    box.style.opacity = '0';
    box.style.transition = 'opacity 0.2s ease';
    document.body.appendChild(box);
  }
  box.textContent = text;
  box.style.opacity = '1';
  setTimeout(() => { box.style.opacity = '0'; }, 1200);
}

// ========== DAILY MISSIONS ==========

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getDailyMissions() {
  const todayKey = getTodayKey();
  const savedKey = localStorage.getItem('rru_daily_date');

  if (savedKey !== todayKey) {
    const missions = [
      { id: 'score_50', text: 'Reach score 50 in one run', target: 50, type: 'bestScore', rewardCoins: 20, done: false },
      { id: 'coins_30', text: 'Earn 30 coins today', target: 30, type: 'coinsToday', rewardCoins: 25, done: false },
      { id: 'plays_5', text: 'Play 5 games today', target: 5, type: 'gamesToday', rewardCoins: 15, done: false }
    ];
    const progress = { bestScore: 0, coinsToday: 0, gamesToday: 0 };
    localStorage.setItem('rru_daily_date', todayKey);
    localStorage.setItem('rru_daily_missions', JSON.stringify(missions));
    localStorage.setItem('rru_daily_progress', JSON.stringify(progress));
    return { missions, progress };
  }

  const missionsStr = localStorage.getItem('rru_daily_missions');
  const progressStr = localStorage.getItem('rru_daily_progress');
  let missions, progress;
  try {
    missions = missionsStr ? JSON.parse(missionsStr) : [];
    progress = progressStr ? JSON.parse(progressStr) : {};
  } catch (e) {
    missions = [];
    progress = {};
  }
  if (!Array.isArray(missions) || missions.length === 0) {
    return getDailyMissions();
  }
  progress.bestScore = progress.bestScore || 0;
  progress.coinsToday = progress.coinsToday || 0;
  progress.gamesToday = progress.gamesToday || 0;
  return { missions, progress };
}

function saveDaily(missions, progress) {
  localStorage.setItem('rru_daily_missions', JSON.stringify(missions));
  localStorage.setItem('rru_daily_progress', JSON.stringify(progress));
}

function renderDailyMissions() {
  const box = document.getElementById('dailyMissionsBox');
  if (!box) return;
  const { missions, progress } = getDailyMissions();
  box.innerHTML = '';
  missions.forEach(m => {
    const done = !!m.done;
    const li = document.createElement('div');
    li.className = 'daily-mission' + (done ? ' done' : '');
    li.textContent = `${m.text} (+${m.rewardCoins} coins)`;
    box.appendChild(li);
  });

  const progEl = document.getElementById('dailyProgressLine');
  if (progEl) {
    progEl.textContent =
      `Best: ${progress.bestScore} | Coins today: ${progress.coinsToday} | Games: ${progress.gamesToday}/5`;
  }
}

function updateDailyOnGameEnd(runScore, coinsEarned) {
  const data = getDailyMissions();
  const missions = data.missions;
  const progress = data.progress;

  progress.gamesToday += 1;
  progress.coinsToday += coinsEarned;
  if (runScore > progress.bestScore) progress.bestScore = runScore;

  missions.forEach(m => {
    if (m.done) return;
    if (m.type === 'bestScore' && progress.bestScore >= m.target) {
      m.done = true;
      addCoins(m.rewardCoins);
      alert(`Daily mission complete: ${m.text}\nReward: ${m.rewardCoins} coins`);
    }
    if (m.type === 'coinsToday' && progress.coinsToday >= m.target) {
      m.done = true;
      addCoins(m.rewardCoins);
      alert(`Daily mission complete: ${m.text}\nReward: ${m.rewardCoins} coins`);
    }
    if (m.type === 'gamesToday' && progress.gamesToday >= m.target) {
      m.done = true;
      addCoins(m.rewardCoins);
      alert(`Daily mission complete: ${m.text}\nReward: ${m.rewardCoins} coins`);
    }
  });

  saveDaily(missions, progress);
  renderDailyMissions();
}

// ========== ACHIEVEMENTS ==========

const ACHIEVEMENTS = [
  { id: 'score50',   name: 'First 50',    desc: 'Reach score 50 in one run.' },
  { id: 'sonic3',    name: 'Sonic Fan',   desc: 'Activate SONIC FALL BLOCK 3 times.' },
  { id: 'games20',   name: 'Grinder',     desc: 'Play 20 games total.' }
];

function getAchieveData() {
  const raw = localStorage.getItem('rru_achievements');
  if (!raw) return { unlocked: {}, stats: { sonicHits: 0, gamesPlayed: 0 } };
  try {
    return JSON.parse(raw);
  } catch {
    return { unlocked: {}, stats: { sonicHits: 0, gamesPlayed: 0 } };
  }
}

function saveAchieveData(data) {
  localStorage.setItem('rru_achievements', JSON.stringify(data));
}

function renderAchievements() {
  const list = document.getElementById('achievementsList');
  if (!list) return;
  const data = getAchieveData();
  list.innerHTML = '';
  ACHIEVEMENTS.forEach(a => {
    const li = document.createElement('li');
    const isUnlocked = !!data.unlocked[a.id];
    li.textContent = `${a.name} - ${a.desc}` + (isUnlocked ? ' ✅' : '');
    list.appendChild(li);
  });
}

function checkAchievementsOnRunEnd(score) {
  const data = getAchieveData();

  data.stats.gamesPlayed = (data.stats.gamesPlayed || 0) + 1;

  if (score >= 50) data.unlocked.score50 = true;
  if ((data.stats.sonicHits || 0) >= 3) data.unlocked.sonic3 = true;
  if (data.stats.gamesPlayed >= 20) data.unlocked.games20 = true;

  saveAchieveData(data);
  renderAchievements();
}

function incrementSonicHits() {
  const data = getAchieveData();
  data.stats.sonicHits = (data.stats.sonicHits || 0) + 1;
  saveAchieveData(data);
}

// ========== SEASON PASS PAGE LOGIC (SKIBID 10, ABD 20) ==========

function initSeasonPassPage() {
  const xpEl = document.getElementById('seasonXp');
  if (!xpEl) return;

  const xpMaxEl = document.getElementById('seasonXpMax');
  const levelEl = document.getElementById('seasonLevel');
  const barFill = document.getElementById('passBarFill');
  const levels = document.querySelectorAll('.pass-level');
  const claimButtons = document.querySelectorAll('.claim-btn');

  const s = getSeasonData();
  xpEl.textContent = s.xp;
  if (xpMaxEl) xpMaxEl.textContent = '2000';
  if (levelEl) levelEl.textContent = s.label;

  const percent = Math.min(100, (s.xp / 2000) * 100);
  if (barFill) barFill.style.width = percent + '%';

  levels.forEach(el => {
    const lvl = parseInt(el.dataset.level, 10);
    el.classList.remove('unlocked', 'current');
    if (lvl < s.level) el.classList.add('unlocked');
    if (lvl === s.level) el.classList.add('current');

    const coins = parseInt(el.dataset.coins || '0', 10);
    if (coins > 0) {
      const claimKey = `rru_reward_coins_level_${lvl}`;
      if (localStorage.getItem(claimKey) !== 'claimed') {
        el.addEventListener('click', () => {
          const curLvl = getSeasonData().level;
          if (curLvl < lvl) {
            alert('Reach Level ' + lvl + ' to claim these coins.');
            return;
          }
          if (localStorage.getItem(claimKey) === 'claimed') return;
          localStorage.setItem(claimKey, 'claimed');
          addCoins(coins);
          alert(`Claimed ${coins} coins from Level ${lvl}!`);
        });
      }
    }
  });

  if (s.level >= 4) {
    unlockItem('cube', 'defaultCube');
    unlockItem('cube', 'otherCube1');
  }
  if (s.level >= 6) {
    unlockItem('bg', 'defaultBg');
    unlockItem('bg', 'otherBg1');
  }
  if (s.level >= 10) {
    unlockItem('bg', 'otherBg2');
  }

  claimButtons.forEach(btn => {
    const rewardId = btn.dataset.reward;
    const claimedKey = 'rru_reward_' + rewardId;

    if (localStorage.getItem(claimedKey) === 'claimed') {
      if (rewardId === 'cube-skin-10') {
        btn.disabled = true;
        btn.textContent = 'SKIBID CUBE Claimed';
      } else if (rewardId === 'cube-skin-20') {
        btn.disabled = true;
        btn.textContent = 'ABD Cube Claimed';
      }
    }

    btn.addEventListener('click', () => {
      const cur = getSeasonData();

      if (rewardId === 'cube-skin-10') {
        if (cur.level < 10 || cur.xp < 1000) {
          alert('You must reach Level 10 (1000 XP) to claim SKIBID CUBE.');
          return;
        }
        if (localStorage.getItem(claimedKey) === 'claimed') {
          alert('You already claimed SKIBID CUBE.');
          return;
        }
        localStorage.setItem(claimedKey, 'claimed');
        unlockItem('cube', 'skibidCube');
        addCoins(100);
        btn.disabled = true;
        btn.textContent = 'SKIBID CUBE Claimed';
        alert('SKIBID CUBE unlocked! Go to Game → Inventory to equip it.');
      }

      if (rewardId === 'cube-skin-20') {
        if (cur.level < 20 || cur.xp < 2000) {
          alert('You must reach Level 20 (2000 XP) to claim ABD Cube.');
          return;
        }
        if (localStorage.getItem(claimedKey) === 'claimed') {
          alert('You already claimed ABD Cube.');
          return;
        }
        localStorage.setItem(claimedKey, 'claimed');
        unlockItem('cube', 'abdCube');
        addCoins(150);
        btn.disabled = true;
        btn.textContent = 'ABD Cube Claimed';
        alert('ABD Cube unlocked! Go to Game → Inventory to equip it.');
      }
    });
  });
}

// ========== ADMIN PAGE ==========

function initAdminPage() {
  const passInput = document.getElementById('adminPassword');
  if (!passInput) return;

  const loginBtn = document.getElementById('adminLoginBtn');
  const msg = document.getElementById('adminLoginMsg');
  const panel = document.getElementById('adminPanel');
  const refreshBtn = document.getElementById('refreshAdminData');
  const wipeBtn = document.getElementById('wipePlayerData');
  const view = document.getElementById('adminDataView');

  const ADMIN_PASSWORD = 'owner-123';

  loginBtn.addEventListener('click', () => {
    const val = passInput.value;
    if (val === ADMIN_PASSWORD) {
      msg.textContent = 'Access granted.';
      panel.style.display = 'block';
      loadAdminData();
    } else {
      msg.textContent = 'Wrong password.';
      panel.style.display = 'none';
    }
  });

  function loadAdminData() {
    const data = {
      playerId: localStorage.getItem('rru_playerId'),
      coins: getCoins(),
      seasonXp: localStorage.getItem('rru_seasonXp'),
      seasonLevel: getSeasonData().level,
      bestScore: localStorage.getItem('rru_bestScore'),
      equippedCube: getEquipped('cube', ''),
      equippedBg: getEquipped('bg', ''),
      skibidUnlocked: isUnlocked('cube', 'skibidCube'),
      daily: getDailyMissions()
    };
    view.textContent = JSON.stringify(data, null, 2);
  }

  if (refreshBtn) refreshBtn.addEventListener('click', loadAdminData);

  if (wipeBtn) {
    wipeBtn.addEventListener('click', () => {
      if (!confirm('Wipe local player data on this browser?')) return;
      [
        'rru_playerId',
        'rru_coins',
        'rru_seasonXp',
        'rru_bestScore',
        'rru_cubeSkin',
        'rru_reward_cube-skin-10',
        'rru_reward_cube-skin-20',
        'rru_daily_date',
        'rru_daily_missions',
        'rru_daily_progress',
        'rru_achievements'
      ].forEach(k => localStorage.removeItem(k));
      ['defaultCube','otherCube1','skibidCube','abdCube']
        .forEach(id => localStorage.removeItem('rru_inv_cube_' + id));
      ['defaultBg','otherBg1','otherBg2']
        .forEach(id => localStorage.removeItem('rru_inv_bg_' + id));
      ['cube','bg'].forEach(t => localStorage.removeItem('rru_equipped_' + t));
      updateCoinsUI();
      loadAdminData();
    });
  }
}

// ========== GLOBAL INIT (COMMON) ==========

document.addEventListener('DOMContentLoaded', () => {
  displayPlayerIds();
  updateCoinsUI();
  renderDailyMissions();
  renderAchievements();
  initSeasonPassPage();
  initAdminPage();

  const navToggle = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');
  if (navToggle && mainNav) {
    navToggle.addEventListener('click', () => {
      navToggle.classList.toggle('open');
      mainNav.classList.toggle('open');
    });
    mainNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navToggle.classList.remove('open');
        mainNav.classList.remove('open');
      });
    });
  }

  // only Falling Blocks Escape
  initGamePage?.();
});

// ========== FALLING BLOCKS ESCAPE ==========

function initGamePage() {
  const gameArea = document.getElementById('gameArea');
  if (!gameArea) return;

  const player = document.getElementById('playerBlock');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('bestScore');
  const xpEl = document.getElementById('xpFromGame');
  const levelEl = document.getElementById('levelFromGame');
  const startBtn = document.getElementById('startGameBtn');

  const moveLeftBtn = document.getElementById('moveLeftBtn');
  const moveRightBtn = document.getElementById('moveRightBtn');

  const buyStartShieldBtn = document.getElementById('buyStartShieldBtn');
  const buyXpBoostBtn = document.getElementById('buyXpBoostBtn');
  const startShieldLevelEl = document.getElementById('startShieldLevel');
  const xpBoostLevelEl = document.getElementById('xpBoostLevel');

  const season = getSeasonData();
  if (bestEl) bestEl.textContent = season.best;
  if (xpEl) xpEl.textContent = season.xp;
  if (levelEl) levelEl.textContent = season.label;

  function refreshShopUI() {
    const shieldLvl = getUpgradeLevel('startShield');
    const xpLvl = getUpgradeLevel('xpBoost');
    if (startShieldLevelEl) startShieldLevelEl.textContent = shieldLvl;
    if (xpBoostLevelEl) xpBoostLevelEl.textContent = xpLvl;
  }
  refreshShopUI();

  if (buyStartShieldBtn) {
    buyStartShieldBtn.addEventListener('click', () => {
      const cost = 50;
      if (getCoins() < cost) {
        alert('Not enough coins for Start Shield.');
        return;
      }
      addCoins(-cost);
      const lvl = getUpgradeLevel('startShield') + 1;
      setUpgradeLevel('startShield', lvl);
      refreshShopUI();
      alert('Start Shield upgraded! You will start runs with a shield.');
    });
  }

  if (buyXpBoostBtn) {
    buyXpBoostBtn.addEventListener('click', () => {
      const cost = 80;
      if (getCoins() < cost) {
        alert('Not enough coins for XP Boost.');
        return;
      }
      addCoins(-cost);
      const lvl = getUpgradeLevel('xpBoost') + 1;
      setUpgradeLevel('xpBoost', lvl);
      refreshShopUI();
      alert('XP Boost upgraded! You gain more Season XP per run.');
    });
  }

  setupInventoryUI();
  unlockItem('cube', 'defaultCube');
  unlockItem('bg', 'defaultBg');
  applyEquippedVisuals();

  let gameRunning = false;
  let score = 0;
  let speed = 2;
  let spawnDelay = 1200;
  let blocks = [];
  let loopId = null;
  let spawnId = null;

  let moveLeft = false;
  let moveRight = false;

  let shieldActive = false;
  let slowmoTimer = 0;
  let sonicMode = false;
  let sonicHitsLeft = 0;
  let sonicTimer = 0;

  document.addEventListener('keydown', e => {
    const escapeMode = document.getElementById('escapeMode');
    if (!escapeMode || escapeMode.style.display === 'none') return;
    if (!gameRunning) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight = true;
  });
  document.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight = false;
  });

  if (moveLeftBtn) {
    moveLeftBtn.addEventListener('touchstart', e => {
      e.preventDefault();
      if (!gameRunning) return;
      moveLeft = true;
    }, { passive: false });
    moveLeftBtn.addEventListener('touchend', e => {
      e.preventDefault();
      moveLeft = false;
    }, { passive: false });

    moveLeftBtn.addEventListener('mousedown', () => {
      if (!gameRunning) return;
      moveLeft = true;
    });
    ['mouseup','mouseleave'].forEach(ev =>
      moveLeftBtn.addEventListener(ev, () => { moveLeft = false; })
    );
  }

  if (moveRightBtn) {
    moveRightBtn.addEventListener('touchstart', e => {
      e.preventDefault();
      if (!gameRunning) return;
      moveRight = true;
    }, { passive: false });
    moveRightBtn.addEventListener('touchend', e => {
      e.preventDefault();
      moveRight = false;
    }, { passive: false });

    moveRightBtn.addEventListener('mousedown', () => {
      if (!gameRunning) return;
      moveRight = true;
    });
    ['mouseup','mouseleave'].forEach(ev =>
      moveRightBtn.addEventListener(ev, () => { moveRight = false; })
    );
  }

  function resetGame() {
    score = 0;
    speed = 2;
    spawnDelay = 1200;
    blocks.forEach(b => b.el.remove());
    blocks = [];
    moveLeft = false;
    moveRight = false;
    shieldActive = false;
    slowmoTimer = 0;
    sonicMode = false;
    sonicHitsLeft = 0;
    sonicTimer = 0;
    if (scoreEl) scoreEl.textContent = '0';
    if (player) {
      player.style.left = '160px';
      player.classList.remove('shielded', 'slowmo', 'sonic-mode');
    }

    const shieldLvl = getUpgradeLevel('startShield');
    if (shieldLvl > 0) {
      shieldActive = true;
      if (player) player.classList.add('shielded');
    }
  }

  function startLoop() {
    const width = gameArea.clientWidth;
    loopId = setInterval(() => {
      if (!gameRunning) return;

      const playerRect = player.getBoundingClientRect();

      if (slowmoTimer > 0) {
        slowmoTimer -= 1;
        player.classList.add('slowmo');
      } else {
        player.classList.remove('slowmo');
      }

      if (sonicTimer > 0) {
        sonicTimer -= 1;
        sonicMode = true;
        player.classList.add('sonic-mode');
      } else {
        sonicMode = false;
        player.classList.remove('sonic-mode');
      }

      const basePlayerStep = 4;
      let playerStep = basePlayerStep;
      if (sonicMode) playerStep = basePlayerStep * 1.8;

      let currentSpeed = speed;
      if (slowmoTimer > 0) currentSpeed = speed * 0.4;
      if (sonicMode) currentSpeed = speed * 1.6;

      let left = player.offsetLeft;
      if (moveLeft) left -= playerStep;
      if (moveRight) left += playerStep;
      if (left < 0) left = 0;
      if (left > width - playerRect.width) left = width - playerRect.width;
      player.style.left = left + 'px';

      const toRemove = [];
      blocks.forEach((b, idx) => {
        b.y += currentSpeed;
        b.el.style.top = b.y + 'px';

        const br = b.el.getBoundingClientRect();
        if (rectsOverlap(br, playerRect)) {
          if (b.type === 'shield') {
            shieldActive = true;
            player.classList.add('shielded');
            showPowerupPopup('Shield Power-Up!');
            playSoundSafe(shieldSound);
            toRemove.push(idx);
            b.el.remove();
            return;
          }
          if (b.type === 'slowmo') {
            slowmoTimer = 60 * 4;
            showPowerupPopup('Slow Motion!');
            playSoundSafe(slowmoSound);
            toRemove.push(idx);
            b.el.remove();
            return;
          }
          if (b.type === 'sonic') {
            sonicMode = true;
            sonicTimer = 60 * 5;
            sonicHitsLeft = 1;
            player.classList.add('sonic-mode');
            showPowerupPopup('SONIC FALL BLOCK!');
            playSoundSafe(sonicSound);
            incrementSonicHits();
            toRemove.push(idx);
            b.el.remove();
            return;
          }

          if (shieldActive) {
            shieldActive = false;
            player.classList.remove('shielded');
            toRemove.push(idx);
            b.el.remove();
            return;
          }

          if (sonicHitsLeft > 0) {
            sonicHitsLeft -= 1;
            toRemove.push(idx);
            b.el.remove();
            return;
          }

          endGame();
        }

        if (b.y > gameArea.clientHeight) {
          toRemove.push(idx);
          b.el.remove();
          score += 1;
          if (scoreEl) scoreEl.textContent = String(score);

          if (score % 10 === 0) {
            speed += 0.4;
            if (spawnDelay > 350) spawnDelay -= 70;
            restartSpawner();
          }
        }
      });

      for (let i = toRemove.length - 1; i >= 0; i--) {
        blocks.splice(toRemove[i], 1);
      }
    }, 16);
  }

  function rectsOverlap(r1, r2) {
    return !(
      r1.right < r2.left ||
      r1.left > r2.right ||
      r1.bottom < r2.top ||
      r1.top > r2.bottom
    );
  }

  function spawnBlock() {
    const el = document.createElement('div');

    let type = 'normal';
    const roll = Math.random();
    if (roll < 0.05) type = 'shield';
    else if (roll < 0.10) type = 'slowmo';
    else if (roll < 0.13) type = 'sonic';

    el.className = 'falling-block';
    if (type === 'shield') el.classList.add('block-shield');
    if (type === 'slowmo') el.classList.add('block-slowmo');
    if (type === 'sonic') el.classList.add('block-sonic');

    const width = gameArea.clientWidth;
    const x = Math.floor(Math.random() * (width - 40));
    el.style.left = x + 'px';
    gameArea.appendChild(el);
    blocks.push({ el, y: -40, type });
  }

  function restartSpawner() {
    if (spawnId) clearInterval(spawnId);
    spawnId = setInterval(() => {
      if (!gameRunning) return;
      spawnBlock();
      if (sonicMode && Math.random() < 0.4) spawnBlock();
    }, spawnDelay);
  }

  function startGame() {
    if (gameRunning) return;
    gameRunning = true;
    resetGame();
    startLoop();
    restartSpawner();
  }

  function endGame() {
    gameRunning = false;
    if (loopId) clearInterval(loopId);
    if (spawnId) clearInterval(spawnId);

    const best = parseInt(localStorage.getItem('rru_bestScore') || '0', 10);
    if (score > best) {
      localStorage.setItem('rru_bestScore', String(score));
      if (bestEl) bestEl.textContent = score;
    }

    let gainedXp = Math.floor((score / 10) * 2);
    const xpBoostLvl = getUpgradeLevel('xpBoost');
    if (xpBoostLvl > 0) {
      const multiplier = 1 + xpBoostLvl * 0.2;
      gainedXp = Math.floor(gainedXp * multiplier);
    }
    const gainedCoins = Math.floor(score / 10);

    if (gainedXp > 0) addSeasonXp(gainedXp);
    if (gainedCoins > 0) addCoins(gainedCoins);

    const s = getSeasonData();
    if (xpEl) xpEl.textContent = s.xp;
    if (levelEl) levelEl.textContent = s.label;

    updateDailyOnGameEnd(score, gainedCoins);
    checkAchievementsOnRunEnd(score);

    alert('Game over! Score: ' + score + '\nXP: ' + gainedXp + '\nCoins: ' + gainedCoins);
  }

  if (startBtn) startBtn.addEventListener('click', startGame);

  function setupInventoryUI() {
    const buttons = document.querySelectorAll('.inv-btn[data-type]');
    buttons.forEach(btn => {
      const type = btn.dataset.type;
      const id = btn.dataset.id;

      if (isUnlocked(type, id)) {
        btn.classList.remove('locked');
      }

      const equipped = getEquipped(type, '');
      if (equipped === id) btn.classList.add('active');

      btn.addEventListener('click', () => {
        if (btn.classList.contains('locked')) {
          alert('This item is locked. Unlock it from Season Pass.');
          return;
        }
        const sameType = document.querySelectorAll(`.inv-btn[data-type="${type}"]`);
        sameType.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        setEquipped(type, id);
        applyEquippedVisuals();
      });
    });
  }

  function applyEquippedVisuals() {
    const cubeId = getEquipped('cube', '');
    const bgId = getEquipped('bg', '');
    const face = player.querySelector('.face');

    if (cubeId === 'skibidCube') {
      player.style.backgroundImage = "url('n.png')";
      player.style.backgroundSize = 'cover';
      player.style.backgroundPosition = 'center';
      player.style.backgroundColor = '#facc15';
      player.style.boxShadow = '0 0 20px rgba(0, 0, 0, 0.9)';
      if (face) face.textContent = '';
    } else if (cubeId === 'abdCube') {
    player.style.backgroundImage = "url('n.png')";
      player.style.backgroundColor = '#0ea5e9';
      player.style.boxShadow = '0 0 22px rgba(14,165,233,0.9)';
      if (face) face.textContent = 'ABD';
    } else if (cubeId === 'otherCube1') {
      player.style.backgroundImage = 'n.png';
      player.style.backgroundColor = '#22d3ee';
      player.style.boxShadow = '0 0 18px rgba(34,211,238,0.9)';
      if (face) face.textContent = ':)';
    } else {
      player.style.backgroundImage = 'none';
      player.style.backgroundColor = '#e5e7eb';
      player.style.boxShadow = '0 0 15px rgba(248,250,252,0.7)';
      if (face) face.textContent = ':3';
    }

    if (bgId === 'otherBg1') {
      gameArea.style.background = 'radial-gradient(circle at top, rgba(96,165,250,0.35), #020617)';
    } else if (bgId === 'otherBg2') {
      gameArea.style.background = 'radial-gradient(circle at top, rgba(16,185,129,0.35), #020617)';
    } else {
      gameArea.style.background = 'radial-gradient(circle at top, rgba(129,140,248,0.25), #020617)';
    }
  }
}
