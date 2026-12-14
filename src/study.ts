export type Card = { q: string; a: string };
export type Deck = { id: string; name: string; cards: Card[]; custom?: boolean };
export type Stats = { xp: number; streak: number; lastDay: string; today: number; boxes: Record<string, { box: number; due: string }> };

// One card per line: "question | answer" or "term: definition"
export function parseCards(text: string): Card[] {
  const seen = new Set<string>();
  return text.split("\n").flatMap((line) => {
    const m = line.trim().match(/^(.+?)\s*(?:\||\t|:\s| - | – |→)\s*(.+)$/);
    if (!m || seen.has(m[1])) return [];
    seen.add(m[1]);
    return [{ q: m[1], a: m[2] }];
  });
}

export const builtIn: Deck[] = [
  { id: "itp130", name: "ITP 130 exam", cards: parseCards(`Which theory judges an action by duty, not results? | Deontology
Which approach picks the most benefit over harm for the most people? | Utilitarian
A habit that inclines people to do what is acceptable | Virtue
Acting by a personal code in all situations | Integrity
Are IT workers legally professionals? | No
Greatest predictor of ICT use | Income
Technology inequality within and between countries | Digital divide
Losing job skills because work procedures change | Diskilling
Copyright term for literary works | Author's life + 50 years
Term of an invention patent | 20 years from filing
IP that protects commercial identifiers | Trademark
Which license is strong copyleft? | GPL
Is religion personal or sensitive information? | Sensitive
The three privacy principles | Transparency, legitimate purpose, proportionality
Agency that enforces the Data Privacy Act | National Privacy Commission
Malware that spreads by itself | Worm
Attack that happens before a fix exists | Zero-day
A threat is 40% likely and costs ₱500,000. Expected cost? | ₱200,000
Spoken defamation | Slander
Deciding factor in Vizcaino v. Microsoft | Degree of control over workers
What does qui tam allow? | A citizen to sue for the government
AI with human-like general ability | AGI`) },
  { id: "bio", name: "Biology fundamentals", cards: parseCards(`Powerhouse of the cell | Mitochondria
Molecule that carries genetic instructions | DNA
How plants turn light into food | Photosynthesis
Basic structural unit of life | Cell
Blood cells that fight infection | White blood cells`) },
];

const day = (offset = 0) => new Date(Date.now() + offset * 864e5).toLocaleDateString("sv");
export const cardKey = (deck: Deck, card: Card) => `${deck.id}:${card.q}`;
export const mastery = (deck: Deck, s: Stats) =>
  Math.round((deck.cards.filter((c) => (s.boxes[cardKey(deck, c)]?.box ?? 0) >= 3).length / deck.cards.length) * 100);
export const liveStreak = (s: Stats) => (s.lastDay >= day(-1) ? s.streak : 0);
export const todayXp = (s: Stats) => (s.lastDay === day() ? s.today : 0);

// Spaced repetition: each correct answer pushes the card further out
export function record(s: Stats, key: string, ok: boolean): Stats {
  const box = ok ? Math.min(4, (s.boxes[key]?.box ?? 0) + 1) : 0;
  const gain = ok ? 40 : 0;
  return {
    xp: s.xp + gain,
    today: todayXp(s) + gain,
    streak: s.lastDay === day() ? s.streak : liveStreak(s) + 1,
    lastDay: day(),
    boxes: { ...s.boxes, [key]: { box, due: day([0, 1, 3, 7, 14][box]) } },
  };
}

const shuffle = <T,>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

// Due and new cards first, ten per round
export function buildQuiz(deck: Deck, s: Stats) {
  const due = (c: Card) => ((s.boxes[cardKey(deck, c)]?.due ?? "") <= day() ? 0 : 1);
  return shuffle(deck.cards).sort((a, b) => due(a) - due(b)).slice(0, 10).map((card) => {
    const others = shuffle([...new Set(deck.cards.map((c) => c.a))].filter((a) => a !== card.a)).slice(0, 3);
    const answers = shuffle([card.a, ...others]);
    return { key: cardKey(deck, card), category: deck.name, prompt: card.q, answers, correct: answers.indexOf(card.a), hint: "" };
  });
}

export function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "") as T; } catch { return fallback; }
}
export function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}
