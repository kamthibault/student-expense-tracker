// Imports & State
import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

export default function ExpenseScreen() {
  const db = useSQLiteContext();

  const [expenses, setExpenses] = useState([]);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');

  // Load Expenses
  const loadExpenses = async () => {
    const rows = await db.getAllAsync(
      'SELECT * FROM expenses ORDER BY id DESC;'
    );
    setExpenses(rows);
  };

  // Add Expense
    const addExpense = async () => {
    const amountNumber = parseFloat(amount);

    if (isNaN(amountNumber) || amountNumber <= 0) {
      // Basic validation: ignore invalid or non-positive amounts
      return;
    }

    const trimmedCategory = category.trim();
    const trimmedNote = note.trim();

    if (!trimmedCategory) {
      // Category is required
      return;
    }

    await db.runAsync(
      'INSERT INTO expenses (amount, category, note) VALUES (?, ?, ?);',
      [amountNumber, trimmedCategory, trimmedNote || null]
    );

    setAmount('');
    setCategory('');
    setNote('');

    loadExpenses();
  };

  // Delete Expense
   const deleteExpense = async (id) => {
    await db.runAsync('DELETE FROM expenses WHERE id = ?;', [id]);
    loadExpenses();
  };

  // Render Expense and the Expense List UI
  const renderExpense = ({ item }) => (
    <View style={styles.expenseRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.expenseAmount}>${Number(item.amount).toFixed(2)}</Text>
        <Text style={styles.expenseCategory}>{item.category}</Text>
        {item.note ? <Text style={styles.expenseNote}>{item.note}</Text> : null}
      </View>

      <TouchableOpacity onPress={() => deleteExpense(item.id)}>
        <Text style={styles.delete}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  // Create table and Load Initial Data
   useEffect(() => {
    async function setup() {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS expenses (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          amount REAL NOT NULL,
          category TEXT NOT NULL,
          note TEXT
        );
      `);

      await loadExpenses();
    }

    setup();
  }, []);
  
  db.isInTransactionAsync(tx => {
    tx.executeSql (
      `CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        amount REAL NOT NULL,
        category TEXT NOT NULL,
        note TEXT,
        date TEXT NOT NULL
    );`
    );
  });

 function addExpense(amount, category, note) {
  const today = new Date().toISOString().split('T')[0];
  db.isInTransactionAsync (tx => {
    tx.executeSql (
      `INSERT INTO expenses (amount, category, note, date)
      VALUES (?, ?, ?, ?);`,
      [amount, category, note, today]
    );
  });
 }
function FilterControls({ onChangeFilter}) {
  return (
    <div>
      <button onClick={() => onchange('all')}>All</button>
      <button onClick={() => onchange('week')}>This Week</button>
      <button onClick={() => onchange('month')}>This Month</button>
    </div>
  );
}
function getExpenses(filter = 'all') {
  let query = 'SELECT * FROM expenses';

  if (filter === 'week') {
    query += ` WHERE date >= date('now', '-7 days')`;
  } else if (filter === 'month') {
    query += ` WHERE date >= date('now', '-1 month')`;
  }
  return new Promise((resolve, reject) => {
    db.isInTransactionAsync(tx => {
      tx.executeSql(query, [], (_, { rows }) => {
        resolve(rows._array);
      }, (_, error) => reject(error));
      });
    });
  };

  function filterExpenses(expenses, filter) {
  const today = new Date();
  if (filter === 'week') {
    const currentWeek = getWeekNumber(today);
    return expenses.filter(exp => getWeekNumber(new Date(exp.date)) === currentWeek);
  }
  if (filter === 'month') {
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    return expenses.filter(exp => {
      const d = new Date(exp.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
  }
  return expenses; // All
}

function getWeekNumber(d) {
  const oneJan = new Date(d.getFullYear(), 0, 1);
  const numberOfDays = Math.floor((d - oneJan) / (24 * 60 * 60 * 1000));
  return Math.ceil((d.getDay() + 1 + numberOfDays) / 7);
}

function getOverallTotal(filteredExpenses) {
  return tilteredExpenses.reduce((acc, exp) => acc + exp.amount, 0);
}

function getOverallTotalSQL(filter = 'all') {
  let query = 'SELECT SUM (amount) AS total FROM expenses';

  if (filter ==='week') {
    query += " WHERE date >= date('now', '-7 days')";
  } else if (filter === 'month') {
    query += " WHERE date >= date ('now', '-1 month')";
  }
  return new Promise ((resolve, reject) => {
    db.transaction (tx => {
      tx.executeSql (query, [], (_, { rows }) => {
        resolve (rows.item(0).total || 0);
      }, (_, error) => {
        reject (error);
      });
      });
    });
  };

  function getTotalsByCatehory(filteredExpenses) {
    const totals = {};
    filteredExpenses.forEach (exp => {
      totals[exp.category] = (totals[exp.category] || 0) + exp.amount;
    });
    return totals;
  }

  function renderItem({ item }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.category}>{item.category}</Text>
        <Text style={styles.note}>{item.note}</Text>
        <Text style={styles.date}>{item.date}</Text>
      </View>
      <Text style={styles.amount}>${Number(item.amount).toFixed(2)}</Text>
      <TouchableOpacity onPress={() => openEdit(item)} style={styles.editBtn}>
        <Text style={styles.editText}>Edit</Text>
      </TouchableOpacity>
    </View>
  );

const [editing, setEditing] = useState(null);

function openEdit(expense) {
  setEditing(expense);
}
function closedit() {
  setEditing(null);
}
  }
  async function saveEdit() {
    if (!editing) return;
    const amountNumber = parseFloat(editing.amount);
    const category = (editing.category || '').trim();
    const note = (editing.note || '').trim();
    const date = editing.date || new Date().toISOString().split('T')[0];

    if (!amountNumber || amountNumber <= 0 || !category) {
      alert ('Amount and category are required.');
      return;
    }

    await db.runAsync (
      `UPDATE expenses
      SET amount =?, category = ?, note = ?, date = ?
      WHERE id = ?; `,
      [amountNumber, category, note || null, date, editing.id]
    );
    await loadExpenses();
    
  }
}  