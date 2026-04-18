/**
 * @fileoverview Global expense state via React Context + useReducer.
 * Provides categories, current-month expenses, and CRUD actions
 * to the entire component tree without Redux.
 */

import React, {
  createContext, useContext, useReducer,
  useCallback, useEffect, useMemo,
} from 'react';
import { api } from '../constants/api';

// ─── State shape ────────────────────────────────────────────
const initialState = {
  categories:      [],
  expenses:        [],
  loading:         false,
  error:           null,
  selectedMonth:   new Date().getMonth() + 1,   // 1-12
  selectedYear:    new Date().getFullYear(),
};

// ─── Reducer ────────────────────────────────────────────────
function reducer(state, action) {
  switch (action.type) {

    case 'SET_LOADING':
      return { ...state, loading: action.payload, error: null };

    case 'SET_ERROR':
      return { ...state, loading: false, error: action.payload };

    case 'SET_CATEGORIES':
      return { ...state, categories: action.payload };

    case 'SET_EXPENSES':
      return { ...state, expenses: action.payload, loading: false };

    case 'ADD_EXPENSE':
      return { ...state, expenses: [action.payload, ...state.expenses] };

    case 'UPDATE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.map(e =>
          e.id === action.payload.id ? action.payload : e
        ),
      };

    case 'DELETE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.filter(e => e.id !== action.payload),
      };

    case 'SET_PERIOD':
      return {
        ...state,
        selectedMonth: action.payload.month,
        selectedYear:  action.payload.year,
      };

    default:
      return state;
  }
}

// ─── Context ────────────────────────────────────────────────
const ExpenseContext = createContext(null);

// ─── Provider ───────────────────────────────────────────────
export function ExpenseProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  /** Fetch categories (rarely changes, call once). */
  const fetchCategories = useCallback(async () => {
    try {
      const { data } = await api.getCategories();
      dispatch({ type: 'SET_CATEGORIES', payload: data });
    } catch (err) {
      console.error('fetchCategories:', err.message);
    }
  }, []);

  /** Fetch expenses for the currently selected month/year. */
  const fetchExpenses = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const { data } = await api.getExpenses({
        month: state.selectedMonth,
        year:  state.selectedYear,
      });
      dispatch({ type: 'SET_EXPENSES', payload: data });
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: err.message });
    }
  }, [state.selectedMonth, state.selectedYear]);

  // Bootstrap: load categories once and expenses on mount
  useEffect(() => { fetchCategories(); }, [fetchCategories]);
  useEffect(() => { fetchExpenses();  }, [fetchExpenses]);

  /** Create a new expense and optimistically update local state. */
  const addExpense = useCallback(async (payload) => {
    const { data } = await api.createExpense(payload);
    // Only add to list if it belongs to the current period
    if (
      new Date(payload.expense_date).getMonth() + 1 === state.selectedMonth &&
      new Date(payload.expense_date).getFullYear() === state.selectedYear
    ) {
      dispatch({ type: 'ADD_EXPENSE', payload: data });
    }
    return data;
  }, [state.selectedMonth, state.selectedYear]);

  /** Update an existing expense. */
  const updateExpense = useCallback(async (id, payload) => {
    const { data } = await api.updateExpense(id, payload);
    dispatch({ type: 'UPDATE_EXPENSE', payload: data });
    return data;
  }, []);

  /** Delete an expense by id. */
  const deleteExpense = useCallback(async (id) => {
    await api.deleteExpense(id);
    dispatch({ type: 'DELETE_EXPENSE', payload: id });
  }, []);

  /** Change the active month/year filter. */
  const setPeriod = useCallback((month, year) => {
    dispatch({ type: 'SET_PERIOD', payload: { month, year } });
  }, []);

  /** Derived: total spend this month */
  const totalThisMonth = useMemo(
    () => state.expenses.reduce((sum, e) => sum + Number(e.amount), 0),
    [state.expenses]
  );

  const value = useMemo(() => ({
    ...state,
    totalThisMonth,
    fetchExpenses,
    fetchCategories,
    addExpense,
    updateExpense,
    deleteExpense,
    setPeriod,
  }), [
    state, totalThisMonth,
    fetchExpenses, fetchCategories,
    addExpense, updateExpense, deleteExpense, setPeriod,
  ]);

  return (
    <ExpenseContext.Provider value={value}>
      {children}
    </ExpenseContext.Provider>
  );
}

/** @returns {ReturnType<typeof useMemo>} expense context value */
export function useExpenses() {
  const ctx = useContext(ExpenseContext);
  if (!ctx) throw new Error('useExpenses must be used inside <ExpenseProvider>');
  return ctx;
}
