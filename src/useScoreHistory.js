import { useState, useCallback } from 'react';

const STORAGE_KEY = 'typer_scores';
const MAX_RECORDS = 10;

function loadScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistScores(scores) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // Storage full or unavailable — silently fail
  }
}

/**
 * useScoreHistory — reads/writes game score records from localStorage.
 *
 * Each record:
 *   { score, wordsTyped, skippedWords, accuracy, lps, grade, date }
 *
 * Keeps the most recent MAX_RECORDS entries, sorted newest-first.
 */
export function useScoreHistory() {
  const [history, setHistory] = useState(loadScores);

  const saveScore = useCallback((record) => {
    setHistory((prev) => {
      const entry = {
        ...record,
        date: new Date().toISOString(),
      };
      const updated = [entry, ...prev].slice(0, MAX_RECORDS);
      persistScores(updated);
      return updated;
    });
  }, []);

  const getHighScore = useCallback(() => {
    if (history.length === 0) return null;
    return history.reduce(
      (best, r) => (r.score > best.score ? r : best),
      history[0],
    );
  }, [history]);

  const clearHistory = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setHistory([]);
  }, []);

  return {
    history,
    saveScore,
    getHighScore,
    clearHistory,
  };
}
