(function () {
  const CATEGORY_LABELS = {
    personal: '개인',
    study: '공부',
    work: '업무',
    hobby: '취미',
  };

  const THEME_STORAGE_KEY = 'theme';
  const TODO_TABLE = 'todo_tbl';
  const USERS_STORAGE_KEY = 'todoAppUsers';
  const CURRENT_USER_STORAGE_KEY = 'todoAppCurrentUser';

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

  let todos = [];

  let editingId = null;
  let currentFilter = 'all';
  let hideCompleted = false;

  const todoInput = document.querySelector('.todo-input');
  const categorySelect = document.querySelector('.category-select');
  const addBtn = document.querySelector('.add-btn');
  const todoListEl = document.querySelector('.todo-list');
  const progressBarFill = document.querySelector('.progress-bar-fill');
  const progressText = document.querySelector('.progress-text');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const hideCompletedCheckbox = document.querySelector('.hide-completed-checkbox');
  const themeToggleBtn = document.querySelector('.theme-toggle-btn');
  const logoutBtn = document.querySelector('.logout-btn');
  const currentUserLabel = document.querySelector('.current-user-label');

  const authScreenEl = document.querySelector('.auth-screen');
  const appScreenEl = document.querySelector('.app');
  const authTabs = document.querySelectorAll('.auth-tab');
  const loginFormEl = document.querySelector('.login-form');
  const signupFormEl = document.querySelector('.signup-form');

  function loadUsers() {
    try {
      const raw = localStorage.getItem(USERS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function saveUsers(users) {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    } catch (err) {
      // localStorage 사용 불가 시 저장을 조용히 건너뜀
    }
  }

  function getCurrentUser() {
    try {
      return localStorage.getItem(CURRENT_USER_STORAGE_KEY);
    } catch (err) {
      return null;
    }
  }

  function setCurrentUser(username) {
    try {
      if (username) {
        localStorage.setItem(CURRENT_USER_STORAGE_KEY, username);
      } else {
        localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
      }
    } catch (err) {
      // localStorage 사용 불가 시 저장을 조용히 건너뜀
    }
  }

  function setAuthTab(tab) {
    authTabs.forEach((btn) => btn.classList.toggle('active', btn.dataset.authTab === tab));
    loginFormEl.classList.toggle('hidden', tab !== 'login');
    signupFormEl.classList.toggle('hidden', tab !== 'signup');
    loginFormEl.querySelector('.auth-error').textContent = '';
    signupFormEl.querySelector('.auth-error').textContent = '';
  }

  async function showApp(username) {
    currentUserLabel.textContent = username;
    authScreenEl.classList.add('hidden');
    appScreenEl.classList.remove('hidden');
    todos = await loadTodos();
    render();
  }

  function showAuth() {
    appScreenEl.classList.add('hidden');
    authScreenEl.classList.remove('hidden');
    loginFormEl.reset();
    signupFormEl.reset();
    setAuthTab('login');
  }

  function handleLogin(e) {
    e.preventDefault();
    const username = loginFormEl.querySelector('.auth-username-input').value.trim();
    const password = loginFormEl.querySelector('.auth-password-input').value;
    const errorEl = loginFormEl.querySelector('.auth-error');

    const user = loadUsers().find((u) => u.username === username);
    if (!user || user.password !== password) {
      errorEl.textContent = '아이디 또는 비밀번호가 올바르지 않습니다.';
      return;
    }

    errorEl.textContent = '';
    setCurrentUser(username);
    showApp(username);
  }

  function handleSignup(e) {
    e.preventDefault();
    const username = signupFormEl.querySelector('.auth-username-input').value.trim();
    const password = signupFormEl.querySelector('.auth-password-input').value;
    const passwordConfirm = signupFormEl.querySelector('.auth-password-confirm-input').value;
    const errorEl = signupFormEl.querySelector('.auth-error');

    if (!username || !password) {
      errorEl.textContent = '아이디와 비밀번호를 입력해주세요.';
      return;
    }
    if (password !== passwordConfirm) {
      errorEl.textContent = '비밀번호가 일치하지 않습니다.';
      return;
    }

    const users = loadUsers();
    if (users.some((u) => u.username === username)) {
      errorEl.textContent = '이미 존재하는 아이디입니다.';
      return;
    }

    users.push({ username, password });
    saveUsers(users);

    errorEl.textContent = '';
    setCurrentUser(username);
    showApp(username);
  }

  function handleLogout() {
    setCurrentUser(null);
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
    return Object.entries(CATEGORY_LABELS)
      .map(([value, label]) => `<option value="${value}"${value === selected ? ' selected' : ''}>${label}</option>`)
      .join('');
  }

  async function addTodo() {
    const text = todoInput.value.trim();
    if (!text) return;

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
        <span class="category-label category-${todo.category}">${CATEGORY_LABELS[todo.category]}</span>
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

  function updateFilterTabs() {
    filterTabs.forEach((tab) => {
      const filter = tab.dataset.filter;
      const scoped = filter === 'all' ? todos : todos.filter((todo) => todo.category === filter);
      const completed = scoped.filter((todo) => todo.completed).length;

      tab.classList.toggle('active', filter === currentFilter);
      tab.querySelector('.tab-count').textContent = `${completed}/${scoped.length}`;
    });
  }

  function render() {
    const visibleTodos = todos
      .filter((todo) => currentFilter === 'all' || todo.category === currentFilter)
      .filter((todo) => !hideCompleted || !todo.completed);

    todoListEl.innerHTML = '';
    visibleTodos.forEach((todo) => todoListEl.appendChild(createTodoItemEl(todo)));

    updateFilterTabs();
    updateProgress();
  }

  addBtn.addEventListener('click', addTodo);
  todoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTodo();
    }
  });

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => setFilter(tab.dataset.filter));
  });

  hideCompletedCheckbox.addEventListener('change', () => {
    hideCompleted = hideCompletedCheckbox.checked;
    render();
  });

  themeToggleBtn.addEventListener('click', toggleTheme);

  authTabs.forEach((tab) => {
    tab.addEventListener('click', () => setAuthTab(tab.dataset.authTab));
  });
  loginFormEl.addEventListener('submit', handleLogin);
  signupFormEl.addEventListener('submit', handleSignup);
  logoutBtn.addEventListener('click', handleLogout);

  function init() {
    initTheme();

    const currentUser = getCurrentUser();
    if (currentUser) {
      showApp(currentUser);
    } else {
      showAuth();
    }
  }

  init();
})();
