(() => {
  'use strict';

  const STORAGE_KEY = 'daylist.tasks.v1';
  const form = document.getElementById('todo-form');
  const input = document.getElementById('todo-input');
  const list = document.getElementById('todo-list');
  const emptyState = document.getElementById('empty-state');
  const count = document.getElementById('task-count');
  const summary = document.getElementById('completion-summary');
  const clearButton = document.getElementById('clear-completed');
  const toast = document.getElementById('toast');
  const filterButtons = [...document.querySelectorAll('.filter-button')];
  const dateLabel = document.getElementById('today-label');

  let tasks = loadTasks();
  let currentFilter = 'all';
  let toastTimer;

  dateLabel.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'long', month: 'long', day: 'numeric'
  }).format(new Date()).toUpperCase();

  function loadTasks() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(saved)) return [];
      return saved.filter(task => task && typeof task.id === 'string' &&
        typeof task.text === 'string' && typeof task.completed === 'boolean');
    } catch (error) {
      showToast('Could not read saved tasks.');
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      return true;
    } catch (error) {
      showToast('Could not save tasks. Check your browser storage.');
      return false;
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function render() {
    const activeCount = tasks.filter(task => !task.completed).length;
    const completedCount = tasks.length - activeCount;
    count.textContent = `${activeCount} ${activeCount === 1 ? 'task' : 'tasks'} left`;
    summary.textContent = tasks.length === 0
      ? 'Small steps, steady progress.'
      : completedCount === tasks.length
        ? 'Everything is done. Nice work!'
        : `${completedCount} of ${tasks.length} completed`;
    clearButton.hidden = completedCount === 0;

    const visibleTasks = tasks.filter(task => {
      if (currentFilter === 'active') return !task.completed;
      if (currentFilter === 'completed') return task.completed;
      return true;
    });

    list.replaceChildren();
    for (const task of visibleTasks) {
      const item = document.createElement('li');
      item.className = `todo-item${task.completed ? ' completed' : ''}`;

      const check = document.createElement('button');
      check.type = 'button';
      check.className = 'check-button';
      check.setAttribute('aria-label', task.completed ? `Mark ${task.text} active` : `Complete ${task.text}`);
      check.setAttribute('aria-pressed', String(task.completed));
      const checkmark = document.createElement('span');
      checkmark.textContent = task.completed ? '✓' : '';
      check.append(checkmark);
      check.addEventListener('click', () => {
        task.completed = !task.completed;
        saveTasks();
        render();
      });

      const text = document.createElement('span');
      text.className = 'task-text';
      text.textContent = task.text;

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'delete-button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Delete ${task.text}`);
      remove.addEventListener('click', () => {
        tasks = tasks.filter(itemTask => itemTask.id !== task.id);
        saveTasks();
        render();
        showToast('Task removed.');
      });

      item.append(check, text, remove);
      list.append(item);
    }

    emptyState.hidden = visibleTasks.length > 0;
    if (visibleTasks.length === 0 && tasks.length > 0) {
      emptyState.querySelector('.empty-title').textContent = currentFilter === 'active' ? 'All caught up!' : 'Nothing completed yet.';
      emptyState.querySelector('.empty-copy').textContent = currentFilter === 'active'
        ? 'There are no active tasks on your list.'
        : 'Finish a task and it will show up here.';
    } else if (tasks.length === 0) {
      emptyState.querySelector('.empty-title').textContent = 'Your list is clear.';
      emptyState.querySelector('.empty-copy').textContent = 'Add a task above and take it one step at a time.';
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    tasks.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, text, completed: false });
    saveTasks();
    input.value = '';
    currentFilter = 'all';
    filterButtons.forEach(button => {
      const active = button.dataset.filter === currentFilter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    render();
    input.focus();
  });

  filterButtons.forEach(button => button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach(filterButton => {
      const active = filterButton === button;
      filterButton.classList.toggle('active', active);
      filterButton.setAttribute('aria-pressed', String(active));
    });
    render();
  }));

  clearButton.addEventListener('click', () => {
    tasks = tasks.filter(task => !task.completed);
    saveTasks();
    render();
    showToast('Completed tasks cleared.');
  });

  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY) {
      tasks = loadTasks();
      render();
    }
  });

  render();
})();
