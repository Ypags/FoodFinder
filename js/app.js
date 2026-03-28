/**
 * app.js — главная логика приложения FoodFinder
 *
 * Зависимости (подключены в index.html раньше этого файла):
 *   RECIPES    — массив рецептов (recipes.js)
 *   Auth       — модуль аутентификации (auth.js)
 *   Favorites  — модуль избранного (favorites.js)
 *
 * Структура файла:
 *  1. Словарь синонимов
 *  2. Состояние приложения
 *  3. DOM-элементы
 *  4. Алгоритм поиска и сопоставления
 *  5. Применение фильтров
 *  6. Управление ингредиентами
 *  7. Рендер: карточки поиска, карточки избранного, модальные окна
 *  8. Auth UI (шапка, модальное окно авторизации)
 *  9. Вкладки (Поиск / Избранное)
 * 10. Вспомогательные функции
 * 11. Обработчики событий
 * 12. Инициализация
 */

/* ── 1. Словарь синонимов ─────────────────────────────────────── */
/**
 * Позволяет вводить «картошка» и находить рецепты с «картофель».
 * Ключ — нормализованная строка (нижний регистр, trim).
 */
const ALIASES = {
  'картошка':            'картофель',
  'картоха':             'картофель',
  'яйцо':                'яйца',
  'яичко':               'яйца',
  'масло':               'масло сливочное',
  'слив. масло':         'масло сливочное',
  'раст. масло':         'масло растительное',
  'подсолнечное масло':  'масло растительное',
  'манка':               'манная крупа',
  'гречь':               'гречка',
  'гречиха':             'гречка',
  'перец болгарский':    'болгарский перец',
  'сладкий перец':       'болгарский перец',
  'огурец':              'огурцы',
  'помидор':             'помидоры',
  'томат':               'помидоры',
  'томаты':              'помидоры',
  'луковица':            'лук',
  'репчатый лук':        'лук',
  'лучок':               'лук',
  'куриное филе':        'курица',
  'куриная грудка':      'курица',
  'курятина':            'курица',
  'свекла':              'свёкла',
  'свёкол':              'свёкла',
  'горошек':             'зелёный горошек',
  'консервированный горошек': 'зелёный горошек',
  'лимонный сок':        'лимон',
  'сыр':                 'сыр фета',
  'фета':                'сыр фета',
  'пармезан':            'пармезан',
  'сыр пармезан':        'пармезан',
  'спагетти':            'паста',
  'макароны':            'паста',
  'тесто':               'мука',
  'хлебец':              'хлеб',
  'тост':                'хлеб',
  'маслины':             'маслины',
  'олива':               'оливковое масло',
  'оливки':              'маслины',
  'яблоко':              'яблоки',
  'яблочко':             'яблоки',
  'морковка':            'морковь',
  'кабачок':             'кабачки',
  'баклажан':            'баклажаны',
  'овсяные хлопья':      'овсянка',
  'какао-порошок':       'какао',
  'сода':                'разрыхлитель',
};

/* ── 2. Состояние приложения ──────────────────────────────────── */
const state = {
  ingredients:     [],       // добавленные ингредиенты (нормализованные)
  matchedRecipes:  [],       // все совпавшие рецепты (до фильтров)
  filteredRecipes: [],       // после применения фильтров
  hasSearched:     false,    // выполнялся ли поиск хотя бы раз
  activeTab:       'search', // 'search' | 'favorites'
  filters: {
    time:       'all',  // 'all' | 'quick' | 'medium' | 'long'
    difficulty: 'all',  // 'all' | 'easy' | 'medium' | 'hard'
    minMatch:   0,
  },
};

/* ── 3. DOM-элементы ──────────────────────────────────────────── */
const el = {
  /* поиск */
  input:            document.getElementById('ingredientInput'),
  addBtn:           document.getElementById('addBtn'),
  tagsList:         document.getElementById('tagsList'),
  clearBtn:         document.getElementById('clearBtn'),
  searchBtn:        document.getElementById('searchBtn'),
  resultsGrid:      document.getElementById('resultsGrid'),
  resultsCount:     document.getElementById('resultsCount'),
  emptyState:       document.getElementById('emptyState'),
  noResults:        document.getElementById('noResults'),
  inputError:       document.getElementById('inputError'),
  /* фильтры */
  filterTime:       document.getElementById('filterTime'),
  filterDifficulty: document.getElementById('filterDifficulty'),
  filterMinMatch:   document.getElementById('filterMinMatch'),
  filterMinMatchValue: document.getElementById('filterMinMatchValue'),
  /* вкладки */
  tabSearch:        document.getElementById('tabSearch'),
  tabFavorites:     document.getElementById('tabFavorites'),
  panelSearch:      document.getElementById('panelSearch'),
  panelFavorites:   document.getElementById('panelFavorites'),
  /* избранное */
  favNotLoggedIn:   document.getElementById('favNotLoggedIn'),
  favEmpty:         document.getElementById('favEmpty'),
  favGrid:          document.getElementById('favGrid'),
  favLoginCta:      document.getElementById('favLoginCta'),
  /* модал рецепта */
  modal:            document.getElementById('recipeModal'),
  modalOverlay:     document.getElementById('modalOverlay'),
  modalClose:       document.getElementById('modalClose'),
  modalContent:     document.getElementById('modalContent'),
  /* шапка / auth */
  headerAuth:       document.getElementById('headerAuth'),
  /* модал авторизации */
  authModal:        document.getElementById('authModal'),
  authOverlay:      document.getElementById('authOverlay'),
  authModalClose:   document.getElementById('authModalClose'),
  authTabLogin:     document.getElementById('authTabLogin'),
  authTabRegister:  document.getElementById('authTabRegister'),
  loginForm:        document.getElementById('loginForm'),
  loginEmail:       document.getElementById('loginEmail'),
  loginPassword:    document.getElementById('loginPassword'),
  loginError:       document.getElementById('loginError'),
  registerForm:     document.getElementById('registerForm'),
  regName:          document.getElementById('regName'),
  regEmail:         document.getElementById('regEmail'),
  regPassword:      document.getElementById('regPassword'),
  regConfirm:       document.getElementById('regConfirm'),
  registerError:    document.getElementById('registerError'),
  goToRegister:     document.getElementById('goToRegister'),
  goToLogin:        document.getElementById('goToLogin'),
};

/* ── 4. Алгоритм поиска и сопоставления ──────────────────────── */

/** Нормализует строку через словарь синонимов */
function normalizeIngredient(str) {
  const s = str.trim().toLowerCase();
  return ALIASES[s] ?? s;
}

/**
 * Вычисляет совпадение рецепта с набором пользователя.
 * Использует двунаправленное подстрочное сопоставление:
 *  «масло» ∈ «масло сливочное»  → совпадение
 *  «картофель» ∈ «картофель» → прямое совпадение
 */
function calculateMatch(recipe, userIngredients) {
  const recipeIngrs = recipe.ingredients.map(normalizeIngredient);
  const matched = [];
  const missing = [];

  recipeIngrs.forEach((ri) => {
    const found = userIngredients.some(
      (ui) => ri.includes(ui) || ui.includes(ri)
    );
    (found ? matched : missing).push(ri);
  });

  return {
    percentage: Math.round((matched.length / recipeIngrs.length) * 100),
    matched,
    missing,
    matchCount: matched.length,
    totalCount:  recipeIngrs.length,
  };
}

/** Запускает поиск, сохраняет результаты и рендерит карточки */
function searchRecipes() {
  if (state.ingredients.length === 0) {
    showToast('Добавьте хотя бы один ингредиент для поиска');
    return;
  }

  const results = RECIPES
    .map((recipe) => ({ ...recipe, match: calculateMatch(recipe, state.ingredients) }))
    .filter((r) => r.match.matchCount > 0)
    .sort((a, b) => b.match.percentage - a.match.percentage);

  state.matchedRecipes = results;
  state.hasSearched    = true;
  state.filteredRecipes = applyFilters(results);
  renderResults(state.filteredRecipes);
}

/* ── 5. Применение фильтров ───────────────────────────────────── */
function applyFilters(recipes) {
  return recipes.filter((recipe) => {
    const { time, difficulty, minMatch } = state.filters;
    if (time === 'quick'  && recipe.time > 15)                       return false;
    if (time === 'medium' && (recipe.time <= 15 || recipe.time > 30)) return false;
    if (time === 'long'   && recipe.time <= 30)                      return false;
    if (difficulty !== 'all' && recipe.difficulty !== difficulty)    return false;
    if (recipe.match.percentage < minMatch)                          return false;
    return true;
  });
}

/** Повторно применяет фильтры без пересчёта совпадений */
function reApplyFilters() {
  if (!state.hasSearched) return;
  state.filteredRecipes = applyFilters(state.matchedRecipes);
  renderResults(state.filteredRecipes);
}

/* ── 6. Управление ингредиентами ──────────────────────────────── */

function addIngredient() {
  const raw = el.input.value.trim();
  if (!raw)          { showInputError('Введите название ингредиента'); return; }
  if (raw.length < 2){ showInputError('Минимум 2 символа'); return; }

  const normalized = normalizeIngredient(raw);
  if (state.ingredients.includes(normalized)) {
    showInputError(`«${normalized}» уже добавлен`);
    return;
  }

  state.ingredients.push(normalized);
  el.input.value = '';
  clearInputError();
  renderTags();
  updateControls();
}

function removeIngredient(ingredient) {
  state.ingredients = state.ingredients.filter((i) => i !== ingredient);
  renderTags();
  updateControls();
  if (state.hasSearched) searchRecipes();
}

function clearIngredients() {
  state.ingredients    = [];
  state.matchedRecipes = [];
  state.filteredRecipes= [];
  state.hasSearched    = false;
  renderTags();
  updateControls();
  showEmptyState();
}

/* ── 7. Рендер ────────────────────────────────────────────────── */

/** Перерисовывает теги ингредиентов */
function renderTags() {
  el.tagsList.innerHTML = '';
  state.ingredients.forEach((ingredient) => {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.innerHTML = `
      <span class="tag__text">${escapeHtml(ingredient)}</span>
      <button class="tag__remove" aria-label="Удалить ${escapeHtml(ingredient)}">×</button>
    `;
    tag.querySelector('.tag__remove').addEventListener('click', () => removeIngredient(ingredient));
    el.tagsList.appendChild(tag);
  });
}

/** Рендерит список найденных рецептов в панели «Поиск» */
function renderResults(recipes) {
  el.emptyState.style.display = 'none';

  if (recipes.length === 0) {
    el.resultsGrid.innerHTML    = '';
    el.noResults.style.display  = 'flex';
    el.resultsCount.textContent = '';
    return;
  }

  el.noResults.style.display   = 'none';
  el.resultsCount.textContent  = pluralize(recipes.length, 'рецепт', 'рецепта', 'рецептов');
  el.resultsGrid.innerHTML     = recipes.map((r, i) => buildRecipeCard(r, i)).join('');

  // Клики на карточку → открыть рецепт
  el.resultsGrid.querySelectorAll('.recipe-card').forEach((card) => {
    card.addEventListener('click', () => {
      const recipe = recipes.find((r) => r.id === parseInt(card.dataset.id, 10));
      if (recipe) openRecipeModal(recipe);
    });
  });

  // Клики на сердечко (e.stopPropagation — чтобы не открывался рецепт)
  el.resultsGrid.querySelectorAll('.fav-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleFavoriteToggle(parseInt(btn.dataset.favId, 10), btn);
    });
  });
}

/**
 * Строит HTML карточки рецепта (для вкладки «Поиск»).
 * Включает бейдж совпадения и кнопку «сердечко».
 */
function buildRecipeCard(recipe, index) {
  const { match } = recipe;
  const badgeClass      = match.percentage >= 75 ? 'high' : match.percentage >= 40 ? 'medium' : 'low';
  const timeLabel       = formatTime(recipe.time);
  const difficultyLabel = { easy: 'Лёгкое', medium: 'Среднее', hard: 'Сложное' }[recipe.difficulty];

  const user  = Auth.getCurrentUser();
  const isFav = user ? Favorites.has(user.id, recipe.id) : false;

  const MAX_MISSING = 4;
  const matchedHtml = match.matched
    .map((i) => `<span class="ingr-tag ingr-tag--matched">${escapeHtml(i)}</span>`)
    .join('');
  const missingVisible = match.missing.slice(0, MAX_MISSING);
  const missingExtra   = match.missing.length - MAX_MISSING;
  const missingHtml    = missingVisible
    .map((i) => `<span class="ingr-tag ingr-tag--missing">${escapeHtml(i)}</span>`)
    .join('') + (missingExtra > 0
      ? `<span class="ingr-tag ingr-tag--more">+${missingExtra}</span>`
      : '');

  const missingBlock = match.missing.length > 0
    ? `<div class="ingredients-row">
         <span class="ingredients-row__label">Нет:</span>
         <div class="ingredients-row__tags">${missingHtml}</div>
       </div>`
    : `<p class="all-matched">✓ Все ингредиенты есть!</p>`;

  return `
    <article class="recipe-card" data-id="${recipe.id}"
             style="animation-delay:${index * 0.06}s"
             tabindex="0" role="button"
             aria-label="Открыть рецепт: ${escapeHtml(recipe.name)}">
      <div class="recipe-card__top">
        <span class="recipe-card__emoji" aria-hidden="true">${recipe.emoji}</span>
        <div class="recipe-card__badges">
          <div class="match-badge match-badge--${badgeClass}" title="Совпадение ингредиентов">
            <span class="match-badge__percent">${match.percentage}%</span>
            <span class="match-badge__label">совпадение</span>
          </div>
          <button class="fav-btn${isFav ? ' fav-btn--active' : ''}"
                  data-fav-id="${recipe.id}"
                  title="${isFav ? 'Убрать из избранного' : 'Добавить в избранное'}"
                  aria-label="${isFav ? 'Убрать из избранного' : 'Добавить в избранное'}">
            ${isFav ? '❤️' : '🤍'}
          </button>
        </div>
      </div>

      <h3 class="recipe-card__title">${escapeHtml(recipe.name)}</h3>
      <p class="recipe-card__desc">${escapeHtml(recipe.description)}</p>

      <div class="match-bar" title="${match.percentage}% совпадение">
        <div class="match-bar__fill match-bar__fill--${badgeClass}"
             style="width:${match.percentage}%"></div>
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

      <button class="recipe-card__btn" tabindex="-1" aria-hidden="true">
        Посмотреть рецепт →
      </button>
    </article>
  `;
}

/**
 * Строит HTML карточки рецепта для вкладки «Избранное».
 * Упрощённый вид без блока совпадения.
 */
function buildFavoriteCard(recipe, index) {
  const timeLabel       = formatTime(recipe.time);
  const difficultyLabel = { easy: 'Лёгкое', medium: 'Среднее', hard: 'Сложное' }[recipe.difficulty];

  return `
    <article class="recipe-card" data-id="${recipe.id}"
             style="animation-delay:${index * 0.06}s"
             tabindex="0" role="button"
             aria-label="Открыть рецепт: ${escapeHtml(recipe.name)}">
      <div class="recipe-card__top">
        <span class="recipe-card__emoji" aria-hidden="true">${recipe.emoji}</span>
        <div class="recipe-card__badges">
          <button class="fav-btn fav-btn--active"
                  data-fav-id="${recipe.id}"
                  title="Убрать из избранного"
                  aria-label="Убрать из избранного">❤️</button>
        </div>
      </div>

      <h3 class="recipe-card__title">${escapeHtml(recipe.name)}</h3>
      <p class="recipe-card__desc">${escapeHtml(recipe.description)}</p>

      <div class="recipe-card__meta">
        <span class="meta-chip">⏱ ${timeLabel}</span>
        <span class="meta-chip">👨‍🍳 ${difficultyLabel}</span>
        <span class="meta-chip">🍽 ${recipe.servings} порц.</span>
      </div>

      <button class="recipe-card__btn" tabindex="-1" aria-hidden="true">
        Посмотреть рецепт →
      </button>
    </article>
  `;
}

/* ── Обработка нажатия на кнопку «сердечко» ───────────────────── */

/**
 * Переключает статус избранного для одного рецепта.
 * Если пользователь не вошёл — открывает модал авторизации.
 * @param {number} recipeId
 * @param {HTMLElement} btn — кнопка, которую нужно обновить визуально
 */
function handleFavoriteToggle(recipeId, btn) {
  const user = Auth.getCurrentUser();

  if (!user) {
    showToast('Войдите, чтобы добавить в избранное');
    openAuthModal('login');
    return;
  }

  const nowFav = Favorites.toggle(user.id, recipeId);

  // Обновляем все кнопки с этим recipeId (и в поиске, и в модале)
  document.querySelectorAll(`[data-fav-id="${recipeId}"]`).forEach((b) => {
    b.textContent = nowFav ? '❤️' : '🤍';
    b.classList.toggle('fav-btn--active', nowFav);
    b.title = nowFav ? 'Убрать из избранного' : 'Добавить в избранное';
  });

  showToast(nowFav ? 'Добавлено в избранное ❤️' : 'Убрано из избранного');

  // Если мы на вкладке избранного и убрали рецепт — обновить список
  if (!nowFav && state.activeTab === 'favorites') {
    renderFavorites();
  }
}

/* ── Модальное окно рецепта ────────────────────────────────────── */

function openRecipeModal(recipe) {
  const timeLabel       = formatTime(recipe.time);
  const difficultyLabel = { easy: 'Лёгкая', medium: 'Средняя', hard: 'Сложная' }[recipe.difficulty];
  const badgeClass      = recipe.match
    ? (recipe.match.percentage >= 75 ? 'high' : recipe.match.percentage >= 40 ? 'medium' : 'low')
    : 'high';

  const user  = Auth.getCurrentUser();
  const isFav = user ? Favorites.has(user.id, recipe.id) : false;

  // Ингредиенты
  const matchedTagsHtml = recipe.match
    ? recipe.match.matched.map((i) => `<span class="ingr-tag-lg ingr-tag-lg--matched">${escapeHtml(i)}</span>`).join('')
    : recipe.ingredients.map((i) => `<span class="ingr-tag-lg ingr-tag-lg--matched">${escapeHtml(i)}</span>`).join('');

  const missingTagsHtml = recipe.match && recipe.match.missing.length
    ? recipe.match.missing.map((i) => `<span class="ingr-tag-lg ingr-tag-lg--missing">${escapeHtml(i)}</span>`).join('')
    : '<span class="no-items">—</span>';

  // Шаги приготовления
  const stepsHtml = recipe.steps.map((step, i) => `
    <li class="step">
      <span class="step__num">${i + 1}</span>
      <p class="step__text">${escapeHtml(step)}</p>
    </li>
  `).join('');

  el.modalContent.innerHTML = `
    <div class="modal-header">
      <span class="modal-header__emoji" aria-hidden="true">${recipe.emoji}</span>
      <div style="flex:1;min-width:0">
        <h2 class="modal-header__title" id="modalRecipeTitle">${escapeHtml(recipe.name)}</h2>
        <p class="modal-header__desc">${escapeHtml(recipe.description)}</p>
      </div>
      <button class="fav-btn fav-btn--modal${isFav ? ' fav-btn--active' : ''}"
              data-fav-id="${recipe.id}"
              title="${isFav ? 'Убрать из избранного' : 'Добавить в избранное'}"
              aria-label="${isFav ? 'Убрать из избранного' : 'Добавить в избранное'}">
        ${isFav ? '❤️' : '🤍'}
      </button>
    </div>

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
      ${recipe.match ? `
      <div class="modal-meta-item match-badge--${badgeClass}" style="border-radius:var(--radius-sm)">
        <div class="modal-meta-item__icon" aria-hidden="true">✅</div>
        <span class="modal-meta-item__label">Совпадение</span>
        <span class="modal-meta-item__value">${recipe.match.percentage}%</span>
      </div>` : ''}
    </div>

    <div class="modal-section">
      <h3 class="modal-section__title">Ингредиенты</h3>
      <div class="modal-ingr-grid">
        <div>
          <p class="modal-ingr-group__label">
            ✅ Есть в наличии (${recipe.match ? recipe.match.matched.length : recipe.ingredients.length})
          </p>
          <div class="modal-ingr-group__tags">${matchedTagsHtml}</div>
        </div>
        ${recipe.match && recipe.match.missing.length ? `
        <div>
          <p class="modal-ingr-group__label">🛒 Нужно купить (${recipe.match.missing.length})</p>
          <div class="modal-ingr-group__tags">${missingTagsHtml}</div>
        </div>` : ''}
      </div>
    </div>

    <div class="modal-section">
      <h3 class="modal-section__title">Способ приготовления</h3>
      <ol class="steps-list">${stepsHtml}</ol>
    </div>
  `;

  // Слушатель на кнопку «сердечко» внутри модала
  el.modalContent.querySelector('.fav-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    handleFavoriteToggle(recipe.id, e.currentTarget);
  });

  el.modal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  el.modalClose.focus();
}

function closeRecipeModal() {
  el.modal.classList.remove('is-open');
  document.body.style.overflow = '';
}

/* ── 8. Auth UI ───────────────────────────────────────────────── */

/**
 * Обновляет блок авторизации в шапке в зависимости от текущего пользователя.
 * Вызывается при входе, выходе и на старте приложения.
 */
function updateAuthUI() {
  const user = Auth.getCurrentUser();

  if (user) {
    // Показываем инициалы + имя + кнопку выхода
    const initials = user.name
      .split(' ')
      .map((w) => w[0] || '')
      .slice(0, 2)
      .join('')
      .toUpperCase();

    el.headerAuth.innerHTML = `
      <div class="user-menu">
        <div class="user-menu__avatar" title="${escapeHtml(user.name)}">${escapeHtml(initials)}</div>
        <span class="user-menu__name">${escapeHtml(user.name)}</span>
        <button class="btn btn--logout" id="logoutBtn">Выйти</button>
      </div>
    `;
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
  } else {
    el.headerAuth.innerHTML = `
      <button class="btn btn--auth" id="headerLoginBtn">Войти</button>
      <button class="btn btn--auth btn--auth-solid" id="headerRegisterBtn">Регистрация</button>
    `;
    document.getElementById('headerLoginBtn').addEventListener('click', () => openAuthModal('login'));
    document.getElementById('headerRegisterBtn').addEventListener('click', () => openAuthModal('register'));
  }
}

/** Открывает модальное окно авторизации на нужной вкладке */
function openAuthModal(tab = 'login') {
  switchAuthTab(tab);
  clearAuthErrors();
  el.authModal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  // Фокус на первый input формы
  const firstInput = el.authModal.querySelector('.auth-form:not([style*="display:none"]) input');
  if (firstInput) setTimeout(() => firstInput.focus(), 50);
}

function closeAuthModal() {
  el.authModal.classList.remove('is-open');
  document.body.style.overflow = '';
  clearAuthErrors();
}

/** Переключает вкладки «Войти» / «Регистрация» внутри auth-модала */
function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  el.authTabLogin.classList.toggle('is-active', isLogin);
  el.authTabRegister.classList.toggle('is-active', !isLogin);
  el.authTabLogin.setAttribute('aria-selected', isLogin);
  el.authTabRegister.setAttribute('aria-selected', !isLogin);
  el.loginForm.style.display    = isLogin ? ''      : 'none';
  el.registerForm.style.display = isLogin ? 'none'  : '';
}

function clearAuthErrors() {
  el.loginError.textContent    = '';
  el.registerError.textContent = '';
  el.loginEmail.classList.remove('is-error');
  el.loginPassword.classList.remove('is-error');
}

/** Обработчик формы входа */
function handleLogin(e) {
  e.preventDefault();
  const email    = el.loginEmail.value.trim();
  const password = el.loginPassword.value;

  if (!email)    { showAuthError(el.loginError, 'Введите email'); return; }
  if (!password) { showAuthError(el.loginError, 'Введите пароль'); return; }

  try {
    Auth.login({ email, password });
    closeAuthModal();
    updateAuthUI();
    // Перерендерим карточки, чтобы сердечки стали актуальными
    if (state.hasSearched) renderResults(state.filteredRecipes);
    if (state.activeTab === 'favorites') renderFavorites();
    showToast(`Добро пожаловать! 👋`);
  } catch (err) {
    showAuthError(el.loginError, err.message);
  }
}

/** Обработчик формы регистрации */
function handleRegister(e) {
  e.preventDefault();
  const name     = el.regName.value.trim();
  const email    = el.regEmail.value.trim();
  const password = el.regPassword.value;
  const confirm  = el.regConfirm.value;

  if (!name)                        { showAuthError(el.registerError, 'Введите имя'); return; }
  if (!email || !email.includes('@')){ showAuthError(el.registerError, 'Введите корректный email'); return; }
  if (password.length < 6)          { showAuthError(el.registerError, 'Пароль — минимум 6 символов'); return; }
  if (password !== confirm)          { showAuthError(el.registerError, 'Пароли не совпадают'); return; }

  try {
    const user = Auth.register({ name, email, password });
    closeAuthModal();
    updateAuthUI();
    showToast(`Аккаунт создан, добро пожаловать, ${user.name}! 🎉`);
  } catch (err) {
    showAuthError(el.registerError, err.message);
  }
}

function handleLogout() {
  Auth.logout();
  updateAuthUI();
  // Обновим сердечки в уже отображённых карточках
  document.querySelectorAll('.fav-btn').forEach((b) => {
    b.textContent = '🤍';
    b.classList.remove('fav-btn--active');
    b.title = 'Добавить в избранное';
  });
  // Если вкладка избранного — сбросить на поиск
  if (state.activeTab === 'favorites') switchTab('search');
  showToast('Вы вышли из аккаунта');
}

function showAuthError(el, msg) {
  el.textContent = msg;
}

/* ── 9. Вкладки (Поиск / Избранное) ──────────────────────────── */

function switchTab(tab) {
  state.activeTab = tab;

  el.tabSearch.classList.toggle('is-active', tab === 'search');
  el.tabSearch.setAttribute('aria-selected', tab === 'search');
  el.tabFavorites.classList.toggle('is-active', tab === 'favorites');
  el.tabFavorites.setAttribute('aria-selected', tab === 'favorites');

  el.panelSearch.style.display    = tab === 'search'    ? '' : 'none';
  el.panelFavorites.style.display = tab === 'favorites' ? '' : 'none';

  if (tab === 'favorites') {
    el.resultsCount.textContent = '';
    renderFavorites();
  }
}

/** Рендерит вкладку «Избранное» */
function renderFavorites() {
  const user = Auth.getCurrentUser();

  // Не авторизован
  if (!user) {
    el.favNotLoggedIn.style.display = 'flex';
    el.favEmpty.style.display       = 'none';
    el.favGrid.innerHTML            = '';
    return;
  }

  el.favNotLoggedIn.style.display = 'none';

  const favIds   = Favorites.getAll(user.id);
  const favItems = RECIPES.filter((r) => favIds.includes(r.id));

  if (favItems.length === 0) {
    el.favEmpty.style.display = 'flex';
    el.favGrid.innerHTML      = '';
    return;
  }

  el.favEmpty.style.display = 'none';
  el.favGrid.innerHTML      = favItems.map((r, i) => buildFavoriteCard(r, i)).join('');

  // Клик на карточку → открыть рецепт (без match-данных, поэтому без секции совпадений)
  el.favGrid.querySelectorAll('.recipe-card').forEach((card) => {
    card.addEventListener('click', () => {
      const recipe = RECIPES.find((r) => r.id === parseInt(card.dataset.id, 10));
      if (recipe) openRecipeModal(recipe);
    });
  });

  // Клики на сердечко
  el.favGrid.querySelectorAll('.fav-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleFavoriteToggle(parseInt(btn.dataset.favId, 10), btn);
    });
  });
}

/* ── 10. Вспомогательные функции ──────────────────────────────── */

function showEmptyState() {
  el.emptyState.style.display = 'flex';
  el.noResults.style.display  = 'none';
  el.resultsGrid.innerHTML    = '';
  el.resultsCount.textContent = '';
}

function updateControls() {
  el.searchBtn.disabled     = state.ingredients.length === 0;
  el.clearBtn.style.display = state.ingredients.length > 0 ? 'inline-flex' : 'none';
}

function showInputError(msg) {
  el.inputError.textContent = msg;
  el.input.classList.add('is-error');
}

function clearInputError() {
  el.inputError.textContent = '';
  el.input.classList.remove('is-error');
}

/** Тост-уведомление снизу экрана */
function showToast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'alert');
  toast.textContent = msg;
  document.body.appendChild(toast);
  requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('is-visible')));
  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/** Форматирует минуты: «25 мин» или «1 ч 30 мин» */
function formatTime(minutes) {
  if (minutes < 60) return `${minutes} мин`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} ч ${m} мин` : `${h} ч`;
}

/** Склонение существительного по числу (русский язык) */
function pluralize(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11)                          return `${n} ${one}`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return `${n} ${few}`;
  return `${n} ${many}`;
}

/** Экранирование HTML-спецсимволов для безопасной вставки в innerHTML */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ── 11. Обработчики событий ──────────────────────────────────── */

function initEventListeners() {
  /* --- Ввод ингредиентов --- */
  el.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addIngredient(); }
    else clearInputError();
  });
  el.addBtn.addEventListener('click', addIngredient);
  el.clearBtn.addEventListener('click', clearIngredients);
  el.searchBtn.addEventListener('click', searchRecipes);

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
    const pct = (val / parseInt(el.filterMinMatch.max, 10)) * 100;
    el.filterMinMatch.style.setProperty('--range-fill', `${pct}%`);
    reApplyFilters();
  });

  /* --- Вкладки --- */
  el.tabSearch.addEventListener('click', () => switchTab('search'));
  el.tabFavorites.addEventListener('click', () => switchTab('favorites'));

  /* --- CTA «Войти» на вкладке избранного --- */
  el.favLoginCta.addEventListener('click', () => openAuthModal('login'));

  /* --- Модал рецепта --- */
  el.modalClose.addEventListener('click', closeRecipeModal);
  el.modalOverlay.addEventListener('click', closeRecipeModal);

  /* --- Модал авторизации --- */
  el.authModalClose.addEventListener('click', closeAuthModal);
  el.authOverlay.addEventListener('click', closeAuthModal);
  el.authTabLogin.addEventListener('click', () => switchAuthTab('login'));
  el.authTabRegister.addEventListener('click', () => switchAuthTab('register'));
  el.goToRegister.addEventListener('click', () => switchAuthTab('register'));
  el.goToLogin.addEventListener('click', () => switchAuthTab('login'));
  el.loginForm.addEventListener('submit', handleLogin);
  el.registerForm.addEventListener('submit', handleRegister);

  /* --- Закрытие модалов по Escape --- */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (el.modal.classList.contains('is-open'))     closeRecipeModal();
    if (el.authModal.classList.contains('is-open')) closeAuthModal();
  });
}

/* ── 12. Инициализация ────────────────────────────────────────── */

function init() {
  initEventListeners();
  updateAuthUI();
  updateControls();
  showEmptyState();
  // Обновляем счётчик рецептов в футере
  const countEl = document.getElementById('footerRecipeCount');
  if (countEl) countEl.textContent = RECIPES.length;
  el.input.focus();
}

document.addEventListener('DOMContentLoaded', init);
