import { useCallback, useEffect, useMemo, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const ACTIVE_USER_KEY = 'expensify_activeUser'

const NAV_TABS = ['Dashboard', 'Expenses', 'Budgets', 'Trends', 'Reports']
const CATEGORIES = ['Food', 'Travel', 'Shopping', 'Bills', 'Other']
const FILTER_OPTIONS = ['All', ...CATEGORIES]
const PERIOD_OPTIONS = ['Month', 'Quarter', 'Year', 'All Time']

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const CATEGORY_CARDS = [
  { key: 'Food', label: 'Food & Dining', icon: 'basket' },
  { key: 'Travel', label: 'Travel', icon: 'plane' },
  { key: 'Shopping', label: 'Shopping', icon: 'bag' },
  { key: 'Bills', label: 'Bills & Other', icon: 'ticket', includeOther: true },
]

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function formatInr(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return inrFormatter.format(0)
  return inrFormatter.format(num)
}

function formatDate(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Recently'
  return dateFormatter.format(d)
}

function formatDisplayName(name) {
  const trimmed = String(name || '').trim()
  if (!trimmed) return 'User'
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

function toDateInputValue(iso) {
  const d = iso ? new Date(iso) : new Date()
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10)
  return d.toISOString().slice(0, 10)
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(ACTIVE_USER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed.id === 'string' && typeof parsed.name === 'string') {
      return parsed
    }
  } catch {
    // Ignore storage errors
  }
  return null
}

function readUserNumber(userId, suffix) {
  if (!userId) return 0
  try {
    const val = Number(localStorage.getItem(`expensify_${suffix}_${userId}`))
    if (Number.isFinite(val) && val > 0) return val
  } catch {
    // Ignore storage errors
  }
  return 0
}

function writeUserNumber(userId, suffix, value) {
  if (!userId) return
  try {
    localStorage.setItem(`expensify_${suffix}_${userId}`, String(value))
  } catch {
    // Ignore storage errors
  }
}

function escapeCsvCell(value) {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function ArrowUpRightIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17 17 7" />
      <path d="M7 7h10v10" />
    </svg>
  )
}

function ArrowDownRightIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m7 7 10 10" />
      <path d="M17 7v10H7" />
    </svg>
  )
}

function ChevronDownIcon({ className = 'h-3 w-3' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

function ExportArrowIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 17V5" />
      <path d="m6 11 6-6 6 6" />
      <path d="M5 20h14" />
    </svg>
  )
}

function LockIcon({ className = 'h-3 w-3' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

function CategoryGlyph({ type, className = 'h-5 w-5' }) {
  switch (type) {
    case 'cart':
    case 'basket':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="9" cy="20" r="1.2" />
          <circle cx="17" cy="20" r="1.2" />
          <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.4-1.1L21 7H6.2" />
        </svg>
      )
    case 'router':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="14" width="18" height="6" rx="2" />
          <path d="M7 17h.01" />
          <path d="M11 17h.01" />
          <path d="M12 10v4" />
          <path d="M8.5 7.5a5 5 0 0 1 7 0" />
          <path d="M6 5a8.5 8.5 0 0 1 12 0" />
        </svg>
      )
    case 'wallet':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5" />
          <path d="M16 13h5" />
        </svg>
      )
    case 'plane':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
        </svg>
      )
    case 'bag':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 7h12l1 13H5L6 7z" />
          <path d="M9 7V6a3 3 0 0 1 6 0v1" />
        </svg>
      )
    case 'ticket':
    default:
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 0 0 4v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a2 2 0 0 0 0-4V9z" />
          <path d="M13 7v10" />
        </svg>
      )
  }
}

function getIconForCategory(category) {
  if (category === 'Food') return 'cart'
  if (category === 'Travel') return 'plane'
  if (category === 'Shopping') return 'bag'
  if (category === 'Bills') return 'router'
  return 'wallet'
}

function App() {
  const [currentUser, setCurrentUser] = useState(readStoredUser)
  const [savedUsers, setSavedUsers] = useState([])
  const [loginModalOpen, setLoginModalOpen] = useState(() => !readStoredUser())
  const [loginUsername, setLoginUsername] = useState('')
  const [loginPin, setLoginPin] = useState('')
  const [loginError, setLoginError] = useState(null)
  const [isLoggingIn, setIsLoggingIn] = useState(false)

  const [activeTab, setActiveTab] = useState('Dashboard')
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(() => Boolean(readStoredUser()))
  const [error, setError] = useState(null)

  const [selectedPeriod, setSelectedPeriod] = useState('Month')
  const [selectedMonthOverride, setSelectedMonthOverride] = useState(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  const [totalBudget, setTotalBudget] = useState(() => {
    const u = readStoredUser()
    return u ? readUserNumber(u.id, 'budget') : 0
  })
  const [spendingLimit, setSpendingLimit] = useState(() => {
    const u = readStoredUser()
    return u ? readUserNumber(u.id, 'limit') : 0
  })

  // Search, category filter, sort
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')

  // Expense modal (Add / Edit)
  const [expenseModalOpen, setExpenseModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [expenseDate, setExpenseDate] = useState(() => toDateInputValue())
  const [formError, setFormError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingIds, setDeletingIds] = useState({})

  // Budget modal
  const [budgetModalOpen, setBudgetModalOpen] = useState(false)
  const [budgetDraft, setBudgetDraft] = useState('')
  const [limitDraft, setLimitDraft] = useState('')
  const [budgetError, setBudgetError] = useState(null)

  const [{ currentYear, currentMonth, currentQuarter }] = useState(() => {
    const d = new Date()
    return {
      currentYear: d.getFullYear(),
      currentMonth: d.getMonth(),
      currentQuarter: Math.floor(d.getMonth() / 3),
    }
  })

  const fetchSavedUsers = useCallback(async (signal) => {
    try {
      const res = await fetch(`${API_URL}/api/auth/users`, { signal })
      if (!res.ok) return []
      const data = await res.json()
      return Array.isArray(data) ? data : []
    } catch {
      return []
    }
  }, [])

  const fetchUserExpenses = useCallback(async (userId, signal) => {
    if (!userId) return []
    const res = await fetch(`${API_URL}/api/expenses?userId=${encodeURIComponent(userId)}`, { signal })
    if (!res.ok) {
      throw new Error(`Failed to load expenses (HTTP ${res.status})`)
    }
    const data = await res.json()
    return Array.isArray(data) ? data : []
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchSavedUsers(controller.signal).then(setSavedUsers)
    return () => controller.abort()
  }, [fetchSavedUsers])

  useEffect(() => {
    if (!currentUser?.id) return
    const controller = new AbortController()
    fetchUserExpenses(currentUser.id, controller.signal)
      .then((data) => {
        setExpenses(data)
        setError(null)
        setLoading(false)
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setError(err.message || 'Unable to connect to the backend.')
        setLoading(false)
      })
    return () => controller.abort()
  }, [currentUser?.id, fetchUserExpenses])

  const activeUserId = currentUser?.id || ''

  const refreshExpenses = useCallback(async () => {
    if (!activeUserId) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchUserExpenses(activeUserId)
      setExpenses(data)
    } catch (err) {
      setError(err.message || 'Unable to connect to the backend.')
    } finally {
      setLoading(false)
    }
  }, [activeUserId, fetchUserExpenses])

  async function completeLogin(usernameValue, pinValue = '') {
    setLoginError(null)
    const trimmed = usernameValue.trim()
    if (!trimmed) {
      setLoginError('Please enter your name or username.')
      return
    }

    setIsLoggingIn(true)
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmed, pin: pinValue.trim() }),
      })
      const payload = await res.json().catch(() => ({}))
      if (res.status === 404) {
        throw new Error(
          'Backend needs a restart for login. Stop and re-run "node server.js" in backend/.',
        )
      }
      if (!res.ok) {
        throw new Error(payload.error || `Sign in failed (HTTP ${res.status})`)
      }

      try {
        localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(payload))
      } catch {
        // Ignore storage errors
      }

      setLoading(true)
      setCurrentUser(payload)
      setTotalBudget(readUserNumber(payload.id, 'budget'))
      setSpendingLimit(readUserNumber(payload.id, 'limit'))
      setSelectedMonthOverride(null)
      setLoginModalOpen(false)
      setLoginUsername('')
      setLoginPin('')

      const updatedUsers = await fetchSavedUsers()
      setSavedUsers(updatedUsers)
    } catch (err) {
      setLoginError(err.message || 'Unable to sign in.')
    } finally {
      setIsLoggingIn(false)
    }
  }

  function handleLoginSubmit(e) {
    e.preventDefault()
    completeLogin(loginUsername, loginPin)
  }

  function handleLogout() {
    try {
      localStorage.removeItem(ACTIVE_USER_KEY)
    } catch {
      // Ignore storage errors
    }
    setCurrentUser(null)
    setExpenses([])
    setTotalBudget(0)
    setSpendingLimit(0)
    setSelectedMonthOverride(null)
    setNotificationsOpen(false)
    setLoginError(null)
    setLoginModalOpen(true)
  }

  const monthlyChartData = useMemo(() => {
    const totals = Array(12).fill(0)
    for (const item of expenses) {
      const d = new Date(item.date)
      if (Number.isNaN(d.getTime()) || d.getFullYear() !== currentYear) continue
      const val = Number(item.amount)
      if (Number.isFinite(val)) {
        totals[d.getMonth()] += val
      }
    }

    const maxMonth = Math.max(...totals, 0)
    return MONTH_SHORT.map((key, idx) => {
      const total = totals[idx]
      const pct = maxMonth > 0 ? Math.max(18, Math.round((total / maxMonth) * 92)) : 0
      return {
        index: idx,
        key,
        label: `${MONTH_NAMES[idx]} ${currentYear}`,
        amount: total,
        bars:
          total > 0
            ? [Math.max(16, Math.round(pct * 0.72)), pct, Math.max(16, Math.round(pct * 0.86))]
            : [20, 30, 24],
        hasData: total > 0,
      }
    })
  }, [expenses, currentYear])

  const defaultActiveMonthIndex = useMemo(() => {
    if (monthlyChartData[currentMonth]?.hasData) return currentMonth
    for (let i = 11; i >= 0; i -= 1) {
      if (monthlyChartData[i]?.hasData) return i
    }
    return currentMonth
  }, [monthlyChartData, currentMonth])

  const activeMonthIndex = selectedMonthOverride ?? defaultActiveMonthIndex
  const activeMonth = monthlyChartData[activeMonthIndex] || monthlyChartData[currentMonth]

  const periodStats = useMemo(() => {
    let currentSum = 0
    let previousSum = 0

    for (const item of expenses) {
      const val = Number(item.amount)
      if (!Number.isFinite(val)) continue
      const d = new Date(item.date)
      if (Number.isNaN(d.getTime())) continue

      const y = d.getFullYear()
      const m = d.getMonth()
      const q = Math.floor(m / 3)

      if (selectedPeriod === 'All Time') {
        currentSum += val
      } else if (selectedPeriod === 'Year') {
        if (y === currentYear) currentSum += val
        else if (y === currentYear - 1) previousSum += val
      } else if (selectedPeriod === 'Quarter') {
        const prevQ = currentQuarter === 0 ? 3 : currentQuarter - 1
        const prevQYear = currentQuarter === 0 ? currentYear - 1 : currentYear
        if (y === currentYear && q === currentQuarter) currentSum += val
        else if (y === prevQYear && q === prevQ) previousSum += val
      } else {
        const prevM = currentMonth === 0 ? 11 : currentMonth - 1
        const prevMYear = currentMonth === 0 ? currentYear - 1 : currentYear
        if (y === currentYear && m === currentMonth) currentSum += val
        else if (y === prevMYear && m === prevM) previousSum += val
      }
    }

    let trendText = 'No spending yet'
    let trendDirection = 'neutral'
    if (selectedPeriod === 'All Time') {
      trendText = currentSum > 0 ? `${expenses.length} total entries` : 'No spending yet'
      trendDirection = currentSum > 0 ? 'up' : 'neutral'
    } else if (previousSum > 0) {
      const diffPct = ((currentSum - previousSum) / previousSum) * 100
      const sign = diffPct >= 0 ? '+' : ''
      trendText = `${sign}${diffPct.toFixed(1)}% vs prev`
      trendDirection = diffPct >= 0 ? 'up' : 'down'
    } else if (currentSum > 0) {
      trendText = `Active this ${selectedPeriod.toLowerCase()}`
      trendDirection = 'up'
    }

    return { total: currentSum, trendText, trendDirection }
  }, [expenses, selectedPeriod, currentYear, currentMonth, currentQuarter])

  const liveTotal = useMemo(
    () =>
      expenses.reduce((sum, item) => {
        const val = Number(item.amount)
        return sum + (Number.isFinite(val) ? val : 0)
      }, 0),
    [expenses],
  )

  const currentMonthTotal = monthlyChartData[currentMonth]?.amount || 0

  const visibleExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = expenses.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory
      const textMatch = !q || String(item.title || '').toLowerCase().includes(q)
      return catMatch && textMatch
    })
    return [...filtered].sort((a, b) => {
      if (sortBy === 'highest') return Number(b.amount) - Number(a.amount)
      if (sortBy === 'lowest') return Number(a.amount) - Number(b.amount)
      const diff = new Date(b.date).getTime() - new Date(a.date).getTime()
      if (diff !== 0) return diff
      return Number(b.id) - Number(a.id)
    })
  }, [expenses, selectedCategory, searchQuery, sortBy])

  const filteredLiveTotal = useMemo(
    () =>
      visibleExpenses.reduce((sum, item) => {
        const val = Number(item.amount)
        return sum + (Number.isFinite(val) ? val : 0)
      }, 0),
    [visibleExpenses],
  )

  const categoryStats = useMemo(() => {
    const sums = Object.fromEntries(CATEGORIES.map((c) => [c, 0]))
    for (const item of expenses) {
      const val = Number(item.amount)
      if (!Number.isFinite(val)) continue
      const key = CATEGORIES.includes(item.category) ? item.category : 'Other'
      sums[key] += val
    }

    return CATEGORY_CARDS.map((card) => {
      const amountSum = card.includeOther ? sums.Bills + sums.Other : sums[card.key]
      const sharePct = liveTotal > 0 ? (amountSum / liveTotal) * 100 : 0
      return {
        ...card,
        amount: amountSum,
        sharePct,
      }
    })
  }, [expenses, liveTotal])

  const remainingBudget = totalBudget > 0 ? totalBudget - currentMonthTotal : 0
  const budgetUsedPct =
    totalBudget > 0 ? Math.min(100, Math.max(0, (currentMonthTotal / totalBudget) * 100)) : 0

  function openAddExpenseModal() {
    if (!currentUser) {
      setLoginModalOpen(true)
      return
    }
    setEditingId(null)
    setTitle('')
    setAmount('')
    setCategory('Food')
    setExpenseDate(toDateInputValue())
    setFormError(null)
    setExpenseModalOpen(true)
  }

  function openEditExpenseModal(item) {
    setEditingId(item.id)
    setTitle(item.title)
    setAmount(String(item.amount))
    setCategory(CATEGORIES.includes(item.category) ? item.category : 'Other')
    setExpenseDate(toDateInputValue(item.date))
    setFormError(null)
    setExpenseModalOpen(true)
  }

  function openBudgetModal() {
    if (!currentUser) {
      setLoginModalOpen(true)
      return
    }
    setBudgetDraft(totalBudget > 0 ? String(totalBudget) : '')
    setLimitDraft(spendingLimit > 0 ? String(spendingLimit) : '')
    setBudgetError(null)
    setBudgetModalOpen(true)
  }

  async function handleSubmitExpense(e) {
    e.preventDefault()
    if (!currentUser?.id) {
      setLoginModalOpen(true)
      return
    }
    setFormError(null)

    const trimmed = title.trim()
    const parsedAmount = Number(amount)
    if (!trimmed) {
      setFormError('Please enter an expense title.')
      return
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Please enter a positive amount.')
      return
    }

    setIsSubmitting(true)
    const isEdit = Boolean(editingId)
    const url = isEdit
      ? `${API_URL}/api/expenses/${encodeURIComponent(editingId)}?userId=${encodeURIComponent(currentUser.id)}`
      : `${API_URL}/api/expenses`
    const method = isEdit ? 'PUT' : 'POST'

    try {
      const bodyPayload = {
        userId: currentUser.id,
        title: trimmed,
        amount: parsedAmount,
        category,
      }
      if (!isEdit && expenseDate) {
        bodyPayload.date = new Date(`${expenseDate}T12:00:00`).toISOString()
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(payload.error || `Request failed (HTTP ${res.status})`)
      }
      if (isEdit) {
        setExpenses((prev) => prev.map((it) => (it.id === editingId ? payload : it)))
      } else {
        setExpenses((prev) => [payload, ...prev])
      }
      setExpenseModalOpen(false)
      setEditingId(null)
      setTitle('')
      setAmount('')
    } catch (err) {
      setFormError(err.message || 'Unable to save expense.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDeleteExpense(id) {
    if (!currentUser?.id) return
    setDeletingIds((prev) => ({ ...prev, [id]: true }))
    try {
      const res = await fetch(
        `${API_URL}/api/expenses/${encodeURIComponent(id)}?userId=${encodeURIComponent(currentUser.id)}`,
        { method: 'DELETE' },
      )
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}))
        throw new Error(payload.error || `Failed to delete (HTTP ${res.status})`)
      }
      setExpenses((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      setError(err.message || 'Failed to delete expense.')
    } finally {
      setDeletingIds((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
  }

  function handleSaveBudget(e) {
    e.preventDefault()
    if (!currentUser?.id) return
    const nextBudget = Number(budgetDraft)
    const nextLimit = limitDraft.trim() === '' ? 0 : Number(limitDraft)

    if (!Number.isFinite(nextBudget) || nextBudget <= 0) {
      setBudgetError('Total budget must be a positive amount.')
      return
    }
    if (!Number.isFinite(nextLimit) || nextLimit < 0) {
      setBudgetError('Spending limit cannot be negative.')
      return
    }

    setTotalBudget(nextBudget)
    setSpendingLimit(nextLimit)
    writeUserNumber(currentUser.id, 'budget', nextBudget)
    writeUserNumber(currentUser.id, 'limit', nextLimit)
    setBudgetModalOpen(false)
  }

  function handleClearBudget() {
    if (!currentUser?.id) return
    setTotalBudget(0)
    setSpendingLimit(0)
    writeUserNumber(currentUser.id, 'budget', 0)
    writeUserNumber(currentUser.id, 'limit', 0)
    setBudgetModalOpen(false)
  }

  function handleExportCsv() {
    if (visibleExpenses.length === 0) return
    const headers = ['Title', 'Category', 'Amount (INR)', 'Date']
    const rows = visibleExpenses.map((item) => [
      escapeCsvCell(item.title),
      escapeCsvCell(item.category),
      escapeCsvCell(Number(item.amount).toFixed(2)),
      escapeCsvCell(formatDate(item.date)),
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${currentUser?.id || 'expenses'}-expenses.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  function cyclePeriod() {
    const nextIndex = (PERIOD_OPTIONS.indexOf(selectedPeriod) + 1) % PERIOD_OPTIONS.length
    setSelectedPeriod(PERIOD_OPTIONS[nextIndex])
  }

  function swapBudgetAndLimit() {
    if (!currentUser?.id || (totalBudget === 0 && spendingLimit === 0)) {
      openBudgetModal()
      return
    }
    const nextB = spendingLimit
    const nextL = totalBudget
    setTotalBudget(nextB)
    setSpendingLimit(nextL)
    writeUserNumber(currentUser.id, 'budget', nextB)
    writeUserNumber(currentUser.id, 'limit', nextL)
  }

  const notificationItems = useMemo(() => {
    const items = []
    if (!currentUser) {
      items.push('Sign in to save and sync your personal expenses.')
    } else {
      items.push(
        `Signed in as ${formatDisplayName(currentUser.name)} (${expenses.length} expense${expenses.length === 1 ? '' : 's'} saved).`,
      )
      if (totalBudget === 0) {
        items.push('No monthly budget set yet — click Add Budget to set one.')
      } else if (remainingBudget < 0) {
        items.push(`Monthly budget exceeded by ${formatInr(Math.abs(remainingBudget))}.`)
      } else {
        items.push(`Remaining monthly budget: ${formatInr(remainingBudget)}.`)
      }
    }
    return items
  }, [currentUser, expenses.length, totalBudget, remainingBudget])

  return (
    <div className="min-h-screen bg-[#FAF8F5] bg-[radial-gradient(ellipse_at_top_right,_rgba(255,107,53,0.07),_transparent_45%),radial-gradient(ellipse_at_bottom_left,_rgba(26,26,26,0.03),_transparent_50%)] font-sans text-[#1A1A1A] antialiased">
      {/* Top Navigation Bar — Transparent on warm canvas, reference-styled center white pill dock */}
      <nav
        aria-label="Primary navigation"
        className="sticky top-0 z-40 flex w-full flex-wrap items-center justify-between gap-2.5 bg-[#FAF8F5]/95 px-3 py-3 backdrop-blur-md sm:gap-3 sm:px-6 sm:py-4 md:grid md:grid-cols-3 md:items-center"
      >
          {/* Left: Brand Logo (E + Expensify) */}
          <button
            type="button"
            onClick={() => setActiveTab('Dashboard')}
            className="flex cursor-pointer items-center gap-2.5 text-left transition hover:opacity-85 sm:gap-3 md:justify-self-start"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2B2B2B] to-[#111111] text-sm font-extrabold tracking-tight text-white shadow-sm sm:h-10 sm:w-10 sm:rounded-2xl">
              E
            </span>
            <span className="text-base font-bold tracking-tight text-[#1A1A1A] sm:text-lg">
              Expensify
            </span>
          </button>

          {/* Center: Pure White Pill Dock floating on warm canvas (single horizontal swipeable row on phones) */}
          <div className="no-scrollbar order-3 flex w-full flex-nowrap items-center justify-start gap-1 overflow-x-auto rounded-full bg-white p-1 shadow-[0_8px_28px_rgba(26,26,26,0.05)] ring-1 ring-[#1A1A1A]/5 sm:justify-center sm:p-1.5 md:order-2 md:w-auto md:justify-self-center">
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 sm:px-5 sm:py-2 sm:text-sm ${
                    active
                      ? 'bg-[#111111] text-white shadow-[0_4px_14px_rgba(0,0,0,0.2)]'
                      : 'text-[#1A1A1A]/75 hover:bg-[#FAF8F5] hover:text-[#1A1A1A]'
                  }`}
                >
                  {tab}
                </button>
              )
            })}
          </div>

          {/* Right: Quick User Login/Switch + Notification Bell at far right */}
          <div className="relative order-2 flex items-center gap-2 sm:gap-2.5 md:order-3 md:justify-self-end">
            {currentUser ? (
              <div className="flex items-center gap-1.5 rounded-full bg-white py-1 pl-3 pr-1 shadow-[0_4px_16px_rgba(26,26,26,0.05)] ring-1 ring-[#1A1A1A]/5 sm:gap-2 sm:py-1.5 sm:pl-4 sm:pr-1.5">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <button
                  type="button"
                  onClick={() => {
                    setLoginError(null)
                    setLoginModalOpen(true)
                  }}
                  title="Switch user"
                  className="max-w-[84px] cursor-pointer truncate text-xs font-semibold text-[#1A1A1A] transition hover:text-[#E84A1A] sm:max-w-none"
                >
                  {formatDisplayName(currentUser.name)}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="cursor-pointer rounded-full bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-semibold text-[#1A1A1A]/75 transition hover:bg-[#111111] hover:text-white sm:px-3"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLoginError(null)
                  setLoginModalOpen(true)
                }}
                className="cursor-pointer rounded-full bg-[#111111] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-black sm:px-5 sm:py-2.5"
              >
                Login
              </button>
            )}

            {/* Notification Bell on the far right */}
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#1A1A1A] shadow-[0_4px_16px_rgba(26,26,26,0.05)] ring-1 ring-[#1A1A1A]/5 transition hover:bg-[#FAF8F5] sm:h-11 sm:w-11"
            >
              <svg
                className="h-4.5 w-4.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {(remainingBudget < 0 || !currentUser || expenses.length > 0) && (
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-12 z-30 w-[min(19rem,calc(100vw-1.5rem))] rounded-3xl border border-[#1A1A1A]/8 bg-white p-4 shadow-[0_20px_50px_rgba(26,26,26,0.14)] sm:top-13">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/55">
                    Notifications
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    className="cursor-pointer text-xs font-medium text-[#1A1A1A]/50 hover:text-[#1A1A1A]"
                  >
                    Close
                  </button>
                </div>
                <ul className="space-y-2 text-xs text-[#1A1A1A]/80">
                  {notificationItems.map((msg, idx) => (
                    <li key={idx} className="rounded-2xl bg-[#FAF8F5] p-3 leading-relaxed">
                      {msg}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
      </nav>

      <main className="w-full px-3 py-4 sm:px-6 sm:py-6">
        {/* Welcome Hero & Action Bar */}
        <section className="mb-5 flex flex-col justify-between gap-3.5 sm:mb-6 sm:flex-row sm:items-center sm:gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1A1A1A] sm:text-3xl lg:text-4xl">
              Welcome Back, {currentUser ? formatDisplayName(currentUser.name) : 'User'}!
            </h1>
            <p className="mt-1 text-xs font-medium text-[#1A1A1A]/55 sm:mt-1.5 sm:text-sm lg:text-base">
              Take control of your finances with real-time insights
            </p>
          </div>

          <div className="flex w-full items-center gap-2.5 sm:w-auto sm:gap-3">
            {error && (
              <button
                type="button"
                onClick={refreshExpenses}
                className="cursor-pointer rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20"
              >
                Retry Sync
              </button>
            )}
            <button
              type="button"
              onClick={openAddExpenseModal}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#1A1A1A] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_25px_rgba(26,26,26,0.18)] transition duration-200 hover:-translate-y-0.5 hover:bg-black sm:flex-none"
            >
              <span className="text-base leading-none">+</span>
              Add Expense
            </button>
          </div>
        </section>

        {activeTab === 'Dashboard' && (
          <>
            {/* Double Gradient Feature Cards */}
            <section
              aria-label="Financial overview cards"
              className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2"
            >
              {/* Left Card: Monthly Overview */}
              <div className="relative flex flex-col justify-between overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#FF7542] via-[#E84A1A] to-[#A31900] p-4 text-white shadow-[0_24px_50px_-12px_rgba(179,29,0,0.42)] ring-1 ring-inset ring-white/20 transition duration-300 hover:-translate-y-0.5 sm:rounded-[2rem] sm:p-7">
                <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-white/12 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-16 left-10 h-40 w-40 rounded-full bg-amber-300/15 blur-2xl" />

                <div className="relative">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold tracking-tight text-white/95 sm:text-base">
                      Monthly Overview
                    </span>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={cyclePeriod}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md transition hover:bg-white/25 sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs"
                      >
                        {selectedPeriod}
                        <ChevronDownIcon className="h-3.5 w-3.5 opacity-85" />
                      </button>
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        disabled={visibleExpenses.length === 0}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-45 sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs"
                      >
                        <ExportArrowIcon className="h-3.5 w-3.5" />
                        Export
                      </button>
                    </div>
                  </div>

                  {/* Big Real Number */}
                  <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-5 sm:gap-3">
                    <p className="text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl lg:text-4xl">
                      {formatInr(periodStats.total)}
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md sm:px-3 sm:text-xs">
                      {periodStats.trendDirection === 'up' && (
                        <ArrowUpRightIcon className="h-3.5 w-3.5 text-emerald-200" />
                      )}
                      {periodStats.trendDirection === 'down' && (
                        <ArrowDownRightIcon className="h-3.5 w-3.5 text-rose-200" />
                      )}
                      {periodStats.trendText}
                    </span>
                  </div>
                </div>

                {/* Real 12-Month Vertical Bar Chart + Crisp Floating White Tooltip */}
                <div className="relative mt-8 pt-12 sm:mt-11">
                  {/* Subtle horizontal chart gridlines */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-7 flex flex-col gap-7 opacity-15">
                    <div className="h-px w-full bg-white" />
                    <div className="h-px w-full bg-white" />
                    <div className="h-px w-full bg-white" />
                  </div>

                  {/* Floating White Tooltip (single-line label, safely clamped inside mobile viewport) */}
                  <div
                    className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-2xl bg-white px-3 py-1.5 text-[#1A1A1A] shadow-[0_14px_30px_rgba(0,0,0,0.22)] ring-1 ring-black/5 transition-all duration-300 sm:px-3.5 sm:py-2"
                    style={{
                      left: `${Math.min(76, Math.max(24, ((activeMonthIndex + 0.5) / 12) * 100))}%`,
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold tracking-tight tabular-nums sm:text-sm">
                        {formatInr(activeMonth.amount)}
                      </span>
                      <span
                        className={`inline-flex h-4 w-4 items-center justify-center rounded-full ${
                          activeMonth.amount > 0
                            ? 'bg-emerald-500/15 text-emerald-600'
                            : 'bg-slate-200/80 text-slate-500'
                        }`}
                      >
                        <ArrowUpRightIcon className="h-2.5 w-2.5" />
                      </span>
                    </div>
                    <p className="text-[10px] font-medium text-[#1A1A1A]/55 sm:text-[11px]">
                      for {activeMonth.label}
                    </p>
                    <span className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-white" />
                  </div>

                  <div className="relative grid grid-cols-12 items-end gap-0.5 pt-4 sm:gap-1.5">
                    {monthlyChartData.map((month, idx) => {
                      const isActive = idx === activeMonthIndex
                      return (
                        <button
                          key={month.key}
                          type="button"
                          onMouseEnter={() => setSelectedMonthOverride(idx)}
                          onClick={() => setSelectedMonthOverride(idx)}
                          aria-label={`${month.label}: ${formatInr(month.amount)}`}
                          className="group flex cursor-pointer flex-col items-center gap-1.5 focus:outline-none sm:gap-2"
                        >
                          <div className="flex h-20 w-full items-end justify-center gap-[2px] sm:h-24 sm:gap-[3px]">
                            {month.bars.map((heightPct, barIdx) => (
                              <span
                                key={`${month.key}-${barIdx}`}
                                className={`w-1 rounded-full transition-all duration-200 sm:w-1.5 ${
                                  isActive
                                    ? month.hasData
                                      ? 'bg-white shadow-[0_0_12px_rgba(255,255,255,0.55)]'
                                      : 'bg-white/70'
                                    : month.hasData
                                      ? 'bg-white/45 group-hover:bg-white/80'
                                      : 'bg-white/18 group-hover:bg-white/40'
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            ))}
                          </div>
                          <span
                            className={`text-[9px] font-semibold transition sm:text-[10px] ${
                              isActive ? 'text-white' : 'text-white/60 group-hover:text-white/95'
                            }`}
                          >
                            {month.key}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Right Card: Total Budget & Layered Card */}
              <div className="relative flex flex-col justify-between overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#FF7542] via-[#E84A1A] to-[#A31900] p-4 text-white shadow-[0_24px_50px_-12px_rgba(179,29,0,0.42)] ring-1 ring-inset ring-white/20 transition duration-300 hover:-translate-y-0.5 sm:rounded-[2rem] sm:p-7">
                <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

                <div className="relative">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold tracking-tight text-white/95 sm:text-base">
                      Total Budget
                    </span>
                    <button
                      type="button"
                      onClick={openBudgetModal}
                      aria-label="Set budget and limit"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/15 text-lg font-medium text-white backdrop-blur-md transition hover:bg-white/25 sm:h-9 sm:w-9"
                    >
                      +
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-5 sm:gap-3">
                    <p className="text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl lg:text-4xl">
                      {formatInr(totalBudget)}
                    </p>
                    <span className="inline-flex items-center rounded-full border border-white/10 bg-[#1A1A1A]/35 px-3 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-md sm:px-3.5 sm:py-1.5 sm:text-xs">
                      Limit: {formatInr(spendingLimit)}
                    </span>
                  </div>

                  {/* Subtle Budget Utilization Bar */}
                  {totalBudget > 0 && (
                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-medium text-white/80">
                        <span>{budgetUsedPct.toFixed(0)}% of budget used this month</span>
                        <span className="shrink-0">{formatInr(currentMonthTotal)} spent</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/20">
                        <div
                          className="h-full rounded-full bg-white transition-all duration-300"
                          style={{ width: `${budgetUsedPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Inline Action Capsules */}
                  <div className="mt-5 flex items-center">
                    <button
                      type="button"
                      onClick={openAddExpenseModal}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-2.5 text-xs font-semibold text-[#1A1A1A] shadow-[0_8px_20px_rgba(0,0,0,0.12)] transition hover:bg-[#FAF8F5] sm:gap-2 sm:px-4 sm:py-3 sm:text-sm"
                    >
                      Add Expense
                      <ArrowUpRightIcon className="h-3.5 w-3.5 text-[#E84A1A]" />
                    </button>

                    <button
                      type="button"
                      onClick={swapBudgetAndLimit}
                      title="Swap Budget & Limit"
                      aria-label="Swap budget and limit"
                      className="z-10 -mx-2.5 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-[#E84A1A] bg-[#1A1A1A] text-white shadow-lg transition hover:scale-105 sm:-mx-3 sm:h-10 sm:w-10"
                    >
                      <svg
                        className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M7 16V4m0 0L3 8m4-4 4 4" />
                        <path d="M17 8v12m0 0 4-4m-4 4-4-4" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={openBudgetModal}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-2.5 text-xs font-semibold text-[#1A1A1A] shadow-[0_8px_20px_rgba(0,0,0,0.12)] transition hover:bg-[#FAF8F5] sm:gap-2 sm:px-4 sm:py-3 sm:text-sm"
                    >
                      {totalBudget > 0 ? 'Edit Budget' : 'Add Budget'}
                      <ArrowDownRightIcon className="h-3.5 w-3.5 text-[#1A1A1A]/70" />
                    </button>
                  </div>
                </div>

                {/* Bottom Layered Virtual Spend Card */}
                <div className="relative mt-6 pt-3">
                  <div className="mx-3 -mb-3 h-5 rounded-t-2xl border border-b-0 border-white/20 bg-white/10 backdrop-blur-sm" />
                  <div className="relative overflow-hidden rounded-2xl border border-white/25 bg-gradient-to-br from-[#1A1A1A]/35 via-white/12 to-black/35 p-3.5 backdrop-blur-md sm:p-4">
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/20" />
                    <div className="relative flex flex-wrap items-center justify-between gap-2.5 sm:flex-nowrap sm:gap-3">
                      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                        {/* Metallic EMV Chip */}
                        <div className="flex h-6 w-8 shrink-0 items-center justify-center rounded-md border border-amber-200/40 bg-gradient-to-br from-amber-200/70 to-amber-400/50 sm:h-7 sm:w-9">
                          <div className="h-3 w-4 rounded-[2px] border border-amber-900/30 sm:h-3.5 sm:w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[9px] font-semibold uppercase tracking-[0.14em] text-white/75 sm:text-[10px] sm:tracking-[0.16em]">
                            {currentUser
                              ? `${formatDisplayName(currentUser.name)}'s Spend Card`
                              : 'Primary Spend Card'}
                          </p>
                          <p className="mt-1 font-mono text-xs font-semibold tracking-wider text-white sm:text-sm">
                            •••• 4242{' '}
                            <span className="ml-2 text-[11px] font-normal text-white/75 sm:ml-2.5 sm:text-xs">
                              08/32
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-base font-black italic tracking-tight text-white/95 sm:text-lg">
                          VISA
                        </span>
                        <p className="text-[10px] font-semibold text-white/85 sm:text-[11px]">
                          {totalBudget > 0 ? `Left: ${formatInr(remainingBudget)}` : 'No budget set'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Split Modern Footer Layout */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Lower Left: Recent Transactions */}
              <div className="rounded-3xl border border-[#1A1A1A]/6 bg-white p-4 shadow-[0_12px_35px_rgba(26,26,26,0.045)] sm:p-6 lg:col-span-7">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-[#1A1A1A]">
                      Recent Transactions
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-[#1A1A1A]/50">
                      {!currentUser
                        ? 'Login to view and save your personal expenses'
                        : loading
                          ? 'Loading your transactions...'
                          : `${expenses.length} transaction${expenses.length === 1 ? '' : 's'} for ${formatDisplayName(currentUser.name)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('Expenses')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FAF8F5] px-3.5 py-1.5 text-xs font-semibold text-[#1A1A1A]/75 transition hover:bg-[#1A1A1A] hover:text-white"
                  >
                    View All →
                  </button>
                </div>

                {loading ? (
                  <p className="py-10 text-center text-sm text-[#1A1A1A]/55">
                    Loading transactions...
                  </p>
                ) : expenses.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-[#1A1A1A]/12 bg-[#FAF8F5] px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-[#1A1A1A]">No transactions yet</p>
                    <p className="mt-1 text-xs text-[#1A1A1A]/55">
                      {currentUser
                        ? 'Click "+ Add Expense" to record your first transaction.'
                        : 'Sign in to start tracking your personal expenses.'}
                    </p>
                    <button
                      type="button"
                      onClick={openAddExpenseModal}
                      className="mt-4 cursor-pointer rounded-full bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-black"
                    >
                      {currentUser ? '+ Add Expense' : 'Login Now'}
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#1A1A1A]/6">
                    {expenses.slice(0, 5).map((tx) => {
                      const isDeleting = Boolean(deletingIds[tx.id])
                      return (
                        <li
                          key={tx.id}
                          className="-mx-2.5 flex flex-col justify-between gap-3 rounded-2xl px-2.5 py-3.5 transition hover:bg-[#FAF8F5]/85 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F3F1ED] text-[#1A1A1A] ring-1 ring-[#1A1A1A]/5">
                              <CategoryGlyph type={getIconForCategory(tx.category)} />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#1A1A1A]">
                                {tx.title}
                              </p>
                              <p className="truncate text-xs text-[#1A1A1A]/50">
                                {tx.category} • {formatDate(tx.date)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <span className="rounded-full bg-emerald-500/12 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                              Completed
                            </span>
                            <span className="min-w-[96px] text-right text-sm font-bold text-[#1A1A1A] tabular-nums">
                              -{formatInr(tx.amount)}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditExpenseModal(tx)}
                                className="cursor-pointer rounded-full bg-[#FAF8F5] px-2.5 py-1 text-xs font-semibold text-[#1A1A1A]/75 ring-1 ring-[#1A1A1A]/6 transition hover:bg-[#1A1A1A] hover:text-white"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteExpense(tx.id)}
                                disabled={isDeleting}
                                className="cursor-pointer rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                              >
                                {isDeleting ? '...' : 'Del'}
                              </button>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              {/* Lower Right: Categorized Spending */}
              <div className="rounded-3xl border border-[#1A1A1A]/6 bg-white p-4 shadow-[0_12px_35px_rgba(26,26,26,0.045)] sm:p-6 lg:col-span-5">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-lg font-bold tracking-tight text-[#1A1A1A]">
                    Categorized Spending
                  </h2>
                  <span className="rounded-full bg-[#FAF8F5] px-3 py-1 text-xs font-bold text-[#1A1A1A]/75 ring-1 ring-[#1A1A1A]/6 tabular-nums">
                    {formatInr(liveTotal)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {categoryStats.map((cat) => (
                    <div
                      key={cat.key}
                      onClick={() => {
                        setSelectedCategory(cat.key)
                        setActiveTab('Expenses')
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          setSelectedCategory(cat.key)
                          setActiveTab('Expenses')
                        }
                      }}
                      className="group cursor-pointer rounded-3xl border border-[#1A1A1A]/6 bg-[#FAF8F5] p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_12px_28px_rgba(26,26,26,0.08)]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1A1A1A] text-white shadow-xs transition duration-200 group-hover:bg-gradient-to-br group-hover:from-[#FF7542] group-hover:to-[#B31D00]">
                          <CategoryGlyph type={cat.icon} className="h-4 w-4" />
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#1A1A1A]/70 ring-1 ring-[#1A1A1A]/6 tabular-nums">
                          {cat.sharePct.toFixed(1)}%
                        </span>
                      </div>

                      <p className="mt-4 text-xs font-semibold text-[#1A1A1A]/55">{cat.label}</p>
                      <p className="mt-1 text-lg font-extrabold tracking-tight text-[#1A1A1A] tabular-nums">
                        {formatInr(cat.amount)}
                      </p>

                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1A1A1A]/8">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#FF7542] to-[#B31D00] transition-all duration-300"
                          style={{ width: `${Math.min(100, cat.sharePct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* Expenses Full Management View */}
        {activeTab === 'Expenses' && (
          <section className="rounded-3xl border border-[#1A1A1A]/6 bg-white p-6 shadow-[0_12px_35px_rgba(26,26,26,0.045)]">
            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-[#1A1A1A]">
                  {currentUser ? `${formatDisplayName(currentUser.name)}'s Expenses` : 'Expenses'}
                </h2>
                <p className="text-xs text-[#1A1A1A]/60">
                  Filtered Total:{' '}
                  <span className="font-semibold text-[#1A1A1A]">
                    {formatInr(filteredLiveTotal)}
                  </span>{' '}
                  ({visibleExpenses.length} item{visibleExpenses.length === 1 ? '' : 's'})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={visibleExpenses.length === 0}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1A1A1A]/10 bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#1A1A1A] transition hover:bg-[#1A1A1A]/5 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ExportArrowIcon className="h-3.5 w-3.5" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('Dashboard')}
                  className="cursor-pointer rounded-full bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-black"
                >
                  Back to Dashboard
                </button>
              </div>
            </div>

            <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
                {FILTER_OPTIONS.map((option) => {
                  const isActive = selectedCategory === option
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSelectedCategory(option)}
                      className={`shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-[#1A1A1A] text-white'
                          : 'bg-[#FAF8F5] text-[#1A1A1A]/65 hover:bg-[#1A1A1A]/8 hover:text-[#1A1A1A]'
                      }`}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="search"
                  placeholder="Search by title..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-2xl border border-[#1A1A1A]/10 bg-[#FAF8F5] px-4 py-2 text-xs text-[#1A1A1A] placeholder-[#1A1A1A]/45 outline-none focus:border-[#E84A1A] sm:w-auto"
                />
                <select
                  aria-label="Sort expenses"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full rounded-2xl border border-[#1A1A1A]/10 bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1A1A1A] outline-none focus:border-[#E84A1A] sm:w-auto"
                >
                  <option value="newest">Newest First</option>
                  <option value="highest">Highest Amount</option>
                  <option value="lowest">Lowest Amount</option>
                </select>
              </div>
            </div>

            {loading ? (
              <p className="py-10 text-center text-sm text-[#1A1A1A]/60">Loading expenses...</p>
            ) : visibleExpenses.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#1A1A1A]/15 bg-[#FAF8F5] px-6 py-12 text-center">
                <p className="text-sm font-semibold text-[#1A1A1A]">No matching expenses found</p>
                <p className="mt-1 text-xs text-[#1A1A1A]/60">
                  Add a new expense or adjust your filters.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#1A1A1A]/6">
                {visibleExpenses.map((item) => {
                  const isDeleting = Boolean(deletingIds[item.id])
                  return (
                    <li
                      key={item.id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F3F1ED] text-[#1A1A1A]">
                          <CategoryGlyph type={getIconForCategory(item.category)} />
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-[#1A1A1A]">{item.title}</p>
                            <span className="rounded-full bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] font-medium text-[#1A1A1A]/70">
                              {item.category}
                            </span>
                          </div>
                          <p className="text-xs text-[#1A1A1A]/55">{formatDate(item.date)}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="text-sm font-bold text-[#1A1A1A] tabular-nums">
                          -{formatInr(item.amount)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditExpenseModal(item)}
                            className="cursor-pointer rounded-full bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] transition hover:bg-[#1A1A1A]/10"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(item.id)}
                            disabled={isDeleting}
                            className="cursor-pointer rounded-full bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                          >
                            {isDeleting ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )}

        {/* Budgets / Trends / Reports Tab Views */}
        {(activeTab === 'Budgets' || activeTab === 'Trends' || activeTab === 'Reports') && (
          <section className="rounded-3xl border border-[#1A1A1A]/6 bg-white p-6 shadow-[0_12px_35px_rgba(26,26,26,0.045)]">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#1A1A1A]">{activeTab} Overview</h2>
                <p className="text-xs text-[#1A1A1A]/60">
                  Real-time summary for{' '}
                  {currentUser ? formatDisplayName(currentUser.name) : 'your account'}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('Dashboard')}
                className="cursor-pointer rounded-full bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-black"
              >
                Back to Dashboard
              </button>
            </div>

            {activeTab === 'Budgets' && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-3xl bg-[#FAF8F5] p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]/55">
                    Monthly Budget Allocation
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#1A1A1A] tabular-nums">
                    {formatInr(totalBudget)}
                  </p>
                  <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#1A1A1A]/10">
                    <div
                      className={`h-full rounded-full transition-all ${
                        budgetUsedPct >= 100
                          ? 'bg-rose-500'
                          : budgetUsedPct >= 75
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${budgetUsedPct}%` }}
                    />
                  </div>
                  <div className="mt-3 flex justify-between text-xs text-[#1A1A1A]/65">
                    <span>Spent this month: {formatInr(currentMonthTotal)}</span>
                    <span>Remaining: {formatInr(remainingBudget)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={openBudgetModal}
                    className="mt-5 cursor-pointer rounded-2xl bg-[#1A1A1A] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-black"
                  >
                    {totalBudget > 0 ? 'Update Budget & Limit' : 'Set Budget & Limit'}
                  </button>
                </div>

                <div className="rounded-3xl bg-[#FAF8F5] p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]/55">
                    Spending Limit
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#1A1A1A] tabular-nums">
                    {formatInr(spendingLimit)}
                  </p>
                  <p className="mt-2 text-xs text-[#1A1A1A]/65">
                    Saved per user in your browser alongside your backend expenses.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'Trends' && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {monthlyChartData.map((m) => (
                  <div key={m.key} className="rounded-3xl bg-[#FAF8F5] p-4">
                    <p className="text-xs font-medium text-[#1A1A1A]/60">{m.label}</p>
                    <p className="mt-1.5 text-base font-bold text-[#1A1A1A] tabular-nums">
                      {formatInr(m.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'Reports' && (
              <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-[#FAF8F5] p-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-base font-bold text-[#1A1A1A]">Export Financial Statement</p>
                  <p className="mt-1 text-xs text-[#1A1A1A]/60">
                    Download your recorded expenses ({visibleExpenses.length} row
                    {visibleExpenses.length === 1 ? '' : 's'}) as a CSV file.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={visibleExpenses.length === 0}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#1A1A1A] px-5 py-3 text-xs font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ExportArrowIcon className="h-3.5 w-3.5" />
                  Download expenses.csv
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Quick User Login / Switch Modal */}
      {loginModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1A1A1A] text-xs font-extrabold text-white">
                  E
                </span>
                <h2 id="login-modal-title" className="text-lg font-bold text-[#1A1A1A]">
                  Quick User Login
                </h2>
              </div>
              {currentUser && (
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(false)}
                  aria-label="Close login modal"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#FAF8F5] text-xs font-bold text-[#1A1A1A]/70 hover:bg-[#1A1A1A]/10"
                >
                  ✕
                </button>
              )}
            </div>

            <p className="mb-4 text-xs text-[#1A1A1A]/60">
              Enter your name to create or open your personal expense workspace. Each user&apos;s
              expenses and budget stay separate.
            </p>

            {savedUsers.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#1A1A1A]/50">
                  Quick Switch
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedUsers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        if (u.hasPin) {
                          setLoginUsername(u.name)
                          setLoginError('Enter PIN for this profile.')
                        } else {
                          completeLogin(u.name)
                        }
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        currentUser?.id === u.id
                          ? 'bg-[#1A1A1A] text-white'
                          : 'bg-[#FAF8F5] text-[#1A1A1A] hover:bg-[#1A1A1A]/10'
                      }`}
                    >
                      {formatDisplayName(u.name)}
                      {u.hasPin && <LockIcon className="h-3 w-3 opacity-75" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-3.5">
              <div>
                <label
                  htmlFor="login-username"
                  className="mb-1 block text-xs font-semibold text-[#1A1A1A]/75"
                >
                  Name / Username
                </label>
                <input
                  id="login-username"
                  name="workspace_profile_name"
                  type="text"
                  autoComplete="off"
                  placeholder="Enter your name or username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  disabled={isLoggingIn}
                  className="w-full rounded-2xl border border-[#1A1A1A]/12 bg-[#FAF8F5] px-4 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#E84A1A]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-pin"
                  className="mb-1 block text-xs font-semibold text-[#1A1A1A]/75"
                >
                  PIN (Optional)
                </label>
                <input
                  id="login-pin"
                  name="workspace_pin_code"
                  type="password"
                  autoComplete="one-time-code"
                  placeholder="Leave blank for instant access"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value)}
                  disabled={isLoggingIn}
                  className="w-full rounded-2xl border border-[#1A1A1A]/12 bg-[#FAF8F5] px-4 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#E84A1A]"
                />
              </div>

              {loginError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {loginError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                {currentUser && (
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(false)}
                    className="cursor-pointer rounded-2xl border border-[#1A1A1A]/10 px-4 py-2.5 text-xs font-semibold text-[#1A1A1A]/75 hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full cursor-pointer rounded-2xl bg-[#1A1A1A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black disabled:opacity-50 sm:w-auto"
                >
                  {isLoggingIn ? 'Opening...' : 'Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Expense Modal */}
      {expenseModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="expense-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="expense-modal-title" className="text-lg font-bold text-[#1A1A1A]">
                {editingId ? 'Edit Expense' : 'Add New Expense'}
              </h2>
              <button
                type="button"
                onClick={() => setExpenseModalOpen(false)}
                aria-label="Close modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#FAF8F5] text-xs font-bold text-[#1A1A1A]/70 hover:bg-[#1A1A1A]/10"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitExpense} className="space-y-4">
              <div>
                <label
                  htmlFor="modal-title"
                  className="mb-1 block text-xs font-semibold text-[#1A1A1A]/75"
                >
                  Title
                </label>
                <input
                  id="modal-title"
                  type="text"
                  placeholder="e.g., Grocery Store, Metro"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full rounded-2xl border border-[#1A1A1A]/12 bg-[#FAF8F5] px-4 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#E84A1A]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-amount"
                    className="mb-1 block text-xs font-semibold text-[#1A1A1A]/75"
                  >
                    Amount (₹)
                  </label>
                  <input
                    id="modal-amount"
                    type="number"
                    step="any"
                    min="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full rounded-2xl border border-[#1A1A1A]/12 bg-[#FAF8F5] px-4 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#E84A1A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-category"
                    className="mb-1 block text-xs font-semibold text-[#1A1A1A]/75"
                  >
                    Category
                  </label>
                  <select
                    id="modal-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full rounded-2xl border border-[#1A1A1A]/12 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#E84A1A]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!editingId && (
                <div>
                  <label
                    htmlFor="modal-date"
                    className="mb-1 block text-xs font-semibold text-[#1A1A1A]/75"
                  >
                    Date
                  </label>
                  <input
                    id="modal-date"
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full rounded-2xl border border-[#1A1A1A]/12 bg-[#FAF8F5] px-4 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#E84A1A]"
                  />
                </div>
              )}

              {formError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(false)}
                  disabled={isSubmitting}
                  className="cursor-pointer rounded-2xl border border-[#1A1A1A]/10 px-4 py-2.5 text-xs font-semibold text-[#1A1A1A]/75 hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="cursor-pointer rounded-2xl bg-[#1A1A1A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : editingId ? 'Save Changes' : 'Add Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Budget & Limit Modal */}
      {budgetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="budget-modal-title" className="text-lg font-bold text-[#1A1A1A]">
                Set Monthly Budget
              </h2>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                aria-label="Close budget modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#FAF8F5] text-xs font-bold text-[#1A1A1A]/70 hover:bg-[#1A1A1A]/10"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="space-y-4">
              <div>
                <label
                  htmlFor="budget-total"
                  className="mb-1 block text-xs font-semibold text-[#1A1A1A]/75"
                >
                  Total Budget (₹)
                </label>
                <input
                  id="budget-total"
                  type="number"
                  step="any"
                  min="1"
                  placeholder="e.g., 25000"
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                  className="w-full rounded-2xl border border-[#1A1A1A]/12 bg-[#FAF8F5] px-4 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#E84A1A]"
                />
              </div>

              <div>
                <label
                  htmlFor="budget-limit"
                  className="mb-1 block text-xs font-semibold text-[#1A1A1A]/75"
                >
                  Spending Limit (₹, optional)
                </label>
                <input
                  id="budget-limit"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g., 5000"
                  value={limitDraft}
                  onChange={(e) => setLimitDraft(e.target.value)}
                  className="w-full rounded-2xl border border-[#1A1A1A]/12 bg-[#FAF8F5] px-4 py-2.5 text-sm text-[#1A1A1A] outline-none focus:border-[#E84A1A]"
                />
              </div>

              {budgetError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {budgetError}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                {totalBudget > 0 ? (
                  <button
                    type="button"
                    onClick={handleClearBudget}
                    className="cursor-pointer rounded-2xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Clear
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBudgetModalOpen(false)}
                    className="cursor-pointer rounded-2xl border border-[#1A1A1A]/10 px-4 py-2.5 text-xs font-semibold text-[#1A1A1A]/75 hover:bg-[#FAF8F5]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-2xl bg-[#1A1A1A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black"
                  >
                    Save Budget
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
