import { useEffect, useMemo, useState } from "react";
import { CreateDeck, Flashcards } from "./Extras";
import { buildQuiz, builtIn, liveStreak, load, mastery, record, save, todayXp, type Deck, type Stats } from "./study";

type IconName =
  | "book"
  | "bolt"
  | "check"
  | "chevron"
  | "clock"
  | "flame"
  | "heart"
  | "home"
  | "leaf"
  | "lock"
  | "medal"
  | "menu"
  | "restart"
  | "spark"
  | "target"
  | "trophy"
  | "user"
  | "x";

function Icon({
  name,
  size = 20,
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
        <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z" />
      </>
    ),
    bolt: <path d="m13 2-9 12h8l-1 8 9-12h-8l1-8Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    flame: (
      <path d="M12.5 2.5c.6 4-2.2 5.1-2.2 7.8 0 1.2.7 2 1.7 2.7-.1-2.2 1.2-3.5 2.5-4.8 2.1 1.8 3.5 4.2 3.5 6.9A6 6 0 0 1 6 15c0-3 1.6-5.7 3.9-7.6.1 2 .7 2.8 1.2 3.2.7-2.6-.2-5.5 1.4-8.1Z" />
    ),
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
    home: (
      <>
        <path d="m3 11 9-8 9 8" />
        <path d="M5 10v10h14V10M9 20v-6h6v6" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 4C12 4 5 7.5 5 14c0 3 2 5 5 5 6.5 0 10-7 10-15Z" />
        <path d="M4 21c2.5-5.5 6.5-9 12-12" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    medal: (
      <>
        <circle cx="12" cy="14" r="6" />
        <path d="M8.5 8.5 6 3h4l2 5 2-5h4l-2.5 5.5M12 11l1 2 2 .3-1.5 1.5.4 2.2-1.9-1-1.9 1 .4-2.2L9 13.3l2-.3 1-2Z" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    restart: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
      </>
    ),
    spark: (
      <>
        <path d="m12 2 1.7 5.3L19 9l-5.3 1.7L12 16l-1.7-5.3L5 9l5.3-1.7L12 2Z" />
        <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    trophy: (
      <>
        <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM9 20h6M12 13v7" />
        <path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    x: <path d="m6 6 12 12M18 6 6 18" />,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

const answerLetters = ["A", "B", "C", "D"];

function QuizGame({ deck, stats, onAnswer, onHome, onCards }: { deck: Deck; stats: Stats; onAnswer: (key: string, ok: boolean) => void; onHome: () => void; onCards: () => void }) {
  const [questions, setQuestions] = useState(() => buildQuiz(deck, stats));
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [lives, setLives] = useState(3);
  const score = stats.xp;
  const streak = liveStreak(stats);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [finished, setFinished] = useState(false);

  const question = questions[questionIndex];
  const progress = ((questionIndex + (checked ? 1 : 0)) / questions.length) * 100;
  const isCorrect = selected === question.correct;

  const encouragement = useMemo(() => {
    if (!checked) return null;
    return isCorrect
      ? { title: "Brilliant!", body: "This card will come back later." }
      : { title: "Not quite", body: `The correct answer is ${question.answers[question.correct]}.` };
  }, [checked, isCorrect, question]);

  function checkAnswer() {
    if (selected === null || checked) return;
    setChecked(true);
    onAnswer(question.key, isCorrect);
    if (isCorrect) setRoundCorrect((value) => value + 1);
    else setLives((value) => Math.max(0, value - 1));
  }

  function nextQuestion() {
    if (questionIndex === questions.length - 1 || lives === 0) {
      setFinished(true);
      return;
    }
    setQuestionIndex((value) => value + 1);
    setSelected(null);
    setChecked(false);
  }

  function restart() {
    setQuestions(buildQuiz(deck, stats));
    setQuestionIndex(0);
    setSelected(null);
    setChecked(false);
    setRoundCorrect(0);
    setLives(3);
    setFinished(false);
  }

  const navItems: { label: string; icon: IconName; active?: boolean; go: () => void }[] = [
    { label: "Decks", icon: "home", go: onHome },
    { label: "Quiz", icon: "target", active: true, go: () => setMenuOpen(false) },
    { label: "Flashcards", icon: "book", go: onCards },
  ];

  return (
    <div className="min-h-screen bg-[#f5f7f2] text-[#20271f]">
      <header className="fixed inset-x-0 top-0 z-40 h-20 border-b border-[#dfe5da] bg-[#fbfcf8]/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-[1500px] items-center justify-between px-5 sm:px-8">
          <button onClick={onHome} className="flex items-center gap-3" aria-label="Study Game home">
            <img src="/logo.png" alt="" className="h-11 w-11 object-contain" />
            <span className="text-xl font-extrabold tracking-[-0.04em]">Study Game</span>
          </button>
          <div className="hidden items-center gap-4 sm:flex">
            <div className="flex items-center gap-2 rounded-full border border-[#e1e5dc] bg-white px-4 py-2 text-sm font-bold shadow-sm">
              <span className="text-[#ee7647]"><Icon name="flame" size={19} /></span>
              {streak} day streak
            </div>
          </div>
          <button
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#dfe5da] bg-white sm:hidden"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label="Toggle menu"
          >
            <Icon name={menuOpen ? "x" : "menu"} />
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1500px] pt-20">
        <aside className={`${menuOpen ? "flex" : "hidden"} fixed inset-x-0 top-20 z-30 h-[calc(100vh-5rem)] flex-col border-r border-[#dfe5da] bg-[#fbfcf8] p-5 sm:flex sm:w-[230px] lg:w-[260px]`}>
          <nav className="space-y-2">
            {navItems.map((item) => (
              <button
                key={item.label}
                onClick={item.go}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-sm font-bold transition ${
                  item.active
                    ? "bg-[#dfff78] text-[#233a2b] shadow-[inset_0_0_0_1px_#c9e460]"
                    : "text-[#687064] hover:bg-[#edf1e9] hover:text-[#283129]"
                }`}
              >
                <Icon name={item.icon} size={20} strokeWidth={item.active ? 2.5 : 2} />
                {item.label}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-[22px] bg-[#243a2b] p-5 text-white">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#dfff78] text-[#243a2b]">
              <Icon name="spark" size={20} />
            </div>
            <p className="font-extrabold">Daily challenge</p>
            <p className="mt-1 text-xs leading-5 text-[#c9d4c9]">Earn 400 XP today to keep your momentum.</p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#dfff78]" style={{ width: `${Math.min(100, todayXp(stats) / 4)}%` }} />
            </div>
            <p className="mt-2 text-right text-[11px] font-bold text-[#dfff78]">{todayXp(stats)} / 400 XP</p>
          </div>
        </aside>

        <main className="min-h-[calc(100vh-5rem)] flex-1 sm:ml-[230px] lg:ml-[260px]">
          <div className="mx-auto max-w-[1080px] px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
            <section className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-extrabold tracking-[0.16em] text-[#73806f]">
                  <Icon name="leaf" size={16} />
                  Study deck
                </div>
                <h1 className="text-3xl font-black tracking-[-0.04em] sm:text-[38px]">{deck.name}</h1>
                <p className="mt-2 text-sm text-[#697166]">Cards you miss come back sooner.</p>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="stat-pill">
                  <span className="text-[#e35354]"><Icon name="heart" size={18} /></span>
                  <strong>{lives}</strong>
                  <span className="text-[#8c9288]">lives</span>
                </div>
                <div className="stat-pill">
                  <span className="text-[#ef9749]"><Icon name="bolt" size={18} /></span>
                  <strong>{score}</strong>
                  <span className="text-[#8c9288]">XP</span>
                </div>
              </div>
            </section>

            <section className="mb-6 rounded-[20px] border border-[#dfe5da] bg-white px-5 py-4 shadow-[0_8px_30px_rgba(47,64,43,0.04)] sm:px-6">
              <div className="mb-3 flex items-center justify-between text-xs font-bold">
                <span className="text-[#586254]">Lesson progress</span>
                <span className="text-[#32533b]">{Math.round(progress)}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#e8ece4]">
                <div
                  className="h-full rounded-full bg-[#9bc53d] transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </section>

            {finished ? (
              <section className="overflow-hidden rounded-[28px] border border-[#dfe5da] bg-white shadow-[0_18px_50px_rgba(42,57,39,0.08)]">
                <div className="relative flex min-h-[470px] flex-col items-center justify-center overflow-hidden p-8 text-center">
                  <div className="absolute -left-16 top-8 h-44 w-44 rounded-full bg-[#e9f8ad]/70 blur-2xl" />
                  <div className="absolute -right-14 bottom-6 h-52 w-52 rounded-full bg-[#dbeadd]/70 blur-2xl" />
                  <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-[30px] bg-[#dfff78] text-[#294131] shadow-[0_10px_0_#b5d15c]">
                    <Icon name="trophy" size={48} strokeWidth={1.8} />
                  </div>
                  <p className="relative text-xs font-black tracking-[0.18em] text-[#7c8b77]">LESSON COMPLETE</p>
                  <h2 className="relative mt-3 text-4xl font-black tracking-[-0.05em]">{lives === 0 ? "Out of lives" : "You crushed it!"}</h2>
                  <p className="relative mt-3 max-w-md text-sm leading-6 text-[#6f776c]">
                    You answered {roundCorrect} of {questions.length} questions correctly and earned {roundCorrect * 40} XP.
                  </p>
                  <div className="relative my-7 grid w-full max-w-md grid-cols-3 gap-3">
                    <ResultStat icon="check" value={`${roundCorrect}/${questions.length}`} label="Correct" color="text-[#53984f]" />
                    <ResultStat icon="bolt" value={`+${roundCorrect * 40}`} label="XP earned" color="text-[#e58b36]" />
                    <ResultStat icon="flame" value={`${streak}`} label="Day streak" color="text-[#e86440]" />
                  </div>
                  <button className="primary-button relative" onClick={restart}>
                    <Icon name="restart" size={19} />
                    Play again
                  </button>
                </div>
              </section>
            ) : (
              <section className="overflow-hidden rounded-[28px] border border-[#dfe5da] bg-white shadow-[0_18px_50px_rgba(42,57,39,0.08)]">
                <div className="border-b border-[#e5e9e2] px-6 py-5 sm:px-8">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#eaf3dc] px-3 py-1.5 text-[10px] font-black tracking-[0.16em] text-[#4d6a46]">
                      {question.category}
                    </span>
                    <div className="flex items-center gap-2 text-xs font-bold text-[#7b8478]">
                      <Icon name="clock" size={16} />
                      Question {questionIndex + 1} of {questions.length}
                    </div>
                  </div>
                  <h2 className="mt-5 max-w-2xl text-2xl font-extrabold leading-[1.25] tracking-[-0.025em] sm:text-[29px]">
                    {question.prompt}
                  </h2>
                </div>

                <div className="p-6 sm:p-8">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {question.answers.map((answer, index) => {
                      const selectedAnswer = selected === index;
                      const correctAnswer = checked && index === question.correct;
                      const wrongAnswer = checked && selectedAnswer && !isCorrect;
                      return (
                        <button
                          key={answer}
                          disabled={checked}
                          onClick={() => setSelected(index)}
                          className={`group flex min-h-20 items-center gap-4 rounded-[18px] border-2 px-4 py-4 text-left transition-all ${
                            correctAnswer
                              ? "border-[#72ae58] bg-[#f0fae8] text-[#244125]"
                              : wrongAnswer
                                ? "border-[#e98677] bg-[#fff2ef] text-[#642b26]"
                                : selectedAnswer
                                  ? "border-[#789b58] bg-[#f5faed] shadow-[0_4px_0_#c8dab8]"
                                  : "border-[#e4e8e0] bg-[#fcfdfa] hover:-translate-y-0.5 hover:border-[#bdcbb4] hover:shadow-[0_5px_0_#e6ebe2]"
                          }`}
                        >
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-black ${
                              correctAnswer
                                ? "bg-[#73ad59] text-white"
                                : wrongAnswer
                                  ? "bg-[#e98677] text-white"
                                  : selectedAnswer
                                    ? "bg-[#334e3a] text-[#dfff78]"
                                    : "bg-[#edf0ea] text-[#626a5f] group-hover:bg-[#e4eadf]"
                            }`}
                          >
                            {correctAnswer ? <Icon name="check" size={18} strokeWidth={3} /> : wrongAnswer ? <Icon name="x" size={18} strokeWidth={3} /> : answerLetters[index]}
                          </span>
                          <span className="font-bold">{answer}</span>
                        </button>
                      );
                    })}
                  </div>

                  {encouragement && (
                    <div
                      className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 ${
                        isCorrect
                          ? "border-[#cfe4c2] bg-[#f3faed] text-[#34582f]"
                          : "border-[#f0d2ca] bg-[#fff5f2] text-[#754039]"
                      }`}
                    >
                      <span className="mt-0.5">
                        <Icon name={isCorrect ? "spark" : "book"} size={20} />
                      </span>
                      <div>
                        <p className="text-sm font-extrabold">{encouragement.title}</p>
                        <p className="mt-0.5 text-xs leading-5 opacity-80">{encouragement.body}</p>
                      </div>
                    </div>
                  )}

                  <div className="mt-7 flex flex-col-reverse items-center justify-between gap-4 border-t border-[#e8ebe6] pt-6 sm:flex-row">
                    <button onClick={onCards} className="flex items-center gap-2 text-xs font-bold text-[#838a80] hover:text-[#3e493c]">
                      <Icon name="book" size={17} />
                      Review flashcards
                    </button>
                    {!checked ? (
                      <button
                        className="primary-button w-full disabled:cursor-not-allowed disabled:bg-[#dfe4dc] disabled:text-[#9ca39a] disabled:shadow-none sm:w-auto"
                        onClick={checkAnswer}
                        disabled={selected === null}
                      >
                        Check answer
                        <Icon name="chevron" size={18} />
                      </button>
                    ) : (
                      <button className="primary-button w-full sm:w-auto" onClick={nextQuestion}>
                        {questionIndex === questions.length - 1 || lives === 0 ? "See results" : "Next question"}
                        <Icon name="chevron" size={18} />
                      </button>
                    )}
                  </div>
                </div>
              </section>
            )}

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <MiniCard icon="flame" label="Current streak" value={`${streak} days`} color="bg-[#fff0e8] text-[#e06c3e]" />
              <MiniCard icon="medal" label="Deck mastered" value={`${mastery(deck, stats)}%`} color="bg-[#eef0ff] text-[#626bc0]" />
              <MiniCard icon="target" label="Accuracy" value={`${Math.round((roundCorrect / Math.max(1, questionIndex + (checked ? 1 : 0))) * 100)}%`} color="bg-[#eaf5e3] text-[#4e934b]" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function MiniCard({ icon, label, value, color }: { icon: IconName; label: string; value: string; color: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[18px] border border-[#e1e6de] bg-white p-4">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
        <Icon name={icon} size={19} />
      </span>
      <div>
        <p className="text-[11px] font-bold text-[#8a9187]">{label}</p>
        <p className="text-sm font-black">{value}</p>
      </div>
    </div>
  );
}

function ResultStat({ icon, value, label, color }: { icon: IconName; value: string; label: string; color: string }) {
  return (
    <div className="rounded-2xl border border-[#e3e8df] bg-[#fafbf8] p-4">
      <span className={`mx-auto flex w-fit ${color}`}><Icon name={icon} size={21} /></span>
      <p className="mt-2 text-lg font-black">{value}</p>
      <p className="text-[10px] font-bold text-[#8a9287]">{label}</p>
    </div>
  );
}

type HomeProps = { decks: Deck[]; stats: Stats; open: (id: string, screen: "game" | "cards") => void; onCreate: () => void; onDelete: (id: string) => void };

function HomePage({ decks, stats, open, onCreate, onDelete }: HomeProps) {
  const onPlay = () => open(decks[0].id, "game");
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-hidden bg-[#f7f8f3] text-[#20271f]">
      <header className="relative z-40 border-b border-[#dfe5da] bg-[#fbfcf8]/90 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-[1320px] items-center justify-between px-5 sm:px-8">
          <a href="#" className="flex items-center gap-3" aria-label="Study Game home">
            <img src="/logo.png" alt="" className="h-11 w-11 object-contain" />
            <span className="text-xl font-extrabold tracking-[-0.04em]">Study Game</span>
          </a>

          <nav className="hidden items-center gap-8 md:flex">
            <a className="text-sm font-extrabold text-[#263127]" href="#subjects">Decks</a>
            <a className="text-sm font-bold text-[#737a70] transition hover:text-[#263127]" href="#progress">My progress</a>
            <a className="text-sm font-bold text-[#737a70] transition hover:text-[#263127]" href="#how-it-works">How it works</a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button className="flex h-10 items-center gap-2 rounded-full border border-[#dfe5da] bg-white px-4 text-xs font-extrabold shadow-sm">
              <span className="text-[#ed7143]"><Icon name="flame" size={18} /></span>
              {liveStreak(stats)} day streak
            </button>
            <button onClick={onPlay} className="primary-button !min-h-10 !rounded-full !px-5 !py-2">
              Play now
            </button>
          </div>

          <button
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#dfe5da] bg-white md:hidden"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label="Toggle menu"
          >
            <Icon name={mobileOpen ? "x" : "menu"} />
          </button>
        </div>
        {mobileOpen && (
          <div className="absolute inset-x-0 top-20 border-b border-[#dfe5da] bg-[#fbfcf8] p-5 shadow-xl md:hidden">
            <nav className="flex flex-col gap-1">
              <a className="rounded-xl px-4 py-3 text-sm font-bold hover:bg-[#edf1e9]" href="#subjects" onClick={() => setMobileOpen(false)}>Decks</a>
              <a className="rounded-xl px-4 py-3 text-sm font-bold hover:bg-[#edf1e9]" href="#progress" onClick={() => setMobileOpen(false)}>My progress</a>
              <a className="rounded-xl px-4 py-3 text-sm font-bold hover:bg-[#edf1e9]" href="#how-it-works" onClick={() => setMobileOpen(false)}>How it works</a>
              <button onClick={onPlay} className="primary-button mt-3 w-full">Play now</button>
            </nav>
          </div>
        )}
      </header>

      <main>
        <section className="relative border-b border-[#dfe5da]">
          <div className="hero-grid absolute inset-0 opacity-50" />
          <div className="absolute left-[7%] top-24 h-40 w-40 rounded-full bg-[#ddff73]/30 blur-3xl" />
          <div className="mx-auto grid max-w-[1320px] items-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
            <div className="relative z-10 max-w-2xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#ccdabd] bg-white/80 px-4 py-2 text-[11px] font-black tracking-[0.12em] text-[#426047] shadow-sm">
                <Icon name="spark" size={15} />
                LEARN. PLAY. LEVEL UP.
              </div>
              <h1 className="max-w-[700px] text-[48px] font-black leading-[0.98] tracking-[-0.065em] sm:text-[64px] lg:text-[76px]">
                Make studying your <span className="relative inline-block text-[#41624b]">favorite game.<span className="absolute -bottom-1 left-0 h-2 w-full -rotate-1 rounded-full bg-[#d8f56d] -z-10" /></span>
              </h1>
              <p className="mt-7 max-w-lg text-base leading-7 text-[#687066] sm:text-lg">
                Quick challenges, real progress, and rewards that keep you moving. Pick a subject and start your next winning streak.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button onClick={onPlay} className="primary-button !min-h-14 !rounded-2xl !px-7 !text-sm">
                  Start today&apos;s challenge
                  <Icon name="chevron" size={19} />
                </button>
                <a href="#subjects" className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-[#dce2d8] bg-white px-7 text-sm font-extrabold transition hover:border-[#b9c7b3]">
                  See my decks
                </a>
              </div>
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-bold text-[#747d71]">
                <span className="flex items-center gap-2"><span className="text-[#629357]"><Icon name="check" size={17} strokeWidth={3} /></span> 5-minute rounds</span>
                <span className="flex items-center gap-2"><span className="text-[#629357]"><Icon name="check" size={17} strokeWidth={3} /></span> Track every win</span>
                <span className="flex items-center gap-2"><span className="text-[#629357]"><Icon name="check" size={17} strokeWidth={3} /></span> Learn at your pace</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[520px]">
              <div className="absolute -left-8 top-10 h-[88%] w-[96%] rotate-[-4deg] rounded-[36px] bg-[#dfff78]" />
              <div className="relative rotate-[1.5deg] rounded-[32px] border border-[#304b37] bg-[#294433] p-5 shadow-[0_25px_60px_rgba(36,58,43,0.22)] sm:p-7">
                <div className="flex items-center justify-between text-white">
                  <div>
                    <p className="text-[10px] font-black tracking-[0.18em] text-[#c2d0c4]">TODAY&apos;S QUEST</p>
                    <h2 className="mt-1 text-xl font-extrabold">{decks[0].name}</h2>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dfff78] text-[#294433]">
                    <Icon name="book" size={24} />
                  </div>
                </div>

                <div className="mt-7 rounded-[24px] bg-[#fbfcf8] p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#e9f2df] px-3 py-1.5 text-[9px] font-black tracking-[0.14em] text-[#52704e]">ITP 130</span>
                    <span className="text-[10px] font-bold text-[#91978f]">1 of 5</span>
                  </div>
                  <p className="mt-5 text-lg font-extrabold leading-snug tracking-[-0.02em]">Which theory judges an action by duty, not results?</p>
                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    {["Utilitarian", "Deontology", "Virtue", "Rights"].map((answer, index) => (
                      <div key={answer} className={`flex items-center gap-2 rounded-xl border p-3 text-[10px] font-bold ${index === 1 ? "border-[#789b58] bg-[#f1f8e7]" : "border-[#e3e7df] bg-white"}`}>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-lg text-[9px] font-black ${index === 1 ? "bg-[#334e3a] text-[#dfff78]" : "bg-[#edf0ea] text-[#697166]"}`}>{answerLetters[index]}</span>
                        {answer}
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-[#e8ece4]"><span className="w-1/5 rounded-full bg-[#9bc53d]" /></div>
                </div>

              </div>
              <div className="absolute -right-5 -top-7 flex rotate-[8deg] items-center gap-2 rounded-2xl border border-[#ead8cc] bg-white px-4 py-3 shadow-lg">
                <span className="text-[#ec7147]"><Icon name="flame" size={20} /></span>
                <div><p className="text-sm font-black">{liveStreak(stats)} days</p><p className="text-[9px] font-bold text-[#8a9187]">CURRENT STREAK</p></div>
              </div>
              <div className="absolute -bottom-6 -left-5 flex rotate-[-5deg] items-center gap-2 rounded-2xl border border-[#dce4d7] bg-white px-4 py-3 shadow-lg">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#edf6df] text-[#5d924e]"><Icon name="trophy" size={18} /></span>
                <div><p className="text-sm font-black">+40 XP</p><p className="text-[9px] font-bold text-[#8a9187]">QUEST REWARD</p></div>
              </div>
            </div>
          </div>
        </section>

        <section id="subjects" className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-black tracking-[0.18em] text-[#6e826b]">CHOOSE YOUR PATH</p>
              <h2 className="mt-3 text-3xl font-black tracking-[-0.04em] sm:text-4xl">What will you master next?</h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-[#747c71]">Build knowledge one round at a time with subjects designed to make every answer count.</p>
          </div>

          <button onClick={onCreate} className="primary-button mt-8">Make a deck from notes</button>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {decks.map((deck) => (
              <div key={deck.id} className="rounded-[24px] border border-[#dfe5da] bg-white p-5">
                <h3 className="text-lg font-black">{deck.name}</h3>
                <p className="mt-1 text-xs text-[#697166]">{deck.cards.length} cards, {mastery(deck, stats)}% mastered</p>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#e9ede6]">
                  <div className="h-full rounded-full bg-[#94bd43]" style={{ width: `${mastery(deck, stats)}%` }} />
                </div>
                <div className="mt-5 flex items-center gap-4 text-sm font-extrabold">
                  <button className="primary-button" onClick={() => open(deck.id, "game")}>Quiz</button>
                  <button onClick={() => open(deck.id, "cards")}>Flashcards</button>
                  {deck.custom && <button className="ml-auto text-xs text-[#9a463e]" onClick={() => onDelete(deck.id)}>Delete</button>}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="progress" className="bg-[#23392a] text-white">
          <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dfff78] text-[#23392a]"><Icon name="medal" size={25} /></span>
              <h2 className="mt-6 text-3xl font-black tracking-[-0.04em] sm:text-4xl">Small wins become big progress.</h2>
              <p className="mt-4 max-w-md text-sm leading-7 text-[#bdcbbf]">Stay motivated with streaks, levels, and instant feedback. Your dashboard makes it easy to see how far you have come.</p>
              <button onClick={onPlay} className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#dfff78] px-6 text-sm font-black text-[#243a2b] transition hover:bg-[#e8ff9c]">
                Keep my streak going <Icon name="chevron" size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <ProgressTile icon="flame" value={`${liveStreak(stats)}`} label="day streak" accent="text-[#ff8a5c]" />
              <ProgressTile icon="bolt" value={`${stats.xp}`} label="total XP" accent="text-[#dfff78]" />
              <ProgressTile icon="target" value={`${decks.length}`} label="decks" accent="text-[#a9d9ff]" />
              <ProgressTile icon="trophy" value={`${todayXp(stats)}`} label="XP today" accent="text-[#ddc5ff]" />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8">
          <div className="grid gap-6 rounded-[28px] border border-[#dfe5da] bg-white p-7 sm:grid-cols-3 sm:p-10">
            <Step number="01" title="Add your notes" body="Paste terms and answers to make a deck." />
            <Step number="02" title="Play a quick round" body="Answer up to ten questions with instant feedback." />
            <Step number="03" title="Build your streak" body="Return each day, earn XP, and watch your skills grow." />
          </div>
        </section>
      </main>

      <footer className="border-t border-[#dfe5da] bg-[#f0f3ec]">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-4 px-5 py-7 sm:flex-row sm:px-8">
          <div className="flex items-center gap-2 text-sm font-black"><Icon name="bolt" size={17} /> Study Game</div>
          <p className="text-xs text-[#7c8479]">Learn something new. Then come back stronger.</p>
          <p className="text-[10px] font-bold text-[#959c92]">© 2026 STUDY GAME</p>
        </div>
      </footer>
    </div>
  );
}

function ProgressTile({ icon, value, label, accent }: { icon: IconName; value: string; label: string; accent: string }) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-white/[0.06] p-4 sm:p-5">
      <span className={accent}><Icon name={icon} size={21} /></span>
      <p className="mt-6 text-2xl font-black tracking-[-0.04em]">{value}</p>
      <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#aebdaf]">{label}</p>
    </div>
  );
}

function Step({ number, title, body }: { number: string; title: string; body: string }) {
  return (
    <div className="flex gap-4">
      <span className="text-xs font-black text-[#8bab45]">{number}</span>
      <div>
        <h3 className="font-extrabold">{title}</h3>
        <p className="mt-2 text-xs leading-5 text-[#7a8277]">{body}</p>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<{ screen: "home" | "game" | "cards" | "create"; id?: string }>({ screen: "home" });
  const [custom, setCustom] = useState<Deck[]>(() => load("sg-decks", []));
  const [stats, setStats] = useState<Stats>(() => load("sg-stats", { xp: 0, streak: 0, lastDay: "", today: 0, boxes: {} }));
  useEffect(() => save("sg-decks", custom), [custom]);
  useEffect(() => save("sg-stats", stats), [stats]);
  useEffect(() => window.scrollTo(0, 0), [view]);

  const decks = [...builtIn, ...custom];
  const deck = decks.find((d) => d.id === view.id);
  const home = () => setView({ screen: "home" });

  if (view.screen === "create") return <CreateDeck onBack={home} onSave={(d) => { setCustom([...custom, d]); home(); }} />;
  if (view.screen === "game" && deck)
    return <QuizGame deck={deck} stats={stats} onHome={home} onCards={() => setView({ screen: "cards", id: deck.id })} onAnswer={(key, ok) => setStats((s) => record(s, key, ok))} />;
  if (view.screen === "cards" && deck)
    return <Flashcards deck={deck} onBack={home} onQuiz={() => setView({ screen: "game", id: deck.id })} />;

  return <HomePage decks={decks} stats={stats} open={(id, screen) => setView({ screen, id })} onCreate={() => setView({ screen: "create" })} onDelete={(id) => setCustom(custom.filter((d) => d.id !== id))} />;
}
