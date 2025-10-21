import { useState, useEffect, useRef } from 'react'
import { Plus, BarChart3, Target, CreditCard, MessageCircle, X, Menu, Sun, Moon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import parseLLMJson from '@/utils/jsonParser'

const AGENT_ID = '68f7a976a39d463331dfadc5'
const API_KEY = 'sk-default-obhGvAo6gG9YT9tu6ChjyXLqnw7TxSGY'

interface Expense {
  id: string
  amount: number
  date: string
  merchant?: string
  notes?: string
  category?: string
  confidence?: number
}

interface SavingsGoal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  deadline: string
}

interface DebtItem {
  id: string
  creditor: string
  balance: number
  rate: number
  minPayment: number
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

const generateId = () => Math.random().toString(36).substr(2, 9)

async function callFinanceAgent(message: string): Promise<any> {
  try {
    const response = await fetch('https://agent-prod.studio.lyzr.ai/v3/inference/chat/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
      },
      body: JSON.stringify({
        user_id: `user-${generateId()}@test.com`,
        agent_id: AGENT_ID,
        session_id: `session-${generateId()}`,
        message: message,
      }),
    })

    if (!response.ok) throw new Error('API call failed')
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Agent call error:', error)
    return null
  }
}

function ExpenseForm({
  onSubmit,
  loading,
}: {
  onSubmit: (expense: Expense) => void
  loading: boolean
}) {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [merchant, setMerchant] = useState('')
  const [notes, setNotes] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || parseFloat(amount) <= 0) return

    const expense: Expense = {
      id: generateId(),
      amount: parseFloat(amount),
      date,
      merchant: merchant || undefined,
      notes: notes || undefined,
    }

    // Get category suggestion from agent
    const prompt = `Suggest a category for this expense: Amount: $${expense.amount}${
      merchant ? `, Merchant: ${merchant}` : ''
    }${notes ? `, Notes: ${notes}` : ''}. Return a JSON object with fields: result (category name), category (same), confidence (0-1), data (empty object), metadata (empty object).`

    const response = await callFinanceAgent(prompt)
    if (response) {
      try {
        const parsed = parseLLMJson(JSON.stringify(response), {
          result: 'Uncategorized',
          category: 'Uncategorized',
          confidence: 0.5,
          data: {},
          metadata: {},
        })
        expense.category = parsed.result || 'Uncategorized'
        expense.confidence = parsed.confidence || 0.5
      } catch {
        expense.category = 'Uncategorized'
        expense.confidence = 0.5
      }
    }

    onSubmit(expense)
    setAmount('')
    setMerchant('')
    setNotes('')
    setDate(new Date().toISOString().split('T')[0])
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Amount ($)</label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          disabled={loading}
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Date</label>
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          disabled={loading}
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Merchant (optional)</label>
        <Input
          type="text"
          value={merchant}
          onChange={(e) => setMerchant(e.target.value)}
          placeholder="Coffee shop, grocery store..."
          disabled={loading}
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Notes (optional)</label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Additional details..."
          disabled={loading}
          rows={3}
        />
      </div>
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Categorizing...' : 'Add Expense'}
      </Button>
    </form>
  )
}

function SavingsGoalForm({
  onSubmit,
}: {
  onSubmit: (goal: SavingsGoal) => void
}) {
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [deadline, setDeadline] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !target || parseFloat(target) <= 0) return

    const goal: SavingsGoal = {
      id: generateId(),
      name,
      targetAmount: parseFloat(target),
      currentAmount: 0,
      deadline,
    }

    onSubmit(goal)
    setName('')
    setTarget('')
    setDeadline('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Goal Name</label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Vacation, Emergency fund..."
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Target Amount ($)</label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="0.00"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Deadline</label>
        <Input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </div>
      <Button type="submit" className="w-full">
        Create Goal
      </Button>
    </form>
  )
}

function DebtForm({
  onSubmit,
}: {
  onSubmit: (debt: DebtItem) => void
}) {
  const [creditor, setCreditor] = useState('')
  const [balance, setBalance] = useState('')
  const [rate, setRate] = useState('')
  const [minPayment, setMinPayment] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!creditor || !balance || parseFloat(balance) <= 0) return

    const debt: DebtItem = {
      id: generateId(),
      creditor,
      balance: parseFloat(balance),
      rate: parseFloat(rate) || 0,
      minPayment: parseFloat(minPayment) || 0,
    }

    onSubmit(debt)
    setCreditor('')
    setBalance('')
    setRate('')
    setMinPayment('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Creditor Name</label>
        <Input
          value={creditor}
          onChange={(e) => setCreditor(e.target.value)}
          placeholder="Bank, credit card..."
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Balance ($)</label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={balance}
          onChange={(e) => setBalance(e.target.value)}
          placeholder="0.00"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Interest Rate (%)</label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          placeholder="0.00"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Minimum Payment ($)</label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={minPayment}
          onChange={(e) => setMinPayment(e.target.value)}
          placeholder="0.00"
        />
      </div>
      <Button type="submit" className="w-full">
        Add Debt
      </Button>
    </form>
  )
}

function DashboardCards({
  expenses,
  goals,
  debts,
}: {
  expenses: Expense[]
  goals: SavingsGoal[]
  debts: DebtItem[]
}) {
  const totalSpend = expenses.reduce((sum, e) => sum + e.amount, 0)
  const biggestCategory = expenses.reduce(
    (acc, e) => {
      if (!e.category) return acc
      const current = acc[e.category] || 0
      return { ...acc, [e.category]: current + e.amount }
    },
    {} as Record<string, number>
  )
  const maxCategory = Object.entries(biggestCategory).sort((a, b) => b[1] - a[1])[0]

  const totalGoal = goals.reduce((sum, g) => sum + g.currentAmount, 0)
  const targetGoal = goals.reduce((sum, g) => sum + g.targetAmount, 0)
  const goalProgress = targetGoal > 0 ? Math.round((totalGoal / targetGoal) * 100) : 0

  const totalDebt = debts.reduce((sum, d) => sum + d.balance, 0)

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-2">Total Spend</p>
            <p className="text-3xl font-bold">${totalSpend.toFixed(2)}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-2">Biggest Category</p>
            <p className="text-2xl font-bold">{maxCategory?.[0] || 'N/A'}</p>
            {maxCategory && <p className="text-xs text-muted-foreground mt-1">${maxCategory[1].toFixed(2)}</p>}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-2">Savings Progress</p>
            <p className="text-3xl font-bold">{goalProgress}%</p>
            <p className="text-xs text-muted-foreground mt-1">${totalGoal.toFixed(2)} / ${targetGoal.toFixed(2)}</p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-2">Total Debt</p>
            <p className="text-3xl font-bold">${totalDebt.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground mt-1">{debts.length} debts</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: input,
      timestamp: Date.now(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)

    const response = await callFinanceAgent(input)
    let content = 'I could not process that request. Please try again.'

    if (response) {
      try {
        const parsed = parseLLMJson(JSON.stringify(response), {
          result: 'Unable to process request',
          category: 'General',
          confidence: 0,
          data: {},
          metadata: {},
        })
        content = parsed.result || content
      } catch {
        content = 'I could not process that response. Please try again.'
      }
    }

    const assistantMessage: ChatMessage = {
      id: generateId(),
      role: 'assistant',
      content,
      timestamp: Date.now(),
    }

    setMessages((prev) => [...prev, assistantMessage])
    setLoading(false)
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open ? (
        <Card className="w-96 max-h-96 flex flex-col shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg">Ask Adviser</CardTitle>
            <button
              onClick={() => setOpen(false)}
              className="p-1 hover:bg-muted rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </CardHeader>
          <ScrollArea className="flex-1 px-4 py-2" ref={scrollRef}>
            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs px-3 py-2 rounded-lg text-sm ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-muted text-muted-foreground px-3 py-2 rounded-lg text-sm">
                    Thinking...
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
          <Separator className="my-2" />
          <form onSubmit={handleSend} className="p-4 flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              disabled={loading}
              className="text-sm"
            />
            <Button type="submit" size="sm" disabled={loading}>
              Send
            </Button>
          </form>
        </Card>
      ) : (
        <Button
          onClick={() => setOpen(true)}
          size="lg"
          className="rounded-full w-14 h-14 shadow-lg"
        >
          <MessageCircle className="w-6 h-6" />
        </Button>
      )}
    </div>
  )
}

function App() {
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('expenses')
    return saved ? JSON.parse(saved) : []
  })
  const [goals, setGoals] = useState<SavingsGoal[]>(() => {
    const saved = localStorage.getItem('goals')
    return saved ? JSON.parse(saved) : []
  })
  const [debts, setDebts] = useState<DebtItem[]>(() => {
    const saved = localStorage.getItem('debts')
    return saved ? JSON.parse(saved) : []
  })
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode')
    return saved ? JSON.parse(saved) : false
  })
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loadingExpense, setLoadingExpense] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses))
  }, [expenses])

  useEffect(() => {
    localStorage.setItem('goals', JSON.stringify(goals))
  }, [goals])

  useEffect(() => {
    localStorage.setItem('debts', JSON.stringify(debts))
  }, [debts])

  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode))
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [darkMode])

  const handleAddExpense = (expense: Expense) => {
    setExpenses((prev) => [...prev, expense])
    setLoadingExpense(false)
  }

  const handleDeleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id))
  }

  const handleAddGoal = (goal: SavingsGoal) => {
    setGoals((prev) => [...prev, goal])
  }

  const handleDeleteGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id))
  }

  const handleUpdateGoal = (id: string, currentAmount: number) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, currentAmount } : g))
    )
  }

  const handleAddDebt = (debt: DebtItem) => {
    setDebts((prev) => [...prev, debt])
  }

  const handleDeleteDebt = (id: string) => {
    setDebts((prev) => prev.filter((d) => d.id !== id))
  }

  const monthlySpending = expenses.reduce(
    (acc, e) => {
      if (!e.category) return acc
      const current = acc[e.category] || 0
      return { ...acc, [e.category]: current + e.amount }
    },
    {} as Record<string, number>
  )

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-background text-foreground">
        {/* Sidebar */}
        <div
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-muted p-4 transform transition-transform md:static md:transform-none ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold">FinanceHub</h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1 hover:bg-background rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="space-y-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { id: 'expenses', label: 'Expenses', icon: Plus },
              { id: 'goals', label: 'Savings Goals', icon: Target },
              { id: 'debts', label: 'Debt Tracker', icon: CreditCard },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setActiveTab(id)
                  setSidebarOpen(false)
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  activeTab === id
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-background'
                }`}
              >
                <Icon className="w-5 h-5" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {/* Header */}
          <div className="bg-muted border-b sticky top-0 z-30">
            <div className="flex items-center justify-between p-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="md:hidden p-1 hover:bg-background rounded"
              >
                <Menu className="w-6 h-6" />
              </button>
              <h2 className="text-xl font-semibold">Personal Finance Manager</h2>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 hover:bg-background rounded-lg"
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 md:p-6 max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold">Dashboard</h3>
                <DashboardCards expenses={expenses} goals={goals} debts={debts} />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Monthly Spending by Category</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {Object.entries(monthlySpending).length > 0 ? (
                        <div className="space-y-3">
                          {Object.entries(monthlySpending)
                            .sort((a, b) => b[1] - a[1])
                            .map(([category, amount]) => (
                              <div key={category}>
                                <div className="flex justify-between mb-1">
                                  <span className="text-sm font-medium">{category}</span>
                                  <span className="text-sm">${amount.toFixed(2)}</span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-2">
                                  <div
                                    className="bg-primary h-2 rounded-full transition-all"
                                    style={{
                                      width: `${
                                        (amount /
                                          Math.max(
                                            ...Object.values(monthlySpending)
                                          )) *
                                        100
                                      }%`,
                                    }}
                                  ></div>
                                </div>
                              </div>
                            ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No expenses recorded yet</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Expenses</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-64">
                        {expenses.length > 0 ? (
                          <div className="space-y-2">
                            {expenses
                              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                              .slice(0, 10)
                              .map((exp) => (
                                <div
                                  key={exp.id}
                                  className="flex justify-between items-start p-2 bg-muted rounded text-sm"
                                >
                                  <div className="flex-1">
                                    <p className="font-medium">${exp.amount.toFixed(2)}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {exp.category || 'Uncategorized'} • {new Date(exp.date).toLocaleDateString()}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => handleDeleteExpense(exp.id)}
                                    className="text-destructive hover:bg-destructive/10 p-1 rounded"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">No expenses yet</p>
                        )}
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'expenses' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-1">
                  <CardHeader>
                    <CardTitle>Add Expense</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ExpenseForm onSubmit={handleAddExpense} loading={loadingExpense} />
                  </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>All Expenses</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-96">
                      {expenses.length > 0 ? (
                        <div className="space-y-2">
                          {expenses
                            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                            .map((exp) => (
                              <div
                                key={exp.id}
                                className="p-3 bg-muted rounded border border-border"
                              >
                                <div className="flex justify-between items-start mb-2">
                                  <div className="flex-1">
                                    <p className="font-semibold">${exp.amount.toFixed(2)}</p>
                                    <p className="text-sm text-muted-foreground">
                                      {exp.category || 'Uncategorized'}
                                      {exp.confidence && ` (${(exp.confidence * 100).toFixed(0)}%)`}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => handleDeleteExpense(exp.id)}
                                    className="text-destructive hover:bg-destructive/10 p-1 rounded"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                                <p className="text-xs text-muted-foreground mb-1">
                                  {new Date(exp.date).toLocaleDateString()}
                                </p>
                                {exp.merchant && (
                                  <p className="text-xs text-muted-foreground">
                                    {exp.merchant}
                                  </p>
                                )}
                                {exp.notes && (
                                  <p className="text-xs mt-2 italic">{exp.notes}</p>
                                )}
                              </div>
                            ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No expenses recorded yet</p>
                      )}
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'goals' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-1">
                  <CardHeader>
                    <CardTitle>Create Goal</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <SavingsGoalForm onSubmit={handleAddGoal} />
                  </CardContent>
                </Card>

                <div className="lg:col-span-2 space-y-4">
                  {goals.length > 0 ? (
                    goals.map((goal) => {
                      const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0
                      return (
                        <Card key={goal.id}>
                          <CardContent className="pt-6">
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <p className="font-semibold">{goal.name}</p>
                                <p className="text-sm text-muted-foreground">
                                  Due: {new Date(goal.deadline).toLocaleDateString()}
                                </p>
                              </div>
                              <button
                                onClick={() => handleDeleteGoal(goal.id)}
                                className="text-destructive hover:bg-destructive/10 p-1 rounded"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                            <div className="mb-3">
                              <div className="flex justify-between text-sm mb-1">
                                <span>${goal.currentAmount.toFixed(2)}</span>
                                <span>${goal.targetAmount.toFixed(2)}</span>
                              </div>
                              <div className="w-full bg-muted rounded-full h-2">
                                <div
                                  className="bg-primary h-2 rounded-full transition-all"
                                  style={{ width: `${Math.min(progress, 100)}%` }}
                                ></div>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                {Math.round(progress)}% complete
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Add amount"
                                className="text-sm"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    const value = parseFloat((e.target as HTMLInputElement).value)
                                    if (value > 0) {
                                      handleUpdateGoal(goal.id, goal.currentAmount + value)
                                      ;(e.target as HTMLInputElement).value = ''
                                    }
                                  }
                                }}
                              />
                              <Button
                                size="sm"
                                onClick={() => {
                                  const input = (document.activeElement as HTMLInputElement)
                                  const value = parseFloat(input?.value || '0')
                                  if (value > 0) {
                                    handleUpdateGoal(goal.id, goal.currentAmount + value)
                                    if (input) input.value = ''
                                  }
                                }}
                              >
                                Add
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })
                  ) : (
                    <Card>
                      <CardContent className="pt-6 text-center text-muted-foreground">
                        No savings goals yet. Create one to get started!
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'debts' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-1">
                  <CardHeader>
                    <CardTitle>Add Debt</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <DebtForm onSubmit={handleAddDebt} />
                  </CardContent>
                </Card>

                <div className="lg:col-span-2 space-y-4">
                  {debts.length > 0 ? (
                    debts.map((debt) => (
                      <Card key={debt.id}>
                        <CardContent className="pt-6">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <p className="font-semibold">{debt.creditor}</p>
                              <p className="text-sm text-muted-foreground">
                                Balance: ${debt.balance.toFixed(2)} at {debt.rate}% APR
                              </p>
                            </div>
                            <button
                              onClick={() => handleDeleteDebt(debt.id)}
                              className="text-destructive hover:bg-destructive/10 p-1 rounded"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          {debt.minPayment > 0 && (
                            <p className="text-xs text-muted-foreground mb-3">
                              Minimum payment: ${debt.minPayment.toFixed(2)}
                            </p>
                          )}
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" className="w-full">
                                Get Payoff Guidance
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogTitle>Debt Payoff Strategy</DialogTitle>
                              <DialogDescription>
                                Based on your debt details, here's a recommended strategy:
                              </DialogDescription>
                              <div className="mt-4 p-4 bg-muted rounded">
                                <p className="text-sm">
                                  {debt.rate > 0
                                    ? debt.rate > 10
                                      ? 'High-interest debt detected. Consider the Avalanche method—prioritize paying this debt first to minimize interest charges.'
                                      : 'Moderate interest rate. Either method works, but the Snowball method may provide psychological motivation by clearing smaller debts first.'
                                    : 'No interest. Focus on regular payments to build discipline.'}
                                </p>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <Card>
                      <CardContent className="pt-6 text-center text-muted-foreground">
                        No debts recorded. Add one to track your payoff strategy.
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Chat Widget */}
        <ChatWidget />
      </div>
    </div>
  )
}

export default App