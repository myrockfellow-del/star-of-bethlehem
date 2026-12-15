import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BookOpen,
  ChevronDown,
  Mail,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChristmasScene } from './components/scene/ChristmasScene';
import { BethlehemLogo } from './components/ui/BethlehemLogo';
import { WishCard } from './components/ui/WishComposerModal';
import { BlessingModal } from './components/ui/BlessingModal';
import {
  pickRandomBlessingVerse,
  type BlessingVerse,
} from './constants/blessings';
import {
  MAX_STORED_WISHES,
  wishRepository,
} from './services/wishRepository';
import type { CreateWishInput, FlightEvent, WishItem } from './types/wish';
import { soundFX } from './utils/soundEffects';

gsap.registerPlugin(ScrollTrigger);

export function App() {
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const openProgressRef = useRef(0);
  const celebrateUntilRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const [scrollPct, setScrollPct] = useState(0);
  const [isCardOpen, setIsCardOpen] = useState(false);

  const [wishes, setWishes] = useState<WishItem[]>([]);
  const [offline,setOffline] = useState(false);
  const [elisa,setElisa] = useState(false);
  const [unlocked,setUnlocked] = useState(false);
  const [highlightedWishId, setHighlightedWishId] = useState<string | null>(
    null
  );
  const [selectedWishId, setSelectedWishId] = useState<string | null>(null);
  const [wishComposerOpen, setWishComposerOpen] = useState(false);
  const [activeFlight, setActiveFlight] = useState<FlightEvent | null>(null);

  const [blessingState, setBlessingState] = useState<{
    open: boolean;
    author: string;
    verse: BlessingVerse | null;
  }>({ open: false, author: '', verse: null });

  const [shakeSignal, setShakeSignal] = useState(0);
  const [santaWaveSignal, setSantaWaveSignal] = useState(0);
  const [mailboxChompSignal, setMailboxChompSignal] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const treeWishes = useMemo(
    () =>
      wishes
        .filter((w) => w.isOnTree && w.slotIndex !== null)
        .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0)),
    [wishes]
  );

  const selectedWish = useMemo(
    () => wishes.find((w) => w.id === selectedWishId) ?? null,
    [wishes, selectedWishId]
  );

  const isModalOpen =
    wishComposerOpen || selectedWishId !== null || blessingState.open;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  useEffect(() => {
    if (isModalOpen || activeFlight) return;
    let cancelled = false;
    let timer: number;
    async function refresh() {
      try {
        const next = await wishRepository.getAllWishes();
        if (!cancelled) {
          setWishes(prev => prev[0]?.id === next[0]?.id ? prev : next);
          setOffline(false);
        }
      } catch { if (!cancelled) setOffline(true) }
      if (!cancelled) timer = window.setTimeout(refresh, 7000);
    }
    void refresh();
    return () => { cancelled = true; window.clearTimeout(timer) };
  }, [isModalOpen, activeFlight]);

  useEffect(() => {
    if (!unlocked || isModalOpen || !isCardOpen || activeFlight || elisa ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(() => setElisa(true), 12000 + Math.random()*24000);
    return () => window.clearTimeout(timer);
  }, [unlocked,isModalOpen,isCardOpen,activeFlight,elisa]);
  useEffect(() => {
    if (!elisa) return;
    if(isModalOpen || activeFlight || !isCardOpen) { setElisa(false); return }
    const timer = window.setTimeout(() => setElisa(false), 4400);
    return () => window.clearTimeout(timer);
  },[elisa,isModalOpen,activeFlight,isCardOpen]);

  // GSAP ScrollTrigger binding: Scroll 0% -> 100% smoothly unfolds the pop-up card
  useEffect(() => {
    const el = scrollTrackRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.55,
      onUpdate: (self) => {
        const p = self.progress;
        openProgressRef.current = p;
        setScrollPct(Math.round(p * 100));
        setIsCardOpen(p >= 0.92);
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  // Music-box 3.5-second automatic ornament highlight & bubble carousel
  useEffect(() => {
    if (!isCardOpen || isModalOpen || activeFlight || treeWishes.length === 0) {
      return;
    }

    let idx = Math.max(
      0,
      treeWishes.findIndex((w) => w.id === highlightedWishId)
    );
    if (!highlightedWishId && treeWishes[0]) {
      setHighlightedWishId(treeWishes[0].id);
    }

    const timer = window.setInterval(() => {
      idx = (idx + 1) % treeWishes.length;
      setHighlightedWishId(treeWishes[idx]?.id ?? null);
    }, 3500);

    return () => window.clearInterval(timer);
  }, [isCardOpen, isModalOpen, activeFlight, treeWishes, highlightedWishId]);

  const scrollToOpenCard = () => {
    const el = scrollTrackRef.current;
    if (!el) return;
    soundFX.playChime(2);
    window.scrollTo({
      top: el.scrollHeight - window.innerHeight,
      behavior: 'smooth',
    });
  };

  const scrollToCloseCard = () => {
    soundFX.playChime(0);
    setSelectedWishId(null);
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundFX.enabled = next;
    if (next) soundFX.playChime(3);
  };

  const handleCreateWish = async (input: CreateWishInput) => {
    const result = await wishRepository.addWish(input);
    setOffline(false);
    setWishes(result.allWishes);
    setWishComposerOpen(false);

    // Trigger Mailbox chomp + Santa happy wave + Golden shooting-star stream!
    setMailboxChompSignal((c) => c + 1);
    setSantaWaveSignal((c) => c + 1);
    soundFX.playHappyJingle();

    const slotIdx = result.newWish.slotIndex ?? 0;
    setActiveFlight({
      id: `flight_${Date.now()}`,
      wish: result.newWish,
      replacedWish: result.replacedWish,
      slotIndex: slotIdx,
      startedAt: performance.now(),
    });

    showToast('ELISA is bringing your wish!');
  };

  const handleFlightComplete = useCallback((flight: FlightEvent) => {
    setActiveFlight(null);
    setHighlightedWishId(flight.wish.id);
    // Trigger full-tree light-up pulse & Star of Bethlehem downward blessing beam!
    celebrateUntilRef.current = performance.now() + 5200;
    soundFX.playWishLanded();

    setUnlocked(true);
    setBlessingState({open:true,author:flight.wish.author,verse:pickRandomBlessingVerse()});
  }, []);

  const handleShakeTree = () => {
    setShakeSignal((c) => c + 1);
    celebrateUntilRef.current = performance.now() + 2400;
    soundFX.playHappyJingle();
    showToast('A little more sparkle!');
  };

  return (
    <div className="relative min-h-screen w-full">
      {/* ===== 3D WEBGL POP-UP CARD CANVAS ===== */}
      <ChristmasScene
        elisa={elisa}
        openProgressRef={openProgressRef}
        isCardOpen={isCardOpen}
        treeWishes={treeWishes}
        highlightedWishId={highlightedWishId}
        selectedWish={selectedWish}
        activeFlight={activeFlight}
        isModalOpen={isModalOpen}
        shakeSignal={shakeSignal}
        santaWaveSignal={santaWaveSignal}
        mailboxChompSignal={mailboxChompSignal}
        celebrateUntilRef={celebrateUntilRef}
        onSelectWish={(wish) => {if(!activeFlight && !isModalOpen) setSelectedWishId(wish.id)}}
        onOpenWishModal={() => {if(isCardOpen && !activeFlight && !isModalOpen) setWishComposerOpen(true)}}
        onFlightComplete={handleFlightComplete}
        onShowToast={showToast}
      />

      {/* ===== GSAP SCROLLTRACK (pointer-events-none so 3D clicks & OrbitControls always work!) ===== */}
      <div
        ref={scrollTrackRef}
        className="pointer-events-none relative z-0 h-[230vh] w-full"
        aria-hidden="true"
      />

      {/* ===== FIXED TOP HUD: Woven Toy-Tag Logo & Controls ===== */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between p-4 sm:p-6">
        {isCardOpen ? <BethlehemLogo compact /> : <span />}

        <div className="pointer-events-auto flex items-center gap-2">
          {isCardOpen && (
            <button
              type="button"
              aria-label="Close card" onClick={scrollToCloseCard}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5C158]/45 bg-[#0A1128]/70 px-3.5 py-2 text-xs font-bold text-[#FAF7F2] backdrop-blur-md transition hover:border-[#FFD166] hover:bg-[#1C2541]/85"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#FFD166]" />
              <span className="hidden sm:inline">Close card</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E5C158]/45 bg-[#0A1128]/70 text-[#FFD166] backdrop-blur-md transition hover:border-[#FFD166] hover:bg-[#1C2541]/85"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 opacity-60" />
            )}
          </button>
        </div>
      </header>

      {/* ===== COVER SCROLL PROMPT (Visible while closed / scrolling open) ===== */}
      {!isCardOpen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-7 z-30 flex flex-col items-center gap-3 px-4 text-center">
          <div className="pointer-events-auto flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={scrollToOpenCard}
              className="animate-float-slow inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#FFD166]/80 bg-[#E63946] px-6 py-3 text-sm font-bold text-[#FAF7F2] shadow-[0_12px_32px_rgba(230,57,70,0.45)] transition hover:scale-105 hover:bg-[#D62E3B]"
            >
              <Sparkles className="h-4 w-4 text-[#FFD166]" />
              Open the card
            </button>

            <div className="flex items-center gap-1.5 rounded-full bg-[#0A1128]/65 px-3.5 py-1.5 text-xs font-bold text-[#F3EDE2]/85 backdrop-blur-md">
              <ChevronDown className="h-3.5 w-3.5 animate-bounce text-[#FFD166]" />
              <span>Scroll to unfold · {scrollPct}%</span>
            </div>
          </div>
        </div>
      )}

      {/* ===== INTERACTIVE VILLAGE HUD (Visible once card is fully opened) ===== */}
      {isCardOpen && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2.5 px-4">
           {offline && <p role="status" className="rounded bg-black/70 p-2 text-white">Tree offline. Reconnecting…</p>}
          {toast && (
            <div className="animate-pop-bubble max-w-md rounded-2xl border border-[#FFD166]/65 bg-[#0A1128]/88 px-4 py-2 text-center text-xs font-bold text-[#FAF7F2] shadow-xl backdrop-blur-md">
              {toast}
            </div>
          )}

          {/* Subtle drag/tap hint */}
          {!elisa && !activeFlight && <p className="hidden rounded-full bg-[#0A1128]/55 px-3.5 py-1 text-[11px] font-medium text-[#F3EDE2]/80 backdrop-blur-sm sm:block">
            Drag to turn · Tap an ornament to read a wish
          </p>}

          {/* Bottom Action Pill Bar */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-[#E5C158]/40 bg-[#0A1128]/78 p-2 shadow-[0_16px_40px_rgba(5,9,24,0.65)] backdrop-blur-md">
            <button
              type="button"
              disabled={!!activeFlight}
              onClick={() => {
                soundFX.playChime(3);
                setWishComposerOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#E63946] px-5 py-2.5 text-xs font-bold text-[#FAF7F2] shadow-[0_6px_18px_rgba(230,57,70,0.45)] transition hover:scale-[1.03] hover:bg-[#D62E3B] sm:text-sm"
            >
              <Mail className="h-4 w-4 text-[#FFD166]" />
              Make a wish
            </button>

            <button
              type="button"
              disabled={!!activeFlight || !wishes.length}
              onClick={() => {
                soundFX.playChime(1);
                if (wishes[0]) setSelectedWishId(wishes[0].id);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5C158]/40 bg-[#1C2541]/85 px-4 py-2.5 text-xs font-bold text-[#FAF7F2] transition hover:border-[#FFD166] hover:bg-[#263358]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#FFD166]" />
              Wishes ({wishes.length}/{MAX_STORED_WISHES})
            </button>

            <button
              type="button"
              disabled={!!activeFlight} onClick={handleShakeTree}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#7EB09B]/45 bg-[#1F4538]/85 px-4 py-2.5 text-xs font-bold text-[#FAF7F2] transition hover:border-[#FFD166] hover:bg-[#2B5949]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FFD166]" />
              Shake the tree
            </button>
          </div>
        </div>
      )}

      {/* ===== 2D MODALS ===== */}
      {(wishComposerOpen || selectedWish) && <WishCard wish={selectedWish}
        onClose={() => {setWishComposerOpen(false); setSelectedWishId(null)}}
        onSubmit={handleCreateWish}
        step={dir => {
          const index = wishes.findIndex(w => w.id === selectedWishId);
          setSelectedWishId(wishes[(index+dir+wishes.length)%wishes.length].id);
        }}/>}

      <BlessingModal
        open={blessingState.open}
        author={blessingState.author}
        verse={blessingState.verse}
        onClose={() =>
          setBlessingState((prev) => ({ ...prev, open: false }))
        }
      />
    </div>
  );
}

export default App;
