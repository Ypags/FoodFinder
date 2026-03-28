/**
 * auth.js — модуль аутентификации
 *
 * Хранит данные пользователей и сессию в localStorage.
 * (Пароли в открытом виде — учебный проект без бэкенда;
 *  в реальном приложении используют хэширование + серверную проверку.)
 *
 * Публичный интерфейс (Auth.*):
 *  getCurrentUser()   → объект пользователя или null
 *  register({name, email, password}) → пользователь или throw Error
 *  login({email, password})          → пользователь или throw Error
 *  logout()
 */
const Auth = (() => {
  const USERS_KEY   = 'ff_users';   // ключ массива всех пользователей
  const SESSION_KEY = 'ff_session'; // ключ id текущего пользователя

  /* ---------- приватные утилиты ---------- */

  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  /* ---------- публичные методы ---------- */

  /** Возвращает объект текущего пользователя или null, если не вошёл */
  function getCurrentUser() {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    return getUsers().find((u) => u.id === id) || null;
  }

  /**
   * Регистрация нового пользователя.
   * @param {{ name: string, email: string, password: string }} data
   * @throws {Error} если email уже занят или данные не прошли валидацию
   * @returns {Object} новый объект пользователя
   */
  function register({ name, email, password }) {
    const users = getUsers();

    if (users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim())) {
      throw new Error('Пользователь с таким email уже существует');
    }

    const user = {
      // Уникальный id: метка времени + случайная часть
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      name:  name.trim(),
      email: email.toLowerCase().trim(),
      password, // ⚠ учебный проект
      createdAt: new Date().toISOString(),
    };

    users.push(user);
    saveUsers(users);
    localStorage.setItem(SESSION_KEY, user.id);
    return user;
  }

  /**
   * Вход в систему.
   * @param {{ email: string, password: string }} data
   * @throws {Error} если учётные данные неверны
   * @returns {Object} объект пользователя
   */
  function login({ email, password }) {
    const users = getUsers();
    const user = users.find(
      (u) =>
        u.email.toLowerCase() === email.toLowerCase().trim() &&
        u.password === password
    );
    if (!user) throw new Error('Неверный email или пароль');
    localStorage.setItem(SESSION_KEY, user.id);
    return user;
  }

  /** Завершить текущую сессию */
  function logout() {
    localStorage.removeItem(SESSION_KEY);
  }

  return { getCurrentUser, register, login, logout };
})();
