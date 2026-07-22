(function () {
  const CATEGORY_LABELS = {
    personal: '개인',
    study: '공부',
    work: '업무',
    hobby: '취미',
  };

  const THEME_STORAGE_KEY = 'theme';
  const TODO_TABLE = 'todo_tbl';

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
