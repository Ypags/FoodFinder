/**
 * app.js — главная логика приложения FoodFinder
 *
 * Структура файла:
 *  1. Словарь синонимов для нормализации ввода
 *  2. Состояние приложения (state)
 *  3. Ссылки на DOM-элементы
 *  4. Алгоритм поиска и сопоставления
 *  5. Применение фильтров
 *  6. Управление ингредиентами (добавить / удалить / очистить)
 *  7. Рендер: теги, карточки, модальное окно
 *  8. Вспомогательные функции
 *  9. Обработчики событий
 * 10. Инициализация
 */

/* ── 1. Словарь синонимов ─────────────────────────────────────── */
/**
 * Позволяет пользователю вводить «картошка» и находить рецепты,
 * где написано «картофель». Ключи — всё в нижнем регистре.
 */
const ALIASES = {
  'картошка':           'картофель',
  'картоха':            'картофель',
  'яйцо':               'яйца',
  'яичко':              'яйца',
  'масло':              'масло сливочное',
  'слив. масло':        'масло сливочное',
  'раст. масло':        'масло растительное',
  'подсолнечное масло': 'масло растительное',
  'манка':              'манная крупа',
  'гречь':              'гречка',
  'гречиха':            'гречка',
  'перец болгарский':   'болгарский перец',
  'сладкий перец':      'болгарский перец',
  'огурец':             'огурцы',
  'помидор':            'помидоры',
  'томат':              'помидоры',
  'томаты':             'помидоры',
  'луковица':           'лук',
  'репчатый лук':       'лук',
  'лучок':              'лук',
  'куриное филе':       'курица',
  'куриная грудка':     'курица',
  'курятина':           'курица',
  'свекла':             'свёкла',
  'свёкол':             'свёкла',
  'горошек':            'зелёный горошек',
  'консервированный горошек': 'зелёный горошек',
  'лимонный сок':       'лимон',
  'сыр':                'сыр фета',
  'фета':               'сыр фета',
  'пармезан':           'пармезан',
  'сыр пармезан':       'пармезан',
  'спагетти':           'паста',
  'макароны':           'паста',
  'тесто':              'мука',
  'хлебец':             'хлеб',
  'тост':               'хлеб',
  'маслины':            'маслины',
  'олива':              'оливковое масло',
  'оливки':             'маслины',
  'яблоко':             'яблоки',
  'яблочко':            'яблоки',
  'морковка':           'морковь',
  'кабачок':            'кабачки',
  'баклажан':           'баклажаны',
  'овсяные хлопья':    'овсянка',
  'какао-порошок':     'какао',
  'сода':               'разрыхлитель',
};

/* ── 2. Состояние приложения ──────────────────────────────────── */
const state = {
  ingredients:    [],    // добавленные пользователем ингредиенты (нормализованные строки)
  matchedRecipes: [],    // результаты поиска до применения фильтров
  filteredRecipes:[],    // результаты после фильтрации
  hasSearched:    false, // флаг: был ли уже выполнен хотя бы один поиск
  filters: {
    time:       'all',   // 'all' | 'quick' | 'medium' | 'long'
    difficulty: 'all',   // 'all' | 'easy' | 'medium' | 'hard'
    minMatch:   0,       // минимальный процент совпадения (0–90)
  },
};

/* ── 3. DOM-элементы ──────────────────────────────────────────── */
/** Кэшируем все ссылки на элементы один раз при загрузке */
const el = {
  input:           document.getElementById('ingredientInput'),
  addBtn:          document.getElementById('addBtn'),
  tagsList:        document.getElementById('tagsList'),
  clearBtn:        document.getElementById('clearBtn'),
  searchBtn:       document.getElementById('searchBtn'),
  resultsGrid:     document.getElementById('resultsGrid'),
  resultsCount:    document.getElementById('resultsCount'),
  emptyState:      document.getElementById('emptyState'),
  noResults:       document.getElementById('noResults'),
  inputError:      document.getElementById('inputError'),
  modal:           document.getElementById('recipeModal'),
  modalOverlay:    document.getElementById('modalOverlay'),
  modalClose:      document.getElementById('modalClose'),
  modalContent:    document.getElementById('modalContent'),
  filterTime:      document.getElementById('filterTime'),
  filterDifficulty:document.getElementById('filterDifficulty'),
  filterMinMatch:  document.getElementById('filterMinMatch'),
  filterMinMatchValue: document.getElementById('filterMinMatchValue'),
};

/* ── 4. Алгоритм поиска и сопоставления ──────────────────────── */

/**
 * Нормализует строку: trim + нижний регистр + поиск в словаре синонимов.
 * @param {string} str
 * @returns {string}
 */
function normalizeIngredient(str) {
  const s = str.trim().toLowerCase();
  return ALIASES[s] ?? s;
}

/**
 * Вычисляет степень совпадения рецепта с набором ингредиентов пользователя.
 *
 * Логика сопоставления (двунаправленное подстрочное):
 *  - «яйца» ∈ «яйца»              → прямое совпадение
 *  - «картофель» ∈ «молодой картофель» → подстрока слева
 *  - «масло» ∈ «масло сливочное»   → подстрока слева
 * Это позволяет не требовать точного совпадения.
 *
 * @param {Object} recipe           - объект рецепта
 * @param {string[]} userIngredients - нормализованный список пользователя
 * @returns {{ percentage, matched, missing, matchCount, totalCount }}
 */
function calculateMatch(recipe, userIngredients) {
  const recipeIngrs = recipe.ingredients.map(normalizeIngredient);

  // Для каждого ингредиента рецепта проверяем, есть ли пересечение
  const matched = [];
  const missing = [];

  recipeIngrs.forEach((ri) => {
    const found = userIngredients.some(
      (ui) => ri.includes(ui) || ui.includes(ri)
    );
    if (found) {
      matched.push(ri);
    } else {
      missing.push(ri);
    }
  });

  const percentage = Math.round((matched.length / recipeIngrs.length) * 100);

  return {
    percentage,
    matched,
    missing,
    matchCount: matched.length,
    totalCount: recipeIngrs.length,
  };
}

/**
 * Запускает поиск: рассчитывает совпадения, применяет фильтры, рендерит результаты.
 */
function searchRecipes() {
  if (state.ingredients.length === 0) {
    showToast('Добавьте хотя бы один ингредиент для поиска');
    return;
  }

  // Вычисляем совпадения для всех рецептов из базы данных
  const results = RECIPES
    .map((recipe) => ({ ...recipe, match: calculateMatch(recipe, state.ingredients) }))
    .filter((recipe) => recipe.match.matchCount > 0)           // отбрасываем нулевые
    .sort((a, b) => b.match.percentage - a.match.percentage);  // сортировка по убыванию %

  state.matchedRecipes = results;
  state.hasSearched = true;

  // Применяем активные фильтры
  state.filteredRecipes = applyFilters(results);
  renderResults(state.filteredRecipes);
}

/* ── 5. Применение фильтров ───────────────────────────────────── */

/**
 * Фильтрует массив рецептов по значениям из state.filters.
 * Вызывается как после поиска, так и при изменении любого фильтра.
 * @param {Object[]} recipes
 * @returns {Object[]}
 */
function applyFilters(recipes) {
  return recipes.filter((recipe) => {
    // Фильтр по времени приготовления
    if (state.filters.time !== 'all') {
      if (state.filters.time === 'quick'  && recipe.time > 15)               return false;
      if (state.filters.time === 'medium' && (recipe.time <= 15 || recipe.time > 30)) return false;
      if (state.filters.time === 'long'   && recipe.time <= 30)              return false;
    }

    // Фильтр по сложности
    if (state.filters.difficulty !== 'all' && recipe.difficulty !== state.filters.difficulty) {
      return false;
    }

    // Фильтр по минимальному проценту совпадения
    if (recipe.match.percentage < state.filters.minMatch) return false;

    return true;
  });
}

/* ── 6. Управление ингредиентами ──────────────────────────────── */

/** Добавляет ингредиент в список из поля ввода */
function addIngredient() {
  const raw = el.input.value.trim();

  // Валидация: пустая строка
  if (!raw) {
    showInputError('Введите название ингредиента');
    return;
  }

  // Валидация: слишком короткое
  if (raw.length < 2) {
    showInputError('Минимум 2 символа');
    return;
  }

  const normalized = normalizeIngredient(raw);

  // Валидация: уже добавлен
  if (state.ingredients.includes(normalized)) {
    showInputError(`«${normalized}» уже в списке`);
    return;
  }

  state.ingredients.push(normalized);
  el.input.value = '';
  clearInputError();
  renderTags();
  updateControls();
}

/**
 * Удаляет один ингредиент из списка.
 * Вызывается кнопкой «×» на теге.
 * @param {string} ingredient
 */
function removeIngredient(ingredient) {
  state.ingredients = state.ingredients.filter((i) => i !== ingredient);
  renderTags();
  updateControls();

  // Если поиск уже выполнялся — обновляем результаты «на лету»
  if (state.hasSearched) {
    searchRecipes();
  }
}

/** Очищает весь список ингредиентов и сбрасывает результаты */
function clearIngredients() {
  state.ingredients = [];
  state.matchedRecipes = [];
  state.filteredRecipes = [];
  state.hasSearched = false;
  renderTags();
  updateControls();
  showEmptyState();
}

/* ── 7. Рендер ────────────────────────────────────────────────── */

/** Перерисовывает теги ингредиентов в sidebar */
function renderTags() {
  el.tagsList.innerHTML = '';

  state.ingredients.forEach((ingredient) => {
    const tag = document.createElement('span');
    tag.className = 'tag';
    // data-атрибут нужен для удаления без замыкания строки в onclick
    tag.dataset.ingredient = ingredient;
    tag.innerHTML = `
      <span class="tag__text">${escapeHtml(ingredient)}</span>
      <button class="tag__remove" aria-label="Удалить ${escapeHtml(ingredient)}">×</button>
    `;
    // Назначаем обработчик на кнопку удаления
    tag.querySelector('.tag__remove').addEventListener('click', () => {
      removeIngredient(ingredient);
    });
    el.tagsList.appendChild(tag);
  });
}

/**
 * Рендерит список найденных рецептов.
 * @param {Object[]} recipes
 */
function renderResults(recipes) {
  el.emptyState.style.display = 'none';

  if (recipes.length === 0) {
    el.resultsGrid.innerHTML = '';
    el.noResults.style.display = 'flex';
    el.resultsCount.textContent = '';
    return;
  }

  el.noResults.style.display = 'none';
  el.resultsCount.textContent = pluralize(recipes.length, 'рецепт', 'рецепта', 'рецептов');

  // Рендерим карточки и добавляем задержку анимации для каскадного появления
  el.resultsGrid.innerHTML = recipes
    .map((recipe, idx) => buildRecipeCard(recipe, idx))
    .join('');

  // Назначаем клики на карточки
  el.resultsGrid.querySelectorAll('.recipe-card').forEach((card) => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.id, 10);
      const recipe = recipes.find((r) => r.id === id);
      if (recipe) openModal(recipe);
    });
  });
}

/**
 * Строит HTML-строку одной карточки рецепта.
 * @param {Object} recipe  - рецепт с полем .match
 * @param {number} index   - индекс для задержки анимации
 * @returns {string}
 */
function buildRecipeCard(recipe, index) {
  const { match } = recipe;

  // Определяем визуальный класс по проценту совпадения
  const badgeClass =
    match.percentage >= 75 ? 'high' :
    match.percentage >= 40 ? 'medium' : 'low';

  const timeLabel      = formatTime(recipe.time);
  const difficultyLabel = { easy: 'Лёгкое', medium: 'Среднее', hard: 'Сложное' }[recipe.difficulty];

  // Максимум 4 недостающих ингредиента, остальные — кнопка «+N»
  const MAX_MISSING_SHOWN = 4;
  const matchedHtml = match.matched
    .map((i) => `<span class="ingr-tag ingr-tag--matched">${escapeHtml(i)}</span>`)
    .join('');
  const visibleMissing = match.missing.slice(0, MAX_MISSING_SHOWN);
  const extraMissing   = match.missing.length - MAX_MISSING_SHOWN;
  const missingHtml = visibleMissing
    .map((i) => `<span class="ingr-tag ingr-tag--missing">${escapeHtml(i)}</span>`)
    .join('') + (extraMissing > 0
      ? `<span class="ingr-tag ingr-tag--more">+${extraMissing}</span>`
      : '');

  const missingBlock = match.missing.length > 0
    ? `<div class="ingredients-row">
         <span class="ingredients-row__label">Нет:</span>
         <div class="ingredients-row__tags">${missingHtml}</div>
       </div>`
    : `<p class="all-matched">✓ Все ингредиенты есть!</p>`;

  // Анимация с задержкой — карточки появляются по очереди
  const animDelay = `animation-delay: ${index * 0.06}s`;

  return `
    <article class="recipe-card" data-id="${recipe.id}" style="${animDelay}" tabindex="0" role="button"
             aria-label="Открыть рецепт: ${escapeHtml(recipe.name)}">
      <div class="recipe-card__top">
        <span class="recipe-card__emoji" aria-hidden="true">${recipe.emoji}</span>
        <div class="match-badge match-badge--${badgeClass}" title="Процент совпадения ингредиентов">
          <span class="match-badge__percent">${match.percentage}%</span>
          <span class="match-badge__label">совпадение</span>
        </div>
      </div>

      <h3 class="recipe-card__title">${escapeHtml(recipe.name)}</h3>
      <p class="recipe-card__desc">${escapeHtml(recipe.description)}</p>

      <!-- Полоса визуального совпадения -->
      <div class="match-bar" title="${match.percentage}% совпадение">
        <div class="match-bar__fill match-bar__fill--${badgeClass}"
             style="width: ${match.percentage}%"></div>
      </div>

      <div class="recipe-card__meta">
        <span class="meta-chip">⏱ ${timeLabel}</span>
        <span class="meta-chip">👨‍🍳 ${difficultyLabel}</span>
        <span class="meta-chip">🍽 ${recipe.servings} порц.</span>
      </div>

      <div class="recipe-card__ingredients">
        <div class="ingredients-row">
          <span class="ingredients-row__label">Есть:</span>
          <div class="ingredients-row__tags">${matchedHtml}</div>
        </div>
        ${missingBlock}
      </div>

      <button class="recipe-card__btn" aria-hidden="true" tabindex="-1">
        Посмотреть рецепт →
      </button>
    </article>
  `;
}

/* ── Модальное окно ────────────────────────────────────────────── */

/**
 * Открывает модальное окно с полным рецептом.
 * @param {Object} recipe
 */
function openModal(recipe) {
  const { match } = recipe;
  const timeLabel      = formatTime(recipe.time);
  const difficultyLabel = { easy: 'Лёгкая', medium: 'Средняя', hard: 'Сложная' }[recipe.difficulty];
  const badgeClass = match.percentage >= 75 ? 'high' : match.percentage >= 40 ? 'medium' : 'low';

  // Строим шаги
  const stepsHtml = recipe.steps.map((step, i) => `
    <li class="step">
      <span class="step__num">${i + 1}</span>
      <p class="step__text">${escapeHtml(step)}</p>
    </li>
  `).join('');

  // Строим теги ингредиентов для модального окна
  const matchedTagsHtml = match.matched
    .map((i) => `<span class="ingr-tag-lg ingr-tag-lg--matched">${escapeHtml(i)}</span>`)
    .join('') || '<span class="no-items">—</span>';

  const missingTagsHtml = match.missing
    .map((i) => `<span class="ingr-tag-lg ingr-tag-lg--missing">${escapeHtml(i)}</span>`)
    .join('') || '<span class="no-items">—</span>';

  el.modalContent.innerHTML = `
    <div class="modal-header">
      <span class="modal-header__emoji" aria-hidden="true">${recipe.emoji}</span>
      <div>
        <h2 class="modal-header__title" id="modalRecipeTitle">${escapeHtml(recipe.name)}</h2>
        <p class="modal-header__desc">${escapeHtml(recipe.description)}</p>
      </div>
    </div>

    <!-- Метаданные -->
    <div class="modal-meta">
      <div class="modal-meta-item">
        <div class="modal-meta-item__icon" aria-hidden="true">⏱</div>
        <span class="modal-meta-item__label">Время</span>
        <span class="modal-meta-item__value">${timeLabel}</span>
      </div>
      <div class="modal-meta-item">
        <div class="modal-meta-item__icon" aria-hidden="true">👨‍🍳</div>
        <span class="modal-meta-item__label">Сложность</span>
        <span class="modal-meta-item__value">${difficultyLabel}</span>
      </div>
      <div class="modal-meta-item">
        <div class="modal-meta-item__icon" aria-hidden="true">🍽</div>
        <span class="modal-meta-item__label">Порции</span>
        <span class="modal-meta-item__value">${recipe.servings}</span>
      </div>
      <div class="modal-meta-item match-badge--${badgeClass}" style="border-radius: var(--radius-sm)">
        <div class="modal-meta-item__icon" aria-hidden="true">✅</div>
        <span class="modal-meta-item__label">Совпадение</span>
        <span class="modal-meta-item__value">${match.percentage}%</span>
      </div>
    </div>

    <!-- Ингредиенты -->
    <div class="modal-section">
      <h3 class="modal-section__title">Ингредиенты</h3>
      <div class="modal-ingr-grid">
        <div>
          <p class="modal-ingr-group__label">✅ Есть в наличии (${match.matched.length})</p>
          <div class="modal-ingr-group__tags">${matchedTagsHtml}</div>
        </div>
        <div>
          <p class="modal-ingr-group__label">🛒 Нужно купить (${match.missing.length})</p>
          <div class="modal-ingr-group__tags">${missingTagsHtml}</div>
        </div>
      </div>
    </div>

    <!-- Шаги приготовления -->
    <div class="modal-section">
      <h3 class="modal-section__title">Способ приготовления</h3>
      <ol class="steps-list">${stepsHtml}</ol>
    </div>
  `;

  el.modal.classList.add('is-open');
  document.body.style.overflow = 'hidden';

  // Фокус на кнопку закрытия для доступности
  el.modalClose.focus();
}

/** Закрывает модальное окно */
function closeModal() {
  el.modal.classList.remove('is-open');
  document.body.style.overflow = '';
}

/* ── 8. Вспомогательные функции ───────────────────────────────── */

/** Показывает начальное состояние (до первого поиска) */
function showEmptyState() {
  el.emptyState.style.display = 'flex';
  el.noResults.style.display  = 'none';
  el.resultsGrid.innerHTML    = '';
  el.resultsCount.textContent = '';
}

/** Обновляет состояние кнопок в зависимости от списка ингредиентов */
function updateControls() {
  el.searchBtn.disabled       = state.ingredients.length === 0;
  el.clearBtn.style.display   = state.ingredients.length > 0 ? 'inline-flex' : 'none';
}

/** Показывает ошибку под полем ввода */
function showInputError(msg) {
  el.inputError.textContent = msg;
  el.input.classList.add('is-error');
}

/** Убирает ошибку под полем ввода */
function clearInputError() {
  el.inputError.textContent = '';
  el.input.classList.remove('is-error');
}

/**
 * Показывает «тост» — кратковременное всплывающее уведомление.
 * @param {string} msg
 */
function showToast(msg) {
  // Убираем предыдущий тост, если он ещё показан
  document.querySelectorAll('.toast').forEach((t) => t.remove());

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'alert');
  toast.textContent = msg;
  document.body.appendChild(toast);

  // Плавное появление
  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('is-visible'));
  });

  // Автоскрытие через 3 секунды
  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/**
 * Форматирует минуты в читаемый вид: «25 мин» или «1 ч 30 мин».
 * @param {number} minutes
 * @returns {string}
 */
function formatTime(minutes) {
  if (minutes < 60) return `${minutes} мин`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} ч ${m} мин` : `${h} ч`;
}

/**
 * Склоняет существительное по числу (для русского языка).
 * Пример: pluralize(3, 'рецепт', 'рецепта', 'рецептов') → «3 рецепта»
 * @param {number} n
 * @param {string} one  - 1 рецепт
 * @param {string} few  - 2–4 рецепта
 * @param {string} many - 5+ рецептов
 * @returns {string}
 */
function pluralize(n, one, few, many) {
  const mod10  = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11)                        return `${n} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n} ${few}`;
  return `${n} ${many}`;
}

/**
 * Экранирует специальные HTML-символы для безопасной вставки в innerHTML.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ── 9. Обработчики событий ───────────────────────────────────── */

function initEventListeners() {
  /* --- Ввод ингредиентов --- */

  // Enter в поле — добавить ингредиент
  el.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addIngredient();
    } else {
      clearInputError();
    }
  });

  // Кнопка «+»
  el.addBtn.addEventListener('click', addIngredient);

  // Кнопка «Очистить всё»
  el.clearBtn.addEventListener('click', clearIngredients);

  // Кнопка «Найти рецепты»
  el.searchBtn.addEventListener('click', searchRecipes);

  /* --- Модальное окно --- */

  el.modalClose.addEventListener('click', closeModal);
  el.modalOverlay.addEventListener('click', closeModal);

  // Закрытие по клавише Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && el.modal.classList.contains('is-open')) {
      closeModal();
    }
  });

  /* --- Фильтры --- */

  el.filterTime.addEventListener('change', () => {
    state.filters.time = el.filterTime.value;
    reApplyFilters();
  });

  el.filterDifficulty.addEventListener('change', () => {
    state.filters.difficulty = el.filterDifficulty.value;
    reApplyFilters();
  });

  el.filterMinMatch.addEventListener('input', () => {
    const val = parseInt(el.filterMinMatch.value, 10);
    state.filters.minMatch = val;
    el.filterMinMatchValue.textContent = `${val}%`;
    // Обновляем визуальное заполнение ползунка через CSS-переменную
    const pct = (val / parseInt(el.filterMinMatch.max, 10)) * 100;
    el.filterMinMatch.style.setProperty('--range-fill', `${pct}%`);
    reApplyFilters();
  });
}

/**
 * Повторно применяет фильтры к уже найденным рецептам,
 * не запуская повторный поиск (без пересчёта совпадений).
 */
function reApplyFilters() {
  if (!state.hasSearched) return; // поиск ещё не выполнялся
  state.filteredRecipes = applyFilters(state.matchedRecipes);
  renderResults(state.filteredRecipes);
}

/* ── 10. Инициализация ────────────────────────────────────────── */

function init() {
  initEventListeners();
  updateControls();
  showEmptyState();
  el.input.focus();
}

// Запускаем приложение после загрузки DOM
document.addEventListener('DOMContentLoaded', init);
