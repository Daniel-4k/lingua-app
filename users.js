const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'users.json');

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '{}');
}

function loadAll() {
  ensureStore();
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function saveAll(users) {
  ensureStore();
  fs.writeFileSync(DATA_FILE, JSON.stringify(users, null, 2));
}

function findByEmail(email) {
  const users = loadAll();
  return Object.values(users).find(u => u.email.toLowerCase() === String(email).toLowerCase()) || null;
}

function createUser(email, password) {
  const users = loadAll();
  const id = 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  const user = {
    id,
    email,
    passwordHash: bcrypt.hashSync(password, 10),
    xp: 0,
    totalMessages: 0,
    streak: 0,
    lastActiveDate: null,
    subjectsTried: [],
    achievements: [],
    createdAt: new Date().toISOString()
  };
  users[id] = user;
  saveAll(users);
  return user;
}

function verifyPassword(user, password) {
  return bcrypt.compareSync(password, user.passwordHash);
}

function getById(id) {
  const users = loadAll();
  return users[id] || null;
}

// updater(user) мутирует объект пользователя; изменения сохраняются на диск.
function updateUser(id, updater) {
  const users = loadAll();
  const user = users[id];
  if (!user) return null;
  updater(user);
  saveAll(users);
  return user;
}

function levelOf(xp) {
  return Math.floor(xp / 100) + 1;
}

function publicProfile(user) {
  return {
    email: user.email,
    xp: user.xp,
    level: levelOf(user.xp),
    xpIntoLevel: user.xp % 100,
    xpForNextLevel: 100,
    streak: user.streak,
    totalMessages: user.totalMessages,
    subjectsTried: user.subjectsTried,
    achievements: user.achievements
  };
}

module.exports = { findByEmail, createUser, verifyPassword, getById, updateUser, publicProfile, levelOf };
