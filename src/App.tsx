import { useEffect, useMemo, useState } from 'react'
import { Bar, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import './App.css'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

type Priority = 'low' | 'medium' | 'high'
type Category = 'assignment' | 'exam' | 'study' | 'other'

type Todo = {
  id: string
  title: string
  description?: string
  subject?: string
  category: Category
  dueDate?: string
  priority: Priority
  completed: boolean
  createdAt: string
  completedAt?: string
}

type StatusFilter = 'all' | 'completed' | 'pending'
type PriorityFilter = 'all' | Priority
type DateFilter = 'all' | 'today' | 'week'

const STORAGE_KEY = 'cursor_todo_app_v1'
const THEME_STORAGE_KEY = 'cursor_todo_theme'
const REMINDER_STORAGE_KEY = 'cursor_todo_reminders'

function loadInitialTodos(): Todo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Todo[]
    if (!Array.isArray(parsed)) return []
    return parsed
  } catch {
    return []
  }
}

function persistTodos(todos: Todo[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  } catch {
    // ignore
  }
}

function loadInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light'
  const saved = localStorage.getItem(THEME_STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  return prefersDark ? 'dark' : 'light'
}

function persistTheme(theme: 'light' | 'dark') {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // ignore
  }
}

function loadInitialRemindersEnabled(): boolean {
  if (typeof window === 'undefined') return false
  const saved = localStorage.getItem(REMINDER_STORAGE_KEY)
  if (saved === 'on') return true
  if (saved === 'off') return false
  return false
}

function persistRemindersEnabled(enabled: boolean) {
  try {
    localStorage.setItem(REMINDER_STORAGE_KEY, enabled ? 'on' : 'off')
  } catch {
    // ignore
  }
}

function App() {
  const [todos, setTodos] = useState<Todo[]>(() => loadInitialTodos())
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [subject, setSubject] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [subjectFilter, setSubjectFilter] = useState<string>('all')
  const [category, setCategory] = useState<Category>('study')
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadInitialTheme())
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(() =>
    loadInitialRemindersEnabled(),
  )

  useEffect(() => {
    persistTodos(todos)
  }, [todos])

  useEffect(() => {
    persistTheme(theme)
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('theme-dark')
      root.classList.remove('theme-light')
    } else {
      root.classList.add('theme-light')
      root.classList.remove('theme-dark')
    }
  }, [theme])

  useEffect(() => {
    persistRemindersEnabled(remindersEnabled)
  }, [remindersEnabled])

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    const now = new Date().toISOString()
    const newTodo: Todo = {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description.trim() || undefined,
      subject: subject.trim() || undefined,
      category,
      dueDate: dueDate || undefined,
      priority,
      completed: false,
      createdAt: now,
    }

    setTodos((prev) => [newTodo, ...prev])
    setTitle('')
    setDescription('')
    setSubject('')
    setDueDate('')
    setPriority('medium')
    setCategory('study')
  }

  const toggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t,
      ),
    )
  }

  const deleteTodo = (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id))
  }

  const filteredTodos = useMemo(() => {
    const today = new Date()
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfWeek = new Date(startOfToday)
    endOfWeek.setDate(endOfWeek.getDate() + 7)

    return todos.filter((t) => {
      if (statusFilter === 'completed' && !t.completed) return false
      if (statusFilter === 'pending' && t.completed) return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (subjectFilter !== 'all' && t.subject !== subjectFilter) return false

      if (dateFilter !== 'all' && t.dueDate) {
        const due = new Date(t.dueDate)
        const isToday = due >= startOfToday && due < new Date(startOfToday.getTime() + 86400000)
        const isThisWeek = due >= startOfToday && due <= endOfWeek
        if (dateFilter === 'today' && !isToday) return false
        if (dateFilter === 'week' && !isThisWeek) return false
      } else if (dateFilter !== 'all' && !t.dueDate) {
        // when filtering by date, hide tasks without due dates
        return false
      }
      return true
    })
  }, [todos, statusFilter, priorityFilter, dateFilter, subjectFilter])

  const stats = useMemo(() => {
    const total = todos.length
    const completed = todos.filter((t) => t.completed).length
    const pending = total - completed
    const byPriority: Record<Priority, { total: number; completed: number }> = {
      low: { total: 0, completed: 0 },
      medium: { total: 0, completed: 0 },
      high: { total: 0, completed: 0 },
    }
    todos.forEach((t) => {
      byPriority[t.priority].total += 1
      if (t.completed) byPriority[t.priority].completed += 1
    })
    const successRatio = total === 0 ? 0 : Math.round((completed / total) * 100)

    const today = new Date()
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfToday = new Date(startOfToday.getTime() + 86400000)
    const tasksToday = todos.filter((t) => {
      if (!t.dueDate) return false
      const due = new Date(t.dueDate)
      return due >= startOfToday && due < endOfToday
    }).length

    return { total, completed, pending, byPriority, successRatio, tasksToday }
  }, [todos])

  const overdueTodos = useMemo(() => {
    const today = new Date()
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    return todos.filter((t) => {
      if (t.completed || !t.dueDate) return false
      const due = new Date(t.dueDate)
      return due < startOfToday
    })
  }, [todos])

  const todayTodos = useMemo(() => {
    const today = new Date()
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfToday = new Date(startOfToday.getTime() + 86400000)
    return todos.filter((t) => {
      if (t.completed || !t.dueDate) return false
      const due = new Date(t.dueDate)
      return due >= startOfToday && due < endOfToday
    })
  }, [todos])

  const motivationMessage = useMemo(() => {
    if (stats.total === 0) {
      return 'Start by adding a small task. Tiny steps lead to big results.'
    }
    if (stats.successRatio === 100) {
      return 'All tasks done – amazing work! Take a break or plan tomorrow calmly.'
    }
    if (stats.successRatio >= 70) {
      return 'You are doing great. Finish one more important task to stay ahead.'
    }
    if (stats.successRatio >= 40) {
      return 'Nice progress. Pick a high-priority task and tackle it now.'
    }
    return 'No worries if you are starting slow. Just complete one small task first.'
  }, [stats])

  const uniqueSubjects = useMemo(
    () =>
      Array.from(
        new Set(
          todos
            .map((t) => t.subject)
            .filter((s): s is string => Boolean(s && s.trim().length > 0)),
        ),
      ),
    [todos],
  )

  const doughnutData = useMemo(
    () => ({
      labels: ['Completed tasks', 'Pending tasks'],
      datasets: [
        {
          data: [stats.completed, stats.pending],
          backgroundColor: ['#22c55e', '#f97316'],
          borderColor: ['#16a34a', '#ea580c'],
          borderWidth: 1,
        },
      ],
    }),
    [stats.completed, stats.pending],
  )

  const doughnutOptions = useMemo(
    () => ({
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: {
            color: theme === 'dark' ? '#e5e7eb' : '#111827',
            usePointStyle: true,
          },
        },
        tooltip: {
          callbacks: {
            label(context: any) {
              const value = context.raw as number
              const total = stats.total || 1
              const percent = Math.round((value / total) * 100)
              const label = context.label || ''
              return `${label}: ${value} task(s) – ${percent}%`
            },
          },
        },
      },
    }),
    [stats.total, theme],
  )

  const barData = useMemo(
    () => ({
      labels: ['Low (aasan)', 'Medium', 'High (important)'],
      datasets: [
        {
          label: 'Done (complete)',
          data: [
            stats.byPriority.low.completed,
            stats.byPriority.medium.completed,
            stats.byPriority.high.completed,
          ],
          backgroundColor: '#22c55e',
        },
        {
          label: 'Total (sab kaam)',
          data: [
            stats.byPriority.low.total,
            stats.byPriority.medium.total,
            stats.byPriority.high.total,
          ],
          backgroundColor: '#3b82f6',
        },
      ],
    }),
    [stats.byPriority],
  )

  const barOptions = useMemo(
    () => ({
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: {
            color: theme === 'dark' ? '#e5e7eb' : '#111827',
          },
        },
        tooltip: {
          callbacks: {
            label(context: any) {
              const label = context.dataset.label || ''
              const value = context.raw as number
              return `${label}: ${value} task(s)`
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Priority (Low / Medium / High)',
            color: theme === 'dark' ? '#e5e7eb' : '#111827',
          },
          ticks: {
            color: theme === 'dark' ? '#e5e7eb' : '#111827',
          },
          grid: {
            display: false,
          },
        },
        y: {
          title: {
            display: true,
            text: 'Number of tasks (kaam)',
            color: theme === 'dark' ? '#e5e7eb' : '#111827',
          },
          ticks: {
            color: theme === 'dark' ? '#e5e7eb' : '#111827',
            precision: 0,
          },
          grid: {
            color: theme === 'dark' ? '#374151' : '#e5e7eb',
          },
        },
      },
    }),
    [theme],
  )

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  useEffect(() => {
    if (!remindersEnabled) return
    if (typeof window === 'undefined' || typeof Notification === 'undefined') return

    const showReminderNotification = () => {
      const overdueCount = overdueTodos.length
      const todayCount = todayTodos.length
      if (overdueCount === 0 && todayCount === 0) return

      const lines: string[] = []
      if (overdueCount > 0) lines.push(`${overdueCount} task(s) are overdue`)
      if (todayCount > 0) lines.push(`${todayCount} task(s) due today`)

      const body = lines.join(' · ')

      try {
        // eslint-disable-next-line no-new
        new Notification('Study reminders', {
          body,
        })
      } catch {
        // ignore
      }
    }

    if (Notification.permission === 'granted') {
      showReminderNotification()
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          showReminderNotification()
        }
      })
    }
  }, [remindersEnabled, overdueTodos, todayTodos])

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1 className="app-title">Cursor Todo Dashboard</h1>
          <p className="app-subtitle">Plan, prioritize, and track your tasks beautifully.</p>
        </div>
        <div className="header-actions">
          <label className="reminder-toggle">
            <input
              type="checkbox"
              checked={remindersEnabled}
              onChange={(e) => setRemindersEnabled(e.target.checked)}
            />
            <span className="reminder-toggle-label">Enable reminder alerts</span>
          </label>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode'}
          </button>
        </div>
      </header>

      <main className="app-main">
        <section className="layout-grid">
          <div className="left-column">
            <section className="card">
              <h2>Create task</h2>
              <form className="todo-form" onSubmit={handleAddTodo}>
                <div className="field-group">
                  <label>
                    Title<span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="What do you need to get done?"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label>Description</label>
                  <textarea
                    rows={2}
                    placeholder="Add extra details, links, or notes…"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="field-row">
                  <div className="field-group">
                    <label>Subject / course</label>
                    <input
                      type="text"
                      placeholder="e.g. Maths, Physics, English"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label>Type</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as Category)}
                    >
                      <option value="study">Study session</option>
                      <option value="assignment">Assignment</option>
                      <option value="exam">Exam / test</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="field-row">
                  <div className="field-group">
                    <label>Due date</label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label>Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as Priority)}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                <div className="form-actions">
                  <button type="submit" className="primary-button">
                    Add task
                  </button>
                </div>
              </form>
            </section>

            <section className="card">
              <div className="filter-bar">
                <div className="filter-group">
                  <span className="filter-label">Status</span>
                  <div className="chip-group">
                    <button
                      type="button"
                      className={`chip ${statusFilter === 'all' ? 'chip-active' : ''}`}
                      onClick={() => setStatusFilter('all')}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      className={`chip ${statusFilter === 'pending' ? 'chip-active' : ''}`}
                      onClick={() => setStatusFilter('pending')}
                    >
                      Pending
                    </button>
                    <button
                      type="button"
                      className={`chip ${statusFilter === 'completed' ? 'chip-active' : ''}`}
                      onClick={() => setStatusFilter('completed')}
                    >
                      Completed
                    </button>
                  </div>
                </div>

                <div className="filter-group">
                  <span className="filter-label">Due date</span>
                  <div className="chip-group">
                    <button
                      type="button"
                      className={`chip ${dateFilter === 'all' ? 'chip-active' : ''}`}
                      onClick={() => setDateFilter('all')}
                    >
                      Anytime
                    </button>
                    <button
                      type="button"
                      className={`chip ${dateFilter === 'today' ? 'chip-active' : ''}`}
                      onClick={() => setDateFilter('today')}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      className={`chip ${dateFilter === 'week' ? 'chip-active' : ''}`}
                      onClick={() => setDateFilter('week')}
                    >
                      This week
                    </button>
                  </div>
                </div>

                <div className="filter-group">
                  <span className="filter-label">Priority</span>
                  <div className="chip-group">
                    <button
                      type="button"
                      className={`chip ${priorityFilter === 'all' ? 'chip-active' : ''}`}
                      onClick={() => setPriorityFilter('all')}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      className={`chip ${priorityFilter === 'high' ? 'chip-active' : ''}`}
                      onClick={() => setPriorityFilter('high')}
                    >
                      High
                    </button>
                    <button
                      type="button"
                      className={`chip ${priorityFilter === 'medium' ? 'chip-active' : ''}`}
                      onClick={() => setPriorityFilter('medium')}
                    >
                      Medium
                    </button>
                    <button
                      type="button"
                      className={`chip ${priorityFilter === 'low' ? 'chip-active' : ''}`}
                      onClick={() => setPriorityFilter('low')}
                    >
                      Low
                    </button>
                  </div>
                </div>

                <div className="filter-group">
                  <span className="filter-label">Subject</span>
                  <div className="chip-group">
                    <select
                      className="subject-select"
                      value={subjectFilter}
                      onChange={(e) => setSubjectFilter(e.target.value)}
                    >
                      <option value="all">All subjects</option>
                      {uniqueSubjects.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="todo-list-header">
                <h2>Tasks</h2>
                <span className="todo-count">
                  {filteredTodos.length} of {todos.length} shown
                </span>
              </div>

              {filteredTodos.length === 0 ? (
                <p className="empty-state">
                  No tasks match these filters yet. Create a task or change your filters.
                </p>
              ) : (
                <ul className="todo-list">
                  {filteredTodos.map((todo) => {
                    const isOverdue =
                      !todo.completed &&
                      todo.dueDate &&
                      new Date(todo.dueDate) < new Date(new Date().toDateString())

                    return (
                      <li key={todo.id} className={`todo-item ${todo.completed ? 'done' : ''}`}>
                        <div className="todo-main">
                          <label className="checkbox-wrapper">
                            <input
                              type="checkbox"
                              checked={todo.completed}
                              onChange={() => toggleTodo(todo.id)}
                            />
                            <span className="checkbox-custom" />
                          </label>
                          <div className="todo-content">
                            <div className="todo-title-row">
                              <span className="todo-title">{todo.title}</span>
                              <span className={`badge badge-${todo.priority}`}>
                                {todo.priority.toUpperCase()}
                              </span>
                            </div>
                            {todo.subject && (
                              <div className="todo-subject-row">
                                <span className="meta-pill meta-subject">{todo.subject}</span>
                                <span className="meta-pill meta-category">
                                  {todo.category === 'study'
                                    ? 'Study'
                                    : todo.category === 'assignment'
                                      ? 'Assignment'
                                      : todo.category === 'exam'
                                        ? 'Exam / test'
                                        : 'Other'}
                                </span>
                              </div>
                            )}
                            {todo.description && (
                              <p className="todo-description">{todo.description}</p>
                            )}
                            <div className="todo-meta">
                              {todo.dueDate && (
                                <span className={`meta-pill ${isOverdue ? 'meta-overdue' : ''}`}>
                                  Due {new Date(todo.dueDate).toLocaleDateString()}
                                </span>
                              )}
                              <span className="meta-pill">
                                Created {new Date(todo.createdAt).toLocaleDateString()}
                              </span>
                              {todo.completedAt && (
                                <span className="meta-pill">
                                  Completed {new Date(todo.completedAt).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="icon-button danger"
                          onClick={() => deleteTodo(todo.id)}
                        >
                          ✕
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>

          <div className="right-column">
            <section className="card">
              <h2>Progress overview</h2>
              <p className="motivation-text">{motivationMessage}</p>
              <div className="stats-row">
                <div className="stat">
                  <span className="stat-label">Total tasks</span>
                  <span className="stat-value">{stats.total}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Completed</span>
                  <span className="stat-value stat-success">{stats.completed}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Pending</span>
                  <span className="stat-value stat-pending">{stats.pending}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Success ratio</span>
                  <span className="stat-value">{stats.successRatio}%</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Tasks due today</span>
                  <span className="stat-value">{stats.tasksToday}</span>
                </div>
              </div>

              <div className="charts-grid">
                <div className="chart-card">
                  <h3>Completion split (done vs pending)</h3>
                  <p className="chart-help">
                    Green part = jo kaam ho chuka hai, orange part = jo abhi baaki hai.
                  </p>
                  <Doughnut data={doughnutData} options={doughnutOptions as any} />
                </div>
                <div className="chart-card">
                  <h3>Priority wise tasks (kitna kaam hai)</h3>
                  <p className="chart-help">
                    Blue bar = total kaam, green bar = jo complete ho chuka hai (Low / Medium / High).
                  </p>
                  <Bar data={barData} options={barOptions as any} />
                </div>
              </div>
            </section>

            <section className="card">
              <h2>Reminders</h2>
              {!remindersEnabled && (
                <p className="reminder-hint">
                  Turn on <strong>Enable reminder alerts</strong> (top right) to also get browser
                  notifications for overdue / today&apos;s tasks.
                </p>
              )}
              {overdueTodos.length === 0 && todayTodos.length === 0 ? (
                <p className="empty-state">No urgent tasks right now. You are all caught up 🎉</p>
              ) : (
                <div className="reminder-columns">
                  <div className="reminder-column">
                    <h3>Overdue (missed)</h3>
                    {overdueTodos.length === 0 ? (
                      <p className="reminder-empty">No overdue tasks.</p>
                    ) : (
                      <ul className="reminder-list">
                        {overdueTodos.slice(0, 5).map((t) => (
                          <li key={t.id} className="reminder-item">
                            <div className="reminder-title">{t.title}</div>
                            <div className="reminder-meta">
                              {t.subject && <span>{t.subject}</span>}
                              {t.dueDate && (
                                <span>Due {new Date(t.dueDate).toLocaleDateString()}</span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="reminder-column">
                    <h3>Due today</h3>
                    {todayTodos.length === 0 ? (
                      <p className="reminder-empty">No tasks due today.</p>
                    ) : (
                      <ul className="reminder-list">
                        {todayTodos.slice(0, 5).map((t) => (
                          <li key={t.id} className="reminder-item">
                            <div className="reminder-title">{t.title}</div>
                            <div className="reminder-meta">
                              {t.subject && <span>{t.subject}</span>}
                              {t.dueDate && (
                                <span>Due {new Date(t.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
