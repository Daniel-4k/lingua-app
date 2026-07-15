require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const users = require('./users');
const ACHIEVEMENTS = require('./achievements');

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.ANTHROPIC_API_KEY;

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'lingua-dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 дней
    sameSite: 'lax'
  }
}));
app.use(express.static(path.join(__dirname, 'public')));

/* ---------- Аккаунт: регистрация / вход / выход ---------- */

app.post('/api/register', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Укажи email и пароль (минимум 6 символов).' });
  }
  if (users.findByEmail(email)) {
    return res.status(400).json({ error: 'Этот email уже зарегистрирован.' });
  }
  const user = users.createUser(email, password);
  req.session.userId = user.id;
  res.json({ profile: users.publicProfile(user) });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = users.findByEmail(email || '');
  if (!user || !users.verifyPassword(user, password || '')) {
    return res.status(401).json({ error: 'Неверный email или пароль.' });
  }
  req.session.userId = user.id;
  res.json({ profile: users.publicProfile(user) });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'not_authenticated' });
  const user = users.getById(req.session.userId);
  if (!user) return res.status(401).json({ error: 'not_authenticated' });
  res.json({ profile: users.publicProfile(user) });
});

app.get('/api/achievements', (req, res) => {
  res.json({ achievements: ACHIEVEMENTS.map(a => ({ id: a.id, title: a.title, desc: a.desc })) });
});

/* ---------- Прогресс: XP, стрик, достижения ---------- */

app.post('/api/progress', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'not_authenticated' });
  const { subject } = req.body || {};

  const newlyUnlocked = [];
  const updated = users.updateUser(req.session.userId, (user) => {
    user.totalMessages += 1;
    user.xp += 10;

    const today = new Date().toISOString().slice(0, 10);
    if (user.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      user.streak = (user.lastActiveDate === yesterday) ? user.streak + 1 : 1;
      user.lastActiveDate = today;
    }

    if (subject && !user.subjectsTried.includes(subject)) {
      user.subjectsTried.push(subject);
    }

    const statsForCheck = { ...user, level: users.levelOf(user.xp) };
    for (const ach of ACHIEVEMENTS) {
      if (!user.achievements.includes(ach.id) && ach.check(statsForCheck)) {
        user.achievements.push(ach.id);
        newlyUnlocked.push({ id: ach.id, title: ach.title, desc: ach.desc });
      }
    }
  });

  if (!updated) return res.status(401).json({ error: 'not_authenticated' });
  res.json({ profile: users.publicProfile(updated), newAchievements: newlyUnlocked });
});

/* ---------- ИИ-чат ---------- */

// Прокси-эндпоинт: браузер стучится сюда, а не напрямую в Anthropic.
// Ключ хранится только на сервере (в .env) и никогда не попадает в код фронтенда.
app.post('/api/chat', async (req, res) => {
  if (!API_KEY) {
    return res.status(500).json({
      error: 'ANTHROPIC_API_KEY не задан на сервере. Добавь его в файл .env (см. .env.example).'
    });
  }

  const { system, messages, max_tokens } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Нет истории сообщений (messages).' });
  }

  // Клиент подсказывает желаемую длину ответа по тарифу, но сервер всегда
  // ограничивает её сверху — так с фронтенда нельзя "накрутить" стоимость запроса.
  const safeMaxTokens = Math.min(Math.max(Number(max_tokens) || 500, 100), 1000);

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: safeMaxTokens,
        system: system || '',
        messages
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Anthropic API error:', data);
      return res.status(response.status).json({ error: data.error?.message || 'Ошибка Anthropic API.' });
    }

    res.json(data);
  } catch (err) {
    console.error('Server error calling Anthropic API:', err);
    res.status(500).json({ error: 'Не удалось связаться с ИИ. Попробуй ещё раз.' });
  }
});

app.listen(PORT, () => {
  console.log(`Lingua server запущен: http://localhost:${PORT}`);
  if (!API_KEY) {
    console.warn('Внимание: ANTHROPIC_API_KEY не найден в .env — чат не будет отвечать.');
  }
});
