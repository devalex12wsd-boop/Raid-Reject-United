
// ===== ORIENTATION HINT =====
function checkOrientation() {
  const hint = document.getElementById('orientationHint');
  if (!hint) return;
  if (window.matchMedia("(orientation: landscape)").matches || window.innerWidth > window.innerHeight) {
    hint.classList.add('hidden');
  } else {
    hint.classList.remove('hidden');
  }
}
window.addEventListener('resize', checkOrientation);
checkOrientation();
// ===== ELEMENT REFERENCES =====
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudHp = document.getElementById('hpFill');
const hudStamina = document.getElementById('staminaFill');
const waveInfo = document.getElementById('waveInfo');
const mainMenu = document.getElementById('mainMenu');
const pauseOverlay = document.getElementById('pauseOverlay');
const shopPanel = document.getElementById('shopPanel');
const summaryPanel = document.getElementById('summaryPanel');
const sumWaves = document.getElementById('sumWaves');
const sumXp = document.getElementById('sumXp');
const sumCoins = document.getElementById('sumCoins');
const sumBest = document.getElementById('sumBest');
const btnSummaryOk = document.getElementById('btnSummaryOk');
const btnStart = document.getElementById('btnStart');
const btnShop = document.getElementById('btnShop');
const btnResume = document.getElementById('btnResume');
const btnPauseShop = document.getElementById('btnPauseShop');
const btnQuit = document.getElementById('btnQuit');
const shopGoldText = document.getElementById('shopGold');
const dmgLvlText = document.getElementById('dmgLvl');
const hpLvlText = document.getElementById('hpLvl');
const spdLvlText = document.getElementById('spdLvl');
const stmLvlText = document.getElementById('stmLvl');
const btnBuyDmg = document.getElementById('btnBuyDmg');
const btnBuyHp = document.getElementById('btnBuyHp');
const btnBuySpd = document.getElementById('btnBuySpd');
const btnBuyStm = document.getElementById('btnBuyStm');
const btnCloseShop = document.getElementById('btnCloseShop');
// Smaller shop UI
if (shopPanel) shopPanel.style.fontSize = '0.85em';
if (shopPanel) shopPanel.style.maxWidth = '320px';
if (shopPanel) shopPanel.style.transform = 'scale(0.9)';
if (shopGoldText) shopGoldText.style.fontSize = '1.1em';
const btnLeft = document.getElementById('btnLeft');
const btnRight = document.getElementById('btnRight');
const btnUp = document.getElementById('btnUp');
const btnDown = document.getElementById('btnDown');
const btnDash = document.getElementById('btnDash');
const btnAttack = document.getElementById('btnAttack');
const btnPauseMobile = document.getElementById('btnPauseMobile');
// ===== IPAD LANDSCAPE + PORTRAIT BOTH SHOW BUTTONS =====
function forceMobileControls() {
  const controls = document.querySelector('.mobile-controls');
  
  if (controls) {
    controls.style.display = 'flex !important';
    controls.style.position = 'relative !important';
    controls.style.zIndex = '9999 !important';
    controls.style.pointerEvents = 'auto !important';
    // Force recalc
    controls.offsetHeight;
    console.log('🔧 Buttons forced ON - width:', window.innerWidth, 'orientation:', screen.orientation?.type || 'unknown');
  }
}

// Run MULTIPLE times for iPad rotate
window.addEventListener('load', forceMobileControls);
window.addEventListener('resize', () => setTimeout(forceMobileControls, 50));
window.addEventListener('resize', () => setTimeout(forceMobileControls, 200));
window.addEventListener('orientationchange', () => {
  setTimeout(forceMobileControls, 100);
  setTimeout(forceMobileControls, 300);
});


// wave popup
const wavePopup = document.getElementById('wavePopup');
// bottom-left titan dialog only
const titanDialog = document.getElementById('titanDialog');
const titanDialogText = document.getElementById('titanDialogText');
// sounds
const swingSound = new Audio('swing.mp3');
const hitSound = new Audio('hit.mp3');
const dashSound = new Audio('dash.mp3');
const sfxWave = document.getElementById('sfxWave');
const sfxDialog = document.getElementById('sfxDialog');
function playS(a) { if (!a) return; a.currentTime = 0; a.play().catch(() => {}); }
function playUi(a) { if (!a) return; a.currentTime = 0; a.play().catch(() => {}); }
let bossDefeatedWave10 = false;
let currentBoss = null;
// ===== NEW SYSTEMS =====
// === COMBO SYSTEM ===
const comboSystem = {
  count: 0,
  timer: 0,
  maxTime: 2.5,
  multiplier: 1,
  lastHitTime: 0
};
function addCombo() {
  comboSystem.count++;
  comboSystem.timer = comboSystem.maxTime;
  comboSystem.multiplier = 1 + Math.floor(comboSystem.count / 5) * 0.25;
  comboSystem.lastHitTime = Date.now();
}
function updateCombo(dt) {
  if (comboSystem.timer > 0) {
    comboSystem.timer -= dt;
    if (comboSystem.timer <= 0) {
      comboSystem.count = 0;
      comboSystem.multiplier = 1;
    }
  }
}
// === CRITICAL HIT SYSTEM ===
const critSystem = {
  baseChance: 0.08,
  baseDamage: 1.8,
  lastCrit: false
};
function rollCrit() {
  const chance = critSystem.baseChance + (comboSystem.count * 0.01);
  critSystem.lastCrit = Math.random() < Math.min(chance, 0.35);
  return critSystem.lastCrit;
}
// === DAMAGE NUMBERS SYSTEM ===
const damageNumbers = [];
function spawnDamageNumber(x, y, damage, isCrit = false, isHeal = false) {
  damageNumbers.push({
    x: x + (Math.random() - 0.5) * 20,
    y: y,
    damage: Math.round(damage),
    life: 1.2,
    vy: -2,
    isCrit,
    isHeal,
    scale: isCrit ? 1.5 : 1
  });
}
function updateDamageNumbers(dt) {
  for (let i = damageNumbers.length - 1; i >= 0; i--) {
    const dn = damageNumbers[i];
    dn.y += dn.vy;
    dn.vy -= dt * 3;
    dn.life -= dt;
    if (dn.life <= 0) damageNumbers.splice(i, 1);
  }
}
function drawDamageNumbers() {
  for (const dn of damageNumbers) {
    const alpha = Math.min(1, dn.life * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${Math.round(16 * dn.scale)}px system-ui`;
    ctx.textAlign = 'center';
    
    if (dn.isHeal) {
      ctx.fillStyle = '#22c55e';
      ctx.fillText(`+${dn.damage}`, dn.x - camera.x, dn.y - camera.y);
    } else if (dn.isCrit) {
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.strokeText(`CRIT ${dn.damage}!`, dn.x - camera.x, dn.y - camera.y);
      ctx.fillText(`CRIT ${dn.damage}!`, dn.x - camera.x, dn.y - camera.y);
    } else {
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(dn.damage, dn.x - camera.x, dn.y - camera.y);
    }
    ctx.restore();
  }
}
// === PARTICLE SYSTEM ===
const particles = [];
function spawnParticles(x, y, color, count = 8, speed = 3) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed * (0.5 + Math.random()),
      vy: Math.sin(angle) * speed * (0.5 + Math.random()),
      life: 0.5 + Math.random() * 0.3,
      color,
      size: 3 + Math.random() * 3
    });
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.95;
    p.vy *= 0.95;
    p.life -= dt;
    p.size *= 0.97;
    if (p.life <= 0) particles.splice(i, 1);
  }
}
function drawParticles() {
  for (const p of particles) {
    const alpha = Math.min(1, p.life * 3);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
// === SCREEN SHAKE SYSTEM ===
const screenShake = {
  intensity: 0,
  duration: 0,
  offsetX: 0,
  offsetY: 0
};
function addScreenShake(intensity, duration = 0.2) {
  screenShake.intensity = Math.max(screenShake.intensity, intensity);
  screenShake.duration = Math.max(screenShake.duration, duration);
}
function updateScreenShake(dt) {
  if (screenShake.duration > 0) {
    screenShake.duration -= dt;
    screenShake.offsetX = (Math.random() - 0.5) * screenShake.intensity * 2;
    screenShake.offsetY = (Math.random() - 0.5) * screenShake.intensity * 2;
    screenShake.intensity *= 0.9;
  } else {
    screenShake.offsetX = 0;
    screenShake.offsetY = 0;
  }
}
// === BUFF/DEBUFF SYSTEM ===
const buffs = {
  speedBoost: { active: false, duration: 0, multiplier: 1.5 },
  damageBoost: { active: false, duration: 0, multiplier: 1.5 },
  shield: { active: false, duration: 0 },
  regeneration: { active: false, duration: 0, healPerSec: 5 }
};
function activateBuff(buffName, duration) {
  if (buffs[buffName]) {
    buffs[buffName].active = true;
    buffs[buffName].duration = duration;
  }
}
function updateBuffs(dt) {
  for (const key in buffs) {
    const buff = buffs[key];
    if (buff.active && buff.duration > 0) {
      buff.duration -= dt;
      
      // Regeneration effect
      if (key === 'regeneration' && buff.active) {
        player.hp = Math.min(player.maxHp, player.hp + buff.healPerSec * dt);
      }
      
      if (buff.duration <= 0) {
        buff.active = false;
      }
    }
  }
}
function drawBuffIcons() {
  let iconX = 10;
  const iconY = 80;
  
  ctx.save();
  for (const key in buffs) {
    const buff = buffs[key];
    if (buff.active) {
      ctx.fillStyle = getBuffColor(key);
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(iconX + 12, iconY, 12, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(Math.ceil(buff.duration), iconX + 12, iconY + 4);
      
      iconX += 30;
    }
  }
  ctx.restore();
}
function getBuffColor(buffName) {
  const colors = {
    speedBoost: '#22c55e',
    damageBoost: '#ef4444',
    shield: '#3b82f6',
    regeneration: '#a855f7'
  };
  return colors[buffName] || '#fff';
}
// === PICKUP/DROP SYSTEM ===
const pickups = [];
function spawnPickup(x, y, type) {
  pickups.push({
    x, y,
    type,
    life: 15,
    bobOffset: Math.random() * Math.PI * 2
  });
}
function updatePickups(dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.life -= dt;
    p.bobOffset += dt * 3;
    
    // Check player collision
    const dist = Math.hypot(p.x - (player.x + player.w/2), p.y - (player.y + player.h/2));
    if (dist < 40) {
      applyPickup(p.type);
      spawnParticles(p.x, p.y, getPickupColor(p.type), 12, 4);
      pickups.splice(i, 1);
      continue;
    }
    
    if (p.life <= 0) pickups.splice(i, 1);
  }
}
function applyPickup(type) {
  switch(type) {
    case 'health':
      const healAmount = Math.round(player.maxHp * 0.25);
      player.hp = Math.min(player.maxHp, player.hp + healAmount);
      spawnDamageNumber(player.x + player.w/2, player.y, healAmount, false, true);
      break;
    case 'stamina':
      player.stamina = player.maxStamina;
      break;
    case 'speed':
      activateBuff('speedBoost', 8);
      break;
    case 'damage':
      activateBuff('damageBoost', 10);
      break;
    case 'shield':
      activateBuff('shield', 5);
      break;
    case 'gold':
      const goldAmount = 5 + wave;
      upgrades.gold += goldAmount;
      coinsGainedThisRun += goldAmount;
      break;
    case 'titan':
      // TITAN MODE 10s - HUGE + STRONG!
      player.isTitan = true;
      player.titanTimer = 10;
      player.maxHp *= 3; 
      player.hp = player.maxHp;
      player.baseSpeed *= 1.5;
      player.w *= 1.6; 
      player.h *= 1.4;
      recalcUpgrades();
      spawnParticles(player.x + player.w/2, player.y + player.h/2, '#f97316', 25, 6);
      break;
  }
}
function getPickupColor(type) {
  const colors = {
    health: '#22c55e',
    stamina: '#3b82f6',
    speed: '#22d3ee',
    damage: '#ef4444',
    shield: '#a855f7',
    gold: '#facc15',
    titan: '#f97316'  // Orange titan orb!
  };
  return colors[type] || '#fff';
}
function drawPickups() {
  for (const p of pickups) {
    const bobY = Math.sin(p.bobOffset) * 4;
    const alpha = p.life < 3 ? p.life / 3 : 1;
    
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x - camera.x, p.y - camera.y + bobY);
    
    // Glow effect
    ctx.shadowColor = getPickupColor(p.type);
    ctx.shadowBlur = 15;
    
    ctx.fillStyle = getPickupColor(p.type);
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Icon
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const icons = { 
      health: '♥', 
      stamina: '⚡', 
      speed: '»', 
      damage: '⚔', 
      shield: '◈', 
      gold: '★',
      titan: '👹'  // Titan icon!
    };
    ctx.fillText(icons[p.type] || '?', 0, 0);
    
    ctx.restore();
  }
}
// === ENEMY DROP CHANCE ===
function rollEnemyDrop(enemy) {
  const dropChance = 0.25 + (enemy.type * 0.03);  // Higher drop rate!
  if (Math.random() > dropChance) return;
  
  // Bosses have 25% chance for TITAN ORB!
  if (enemy.type >= 5 && Math.random() < 0.25) {
    spawnPickup(enemy.x + enemy.w/2, enemy.y + enemy.h/2, 'titan');
    return;
  }
  
  const types = ['health', 'stamina', 'gold', 'speed'];
  if (wave >= 5) types.push('damage');
  if (wave >= 10) types.push('shield');
  
  // Epic bosses drop extras
  if (enemy.type === 7) {
    spawnPickup(enemy.x + enemy.w/2 + 30, enemy.y + enemy.h/2, 'gold');
    spawnPickup(enemy.x + enemy.w/2 - 30, enemy.y + enemy.h/2, 'health');
  }
  
  spawnPickup(enemy.x + enemy.w/2, enemy.y + enemy.h/2, types[Math.floor(Math.random() * types.length)]);
}
// === KILL STREAK SYSTEM ===
const killStreak = {
  count: 0,
  timer: 0,
  maxTime: 4,
  messages: [
    { threshold: 5, text: "KILLING SPREE!", color: "#facc15" },
    { threshold: 10, text: "RAMPAGE!", color: "#f97316" },
    { threshold: 15, text: "UNSTOPPABLE NUKE!", color: "#ef4444" },
    { threshold: 20, text: "FIRE RAIDER!", color: "#a855f7" },
    { threshold: 30, text: "MASTER NUKER!", color: "#ec4899" }
    
  ],
  currentMessage: null,
  messageTimer: 0
};
function addKill() {
  killStreak.count++;
  killStreak.timer = killStreak.maxTime;
  
  // Check for streak milestones
  for (let i = killStreak.messages.length - 1; i >= 0; i--) {
    if (killStreak.count === killStreak.messages[i].threshold) {
      killStreak.currentMessage = killStreak.messages[i];
      killStreak.messageTimer = 2;
      addScreenShake(8, 0.3);
      
      // Bonus rewards for streaks
      const bonusGold = Math.floor(killStreak.count / 5) * 3;
      upgrades.gold += bonusGold;
      coinsGainedThisRun += bonusGold;
      break;
    }
  }
}
function updateKillStreak(dt) {
  if (killStreak.timer > 0) {
    killStreak.timer -= dt;
    if (killStreak.timer <= 0) {
      killStreak.count = 0;
    }
  }
  
  if (killStreak.messageTimer > 0) {
    killStreak.messageTimer -= dt;
    if (killStreak.messageTimer <= 0) {
      killStreak.currentMessage = null;
    }
  }
}
function drawKillStreakMessage() {
  if (!killStreak.currentMessage) return;
  
  const msg = killStreak.currentMessage;
  const alpha = Math.min(1, killStreak.messageTimer);
  
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 36px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = msg.color;
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 3;
  
  const y = 150 + Math.sin(Date.now() / 100) * 5;
  ctx.strokeText(msg.text, canvas.width / 2, y);
  ctx.fillText(msg.text, canvas.width / 2, y);
  ctx.restore();
}
// === MINIMAP SYSTEM ===
function drawMinimap() {
  const mapW = 140;
  const mapH = 80;
  const mapX = canvas.width - mapW - 10;
  const mapY = 10;
  const scaleX = mapW / world.width;
  const scaleY = mapH / world.height;
  
  ctx.save();
  
  // Background

  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = '#475569';
  ctx.strokeRect(mapX, mapY, mapW, mapH);
  
  // Obstacles
  ctx.fillStyle = '#334155';
  for (const ob of world.obstacles) {
    ctx.fillRect(
      mapX + ob.x * scaleX,
      mapY + ob.y * scaleY,
      ob.w * scaleX,
      ob.h * scaleY
    );
  }
  
  // Enemies
  for (const e of enemies) {
    if (!e.alive) continue;
    ctx.fillStyle = e.type >= 5 ? '#facc15' : '#ef4444';
    ctx.beginPath();
    ctx.arc(
      mapX + (e.x + e.w/2) * scaleX,
      mapY + (e.y + e.h/2) * scaleY,
      e.type >= 5 ? 3 : 2,
      0, Math.PI * 2
    );
    ctx.fill();
  }
  
  // Pickups
  ctx.fillStyle = '#22c55e';
  for (const p of pickups) {
    ctx.beginPath();
    ctx.arc(mapX + p.x * scaleX, mapY + p.y * scaleY, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Player
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(
    mapX + (player.x + player.w/2) * scaleX,
    mapY + (player.y + player.h/2) * scaleY,
    4, 0, Math.PI * 2
  );
  ctx.fill();
  
  ctx.restore();
}
// ===== INPUT =====
const keys = {};
const mobile = {
  left: false,
  right: false,
  up: false,
  down: false,
  dash: false,
  attack: false
};

function normalizeKey(k) {
  if (!k) return '';
  return k.toLowerCase();
}

window.addEventListener('keydown', e => {
  const k = normalizeKey(e.key);
  keys[k] = true;

  if (k === ' ' || k === 'spacebar' || k === 'enter' || k === 'escape' || k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright') {
    e.preventDefault();
  }

  if (k === 'escape') togglePause();
});

window.addEventListener('keyup', e => {
  const k = normalizeKey(e.key);
  keys[k] = false;
});

function bindHold(btn, setter) {
  if (!btn) return;

  const onDown = e => {
    e.preventDefault();
    e.stopPropagation();
    btn.setPointerCapture?.(e.pointerId);
    setter(true);
  };

  const onUp = e => {
    e.preventDefault();
    e.stopPropagation();
    setter(false);
  };

  btn.addEventListener('pointerdown', onDown, { passive: false });
  btn.addEventListener('pointerup', onUp, { passive: false });
  btn.addEventListener('pointercancel', onUp, { passive: false });
  btn.addEventListener('lostpointercapture', onUp, { passive: false });

  btn.addEventListener('contextmenu', e => e.preventDefault());
}

bindHold(btnLeft, v => mobile.left = v);
bindHold(btnRight, v => mobile.right = v);
bindHold(btnUp, v => mobile.up = v);
bindHold(btnDown, v => mobile.down = v);
bindHold(btnDash, v => mobile.dash = v);
bindHold(btnAttack, v => mobile.attack = v);

if (btnPauseMobile) {
  btnPauseMobile.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    togglePause();
  }, { passive: false });

  btnPauseMobile.addEventListener('click', e => {
    e.preventDefault();
    togglePause();
  });
}

window.addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  mobile.left = false;
  mobile.right = false;
  mobile.up = false;
  mobile.down = false;
  mobile.dash = false;
  mobile.attack = false;
});

function isAttackPressed() {
  return !!keys['enter'] || !!mobile.attack;
}

function isDashPressed() {
  return !!keys[' '] || !!keys['spacebar'] || !!mobile.dash;
}

function isMoveUp() {
  return !!keys['w'] || !!keys['arrowup'] || mobile.up;
}

function isMoveDown() {
  return !!keys['s'] || !!keys['arrowdown'] || mobile.down;
}

function isMoveLeft() {
  return !!keys['a'] || !!keys['arrowleft'] || mobile.left;
}

function isMoveRight() {
  return !!keys['d'] || !!keys['arrowright'] || mobile.right;
}
// ===== WORLD / PLAYER =====
const world = { width: 1600, height: 900, obstacles: [] };
function addWall(x, y, w, h) { world.obstacles.push({ x, y, w, h }); }
addWall(0, 0, world.width, 40);
addWall(0, world.height - 40, world.width, 40);
addWall(0, 0, 40, world.height);
addWall(world.width - 40, 0, 40, world.height);
addWall(350, 320, 220, 40);
addWall(800, 260, 260, 40);
addWall(1120, 560, 240, 40);
addWall(520, 630, 180, 40);
// Crouch hole wall - crawl under when crouched (Ctrl)!
addWall(600, 450, 200, 60);  // 60px high, crouched player (24px) fits!
const playerBase = { maxHp: 120, speed: 2.4, stamina: 100 };
let upgrades = typeof getWaveUpgrades === 'function' ? getWaveUpgrades() : { 
  gold: 0, dmgLevel: 1, hpLevel: 1, spdLevel: 1, stmLevel: 1 
};
let bestWave = 0;
const player = {
  x: 800, y: 600,
  w: 30, h: 40,
  vx: 0, vy: 0,
  lastDirX: 1, lastDirY: 0,
  hp: playerBase.maxHp,
  maxHp: playerBase.maxHp,
  baseSpeed: playerBase.speed,
  stamina: playerBase.stamina,
  maxStamina: playerBase.stamina,
  staminaRegen: 22,
  dashTime: 0,
  dashCooldown: 0,
  attackTimer: 0,
  invulnTime: 0,
  isTitan: false,
  titanTimer: 0
};
const camera = { x: 0, y: 0, w: canvas.width, h: canvas.height };
function currentDamage(base = 14) {
  let dmg = base + (upgrades.dmgLevel - 1) * 3;
  if (buffs.damageBoost.active) dmg *= buffs.damageBoost.multiplier;
  return dmg;
}
function recalcUpgrades() {
  player.maxHp = playerBase.maxHp + (upgrades.hpLevel - 1) * 10;
  player.baseSpeed = playerBase.speed + (upgrades.spdLevel - 1) * 0.15;
  player.maxStamina = playerBase.stamina + (upgrades.stmLevel - 1) * 12;
  if (player.hp > player.maxHp) player.hp = player.maxHp;
  if (player.stamina > player.maxStamina) player.stamina = player.maxStamina;
}
recalcUpgrades();
// ===== GAME STATE =====
let gameState = 'menu';
let wave = 0;
let enemies = [];
let projectiles = [];
let spawnCooldown = 0;
let wavesCompletedThisRun = 0;
let xpGainedThisRun = 0;
let coinsGainedThisRun = 0;
// ===== UTILS =====
function rectsOverlap(a, b) {
  return !(
    a.x + a.w <= b.x ||
    a.x >= b.x + b.w ||
    a.y + a.h <= b.y ||
    a.y >= b.y + b.h
  );
}
function resolveCollision(px, py, w, h, ob) {
  const overlapX1 = (px + w) - ob.x;
  const overlapX2 = (ob.x + ob.w) - px;
  const overlapY1 = (py + h) - ob.y;
  const overlapY2 = (ob.y + ob.h) - py;
  const minX = Math.min(overlapX1, overlapX2);
  const minY = Math.min(overlapY1, overlapY2);
  if (minX < minY) {
    if (overlapX1 < overlapX2) px = ob.x - w;
    else px = ob.x + ob.w;
  } else {
    if (overlapY1 < overlapY2) py = ob.y - h;
    else py = ob.y + ob.h;
  }
  return { x: px, y: py };
}
// ===== SAFE SPAWN FUNCTION =====
function getSafeSpawnPosition() {
  const safeMargin = 120;
  let attempts = 0;
  const maxAttempts = 50;
  
  while (attempts < maxAttempts) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 280 + Math.random() * 200;
    const ex = player.x + Math.cos(angle) * dist;
    const ey = player.y + Math.sin(angle) * dist;
    
    const clampedX = Math.max(safeMargin, Math.min(world.width - safeMargin, ex));
    const clampedY = Math.max(safeMargin, Math.min(world.height - safeMargin, ey));
    
    const distFromPlayer = Math.hypot(clampedX - player.x, clampedY - player.y);
    if (distFromPlayer > 220 && !isNearObstacles(clampedX, clampedY)) {
      return { x: clampedX, y: clampedY };
    }
    attempts++;
  }
  
  const fallbacks = [
    { x: 100, y: 100 }, { x: world.width - 100, y: 100 },
    { x: 100, y: world.height - 100 }, { x: world.width - 100, y: world.height - 100 }
  ];
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}
function isNearObstacles(x, y) {
  const margin = 80;
  const checkBox = { x: x - margin, y: y - margin, w: margin * 2, h: margin * 2 };
  return world.obstacles.some(ob => rectsOverlap(checkBox, ob));
}
// ===== WAVE POPUP =====
function showWavePopup(text) {
  if (!wavePopup) return;
  wavePopup.textContent = text;
  wavePopup.classList.remove('hidden');
  void wavePopup.offsetWidth;
  wavePopup.classList.add('show');
  playUi(sfxWave);
  setTimeout(() => {
    wavePopup.classList.remove('show');
    setTimeout(() => wavePopup.classList.add('hidden'), 400);
  }, 1100);
}
// ===== TITAN DIALOGS =====
let titanIntroShown = false;
const titanLinesIntro = [
  "Titan: So you dare enter my arena...",
  "Titan: Survive my waves, and maybe I'll take you seriously.",
  "Titan: Reach wave 10, and you'll face me for real."
];
const titanWaveDialogs = {
  10: "Titan: See you at wave 20, if you live that long.",
  15: "Titan: You're tougher than you look. But not by much.",
  20: "Titan: Now the real fight begins. Good luck, little one.",
  25: "Titan: Still alive? How... disappointing for me.",
  30: "Titan: Towers online. Let's see you dodge this.",
  35: "Titan: You're making me work. I hate that.",
  40: "Titan: Getting tired yet? You should be.",
  45: "Titan: Impressive. But this ends soon.",
  50: "Titan: Final test. Survive me, if you can."
};
function startTitanIntro() {
  if (titanIntroShown) return;
  titanIntroShown = true;
  showTitanAutoDialog(titanLinesIntro[0], 2200);
  setTimeout(() => {
    startGameInternal();
    setTimeout(() => showTitanAutoDialog(titanLinesIntro[1]), 3000);
    setTimeout(() => showTitanAutoDialog(titanLinesIntro[2]), 6000);
  }, 2300);
}
let titanAutoTimer = null;
function showTitanAutoDialog(text, duration = 2600) {
  if (!titanDialog || !titanDialogText) return;
  if (titanAutoTimer) clearTimeout(titanAutoTimer);
  titanDialogText.textContent = "";
  titanDialog.classList.remove('hidden');
  void titanDialog.offsetWidth;
  titanDialog.classList.add('show');
  let i = 0;
  const chars = text;
  const typeTimer = setInterval(() => {
    titanDialogText.textContent = chars.slice(0, i);
    i++;
    if (i > chars.length) {
      clearInterval(typeTimer);
    }
  }, 22);
  playUi(sfxDialog);
  titanAutoTimer = setTimeout(() => {
    titanDialog.classList.remove('show');
    setTimeout(() => titanDialog.classList.add('hidden'), 300);
  }, duration);
}
function maybeTitanWaveDialog(w) {
  const dialog = titanWaveDialogs[w];
  if (dialog) {
    showTitanAutoDialog(dialog);
  }
}
// ===== ENEMIES =====
function makeEnemy(type, x, y) {
  const base = { x, y, w: 26, h: 36, hp: 40, maxHp: 40, speed: 1.2, attackCooldown: 0, alive: true, type, shootCooldown: 0 };
  if (type === 0) {
    base.hp = 40; base.maxHp = 40; base.speed = 1.2;
  } else if (type === 1) {
    base.hp = 28; base.maxHp = 28; base.speed = 1.8;
  } else if (type === 2) {
    base.hp = 80; base.maxHp = 80; base.speed = 0.9;
  } else if (type === 3) {
    base.hp = 35; base.maxHp = 35; base.speed = 1.0; base.shootCooldown = 1 + Math.random();
  } else if (type === 4) {
    base.hp = 35; base.maxHp = 35; base.speed = 1.3; base.dashTimer = 0;
  } else if (type === 5) {
    base.hp = 150; base.maxHp = 150; base.speed = 1.1; base.shootCooldown = 1.4;
    base.w = 60; base.h = 78;
  } else if (type === 6) {
    base.hp = 250; base.maxHp = 250; base.speed = 0.95;
    base.shootCooldown = 2 + Math.random();
    base.w = 48; base.h = 66;
  } else if (type === 7) {
    base.hp = 2500; base.maxHp = 2500; base.speed = 1.2;
    base.shootCooldown = 0.6;
    base.spawnCooldown = 2.5;
    base.w = 96; base.h = 128;
    base.dashTimer = 0;
    base.isBoss = true;
  } else if (type === 8) {
    base.hp = 90; base.maxHp = 90; base.speed = 0;
    base.shootCooldown = 1.1;
    base.w = 24; base.h = 30;
  }
  return base;
}
function opTitanSpawnMinions(boss) {
  for (let i = 0; i < 10; i++) {
    const pos = getSafeSpawnPosition();
    const type = Math.random() < 0.5 ? 1 : 2;
    enemies.push(makeEnemy(type, pos.x, pos.y));
  }
}
function spawnTurretNear(boss) {
  const safeMargin = 140;
  const ang = Math.random() * Math.PI * 2;
  const dist = safeMargin;
  let tx = boss.x + Math.cos(ang) * dist;
  let ty = boss.y + Math.sin(ang) * dist;
  tx = Math.max(safeMargin, Math.min(world.width - safeMargin, tx));
  ty = Math.max(safeMargin, Math.min(world.height - safeMargin, ty));
  enemies.push(makeEnemy(8, tx, ty));
}
function isOpTitanWave(w) {
  return w === 20 || w === 30 || w === 40 || w === 50;
}
function spawnWave() {
wave++;
enemies.length = 0;
projectiles.length = 0;
pickups.length = 0;
  
  if (typeof updateWaveBestWave === 'function') updateWaveBestWave(wave);
  maybeTitanWaveDialog(wave);
  const isBossWave = wave === 10 || isOpTitanWave(wave);
  if (isBossWave) {
    if (wave === 10) {
      showWavePopup("Wave 10 - Trash Titan");
      const bossPos = getSafeSpawnPosition();
      currentBoss = makeEnemy(5, bossPos.x, bossPos.y);
      enemies.push(currentBoss);
    } else {
      showWavePopup("Wave " + wave + " - EPIC TITAN");
      const bossPos = getSafeSpawnPosition();
      const boss = makeEnemy(7, bossPos.x, bossPos.y);
      currentBoss = boss;
      enemies.push(boss);
      if (wave >= 30) {
        spawnTurretNear(boss);
      }
    }
    return;
  }
  if (wave === 1) showWavePopup("Wave 1 - Warmup");
  else if (wave === 6) showWavePopup("Wave 6 - Little Titans");
  else showWavePopup("Wave " + wave);
  const count = Math.min(3 + wave * 2, 40);
  for (let i = 0; i < count; i++) {
    const pos = getSafeSpawnPosition();
    let type = 0;
    if (wave >= 2 && Math.random() < 0.25) type = 1;
    if (wave >= 3 && Math.random() < 0.25) type = 2;
    if (wave >= 4 && Math.random() < 0.25) type = 3;
    if (wave >= 6 && Math.random() < 0.25) type = 6;
    if (wave >= 6 && Math.random() < 0.15) type = 4;
    const e = makeEnemy(type, pos.x, pos.y);
    enemies.push(e);
  }
}
// ===== SHOP =====
const MAX_LEVELS = {
  dmg: 70,
  hp: 70,
  spd: 30,
  stm: 50
};
function getDmgCost() { 
  const level = upgrades.dmgLevel - 1;
  return Math.floor(15 + level * 3 + level * level * 0.8);
}
function getHpCost() { 
  const level = upgrades.hpLevel - 1;
  return Math.floor(18 + level * 3.5 + level * level * 0.9);
}
function getSpdCost() { 
  const level = upgrades.spdLevel - 1;
  return Math.floor(25 + level * 4 + level * level * 1.2);
}
function getStmCost() { 
  const level = upgrades.stmLevel - 1;
  return Math.floor(20 + level * 3.2 + level * level * 1.0);
}
function canAfford(cost) { return upgrades.gold >= cost; }
function buy(costFn, incFn, maxLevel) {
  const cost = costFn();
  if (!canAfford(cost)) return;
  if (incFn.peek() >= maxLevel) return;
  upgrades.gold -= cost;
  incFn();
  recalcUpgrades();
  if (typeof saveWaveGameData === 'function') saveWaveGameData();
  updateShopUI();
}
function makeLevelInc(field) {
  const fn = () => { upgrades[field]++; };
  fn.peek = () => upgrades[field];
  return fn;
}
const incDmg = makeLevelInc('dmgLevel');
const incHp = makeLevelInc('hpLevel');
const incSpd = makeLevelInc('spdLevel');
const incStm = makeLevelInc('stmLevel');
function updateShopUI() {
  if (shopGoldText) shopGoldText.textContent = 'Gold: ' + upgrades.gold;
  if (dmgLvlText) dmgLvlText.textContent = upgrades.dmgLevel + '/' + MAX_LEVELS.dmg;
  if (hpLvlText) hpLvlText.textContent = upgrades.hpLevel + '/' + MAX_LEVELS.hp;
  if (spdLvlText) spdLvlText.textContent = upgrades.spdLevel + '/' + MAX_LEVELS.spd;
  if (stmLvlText) stmLvlText.textContent = upgrades.stmLevel + '/' + MAX_LEVELS.stm;
  
  const dmgCost = getDmgCost();
  const hpCost = getHpCost();
  const spdCost = getSpdCost();
  const stmCost = getStmCost();
  
  if (btnBuyDmg) btnBuyDmg.textContent = upgrades.dmgLevel >= MAX_LEVELS.dmg ? 'MAX' : `Upgrade (${dmgCost})`;
  if (btnBuyHp) btnBuyHp.textContent = upgrades.hpLevel >= MAX_LEVELS.hp ? 'MAX' : `Upgrade (${hpCost})`;
  if (btnBuySpd) btnBuySpd.textContent = upgrades.spdLevel >= MAX_LEVELS.spd ? 'MAX' : `Upgrade (${spdCost})`;
  if (btnBuyStm) btnBuyStm.textContent = upgrades.stmLevel >= MAX_LEVELS.stm ? 'MAX' : `Upgrade (${stmCost})`;
}
// ===== START GAME =====
function startGameInternal() {
  bossDefeatedWave10 = false;
  currentBoss = null;
  gameState = 'playing';
  if (mainMenu) mainMenu.classList.add('hidden');
  if (pauseOverlay) pauseOverlay.classList.add('hidden');
  if (shopPanel) shopPanel.classList.add('hidden');
  if (summaryPanel) summaryPanel.classList.add('hidden');
  player.x = 800;
  player.y = 600;
  player.hp = player.maxHp;
  player.stamina = player.maxStamina;
  player.dashTime = 0;
  player.dashCooldown = 0;
  player.attackTimer = 0;
  player.invulnTime = 0;
  wave = 0;
  wavesCompletedThisRun = 0;
  xpGainedThisRun = 0;
  coinsGainedThisRun = 0;
  
  // Reset new systems
  comboSystem.count = 0;
  comboSystem.timer = 0;
  killStreak.count = 0;
  killStreak.timer = 0;
  particles.length = 0;
  damageNumbers.length = 0;
  pickups.length = 0;
  
  // Reset buffs
  for (const key in buffs) {
    buffs[key].active = false;
    buffs[key].duration = 0;
  }
  spawnWave();
}
function startGame() {
  if (gameState === 'menu' || gameState === 'summary') {
    if (!titanIntroShown) {
      startTitanIntro();
    } else {
      startGameInternal();
    }
  }
}
function openShop(fromMenu = false) {
  gameState = fromMenu ? 'menu' : 'paused';
  updateShopUI();
  if (shopPanel) shopPanel.classList.remove('hidden');
}
function closeShop() { if (shopPanel) shopPanel.classList.add('hidden'); }
function togglePause() {
  if (gameState === 'playing') {
    gameState = 'paused';
    if (pauseOverlay) pauseOverlay.classList.remove('hidden');
  } else if (gameState === 'paused') {
    gameState = 'playing';
    if (pauseOverlay) pauseOverlay.classList.add('hidden');
    closeShop();
  }
}
// ===== EVENT BINDINGS =====
if (btnStart) {
  btnStart.onclick = startGame;
  btnStart.addEventListener('touchstart', (e) => {
    e.preventDefault();
    startGame();
  }, { passive: false });
}
if (btnShop) btnShop.onclick = () => openShop(true);
if (btnResume) btnResume.onclick = () => togglePause();
if (btnPauseShop) btnPauseShop.onclick = () => openShop(false);
if (btnQuit) btnQuit.onclick = () => {
  gameState = 'menu';
  if (mainMenu) mainMenu.classList.remove('hidden');
  if (pauseOverlay) pauseOverlay.classList.add('hidden');
  closeShop();
};
if (btnSummaryOk) btnSummaryOk.onclick = () => {
  if (summaryPanel) summaryPanel.classList.add('hidden');
  if (mainMenu) mainMenu.classList.remove('hidden');
  gameState = 'menu';
};
if (btnBuyDmg) btnBuyDmg.onclick = () => buy(getDmgCost, incDmg, MAX_LEVELS.dmg);
if (btnBuyHp) btnBuyHp.onclick = () => buy(getHpCost, incHp, MAX_LEVELS.hp);
if (btnBuySpd) btnBuySpd.onclick = () => buy(getSpdCost, incSpd, MAX_LEVELS.spd);
if (btnBuyStm) btnBuyStm.onclick = () => buy(getStmCost, incStm, MAX_LEVELS.stm);
if (btnCloseShop) btnCloseShop.onclick = () => closeShop();
updateShopUI();
// ===== SWORD IMAGE =====
const swordImg = new Image();
swordImg.src = 'g.jpg';
// ===== MAIN UPDATE =====
function update(dt) {
  if (gameState !== 'playing') return;
  // Update new systems
  updateCombo(dt);
  updateKillStreak(dt);
  updateParticles(dt);
  updateDamageNumbers(dt);
  updatePickups(dt);
  updateBuffs(dt);
  updateScreenShake(dt);
  
  // Titan transformation timer
  if (player.isTitan) {
    player.titanTimer -= dt;
    if (player.titanTimer <= 0) {
      // Revert to normal
      player.isTitan = false;
      const oldMaxHp = player.maxHp / 3;
      player.maxHp = oldMaxHp;
      player.hp = Math.min(player.maxHp, player.hp * 0.4);  // 40% HP left
      player.baseSpeed /= 1.5;
      player.w /= 1.6; 
      player.h /= 1.4;
      player.x += player.w * 0.25;  // Adjust stuck position
      recalcUpgrades();
      spawnParticles(player.x + player.w/2, player.y + player.h/2, '#ef4444', 20, 4);
    }
  }
  
 let moveX = 0, moveY = 0;
if (isMoveLeft()) moveX -= 1;
if (isMoveRight()) moveX += 1;
if (isMoveUp()) moveY -= 1;
if (isMoveDown()) moveY += 1;
  let len = Math.hypot(moveX, moveY);
  if (len > 0) {
    moveX /= len;
    moveY /= len;
    player.lastDirX = moveX;
    player.lastDirY = moveY;
  }
  let speed = player.baseSpeed;
  if (buffs.speedBoost.active) speed *= buffs.speedBoost.multiplier;
  
 const crouching = keys['control'] || keys['ctrl'];
const running = !!keys['shift'] && !crouching;
  if (running) speed *= 1.5;
  if (crouching) speed *= 0.6;
  const dashPressed = isDashPressed();
  player.dashCooldown -= dt;
  if (player.dashCooldown < 0) player.dashCooldown = 0;
  if (dashPressed && player.dashCooldown <= 0 && player.stamina >= 20) {
    player.dashTime = 0.18;
    player.dashCooldown = 0.45;
    player.stamina -= 20;
    if (Math.hypot(player.lastDirX, player.lastDirY) < 0.1) {
      player.lastDirX = 1; player.lastDirY = 0;
    }
    playS(dashSound);
    spawnParticles(player.x + player.w/2, player.y + player.h/2, '#38bdf8', 6, 2);
  }
  player.dashTime -= dt;
  if (player.dashTime < 0) player.dashTime = 0;
  const dashMult = player.dashTime > 0 ? 4.3 : 1;
  player.vx = moveX * speed * dashMult;
  player.vy = moveY * speed * dashMult;
  if (!dashPressed) {
    player.stamina += player.staminaRegen * dt;
    if (player.stamina > player.maxStamina) player.stamina = player.maxStamina;
  }
  let newX = player.x + player.vx * (dt * 60);
  let newY = player.y + player.vy * (dt * 60);
  const hitbox = { x: newX, y: newY, w: player.w, h: player.h };
  for (const ob of world.obstacles) {
    if (rectsOverlap(hitbox, ob)) {
      const res = resolveCollision(hitbox.x, hitbox.y, hitbox.w, hitbox.h, ob);
      hitbox.x = res.x;
      hitbox.y = res.y;
    }
  }
  player.x = hitbox.x;
  player.y = hitbox.y;
  if (player.x < 40) player.x = 40;
  if (player.y < 40) player.y = 40;
  if (player.x + player.w > world.width - 40) player.x = world.width - 40 - player.w;
  if (player.y + player.h > world.height - 40) player.y = world.height - 40 - player.h;
  player.invulnTime -= dt;
  if (player.invulnTime < 0) player.invulnTime = 0;
  // Projectiles
  for (const p of projectiles) {
    if (!p.alive) continue;
    p.x += p.vx * dt * 60;
    p.y += p.vy * dt * 60;
    p.life -= dt;
    if (p.life <= 0) p.alive = false;
    const pb = { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 };
    if (p.from === 'enemy') {
      if (rectsOverlap(pb, { x: player.x, y: player.y, w: player.w, h: player.h })) {
        if (player.invulnTime <= 0) {
         let dmg = p.damage;
         if (buffs.shield.active) {
           dmg = Math.floor(dmg * 0.5);
           buffs.shield.duration -= 0.5;
         }
         player.hp -= dmg;
         player.invulnTime = 0.5;
         p.alive = false;
         spawnDamageNumber(player.x + player.w/2, player.y, dmg);
         addScreenShake(5, 0.15);
         if (player.hp <= 0) { player.hp = 0; gameOver(); return; }
        }
      }
    }
    for (const ob of world.obstacles) {
      if (rectsOverlap(pb, ob)) { p.alive = false; break; }
    }
  }
  // Enemies
  for (const e of enemies) {
    if (!e.alive) continue;
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    let speedMul = 1;
    if (dist < 80) speedMul = 0.6;
    let ex = (dx / dist) * e.speed * speedMul;
    let ey = (dy / dist) * e.speed * speedMul;
    // Enemy AI
    if (e.type === 4) {
      e.dashTimer = (e.dashTimer || 0) - dt;
      if (e.dashTimer <= 0 && dist > 70) {
        e.dashTimer = 2 + Math.random();
        ex *= 4; ey *= 4;
      }
    }
    if (e.type === 6) {
      ex *= 0.4;
      ey *= 0.4;
      e.shootCooldown -= dt;
      if (e.shootCooldown <= 0 && dist < 420) {
        e.shootCooldown = 2.2 + Math.random() * 0.8;
        const rockSpeed = 3.2;
        projectiles.push({
          x: e.x + e.w / 2,
          y: e.y + e.h / 2,
          vx: (dx / dist) * rockSpeed,
          vy: (dy / dist) * rockSpeed,
          life: 3,
          damage: 8,
          from: 'enemy',
          alive: true,
          r: 7,
          rock: true
        });
      }
    }
    if (e.type === 7) {
      e.dashTimer = (e.dashTimer || 0) - dt;
      if (e.dashTimer <= 0) {
        e.dashTimer = 1.8;
        ex *= 4.5; ey *= 4.5;
      }
      e.shootCooldown -= dt;
      if (e.shootCooldown <= 0 && dist < 520) {
        e.shootCooldown = 0.25;
        const spd = 5;
        projectiles.push({
          x: e.x + e.w / 2,
          y: e.y + e.h / 2,
          vx: (dx / dist) * spd,
          vy: (dy / dist) * spd,
          life: 2.4,
          damage: 10,
          from: 'enemy',
          alive: true,
          r: 5
        });
      }
      e.spawnCooldown -= dt;
      if (e.spawnCooldown <= 0) {
        e.spawnCooldown = 20;
        opTitanSpawnMinions(e);
      }
      if (wave >= 30) {
        e.turretCooldown = (e.turretCooldown || 8) - dt;
        if (e.turretCooldown <= 0) {
          e.turretCooldown = 12;
          spawnTurretNear(e);
        }
      }
    }
    if (e.type === 8) {
      ex = 0; ey = 0;
      e.shootCooldown -= dt;
      if (e.shootCooldown <= 0 && dist < 600) {
        e.shootCooldown = 1.1;
        const spd = 4;
        projectiles.push({
          x: e.x + e.w / 2,
          y: e.y + e.h / 2,
          vx: (dx / dist) * spd,
          vy: (dy / dist) * spd,
          life: 4,
          damage: 7,
          from: 'enemy',
          alive: true,
          r: 4
        });
      }
    }
    if (e.type === 3 || e.type === 5) {
      e.shootCooldown -= dt;
      if (e.shootCooldown <= 0 && dist < 450) {
        e.shootCooldown = e.type === 5 ? 1.0 : 1.6;
        const spd = e.type === 5 ? 4.5 : 3.5;
        projectiles.push({
          x: e.x + e.w / 2,
          y: e.y + e.h / 2,
          vx: (dx / dist) * spd,
          vy: (dy / dist) * spd,
          life: 2.5,
          damage: e.type === 5 ? 8 : 6,
          from: 'enemy',
          alive: true,
          r: 4
        });
      }
    }
    let exNew = e.x + ex * (dt * 60);
    let eyNew = e.y + ey * (dt * 60);
    for (const o of enemies) {
      if (o === e || !o.alive) continue;
      const dx2 = e.x - o.x;
      const dy2 = e.y - o.y;
      const d2 = Math.hypot(dx2, dy2);
      if (d2 > 0 && d2 < 40) {
        exNew += (dx2 / d2) * 0.8;
        eyNew += (dy2 / d2) * 0.8;
      }
    }
    const eBox = { x: exNew, y: eyNew, w: e.w, h: e.h };
    for (const ob of world.obstacles) {
      if (rectsOverlap(eBox, ob)) {
        const res = resolveCollision(eBox.x, eBox.y, eBox.w, eBox.h, ob);
        eBox.x = res.x;
        eBox.y = res.y;
      }
    }
    e.x = eBox.x;
    e.y = eBox.y;
    e.attackCooldown -= dt;
    if (e.attackCooldown < 0) e.attackCooldown = 0;
    // Contact damage
    if (rectsOverlap(
      { x: player.x, y: player.y, w: player.w, h: player.h },
      { x: e.x, y: e.y, w: e.w, h: e.h }
    )) {
      if (e.attackCooldown <= 0 && player.invulnTime <= 0) {
        let baseDmg = 3;
        if (e.type === 1) baseDmg = 4;
        if (e.type === 2) baseDmg = 5;
        if (e.type === 4) baseDmg = 6;
        if (e.type === 5) baseDmg = 6;
        if (e.type === 6) baseDmg = 7;
        if (e.type === 7) baseDmg = 10;
        let dmg = Math.round(baseDmg + wave * 0.8);
        
        if (buffs.shield.active) {
          dmg = Math.floor(dmg * 0.5);
          buffs.shield.duration -= 0.5;
        }
        
        player.hp -= dmg;
        player.invulnTime = 0.45;
        e.attackCooldown = 0.9;
        spawnDamageNumber(player.x + player.w/2, player.y, dmg);
        addScreenShake(6, 0.2);
        if (player.hp <= 0) { player.hp = 0; gameOver(); return; }
      }
    }
  }
  player.attackTimer -= dt;
  if (player.attackTimer < 0) player.attackTimer = 0;
  if (isAttackPressed() && player.attackTimer <= 0) {
    doSlash();
    player.attackTimer = 0.25;
  }
  if (enemies.every(e => !e.alive)) {
    spawnCooldown -= dt;
    if (spawnCooldown <= 0) {
      spawnCooldown = 0.7;
      wavesCompletedThisRun++;
      const waveCoins = Math.floor(3 + wave * 1.2);
      const waveXp = Math.floor(5 + wave * 0.5);
      coinsGainedThisRun += waveCoins;
      xpGainedThisRun += waveXp;
      upgrades.gold += waveCoins;
      if (typeof addCoins === 'function') addCoins(waveCoins);
      if (typeof addSeasonXp === 'function') addSeasonXp(waveXp);
      if (typeof saveWaveGameData === 'function') saveWaveGameData();
      spawnWave();
    }
  }
  camera.x = player.x + player.w / 2 - camera.w / 2;
  camera.y = player.y + player.h / 2 - camera.h / 2;
  if (camera.x < 0) camera.x = 0;
  if (camera.y < 0) camera.y = 0;
  if (camera.x + camera.w > world.width) camera.x = world.width - camera.w;
  if (camera.y + camera.h > world.height) camera.y = world.height - camera.h;
  if (hudHp) hudHp.style.width = (player.hp / player.maxHp * 100) + '%';
  if (hudStamina) hudStamina.style.width = (player.stamina / player.maxStamina * 100) + '%';
  const aliveCount = enemies.filter(e => e.alive).length;
  if (waveInfo) waveInfo.textContent = `Wave: ${wave} | Enemies: ${aliveCount} | Gold: ${upgrades.gold} | Combo: ${comboSystem.count}x`;
}
// ===== WAVE 10 BOSS VICTORY =====
function showWave10VictoryDialog() {
  if (bossDefeatedWave10) return;
  const dialog = document.createElement('div');
  dialog.id = 'wave10VictoryDialog';
  dialog.innerHTML = `
    <div style="
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: linear-gradient(135deg, #facc15, #eab308, #ca8a04);
      border: 3px solid #92400e; border-radius: 20px;
      padding: 2.5rem; max-width: 340px; text-align: center;
      box-shadow: 0 25px 50px rgba(250,204,21,0.7);
      z-index: 10001; font-family: system-ui, sans-serif;
      animation: bossVictoryPulse 0.8s ease-in-out;
    ">
      <div style="font-size: 3.5rem; margin-bottom: 1rem; text-shadow: 0 0 25px #000;">👑</div>
      <h2 style="color: #1e293b; margin: 0 0 1.2rem 0; font-size: 1.6rem; font-weight: bold;">
        TRASH TITAN DEFEATED!
      </h2>
      <p style="color: #1e293b; font-size: 1.2rem; margin: 0 0 1.8rem 0; line-height: 1.4;">
        Wave 10 Boss vanquished!<br>
        <strong style="font-size: 1.3rem;">+500 Coins</strong> • <strong style="font-size: 1.3rem;">+300 XP</strong>
      </p>
      <button id="closeWave10Dialog" style="
        background: linear-gradient(135deg, #1e293b, #334155);
        color: #facc15; border: none; padding: 1rem 2.5rem; 
        border-radius: 50px; font-size: 1.1rem; font-weight: bold;
        cursor: pointer;
      ">
        CONTINUE TO WAVE 11
      </button>
    </div>
  `;
  document.body.appendChild(dialog);
  if (typeof addCoins === 'function') addCoins(500);
  if (typeof addSeasonXp === 'function') addSeasonXp(300);
  bossDefeatedWave10 = true;
  document.getElementById('closeWave10Dialog').onclick = () => {
    dialog.remove();
  };
  playUi(sfxWave);
}
function checkBossDeath(enemy) {
  if (!currentBoss || !currentBoss.alive || enemy !== currentBoss) return;
  if (wave === 10 && enemy.type === 5 && enemy.hp <= 0) {
    setTimeout(() => showWave10VictoryDialog(), 200);
  }
}
// ===== ATTACK =====
function doSlash() {
  playS(swingSound);
  const isDashing = player.dashTime > 0;
  const base = currentDamage(16);
  let dmg = isDashing ? base * 1.75 : base;
  
  // Apply combo multiplier
  dmg *= comboSystem.multiplier;
  
  const range = isDashing ? 80 : 65;
  const width = 60;
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  const dirX = player.lastDirX || 1;
  const dirY = player.lastDirY || 0;
  let hitAny = false;
  for (const e of enemies) {
    if (!e.alive) continue;
    const ex = e.x + e.w / 2;
    const ey = e.y + e.h / 2;
    const vx = ex - cx;
    const vy = ey - cy;
    const proj = vx * dirX + vy * dirY;
    if (proj < 0 || proj > range) continue;
    const perp = Math.abs(-dirY * vx + dirX * vy);
    if (perp > width * 0.5) continue;
    

    // ATTACK WITH 20% MISS ON SMALL ENEMIES
function doSlash() {
  playS(swingSound);
  const isDashing = player.dashTime > 0;
  const base = currentDamage(16);
  let dmg = isDashing ? base * 1.75 : base;
  
  // Apply combo multiplier
  dmg *= comboSystem.multiplier;
  
  const range = isDashing ? 80 : 65;
  const width = 60;
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  const dirX = player.lastDirX || 1;
  const dirY = player.lastDirY || 0;
  
  let hitAny = false;
  
  for (const e of enemies) {
    if (!e.alive) continue;
    
    const ex = e.x + e.w / 2;
    const ey = e.y + e.h / 2;
    const vx = ex - cx;
    const vy = ey - cy;
    const proj = vx * dirX + vy * dirY;
    
    if (proj < 0 || proj > range) continue;
    const perp = Math.abs(-dirY * vx + dirX * vy);
    if (perp > width * 0.5) continue;
    
    // MISS SYSTEM: 20% chance on small/fast enemies (type 0-2)
    if (e.type <= 2 && Math.random() < 0.20) {
      spawnDamageNumber(ex, ey, 'MISS', '#f30808');  // Gray MISS!
      continue;
    }
    
    // HIT!
    e.hp -= dmg;
    spawnParticles(ex, ey, '#ef4444', 15, 5);
    hitAny = true;
    
    if (e.hp <= 0) {
      e.alive = false;
      const killCoins = 1;
      coinsGainedThisRun += killCoins;
      upgrades.gold += Math.floor(2 + wave * 1);
      if (typeof addCoins === 'function') addCoins(killCoins);
      if (typeof saveWaveGameData === 'function') saveWaveGameData();
      checkBossDeath(e);
    }
  }
  
  if (hitAny) addCombo();
}
    // Roll for critical hit
    const isCrit = rollCrit();
    let finalDmg = isCrit ? dmg * critSystem.baseDamage : dmg;
    
    e.hp -= finalDmg;
    hitAny = true;
    playS(hitSound);
    
    // Spawn damage number and particles
    spawnDamageNumber(ex, ey - 20, finalDmg, isCrit);
    spawnParticles(ex, ey, isCrit ? '#f97316' : '#ef4444', isCrit ? 12 : 6, 3);
    addScreenShake(isCrit ? 8 : 4, 0.15);
    
    if (e.hp <= 0) {
      e.alive = false;
      addKill();
      addCombo();
      
      // Drop loot
      rollEnemyDrop(e);
      
      // Death particles
      spawnParticles(ex, ey, '#ef4444', 15, 5);
      
      const killCoins = 1;
      coinsGainedThisRun += killCoins;
      upgrades.gold += Math.floor(2 + wave * 1);
      if (typeof addCoins === 'function') addCoins(killCoins);
      if (typeof saveWaveGameData === 'function') saveWaveGameData();
      checkBossDeath(e);
    }
  }
  
  if (hitAny) {
    addCombo();
  }
}
function gameOver() {
  const opAlive = enemies.some(e => e.alive && e.type === 7);
  if (opAlive) {
    showTitanAutoDialog("Titan: Hahaha, loser. Try again.", 3200);
  }
  gameState = 'menu';
  if (pauseOverlay) pauseOverlay.classList.add('hidden');
  closeShop();
  if (mainMenu) mainMenu.classList.add('hidden');
  if (typeof updateWaveBestWave === 'function') updateWaveBestWave(wave);
  if (typeof saveWaveGameData === 'function') saveWaveGameData();
  if (sumWaves) sumWaves.textContent = `Waves completed this run: ${wavesCompletedThisRun}`;
  if (sumXp) sumXp.textContent = `Season XP gained this run: ${xpGainedThisRun}`;
  if (sumCoins) sumCoins.textContent = `Coins gained this run: ${coinsGainedThisRun}`;
  if (sumBest) sumBest.textContent = `Best wave ever: ${(typeof gameData !== 'undefined' && gameData.waveBestWave) || wave}`;
  if (summaryPanel) summaryPanel.classList.remove('hidden');
}
// ===== DRAW =====
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  
  // Apply screen shake
  ctx.translate(-camera.x + screenShake.offsetX, -camera.y + screenShake.offsetY);
  // Grid
  ctx.strokeStyle = 'rgba(31,41,55,0.6)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= world.width; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, world.height); ctx.stroke();
  }
  for (let y = 0; y <= world.height; y += 60) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(world.width, y); ctx.stroke();
  }
  // Obstacles
  for (const ob of world.obstacles) {
    ctx.fillStyle = '#020617';
    ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
    ctx.strokeStyle = '#6b7280';
    ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
  }
  // Pickups
  drawPickups();
  // Projectiles
  for (const p of projectiles) {
    if (!p.alive) continue;
    if (p.rock) {
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4b5563';
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(248,250,252,0.9)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r || 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Particles
  drawParticles();
  // Enemies
  for (const e of enemies) {
    if (!e.alive) continue;
    ctx.save();
    ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
    let color = '#ef4444';
    if (e.type === 1) color = '#f97316';
    if (e.type === 2) color = '#a855f7';
    if (e.type === 3) color = '#22c55e';
    if (e.type === 4) color = '#e11d48';
    if (e.type === 5) color = '#facc15';
    if (e.type === 6) color = '#93c5fd';
    if (e.type === 7) color = '#f97316';
    if (e.type === 8) color = '#6b7280';
    ctx.fillStyle = color;
    ctx.shadowColor = 'rgba(15,23,42,0.9)';
    ctx.shadowBlur = e.type === 7 ? 18 : (e.type === 5 ? 14 : 8);
    ctx.fillRect(-e.w / 2, -e.h / 2, e.w, e.h);
    ctx.save();
    ctx.rotate(Math.atan2(player.y - e.y, player.x - e.x));
    ctx.fillStyle = '#facc15';
    ctx.fillRect(e.w / 2, -3, 16, 6);
    ctx.restore();
    const ratio = e.hp / e.maxHp;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-e.w / 2, -e.h / 2 - 6, e.w, 4);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-e.w / 2, -e.h / 2 - 6, e.w * ratio, 4);
    ctx.restore();
  }
  // Attack slash effect
  if (player.attackTimer > 0) {
    const cx = player.x + player.w / 2;
    const cy = player.y + player.h / 2;
    const dirX = player.lastDirX || 1;
    const dirY = player.lastDirY || 0;
    const angle = Math.atan2(dirY, dirX);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = 'rgba(248,250,252,0.4)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, -18);
    ctx.lineTo(60, 0);
    ctx.lineTo(10, 18);
    ctx.stroke();
    ctx.restore();
  }
  // Player
  const crouching = keys['control'] || keys['ctrl'];
  const running = keys['shift'] && !crouching;
  const jumping = player.dashTime > 0;
  ctx.save();
  ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
  let scaleY = crouching ? 0.6 : 1;
  ctx.scale(1, scaleY);
  let color = '#38bdf8';
  if (running) color = '#22c55e';
  if (jumping) color = '#f97316';
  if (player.invulnTime > 0) color = '#eab308';
  if (buffs.shield.active) color = '#a855f7';
  if (player.isTitan) color = '#f97316';  // RED TITAN GLOW!
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(15,23,42,0.9)';
  ctx.shadowBlur = 12;
  ctx.fillRect(-player.w / 2, -player.h / 2, player.w, player.h);
  ctx.fillStyle = '#020617';
  ctx.fillRect(-8, -player.h / 4, 6, 6);
  ctx.fillRect(2, -player.h / 4, 6, 6);
  ctx.restore();
  // Sword
  ctx.save();
  const cx2 = player.x + player.w / 2;
  const cy2 = player.y + player.h / 2;
  const dirX2 = player.lastDirX || 1;
  const dirY2 = player.lastDirY || 0;
  const angle2 = Math.atan2(dirY2, dirX2);
  ctx.translate(cx2, cy2);
  ctx.rotate(angle2);
  if (swordImg.complete && swordImg.naturalWidth) {
    ctx.drawImage(swordImg, 10, -8, 28, 16);
  } else {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(10, -3, 26, 6);
  }
  ctx.restore();
  ctx.restore();
  // UI Elements (not affected by camera)
  drawDamageNumbers();
  drawMinimap();
  drawBuffIcons();
  drawKillStreakMessage();
  
  // Combo display
  if (comboSystem.count >= 3) {
    ctx.save();
    ctx.font = 'bold 20px system-ui';
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'left';
    ctx.fillText(`${comboSystem.count}x COMBO`, 10, 130);
    ctx.restore();
  }
}
// ===== LOOP =====
let lastTime = 0;
function loop(t) {
  const dt = Math.min((t - lastTime) / 1000, 0.1) || 0.016;
  lastTime = t;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
