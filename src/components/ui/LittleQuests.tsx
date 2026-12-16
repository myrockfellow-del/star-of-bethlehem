import { createContext, useState } from 'react';
import { Check, Sparkles, Star, X } from 'lucide-react';

const quests = [
  {
    target: 'reindeer',
    icon: '🦌',
    label: 'Reindeer',
    hint: 'Tap the reindeer with Santa’s spare headlight.',
    reply: 'One glowing red nose. No batteries required!',
  },
  {
    target: 'snowman',
    icon: '⛄',
    label: 'Snowman',
    hint: 'Tap the skating friend who glides without feet.',
    reply: 'Two joyful spins. Zero toes!',
  },
  {
    target: 'charis',
    icon: '🎧',
    label: 'CHARIS',
    hint: 'Tap the girl with headphones to get her off her phone.',
    reply: 'CHARIS looked up. A true Christmas miracle!',
  },
] as const;

type Target = (typeof quests)[number]['target'];
export const QuestTap = createContext<(target: Target) => void>(() => {});

export function useQuests() {
  const [playing, setPlaying] = useState(false);
  const [found, setFound] = useState<Target[]>([]);
  const [reply, setReply] = useState('');
  const next = quests.find((q) => !found.includes(q.target));

  function tap(target: Target) {
    if (!playing || !next) return;
    const hit = quests.find((q) => q.target === target);
    if (!hit || found.includes(target)) return;
    setFound((previous) => (previous.includes(target) ? previous : [...previous, target]));
    setReply(hit.reply);
  }

  const panel = playing ? (
    <section
      className={`quest-note${!next ? ' quest-complete' : ''}`}
      aria-label="Holiday quests"
    >
      <div aria-live="polite">
        <div className="quest-header">
          <Sparkles aria-hidden size={14} />
          <span>{next ? `Holiday Quests · ${found.length}/3` : 'All 3 Secrets Found!'}</span>
        </div>

        <div className="quest-badges" aria-label={`${found.length} of 3 completed`}>
          {quests.map((q) => {
            const done = found.includes(q.target);
            const active = next?.target === q.target;
            return (
              <span
                key={q.target}
                className={`quest-badge${done ? ' is-done' : ''}${active ? ' is-active' : ''}`}
                title={q.label}
              >
                <span aria-hidden className="quest-emoji">
                  {q.icon}
                </span>
                {done ? (
                  <Check aria-hidden size={12} strokeWidth={3} className="quest-check" />
                ) : (
                  <Star aria-hidden size={11} className="quest-star" />
                )}
              </span>
            );
          })}
        </div>

        {reply && <p className="quest-reply">✦ {reply}</p>}

        {next ? (
          <strong className="quest-clue">{next.hint}</strong>
        ) : (
          <button
            className="quest-replay"
            onClick={() => {
              setFound([]);
              setReply('');
            }}
          >
            Play again
          </button>
        )}
      </div>
      <button
        aria-label="Hide quests"
        onClick={() => {
          setPlaying(false);
          setReply('');
        }}
      >
        <X size={16} />
      </button>
    </section>
  ) : (
    <button
      className={`quest-start${found.length < 3 ? ' has-pulse' : ''}`}
      onClick={() => setPlaying(true)}
    >
      <Star size={14} fill="currentColor" />
      <span>Holiday quests · {found.length}/3</span>
    </button>
  );

  return { playing, tap, panel, complete: !next };
}
