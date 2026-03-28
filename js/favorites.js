/**
 * favorites.js — модуль управления избранными рецептами
 *
 * Каждому пользователю хранится отдельный список в localStorage.
 * Ключ: ff_fav_<userId>  → JSON-массив recipeId (числа).
 *
 * Публичный интерфейс (Favorites.*):
 *  getAll(userId)           → number[]
 *  add(userId, recipeId)    → void
 *  remove(userId, recipeId) → void
 *  has(userId, recipeId)    → boolean
 *  toggle(userId, recipeId) → boolean (true = добавлен, false = удалён)
 */
const Favorites = (() => {
  /* ---------- приватные ---------- */

  function storageKey(userId) {
    return `ff_fav_${userId}`;
  }

  function loadList(userId) {
    try {
      return JSON.parse(localStorage.getItem(storageKey(userId)) || '[]');
    } catch {
      return [];
    }
  }

  function saveList(userId, ids) {
    localStorage.setItem(storageKey(userId), JSON.stringify(ids));
  }

  /* ---------- публичные ---------- */

  /** Получить массив id избранных рецептов */
  function getAll(userId) {
    if (!userId) return [];
    return loadList(userId);
  }

  /** Добавить рецепт в избранное (если ещё нет) */
  function add(userId, recipeId) {
    if (!userId) return;
    const ids = loadList(userId);
    if (!ids.includes(recipeId)) {
      ids.push(recipeId);
      saveList(userId, ids);
    }
  }

  /** Удалить рецепт из избранного */
  function remove(userId, recipeId) {
    if (!userId) return;
    saveList(userId, loadList(userId).filter((id) => id !== recipeId));
  }

  /** Проверить, есть ли рецепт в избранном */
  function has(userId, recipeId) {
    return getAll(userId).includes(recipeId);
  }

  /**
   * Переключить: добавить если нет, удалить если есть.
   * @returns {boolean} true = теперь в избранном, false = убран
   */
  function toggle(userId, recipeId) {
    if (has(userId, recipeId)) {
      remove(userId, recipeId);
      return false;
    }
    add(userId, recipeId);
    return true;
  }

  return { getAll, add, remove, has, toggle };
})();
