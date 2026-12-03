"use client";

import { useEffect, useReducer, useState, type CSSProperties, type FormEvent } from "react";
import { COURSES, TOTAL, tensOf, makePlan, nextCount, previousCount, readSession, roundType, type Mode, type Session } from "../lib/practice";

const STORAGE_KEY = "sun-salutation-session-v1";
type State = Session & { ready: boolean; storageFailed: boolean };
type Action = { type: 'restore'; session: Session | null; failed: boolean } | { type: 'start'; rounds: number[]; total: number } | { type: 'next' | 'back' | 'reset' | 'storage-failed' };
const initial: State = { total: TOTAL, count: 0, bRounds: [], started: false, ready: false, storageFailed: false };
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'restore': return { ...state, ...(action.session ?? {}), ready: true, storageFailed: action.failed };
    case 'start': return { ...state, total: action.total, count: 0, bRounds: action.rounds, started: true };
    case 'next': return { ...state, count: nextCount(state.count, state.total) };
    case 'back': return { ...state, count: previousCount(state.count) };
    case 'reset': return { ...state, count: 0, started: false };
    case 'storage-failed': return state.storageFailed ? state : { ...state, storageFailed: true };
  }
}

export default function Home() {
  const [session, dispatch] = useReducer(reducer, initial);
  const [course, setCourse] = useState<number>(TOTAL);
  const [mode, setMode] = useState<Mode>('a');
  const [interval, setInterval] = useState('10');
  const [custom, setCustom] = useState('10、20、30、40、50、60、70、80、90、100');
  const [submitted, setSubmitted] = useState(false);
  const [lastFrom, setLastFrom] = useState('101');
  const [rangeError, setRangeError] = useState('');
  const [resetPending, setResetPending] = useState(false);
  const plan = makePlan(mode, interval, custom, course);
  const finished = session.count === session.total;
  const currentRound = session.count + 1;
  const currentType = roundType(currentRound, session.bRounds);
  const nextB = session.bRounds.find(n => n > currentRound);

  function chooseCourse(total: number) {
    setCourse(total);
    setCustom(tensOf(total).join('、'));
    setLastFrom(String(Math.floor(total / 10) * 10 + 1));
    setRangeError('');
    setSubmitted(false);
  }

  useEffect(() => {
    try { dispatch({ type: 'restore', session: readSession(localStorage.getItem(STORAGE_KEY)), failed: false }); }
    catch { dispatch({ type: 'restore', session: null, failed: true }); }
  }, []);
  useEffect(() => {
    if (!session.ready || session.storageFailed) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, total: session.total, count: session.count, bRounds: session.bRounds, started: session.started }));
    } catch { dispatch({ type: 'storage-failed' }); }
  }, [session]);

  function toggleRound(round: number) {
    const selected = new Set(plan.rounds);
    if (selected.has(round)) selected.delete(round); else selected.add(round);
    setCustom([...selected].sort((a, b) => a - b).join('、'));
    setSubmitted(false);
  }
  function fillLastRounds() {
    const normalized = lastFrom.normalize('NFKC').trim();
    if (!/^\d+$/.test(normalized) || Number(normalized) < 1 || Number(normalized) > course) {
      setRangeError(`開始する回を1〜${course}の整数で入力してください。`);
      return;
    }
    const selected = new Set(plan.rounds);
    for (let n = Number(normalized); n <= course; n++) selected.add(n);
    setCustom([...selected].sort((a, b) => a - b).join('、'));
    setRangeError('');
  }
  function roundButton(n: number) {
    const selected = plan.rounds.includes(n);
    return <button type="button" className={`round-button ${selected ? 'chosen' : ''}`} key={n} aria-pressed={selected} aria-label={`${n}回目 ${selected ? 'B' : 'A'}`} onClick={() => toggleRound(n)}>{n}<span>{selected ? 'B' : 'A'}</span></button>;
  }
  function start(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!plan.error) { dispatch({ type: 'start', rounds: plan.rounds, total: course }); setSubmitted(false); }
  }
  function reset() {
    setMode(session.bRounds.length ? 'custom' : 'a');
    chooseCourse(session.total);
    if (session.bRounds.length) setCustom(session.bRounds.join('、'));
    dispatch({ type: 'reset' });
    setResetPending(false);
    setSubmitted(false);
  }

  return (
    <main className="app-shell">
      {!session.ready ? <p className="loading" role="status">練習の記録を読み込んでいます…</p> : !session.started ? (
        <section className="setup-panel" aria-labelledby="setup-title">
          <h1 id="setup-title">太陽礼拝</h1>
          <p className="muted">自分のペースで、ひとつずつ。</p>
          <form onSubmit={start} noValidate>
            <fieldset className="course-options">
              <legend className="sr-only">コース</legend>
              {COURSES.map(total => (
                <label className={`course-sun ${course === total ? 'selected' : ''}`} key={total}>
                  <input className="sr-only" type="radio" name="course" value={total} checked={course === total} onChange={() => chooseCourse(total)} />
                  <strong>{total}</strong><span>{total === 108 ? 'フルコース' : 'トライコース'}</span>
                </label>
              ))}
            </fieldset>
            <button className="primary-button" type="submit">はじめる</button>
            <p className="course-summary" aria-live="polite">{plan.error ? 'Bの設定を確認してください' : plan.rounds.length ? `A ${course - plan.rounds.length}回 ＋ B ${plan.rounds.length}回` : `太陽礼拝Aを${course}回`}</p>
            {submitted && plan.error && <p className="error-message" role="alert">{plan.error}</p>}
            <details className="more-settings"><summary>太陽礼拝Bも入れる</summary>
            <fieldset className="mode-options">
              <legend>太陽礼拝Bの入れ方</legend>
              {([
                ['a', `Aだけで${course}回`, 'すべて太陽礼拝Aで行う'],
                ['interval', '決まった間隔でBを入れる', '10・20・30回目など'],
                ['custom', 'Bにする回を自分で選ぶ', '区切りごと・最後は全部Bなど'],
              ] as const).map(([value, title, description]) => (
                <label className={`mode-option ${mode === value ? 'selected' : ''}`} key={value}>
                  <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => { setMode(value); setSubmitted(false); }} />
                  <span><strong>{title}</strong><small>{description}</small></span>
                </label>
              ))}
            </fieldset>
            {mode === 'interval' && <div className="field-block">
              <label htmlFor="interval">Bを入れる間隔</label>
              <div className="interval-input"><input id="interval" type="text" inputMode="numeric" value={interval} onChange={e => setInterval(e.target.value)} aria-invalid={submitted && !!plan.error} aria-describedby="plan-help" maxLength={3} /><span>回ごとにB</span></div>
            </div>}
            {mode === 'custom' && <div className="custom-picker">
              <div className="picker-heading"><h3>区切りの回を選ぶ</h3><span>選んだ回がBになります</span></div>
              <div className="round-grid" aria-label="10回ごとの区切り">{tensOf(course).map(roundButton)}</div>
              <div className="picker-heading"><h3>最後の{course % 10}回</h3></div>
              <div className="round-grid" aria-label={`${course - course % 10 + 1}回目から${course}回目`}>{Array.from({ length: course % 10 }, (_, i) => roundButton(course - course % 10 + 1 + i))}</div>
              <div className="last-rounds">
                <label htmlFor="last-from">ここから最後まで、まとめてBにする</label>
                <div className="range-controls"><input id="last-from" type="text" inputMode="numeric" value={lastFrom} onChange={e => { setLastFrom(e.target.value); setRangeError(''); }} maxLength={3} aria-invalid={!!rangeError} aria-describedby={rangeError ? 'range-error' : undefined} /><span>〜{course}回目</span><button type="button" className="secondary-button" onClick={fillLastRounds}>Bにする</button></div>
                {rangeError && <p className="error-message" id="range-error" role="alert">{rangeError}</p>}
              </div>
              <details className="all-rounds"><summary>1〜{course}回目から自由に選ぶ</summary><div className="round-grid" aria-label="すべての回">{Array.from({ length: course }, (_, i) => roundButton(i + 1))}</div></details>
              <div className="selection-actions"><button type="button" className="text-button" onClick={() => setCustom(tensOf(course).join('、'))}>10回ごとにBを選ぶ</button><button type="button" className="text-button" onClick={() => setCustom('')}>Bをすべて外す</button></div>
              <details><summary>数字で直接入力する</summary><div className="field-block"><label htmlFor="custom-rounds">Bにする回</label><textarea id="custom-rounds" rows={3} value={custom} onChange={e => setCustom(e.target.value)} placeholder="例：10、20、30" aria-invalid={submitted && !!plan.error} aria-describedby="plan-help" maxLength={800} /></div></details>
            </div>}
            {mode !== 'a' && <p className="field-help" id="plan-help">1〜{course}回目から指定。Bも合計{course}回に含めます。</p>}
            {!plan.error && <div className="plan-summary" aria-live="polite">
              <p><strong>A {course - plan.rounds.length}回</strong><span>＋</span><strong className="b-text">B {plan.rounds.length}回</strong><span>＝ 合計{course}回</span></p>
              {plan.rounds.length > 0 && <details><summary>Bのタイミングを確認</summary><p className="round-list">{plan.rounds.join('・')}回目</p></details>}
            </div>}
            </details>
          </form>
        </section>
      ) : (
        <section className="practice-panel" aria-label="練習カウンター">
          <div className="stage">
            {finished ? <div className="sun" style={{ '--rise': 1 } as CSSProperties}>
              <strong>{session.total}</strong><span>おつかれさまでした</span>
            </div> : <button className={`sun ${currentType === 'B' ? 'is-b' : ''}`} style={{ '--rise': session.count / session.total } as CSSProperties} aria-label={`${currentRound}回目を終えた`} onClick={() => dispatch({ type: 'next' })}>
              <strong>{session.count}</strong><span>/ {session.total}</span>
            </button>}
          </div>
          <div className="sea">
          <progress className="sr-only" value={session.count} max={session.total} aria-label={`${session.total}回の進み具合`} />
          {finished ? <div className="finish-panel" role="status">
            <h2>{session.total}回、のぼりきりました。</h2><p>今日の自分に、ありがとう。</p>
          </div> : <div className="current-round" aria-live="polite" aria-atomic="true">
            <p>いま {currentRound}回目</p>
            <h2>太陽礼拝 <span className={currentType === 'B' ? 'type-b' : ''}>{currentType}</span></h2>
            <p className="next-hint">{session.count === 0 ? '1回終えたら、太陽をタップ' : session.bRounds.length === 0 ? `あと${session.total - session.count}回` : nextB ? `次のBは ${nextB}回目` : currentType === 'B' ? '今回が最後のBです' : '残りはすべてAです'}</p>
          </div>}
          <div className="practice-actions">
            <button className="secondary-button" disabled={session.count === 0} onClick={() => dispatch({ type: 'back' })}>1回戻す</button>
            <button className="text-button" onClick={() => setResetPending(true)}>設定してやり直す</button>
          </div>
          {resetPending && <div className="reset-confirm" role="alert">
            <p>カウントを0に戻して、設定し直しますか？</p>
            <div><button className="secondary-button" onClick={() => setResetPending(false)}>続ける</button><button className="secondary-button" onClick={reset}>0に戻して設定する</button></div>
          </div>}
          {session.bRounds.length > 0 && <details className="current-plan"><summary>今回のBの設定</summary><p>{session.bRounds.length ? `${session.bRounds.join('・')}回目をBにします。Bも${session.total}回に含みます。` : 'すべて太陽礼拝Aで行います。'}</p></details>}
          </div>
        </section>
      )}
      {session.storageFailed && <p className="save-note" role="status">このブラウザでは記録を保存できません。練習中はページを閉じずにお使いください。</p>}
    </main>
  );
}
