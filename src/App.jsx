import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { getRandomWord } from './words';
import { useTypingSound, useBGM, useHomeBGM, useSoundControl } from './useSound';
import { useScoreHistory } from './useScoreHistory';
import Scene3D from './components/Scene3D';
import './App.css';

const GAME_DURATION = 60;

export default function App() {
  const [gameState, setGameState] = useState('home');
  const [currentWord, setCurrentWord] = useState('');
  const [nextWord, setNextWord] = useState('');
  const [input, setInput] = useState('');
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [stats, setStats] = useState({
    wordsTyped: 0,
    totalLetters: 0,
    errors: 0,
    skippedWords: 0,
  });
  const [countdown, setCountdown] = useState(null);
  const [showRecords, setShowRecords] = useState(false);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [homeReady, setHomeReady] = useState(false);

  const gameStateRef = useRef(gameState);
  const currentWordRef = useRef(currentWord);
  const inputRef = useRef(input);
  const scoreSavedRef = useRef(false);
  const hiddenInputRef = useRef(null);

  const { playClick, playError, playWordComplete } = useTypingSound();
  const { startBGM, stopBGM } = useBGM();
  const { startHomeBGM, stopHomeBGM } = useHomeBGM();
  const { isMuted, toggleMute } = useSoundControl();
  const { history, saveScore, getHighScore } = useScoreHistory();

  // Keep refs in sync with state
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    currentWordRef.current = currentWord;
  }, [currentWord]);

  useEffect(() => {
    inputRef.current = input;
  }, [input]);

  // --- Home screen intro animation ---
  useEffect(() => {
    const timer = setTimeout(() => setHomeReady(true), 300);
    return () => clearTimeout(timer);
  }, []);

  // --- Home screen "press any key" listener ---
  useEffect(() => {
    if (gameState !== 'home') return;

    const handleAnyKey = (e) => {
      e.preventDefault();
      stopHomeBGM();
      setGameState('start');
    };

    const handleClick = () => {
      stopHomeBGM();
      setGameState('start');
    };

    window.addEventListener('keydown', handleAnyKey);
    window.addEventListener('click', handleClick);
    return () => {
      window.removeEventListener('keydown', handleAnyKey);
      window.removeEventListener('click', handleClick);
    };
  }, [gameState, stopHomeBGM]);

  // --- Start home BGM when home screen is shown ---
  useEffect(() => {
    if (gameState === 'home' && homeReady) {
      // Small delay so the user gesture from page load can unlock audio
      const t = setTimeout(() => startHomeBGM(), 600);
      return () => clearTimeout(t);
    }
  }, [gameState, homeReady, startHomeBGM]);

  // --- Advance to next word ---
  const advanceWord = useCallback(
    (completed) => {
      setStats((prev) => {
        if (completed) {
          return {
            ...prev,
            wordsTyped: prev.wordsTyped + 1,
            totalLetters: prev.totalLetters + currentWordRef.current.length,
          };
        }
        return {
          ...prev,
          skippedWords: prev.skippedWords + 1,
        };
      });

      setCurrentWord(() => nextWord);
      setNextWord(getRandomWord());
      setInput('');

      if (completed) {
        playWordComplete();
      }
    },
    [nextWord, playWordComplete],
  );

  // --- Auto-complete when input length matches currentWord ---
  useEffect(() => {
    if (gameState === 'playing' && input.length === currentWord.length) {
      if (input === currentWord) {
        advanceWord(true);
      } else {
        // Full word typed but incorrect -> advance as skipped/failed
        setTimeout(() => advanceWord(false), 150);
      }
    }
  }, [input, currentWord, gameState, advanceWord]);

  // --- Game timer ---
  useEffect(() => {
    if (gameState !== 'playing') return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setGameState('end');
          stopBGM();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState, stopBGM]);

  // --- Cutscene / Countdown logic ---
  useEffect(() => {
    if (countdown === null) return;

    if (countdown === 0) {
      const timeout = setTimeout(() => {
        setCountdown(null);
        setGameState('playing');
        startBGM();
      }, 800);
      return () => clearTimeout(timeout);
    }

    const interval = setInterval(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearInterval(interval);
  }, [countdown, startBGM]);

  // --- Hidden Input for Mobile Keyboard ---
  useEffect(() => {
    if (gameState === 'playing') {
      const timer = setTimeout(() => hiddenInputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
  }, [gameState]);

  const handleInputChange = (e) => {
    const newVal = e.target.value;
    const oldVal = inputRef.current;

    if (newVal.length < oldVal.length) {
      setInput(newVal);
      return;
    }

    if (newVal.length > oldVal.length) {
      const addedChar = newVal[newVal.length - 1];

      if (addedChar === ' ') {
        advanceWord(false);
        return;
      }

      const word = currentWordRef.current;
      if (oldVal.length >= word.length) return;

      const expectedChar = word[oldVal.length];
      if (addedChar === expectedChar) {
        playClick();
      } else {
        playError();
        setStats((prev) => ({ ...prev, errors: prev.errors + 1 }));
      }

      setInput((prev) => {
        if (prev.length >= word.length) return prev;
        return prev + addedChar;
      });
    }
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      advanceWord(false);
    }
  };

  const handleGameAreaClick = () => {
    if (gameState === 'playing') {
      hiddenInputRef.current?.focus();
    }
  };

  // --- Start / Restart game ---
  const handleStartGame = useCallback(() => {
    const word1 = getRandomWord();
    const word2 = getRandomWord();
    setCurrentWord(word1);
    setNextWord(word2);
    setInput('');
    setTimeLeft(GAME_DURATION);
    setStats({ wordsTyped: 0, totalLetters: 0, errors: 0, skippedWords: 0 });
    setCountdown(3);
    setIsNewRecord(false);
    scoreSavedRef.current = false;
  }, []);

  // --- Calculate results ---
  const calculateResults = useCallback(() => {
    const { wordsTyped, totalLetters, errors, skippedWords } = stats;
    const accuracy =
      totalLetters + errors > 0
        ? ((totalLetters / (totalLetters + errors)) * 100).toFixed(1)
        : '0.0';
    const lps = (totalLetters / GAME_DURATION).toFixed(2);
    const score = wordsTyped * 10 + totalLetters - errors * 2 - skippedWords * 5;

    let grade;
    if (score > 300) grade = 'A+';
    else if (score > 200) grade = 'A';
    else if (score > 150) grade = 'B';
    else if (score > 100) grade = 'C';
    else if (score > 50) grade = 'D';
    else grade = 'F';

    return { accuracy, lps, score, grade };
  }, [stats]);

  // --- Save score on game end ---
  useEffect(() => {
    if (gameState === 'end' && !scoreSavedRef.current) {
      scoreSavedRef.current = true;
      const results = calculateResults();
      const prevHigh = getHighScore();
      const record = {
        score: results.score,
        wordsTyped: stats.wordsTyped,
        skippedWords: stats.skippedWords,
        accuracy: results.accuracy,
        lps: results.lps,
        grade: results.grade,
      };
      saveScore(record);
      if (!prevHigh || results.score > prevHigh.score) {
        setIsNewRecord(true);
      }
    }
  }, [gameState, calculateResults, getHighScore, saveScore, stats]);

  // --- High score for display ---
  const highScore = useMemo(() => {
    const hs = getHighScore();
    return hs ? hs.score : 0;
  }, [getHighScore]);

  // --- Format date for records table ---
  const formatDate = (iso) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '—';
    }
  };

  return (
    <div className="app-container">
      {/* 3D Canvas Background */}
      <div className="canvas-container">
        <Canvas camera={{ position: [0, 0, 8], fov: 50 }}>
          <Scene3D gameState={gameState} timeLeft={timeLeft} />
        </Canvas>
      </div>

      {/* Sound Toggle — always visible */}
      <button
        className="sound-toggle"
        onClick={(e) => {
          e.stopPropagation();
          toggleMute();
        }}
        title={isMuted ? 'Unmute' : 'Mute'}
      >
        {isMuted ? '🔇' : '🔊'}
      </button>

      {/* 2D Overlay */}
      <div className="ui-overlay">
        {/* Cinematic Cutscene overlay */}
        {countdown !== null && (
          <div className="countdown-overlay cutscene">
            <span className="countdown-number" key={countdown}>
              {countdown === 3 && 'READY...'}
              {countdown === 2 && 'SET...'}
              {countdown === 1 && 'DRAW!'}
              {countdown === 0 && ' '}
            </span>
          </div>
        )}

        {/* ── HOME SCREEN ─────────────────────────────────────────── */}
        {gameState === 'home' && (
          <div className={`home-screen ${homeReady ? 'visible' : ''}`}>
            <div className="home-title-wrapper">
              {'SPEED TYPER'.split('').map((char, i) => (
                <span
                  key={i}
                  className="home-title-char"
                  style={{ animationDelay: `${0.5 + i * 0.08}s` }}
                >
                  {char === ' ' ? '\u00A0' : char}
                </span>
              ))}
            </div>
            <p className="home-subtitle">⌨️ The Ultimate Typing Challenge</p>
            <div className="home-prompt">Press any key to begin</div>
            {highScore > 0 && (
              <div className="home-highscore">🏆 Best: {highScore}</div>
            )}
          </div>
        )}

        {/* ── START / MENU SCREEN ─────────────────────────────────── */}
        {gameState === 'start' && !showRecords && (
          <div className="screen game-panel start-screen">
            <h1 className="title">SPEED TYPER</h1>
            <p className="subtitle">How fast can you type, partner?</p>
            {highScore > 0 && (
              <div className="high-score-badge">🏆 HIGH SCORE: {highScore}</div>
            )}
            <p className="game-instructions">
              Type the word shown. Press Space to skip. 60 seconds on the clock.
            </p>
            <button className="btn btn-primary" onClick={handleStartGame}>
              START MISSION
            </button>
            {history.length > 0 && (
              <button
                className="btn btn-back"
                onClick={() => setShowRecords(true)}
              >
                📜 RECORDS
              </button>
            )}
          </div>
        )}

        {/* ── RECORDS MODAL ───────────────────────────────────────── */}
        {gameState === 'start' && showRecords && (
          <div className="screen game-panel records-screen">
            <h2 className="records-title">📜 SCORE RECORDS</h2>
            <div className="records-table-wrapper">
              <table className="records-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Score</th>
                    <th>Grade</th>
                    <th>Words</th>
                    <th>Acc%</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((rec, i) => (
                    <tr key={i} className={i === 0 ? 'latest' : ''}>
                      <td>{i + 1}</td>
                      <td className="val">{rec.score}</td>
                      <td>
                        <span className={`grade-pill grade-${rec.grade === 'A+' ? 'Aplus' : rec.grade}`}>
                          {rec.grade}
                        </span>
                      </td>
                      <td>{rec.wordsTyped}</td>
                      <td>{rec.accuracy}%</td>
                      <td className="date-cell">{formatDate(rec.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              className="btn btn-back"
              onClick={() => setShowRecords(false)}
            >
              ← BACK
            </button>
          </div>
        )}

        {/* ── GAMEPLAY SCREEN ─────────────────────────────────────── */}
        {gameState === 'playing' && (
          <div className="screen game-panel game-screen" onClick={handleGameAreaClick}>
            <input
              ref={hiddenInputRef}
              type="text"
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleInputKeyDown}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              style={{
                position: 'absolute',
                opacity: 0,
                pointerEvents: 'none',
                height: 0,
                width: 0,
              }}
            />
            <div className="game-header">
              <div className="timer-badge">TIME: {timeLeft}s</div>
              <div className="score-badge">SCORE: {stats.wordsTyped}</div>
            </div>
            <div className="word-area">
              <div className="target-word">
                {currentWord.split('').map((char, i) => {
                  let cls = 'char';
                  if (i < input.length) {
                    cls += input[i] === char ? ' correct' : ' incorrect';
                  }
                  return (
                    <span key={i} className={cls}>
                      {char}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="skip-hint">Press SPACE or ENTER to skip →</div>
          </div>
        )}

        {/* ── END SCREEN ──────────────────────────────────────────── */}
        {gameState === 'end' && (
          <div className="screen game-panel end-screen">
            <h2 className="time-up-title">TIME&apos;S UP!</h2>
            {isNewRecord && (
              <div className="new-record-badge">🏆 NEW RECORD!</div>
            )}
            {(() => {
              const results = calculateResults();
              return (
                <>
                  <div className="stats-table">
                    <div className="stat-row">
                      <span>Words Typed</span>
                      <span className="val">{stats.wordsTyped}</span>
                    </div>
                    <div className="stat-row">
                      <span>Words Skipped</span>
                      <span className="val">{stats.skippedWords}</span>
                    </div>
                    <div className="stat-row">
                      <span>Accuracy</span>
                      <span className="val">{results.accuracy}%</span>
                    </div>
                    <div className="stat-row">
                      <span>Letters/Sec</span>
                      <span className="val">{results.lps}</span>
                    </div>
                    <div className="stat-row highlight">
                      <span>Final Score</span>
                      <span className="val">{results.score}</span>
                    </div>
                  </div>
                  <div className="grade-display">
                    <span className="grade-label">GRADE</span>
                    <span className={`grade-letter grade-${results.grade === 'A+' ? 'Aplus' : results.grade}`}>
                      {results.grade}
                    </span>
                  </div>
                </>
              );
            })()}
            <button className="btn btn-primary" onClick={handleStartGame}>
              TRY AGAIN
            </button>
            <button
              className="btn btn-back"
              onClick={() => setGameState('start')}
            >
              MAIN MENU
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
