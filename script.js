(function () {
  const THEME_STORAGE_KEY = 'theme';
  const TODO_TABLE = 'todo_tbl';
  const CATEGORY_TABLE = 'category_tbl';
  const FALLBACK_COLOR = '#6b7280';

  const supabaseClient = window.supabase.createClient(
    window.SUPABASE_URL,
    window.SUPABASE_PUBLISHABLE_KEY
  );

  async function loadTodos() {
    const { data, error } = await supabaseClient
      .from(TODO_TABLE)
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('할 일 목록을 불러오지 못했습니다.', error);
      return [];
    }
    return data;
  }

  async function loadCategories() {
    const { data, error } = await supabaseClient
      .from(CATEGORY_TABLE)
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('카테고리 목록을 불러오지 못했습니다.', error);
      return [];
    }
    return data;
  }

  let todos = [];
  let categories = [];

  let editingId = null;
  let currentFilter = 'all';
  let hideCompleted = false;

  function getCategory(key) {
    return categories.find((c) => c.key === key) || null;
  }

  function categoryLabel(key) {
    const cat = getCategory(key);
    return cat ? cat.label : key;
  }

  function categoryColor(key) {
    const cat = getCategory(key);
    return cat ? cat.color : FALLBACK_COLOR;
  }

  const todoInput = document.querySelector('.todo-input');
  const categorySelect = document.querySelector('.category-select');
  const addBtn = document.querySelector('.add-btn');
  const todoListEl = document.querySelector('.todo-list');
  const progressBarFill = document.querySelector('.progress-bar-fill');
  const progressText = document.querySelector('.progress-text');
  const filterTabsNav = document.querySelector('.filter-tabs');
  const hideCompletedLabel = document.querySelector('.hide-completed-toggle');
  const hideCompletedCheckbox = document.querySelector('.hide-completed-checkbox');
  const themeToggleBtn = document.querySelector('.theme-toggle-btn');
  const logoutBtn = document.querySelector('.logout-btn');
  const currentUserLabel = document.querySelector('.current-user-label');

  const categoryManageList = document.querySelector('.category-manage-list');
  const categoryAddForm = document.querySelector('.category-add-form');
  const categoryNameInput = document.querySelector('.category-name-input');
  const categoryColorInput = document.querySelector('.category-color-input');
  const categoryErrorEl = document.querySelector('.category-error');
  const categoryManagerToggle = document.querySelector('.category-manager-toggle');
  const categoryManagerBody = document.querySelector('.category-manager-body');

  const authScreenEl = document.querySelector('.auth-screen');
  const appScreenEl = document.querySelector('.app');
  const authTabs = document.querySelectorAll('.auth-tab');
  const loginFormEl = document.querySelector('.login-form');
  const signupFormEl = document.querySelector('.signup-form');

  function mapAuthErrorMessage(message) {
    if (/already registered/i.test(message)) return '이미 가입된 이메일입니다.';
    if (/invalid login credentials/i.test(message)) return '이메일 또는 비밀번호가 올바르지 않습니다.';
    if (/email not confirmed/i.test(message)) return '이메일 인증이 필요합니다. 메일함을 확인해주세요.';
    if (/password should be at least/i.test(message)) return '비밀번호는 6자 이상이어야 합니다.';
    return message;
  }

  function setAuthTab(tab) {
    authTabs.forEach((btn) => btn.classList.toggle('active', btn.dataset.authTab === tab));
    loginFormEl.classList.toggle('hidden', tab !== 'login');
    signupFormEl.classList.toggle('hidden', tab !== 'signup');
    loginFormEl.querySelector('.auth-error').textContent = '';
    signupFormEl.querySelector('.auth-error').textContent = '';
    signupFormEl.querySelector('.auth-info').textContent = '';
  }

  async function showApp(email) {
    currentUserLabel.textContent = email;
    authScreenEl.classList.add('hidden');
    appScreenEl.classList.remove('hidden');
    editingId = null;
    currentFilter = 'all';
    [categories, todos] = await Promise.all([loadCategories(), loadTodos()]);
    renderCategories();
    render();
  }

  function showAuth() {
    appScreenEl.classList.add('hidden');
    authScreenEl.classList.remove('hidden');
    loginFormEl.reset();
    signupFormEl.reset();
    setAuthTab('login');
  }

  async function handleLogin(e) {
    e.preventDefault();
    const email = loginFormEl.querySelector('.auth-email-input').value.trim();
    const password = loginFormEl.querySelector('.auth-password-input').value;
    const errorEl = loginFormEl.querySelector('.auth-error');

    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });

    if (error) {
      errorEl.textContent = mapAuthErrorMessage(error.message);
      return;
    }

    errorEl.textContent = '';
    showApp(data.user.email);
  }

  async function handleSignup(e) {
    e.preventDefault();
    const email = signupFormEl.querySelector('.auth-email-input').value.trim();
    const password = signupFormEl.querySelector('.auth-password-input').value;
    const passwordConfirm = signupFormEl.querySelector('.auth-password-confirm-input').value;
    const errorEl = signupFormEl.querySelector('.auth-error');
    const infoEl = signupFormEl.querySelector('.auth-info');

    errorEl.textContent = '';
    infoEl.textContent = '';

    if (!email || !password) {
      errorEl.textContent = '이메일과 비밀번호를 입력해주세요.';
      return;
    }
    if (password !== passwordConfirm) {
      errorEl.textContent = '비밀번호가 일치하지 않습니다.';
      return;
    }

    const { data, error } = await supabaseClient.auth.signUp({ email, password });

    if (error) {
      errorEl.textContent = mapAuthErrorMessage(error.message);
      return;
    }

    if (data.session) {
      showApp(data.user.email);
      return;
    }

    infoEl.textContent = '가입 확인 이메일을 보냈습니다. 이메일 인증 후 로그인해주세요.';
    signupFormEl.reset();
  }

  async function handleLogout() {
    await supabaseClient.auth.signOut();
    showAuth();
  }

  function applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      themeToggleBtn.textContent = '☀️';
    } else {
      document.documentElement.removeAttribute('data-theme');
      themeToggleBtn.textContent = '🌙';
    }
  }

  function initTheme() {
    let theme;
    try {
      theme = localStorage.getItem(THEME_STORAGE_KEY);
    } catch (err) {
      theme = null;
    }
    if (!theme) {
      theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    applyTheme(theme);
  }

  function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';
    applyTheme(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (err) {
      // localStorage 사용 불가 시 저장을 조용히 건너뜀
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function categoryOptionsHtml(selected) {
    return categories
      .map((c) => `<option value="${escapeHtml(c.key)}"${c.key === selected ? ' selected' : ''}>${escapeHtml(c.label)}</option>`)
      .join('');
  }

  async function addCategory(label, color) {
    const trimmed = label.trim();
    if (!trimmed) {
      categoryErrorEl.textContent = '카테고리 이름을 입력해주세요.';
      return;
    }
    if (categories.some((c) => c.key === trimmed)) {
      categoryErrorEl.textContent = '이미 존재하는 카테고리입니다.';
      return;
    }

    const { data, error } = await supabaseClient
      .from(CATEGORY_TABLE)
      .insert({ key: trimmed, label: trimmed, color })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        categoryErrorEl.textContent = '이미 존재하는 카테고리입니다.';
      } else {
        console.error('카테고리를 추가하지 못했습니다.', error);
        categoryErrorEl.textContent = '카테고리를 추가하지 못했습니다.';
      }
      return;
    }

    categories.push(data);
    categoryErrorEl.textContent = '';
    categoryNameInput.value = '';
    renderCategories();
    render();
  }

  async function deleteCategory(id) {
    const target = categories.find((c) => c.id === id);
    if (!target) return;

    const usedCount = todos.filter((t) => t.category === target.key).length;
    if (usedCount > 0) {
      const ok = window.confirm(
        `"${target.label}" 카테고리를 사용하는 할 일이 ${usedCount}개 있습니다.\n` +
          '카테고리를 삭제해도 해당 할 일은 유지되지만 회색 배지로 표시됩니다. 삭제할까요?'
      );
      if (!ok) return;
    }

    const { error } = await supabaseClient.from(CATEGORY_TABLE).delete().eq('id', id);
    if (error) {
      console.error('카테고리를 삭제하지 못했습니다.', error);
      categoryErrorEl.textContent = '카테고리를 삭제하지 못했습니다.';
      return;
    }

    categories = categories.filter((c) => c.id !== id);
    if (currentFilter === target.key) currentFilter = 'all';
    categoryErrorEl.textContent = '';
    renderCategories();
    render();
  }

  async function addTodo() {
    const text = todoInput.value.trim();
    if (!text) return;
    if (!categorySelect.value) return; // 카테고리가 하나도 없으면 추가 불가

    const { data, error } = await supabaseClient
      .from(TODO_TABLE)
      .insert({ text, category: categorySelect.value, completed: false })
      .select()
      .single();

    if (error) {
      console.error('할 일을 추가하지 못했습니다.', error);
      return;
    }

    todos.push(data);
    todoInput.value = '';
    render();
  }

  async function deleteTodo(id) {
    const { error } = await supabaseClient.from(TODO_TABLE).delete().eq('id', id);
    if (error) {
      console.error('할 일을 삭제하지 못했습니다.', error);
      return;
    }

    todos = todos.filter((todo) => todo.id !== id);
    if (editingId === id) editingId = null;
    render();
  }

  async function toggleTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;

    const nextCompleted = !todo.completed;
    const { error } = await supabaseClient
      .from(TODO_TABLE)
      .update({ completed: nextCompleted })
      .eq('id', id);

    if (error) {
      console.error('완료 상태를 변경하지 못했습니다.', error);
      return;
    }

    todo.completed = nextCompleted;
    render();
  }

  function startEdit(id) {
    editingId = id;
    render();
  }

  function cancelEdit() {
    editingId = null;
    render();
  }

  async function saveEdit(id, newText, newCategory) {
    const trimmed = newText.trim();
    if (!trimmed) return;

    const todo = todos.find((t) => t.id === id);
    if (!todo) return;

    const { error } = await supabaseClient
      .from(TODO_TABLE)
      .update({ text: trimmed, category: newCategory })
      .eq('id', id);

    if (error) {
      console.error('할 일을 수정하지 못했습니다.', error);
      return;
    }

    todo.text = trimmed;
    todo.category = newCategory;
    editingId = null;
    render();
  }

  function createTodoItemEl(todo) {
    const li = document.createElement('li');

    if (editingId === todo.id) {
      li.className = 'todo-item editing';
      li.innerHTML = `
        <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''} disabled>
        <input type="text" class="edit-text-input" value="${escapeHtml(todo.text)}">
        <select class="edit-category-select">${categoryOptionsHtml(todo.category)}</select>
        <div class="item-actions">
          <button type="button" class="save-btn">저장</button>
          <button type="button" class="cancel-btn">취소</button>
        </div>
      `;

      const editTextInput = li.querySelector('.edit-text-input');
      const editCategorySelect = li.querySelector('.edit-category-select');
      const saveBtn = li.querySelector('.save-btn');
      const cancelBtn = li.querySelector('.cancel-btn');

      const commitEdit = () => saveEdit(todo.id, editTextInput.value, editCategorySelect.value);

      saveBtn.addEventListener('click', commitEdit);
      cancelBtn.addEventListener('click', cancelEdit);
      editTextInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitEdit();
        } else if (e.key === 'Escape') {
          cancelEdit();
        }
      });
    } else {
      li.className = 'todo-item' + (todo.completed ? ' completed' : '');
      li.innerHTML = `
        <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''}>
        <span class="todo-text">${escapeHtml(todo.text)}</span>
        <span class="category-label" style="background:${escapeHtml(categoryColor(todo.category))}">${escapeHtml(categoryLabel(todo.category))}</span>
        <div class="item-actions">
          <button type="button" class="edit-btn">수정</button>
          <button type="button" class="delete-btn">삭제</button>
        </div>
      `;

      li.querySelector('.todo-checkbox').addEventListener('change', () => toggleTodo(todo.id));
      li.querySelector('.edit-btn').addEventListener('click', () => startEdit(todo.id));
      li.querySelector('.delete-btn').addEventListener('click', () => deleteTodo(todo.id));
    }

    return li;
  }

  function updateProgress() {
    const total = todos.length;
    const completed = todos.filter((todo) => todo.completed).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    progressBarFill.style.width = percent + '%';
    progressText.textContent = `${completed} / ${total} 완료 (${percent}%)`;
  }

  function setFilter(filter) {
    currentFilter = filter;
    render();
  }

  function makeFilterTab(filter, label) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'filter-tab';
    tab.dataset.filter = filter;
    tab.innerHTML = `<span class="tab-label">${escapeHtml(label)}</span><span class="tab-count"></span>`;
    tab.addEventListener('click', () => setFilter(filter));
    return tab;
  }

  // '전체' 탭과 완료 숨기기 토글은 HTML에 고정되어 있고, 그 사이에 카테고리 탭을 동적으로 삽입한다.
  function renderFilterTabs() {
    filterTabsNav.querySelectorAll('.filter-tab[data-filter]:not([data-filter="all"])').forEach((el) => el.remove());
    categories.forEach((cat) => {
      filterTabsNav.insertBefore(makeFilterTab(cat.key, cat.label), hideCompletedLabel);
    });
  }

  function updateFilterTabs() {
    filterTabsNav.querySelectorAll('.filter-tab').forEach((tab) => {
      const filter = tab.dataset.filter;
      const scoped = filter === 'all' ? todos : todos.filter((todo) => todo.category === filter);
      const completed = scoped.filter((todo) => todo.completed).length;

      tab.classList.toggle('active', filter === currentFilter);
      tab.querySelector('.tab-count').textContent = `${completed}/${scoped.length}`;
    });
  }

  function renderCategorySelect() {
    const previous = categorySelect.value;
    categorySelect.innerHTML = categoryOptionsHtml(previous);
    const hasCategories = categories.length > 0;
    categorySelect.disabled = !hasCategories;
    addBtn.disabled = !hasCategories;
    if (!hasCategories) {
      categorySelect.innerHTML = '<option value="">카테고리를 먼저 추가하세요</option>';
    }
  }

  function renderCategoryManager() {
    categoryManageList.innerHTML = '';
    if (categories.length === 0) {
      const li = document.createElement('li');
      li.className = 'category-manage-item';
      li.innerHTML = '<span class="category-manage-label">등록된 카테고리가 없습니다. 아래에서 추가하세요.</span>';
      categoryManageList.appendChild(li);
      return;
    }

    categories.forEach((cat) => {
      const count = todos.filter((t) => t.category === cat.key).length;
      const li = document.createElement('li');
      li.className = 'category-manage-item';
      li.innerHTML = `
        <span class="category-color-dot" style="background:${escapeHtml(cat.color)}"></span>
        <span class="category-manage-label">${escapeHtml(cat.label)}</span>
        <span class="category-manage-count">${count}개</span>
        <button type="button" class="category-delete-btn">삭제</button>
      `;
      li.querySelector('.category-delete-btn').addEventListener('click', () => deleteCategory(cat.id));
      categoryManageList.appendChild(li);
    });
  }

  function renderCategories() {
    renderFilterTabs();
    renderCategorySelect();
    renderCategoryManager();
  }

  function render() {
    const visibleTodos = todos
      .filter((todo) => currentFilter === 'all' || todo.category === currentFilter)
      .filter((todo) => !hideCompleted || !todo.completed);

    todoListEl.innerHTML = '';
    visibleTodos.forEach((todo) => todoListEl.appendChild(createTodoItemEl(todo)));

    updateFilterTabs();
    updateProgress();
    renderCategoryManager();
  }

  addBtn.addEventListener('click', addTodo);
  todoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTodo();
    }
  });

  filterTabsNav.querySelector('.filter-tab[data-filter="all"]').addEventListener('click', () => setFilter('all'));

  hideCompletedCheckbox.addEventListener('change', () => {
    hideCompleted = hideCompletedCheckbox.checked;
    render();
  });

  categoryAddForm.addEventListener('submit', (e) => {
    e.preventDefault();
    addCategory(categoryNameInput.value, categoryColorInput.value);
  });

  categoryManagerToggle.addEventListener('click', () => {
    const isHidden = categoryManagerBody.classList.toggle('hidden');
    categoryManagerToggle.setAttribute('aria-expanded', String(!isHidden));
    categoryManagerToggle.textContent = isHidden ? '펼치기 ▾' : '접기 ▴';
  });

  themeToggleBtn.addEventListener('click', toggleTheme);

  authTabs.forEach((tab) => {
    tab.addEventListener('click', () => setAuthTab(tab.dataset.authTab));
  });
  loginFormEl.addEventListener('submit', handleLogin);
  signupFormEl.addEventListener('submit', handleSignup);
  logoutBtn.addEventListener('click', handleLogout);

  async function init() {
    initTheme();

    const { data } = await supabaseClient.auth.getSession();
    if (data.session) {
      showApp(data.session.user.email);
    } else {
      showAuth();
    }
  }

  init();
})();
