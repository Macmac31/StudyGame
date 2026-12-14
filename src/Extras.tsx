import { useState } from "react";
import { parseCards, type Deck } from "./study";

const shell = "min-h-screen bg-[#f5f7f2] px-5 py-8 text-[#20271f]";
const panel = "mx-auto mt-5 max-w-2xl rounded-[28px] border border-[#dfe5da] bg-white p-6 sm:p-8";
const back = "mx-auto block w-full max-w-2xl text-left text-sm font-bold text-[#586254]";
const field = "mt-2 w-full rounded-2xl border-2 border-[#e4e8e0] p-4 text-sm";

export function CreateDeck({ onBack, onSave }: { onBack: () => void; onSave: (deck: Deck) => void }) {
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const cards = parseCards(notes);
  const ready = name.trim() && new Set(cards.map((c) => c.a)).size >= 4;
  return (
    <div className={shell}>
      <button className={back} onClick={onBack}>Back to decks</button>
      <div className={panel}>
        <h1 className="text-3xl font-extrabold">Make a deck</h1>
        <label className="mt-6 block text-sm font-bold">Deck name
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="mt-4 block text-sm font-bold">Your notes, one card per line
          <textarea className={field} rows={10} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={"Worm: malware that spreads by itself\nWhat is the NPC? | National Privacy Commission"} />
        </label>
        <p className="my-4 text-sm text-[#697166]">{cards.length} cards found. A deck needs a name and at least 4 different answers.</p>
        <button className="primary-button w-full disabled:opacity-40" disabled={!ready} onClick={() => onSave({ id: `d${Date.now()}`, name: name.trim(), cards, custom: true })}>Save deck</button>
      </div>
    </div>
  );
}

export function Flashcards({ deck, onBack, onQuiz }: { deck: Deck; onBack: () => void; onQuiz: () => void }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = deck.cards[i];
  const move = (step: number) => { setI((i + step + deck.cards.length) % deck.cards.length); setFlipped(false); };
  return (
    <div className={shell}>
      <button className={back} onClick={onBack}>Back to decks</button>
      <div className="mx-auto mt-5 max-w-2xl">
        <h1 className="text-2xl font-extrabold">{deck.name}</h1>
        <p className="mt-1 text-sm text-[#697166]">Card {i + 1} of {deck.cards.length}. Tap the card to flip it.</p>
        <button aria-live="polite" onClick={() => setFlipped(!flipped)} className={`mt-5 flex min-h-72 w-full items-center justify-center rounded-[28px] border-2 p-8 text-2xl font-extrabold ${flipped ? "border-[#294533] bg-[#294533] text-[#efffc4]" : "border-[#dfe5da] bg-white"}`}>
          {flipped ? card.a : card.q}
        </button>
        <div className="mt-6 flex justify-between gap-3">
          <button className="primary-button" onClick={() => move(-1)}>Previous</button>
          <button className="text-sm font-bold underline" onClick={onQuiz}>Quiz me</button>
          <button className="primary-button" onClick={() => move(1)}>Next</button>
        </div>
      </div>
    </div>
  );
}
