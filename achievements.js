// Каталог достижений. check() получает объект со статистикой пользователя
// (включая уже посчитанный level) и возвращает true/false.
module.exports = [
  { id: "first_message", title: "Первые шаги", desc: "Отправь первое сообщение ИИ-репетитору", check: u => u.totalMessages >= 1 },
  { id: "messages_10", title: "Втянулся", desc: "Отправь 10 сообщений", check: u => u.totalMessages >= 10 },
  { id: "messages_50", title: "Практика — это привычка", desc: "Отправь 50 сообщений", check: u => u.totalMessages >= 50 },
  { id: "messages_200", title: "Марафонец", desc: "Отправь 200 сообщений", check: u => u.totalMessages >= 200 },
  { id: "streak_3", title: "Три дня подряд", desc: "Занимайся 3 дня подряд", check: u => u.streak >= 3 },
  { id: "streak_7", title: "Неделя без пропусков", desc: "Занимайся 7 дней подряд", check: u => u.streak >= 7 },
  { id: "streak_30", title: "Месяц дисциплины", desc: "Занимайся 30 дней подряд", check: u => u.streak >= 30 },
  { id: "level_5", title: "Уровень 5", desc: "Достигни 5 уровня", check: u => u.level >= 5 },
  { id: "level_10", title: "Уровень 10", desc: "Достигни 10 уровня", check: u => u.level >= 10 },
  { id: "multi_subject", title: "Разносторонний", desc: "Позанимайся 2 разными языками или предметами", check: u => (u.subjectsTried || []).length >= 2 }
];
