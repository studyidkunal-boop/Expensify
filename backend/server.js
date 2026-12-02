const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const EXPENSES_FILE = path.join(__dirname, 'expenses.json');
const USERS_FILE = path.join(__dirname, 'users.json');

app.use(cors());
app.use(express.json());

/**
 * Ensures a JSON array file exists on disk, initializing it with [] if missing.
 * @param {string} filePath
 */
function ensureJsonArrayFile(filePath) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2), 'utf8');
  }
}

/**
 * Reads and parses a JSON array file.
 * @param {string} filePath
 * @returns {Array<object>}
 */
function readJsonArray(filePath) {
  ensureJsonArrayFile(filePath);
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    return [];
  }
  return JSON.parse(raw);
}

/**
 * Writes an array to a JSON file.
 * @param {string} filePath
 * @param {Array<object>} data
 */
function writeJsonArray(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Normalizes a user identifier for consistent per-user storage.
 * @param {unknown} value
 * @returns {string}
 */
function normalizeUserId(value) {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase().replace(/\s+/g, '_');
}

/**
 * Resolves userId from query parameter, header, or request body.
 * @param {import('express').Request} req
 * @returns {string}
 */
function getRequestUserId(req) {
  return (
    normalizeUserId(req.query?.userId) ||
    normalizeUserId(req.headers['x-user-id']) ||
    normalizeUserId(req.body?.userId)
  );
}

/**
 * Validates and normalizes expense input from a request body.
 * @param {object} body
 * @returns {{ error?: string, data?: { title: string, amount: number, category: string } }}
 */
function validateExpenseInput(body) {
  const { title, amount, category } = body || {};

  if (typeof title !== 'string' || title.trim().length === 0) {
    return { error: 'Title must be a non-empty string.' };
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return { error: 'Amount must be a positive number.' };
  }

  return {
    data: {
      title: title.trim(),
      amount: numericAmount,
      category: typeof category === 'string' && category.trim() ? category.trim() : 'Other',
    },
  };
}

// Initialize data files on startup
ensureJsonArrayFile(EXPENSES_FILE);
ensureJsonArrayFile(USERS_FILE);

// POST /api/auth/login — quick login or auto-create user profile
app.post('/api/auth/login', (req, res) => {
  try {
    const rawName = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';

    if (!rawName) {
      return res.status(400).json({ error: 'Please enter a username or name.' });
    }

    const userId = normalizeUserId(rawName);
    const users = readJsonArray(USERS_FILE);
    const existing = users.find((u) => u.id === userId);

    if (existing) {
      if (existing.pin && existing.pin !== pin) {
        return res.status(401).json({ error: 'Incorrect PIN for this user.' });
      }
      return res.status(200).json({
        id: existing.id,
        name: existing.name,
        hasPin: Boolean(existing.pin),
      });
    }

    const newUser = {
      id: userId,
      name: rawName,
      pin: pin || '',
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    writeJsonArray(USERS_FILE, users);

    res.status(201).json({
      id: newUser.id,
      name: newUser.name,
      hasPin: Boolean(newUser.pin),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to sign in.' });
  }
});

// GET /api/auth/users — list saved user profiles (id and name only)
app.get('/api/auth/users', (req, res) => {
  try {
    const users = readJsonArray(USERS_FILE);
    res.json(
      users.map((u) => ({
        id: u.id,
        name: u.name,
        hasPin: Boolean(u.pin),
      })),
    );
  } catch (err) {
    res.status(500).json({ error: 'Failed to list users.' });
  }
});

// GET /api/expenses — return expenses (filtered by userId if provided) sorted newest first
app.get('/api/expenses', (req, res) => {
  try {
    const userId = getRequestUserId(req);
    const expenses = readJsonArray(EXPENSES_FILE);
    const scoped = userId ? expenses.filter((item) => item.userId === userId) : expenses;

    const sorted = [...scoped].sort((a, b) => {
      const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
      if (dateDiff !== 0) return dateDiff;
      return Number(b.id) - Number(a.id);
    });
    res.json(sorted);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read expenses.' });
  }
});

// POST /api/expenses — validate input, create expense, and return 201
app.post('/api/expenses', (req, res) => {
  try {
    const { error, data } = validateExpenseInput(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const userId = getRequestUserId(req);
    const customDate =
      typeof req.body?.date === 'string' && !Number.isNaN(new Date(req.body.date).getTime())
        ? new Date(req.body.date).toISOString()
        : new Date().toISOString();

    const newExpense = {
      id: Date.now().toString(),
      ...(userId ? { userId } : {}),
      title: data.title,
      amount: data.amount,
      category: data.category,
      date: customDate,
    };

    const expenses = readJsonArray(EXPENSES_FILE);
    expenses.push(newExpense);
    writeJsonArray(EXPENSES_FILE, expenses);

    res.status(201).json(newExpense);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save expense.' });
  }
});

// PUT /api/expenses/:id — validate input, update matching expense, and return 200
app.put('/api/expenses/:id', (req, res) => {
  try {
    const { error, data } = validateExpenseInput(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const { id } = req.params;
    const userId = getRequestUserId(req);
    const expenses = readJsonArray(EXPENSES_FILE);
    const index = expenses.findIndex(
      (item) => item.id === id && (!userId || item.userId === userId),
    );

    if (index === -1) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    const updatedExpense = {
      ...expenses[index],
      title: data.title,
      amount: data.amount,
      category:
        typeof req.body?.category === 'string' && req.body.category.trim()
          ? data.category
          : expenses[index].category || 'Other',
    };

    expenses[index] = updatedExpense;
    writeJsonArray(EXPENSES_FILE, expenses);

    res.status(200).json(updatedExpense);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update expense.' });
  }
});

// DELETE /api/expenses/:id — delete matching expense and return 200
app.delete('/api/expenses/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userId = getRequestUserId(req);
    const expenses = readJsonArray(EXPENSES_FILE);
    const index = expenses.findIndex(
      (item) => item.id === id && (!userId || item.userId === userId),
    );

    if (index === -1) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    const [deleted] = expenses.splice(index, 1);
    writeJsonArray(EXPENSES_FILE, expenses);

    res.status(200).json({ message: 'Expense deleted.', expense: deleted });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete expense.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
