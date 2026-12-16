import {Cues} from './components/scene/Performance';
import {QuestTap,useQuests} from './components/ui/LittleQuests';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BookOpen,
  ArrowRight,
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
  const quests=useQuests();
  const [ready,setReady]=useState(false);
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const openProgressRef = useRef(0);
  const celebrateUntilRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const [scrollPct, setScrollPct] = useState(0);
  const [isCardOpen, setIsCardOpen] = useState(false);

  const [wishes, setWishes] = useState<WishItem[]>([]);
  const [offline,setOffline] = useState(false);
  const [elisa,setElisa] = useState(false);
  const [hintIdx, setHintIdx] = useState(0);
  const scrollTweenRef = useRef<gsap.core.Tween | null>(null);
  const isAutoAnimatingRef = useRef(false);
  const flightDelayRef = useRef<number | null>(null);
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

  const spotlight=treeWishes.find(w=>w.id===highlightedWishId);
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
          setWishes((prev) =>
            prev.length === next.length && prev.every((w, i) => w.id === next[i]?.id)
              ? prev
              : next
          );
          setOffline(false);
        }
      } catch { if (!cancelled) setOffline(true) }
      if (!cancelled) timer = window.setTimeout(refresh, 7000);
    }
    void refresh();
    return () => { cancelled = true; window.clearTimeout(timer) };
  }, [isModalOpen, activeFlight]);

  // Scenic ELISA loop: appears every 10 seconds while card is open (paused during modals/flights)
  useEffect(() => {
    if (isModalOpen || !isCardOpen || activeFlight || elisa) return;
    const timer = window.setTimeout(() => setElisa(true), 10000);
    return () => window.clearTimeout(timer);
  }, [isModalOpen, isCardOpen, activeFlight, elisa]);
  useEffect(() => {
    if (!elisa) return;
    if (isModalOpen || activeFlight || !isCardOpen) {
      setElisa(false);
      return;
    }
    const timer = window.setTimeout(() => setElisa(false), 12300);
    return () => window.clearTimeout(timer);
  }, [elisa, isModalOpen, activeFlight, isCardOpen]);

  // Gentle rotating interaction micro-hints when card is open
  useEffect(() => {
    if (!isCardOpen) return;
    const timer = window.setInterval(() => {
      setHintIdx((i) => (i + 1) % 3);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isCardOpen]);

  useEffect(() => {
    return () => {
      scrollTweenRef.current?.kill();
      if (flightDelayRef.current) window.clearTimeout(flightDelayRef.current);
    };
  }, []);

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
        if (isAutoAnimatingRef.current) return;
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
    if (quests.playing || !isCardOpen || isModalOpen || activeFlight || treeWishes.length === 0) {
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
  }, [isCardOpen, isModalOpen, activeFlight, treeWishes, highlightedWishId,quests.playing]);

  const [encore,setEncore]=useState(0);
  const allFound=quests.complete;
  useEffect(()=>{
    if(!allFound)return;
    const now=performance.now();
    setEncore(now);
    celebrateUntilRef.current=now+4300;
    soundFX.finale();
  },[allFound]);
  useEffect(()=>{
    const unlock=()=>soundFX.unlock();
    const visible=()=>soundFX.sync();
    window.addEventListener('pointerdown',unlock);
    window.addEventListener('keydown',unlock);
    document.addEventListener('visibilitychange',visible);
    return ()=>{
      soundFX.setOpen(false);
      window.removeEventListener('pointerdown',unlock);
      window.removeEventListener('keydown',unlock);
      document.removeEventListener('visibilitychange',visible);
    };
  },[]);
  useEffect(()=>{soundFX.setOpen(isCardOpen)},[isCardOpen]);
  const cast=useMemo(()=>encore?{Santa:encore,Reindeer:encore,Charis:encore,Snowman:encore}:{},[encore]);

  const animateCardTo = (targetP: 0 | 1, duration = 1.45) => {
    scrollTweenRef.current?.kill();
    isAutoAnimatingRef.current = true;
    const proxy = { p: openProgressRef.current };
    scrollTweenRef.current = gsap.to(proxy, {
      p: targetP,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        openProgressRef.current = proxy.p;
        setScrollPct(Math.round(proxy.p * 100));
        setIsCardOpen(proxy.p >= 0.96);
      },
      onComplete: () => {
        openProgressRef.current = targetP;
        setScrollPct(targetP * 100);
        setIsCardOpen(targetP === 1);
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        window.scrollTo(0, targetP === 1 ? maxScroll : 0);
        window.setTimeout(() => {
          ScrollTrigger.refresh();
          isAutoAnimatingRef.current = false;
        }, 120);
      },
    });
  };

  const scrollToOpenCard = () => {
    soundFX.unlock();
    soundFX.playPage();
    soundFX.playChime(2);
    animateCardTo(1, 1.45);
  };

  const scrollToCloseCard = () => {
    soundFX.playPage();
    soundFX.playChime(0);
    setSelectedWishId(null);
    animateCardTo(0, 1.25);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundFX.enabled = next;
    if (next) {soundFX.unlock();soundFX.playChime(3)}
  };

  const handleCreateWish = async (input: CreateWishInput) => {
    const result = await wishRepository.addWish(input);
    setOffline(false);
    setWishes(result.allWishes);
    setWishComposerOpen(false);

    // Trigger Mailbox chomp + Santa happy wave, then after the letter closes cleanly (320ms),
    // launch ELISA flying in with the glowing ornament so the ritual is crystal clear!
    setMailboxChompSignal((c) => c + 1);
    setSantaWaveSignal((c) => c + 1);
    soundFX.playHappyJingle();

    const slotIdx = result.newWish.slotIndex ?? 0;
    showToast(`✨ ELISA is hanging ${result.newWish.author}’s wish on the tree…`);
    if (flightDelayRef.current) window.clearTimeout(flightDelayRef.current);
    flightDelayRef.current = window.setTimeout(() => {
      setActiveFlight({
        id: `flight_${Date.now()}`,
        wish: result.newWish,
        replacedWish: result.replacedWish,
        slotIndex: slotIdx,
        startedAt: performance.now(),
      });
    }, 320);
  };

  const handleFlightComplete = useCallback((flight: FlightEvent) => {
    setActiveFlight(null);
    setToast(null);
    setHighlightedWishId(flight.wish.id);
    // Trigger full-tree light-up pulse & Star of Bethlehem downward blessing beam!
    celebrateUntilRef.current = performance.now() + 5200;
    soundFX.playWishLanded();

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
      <QuestTap.Provider value={quests.tap}>
      <Cues.Provider value={cast}>
      <ChristmasScene encore={encore} onReady={()=>setReady(true)}
        onOpenCard={scrollToOpenCard}
        elisa={elisa}
        openProgressRef={openProgressRef}
        isCardOpen={isCardOpen}
        treeWishes={treeWishes}
        highlightedWishId={quests.playing?null:highlightedWishId}
        selectedWish={selectedWish}
        activeFlight={activeFlight}
        isModalOpen={isModalOpen}
        shakeSignal={shakeSignal}
        santaWaveSignal={santaWaveSignal}
        mailboxChompSignal={mailboxChompSignal}
        celebrateUntilRef={celebrateUntilRef}
        onSelectWish={(wish) => {if(!activeFlight && !isModalOpen) setSelectedWishId(wish.id)}}
        onOpenWishModal={() => {
          if (isCardOpen && !activeFlight && !isModalOpen) {
            setMailboxChompSignal((c) => c + 1);
            showToast('📮 Send a wish card to a friend — coming next!');
          }
        }}
        onFlightComplete={handleFlightComplete}
        onShowToast={showToast}
      />
      </Cues.Provider>
      </QuestTap.Provider>

      {/* ===== GSAP SCROLLTRACK (pointer-events-none so 3D clicks & OrbitControls always work!) ===== */}
      <div
        ref={scrollTrackRef}
        className="pointer-events-none relative z-0 h-[230vh] w-full"
        aria-hidden="true"
      />

      {!ready&&<div role="status" className="prelude"><span>✦</span>Lighting the tree…</div>}
      <header className="village-head">
        {isCardOpen?<BethlehemLogo/>:<span/>}
        <div>
          {isCardOpen&&<button disabled={!!activeFlight} aria-label="Close card" onClick={scrollToCloseCard}><RotateCcw size={17}/></button>}
          <button onClick={handleToggleSound} aria-label={soundEnabled?'Mute sound':'Enable sound'}>
            {soundEnabled?<Volume2 size={18}/>:<VolumeX size={18}/>}
          </button>
        </div>
      </header>
      {isCardOpen&&!isModalOpen&&!activeFlight&&!quests.playing&&spotlight&&
        <button className="mobile-author" onClick={()=>{soundFX.playChime(spotlight.slotIndex??0);setSelectedWishId(spotlight.id)}}>
          <span aria-hidden>✦</span> Wish from <bdi>{spotlight.author}</bdi> · <em>Tap to read</em>
        </button>}
      {!isCardOpen?<div className="cover-invite">
        <button className="seal" onClick={scrollToOpenCard}>Open the card <ArrowRight size={17}/></button>
        <span>{scrollPct>0?`Unfolding · ${scrollPct}%`:'Or scroll to unfold'}</span>
      </div>:<div className="village-menu">
        {offline&&<p role="status">Tree offline. Reconnecting…</p>}
        {toast&&(!quests.playing||activeFlight)&&<p role="status">{toast}</p>}
        {!activeFlight&&!isModalOpen&&quests.panel}
        {!activeFlight&&!quests.playing&&!toast&&<small className="touch-hint" key={hintIdx}>
          {hintIdx===0
            ? 'Tap any character, cloud or lamp to say hello'
            : hintIdx===1
              ? 'Tap any ornament on the tree to read wishes'
              : 'Pinch to zoom · Drag to turn'}
        </small>}
        {!quests.playing&&<nav aria-label="Tree actions">
          <button className="seal" disabled={!!activeFlight} onClick={()=>{soundFX.playChime(3);setMailboxChompSignal(c=>c+1);showToast('📮 Send a wish card to a friend — coming next!')}}>
            <Mail size={17}/>Send a wish card
          </button>
          <button disabled={!!activeFlight||!wishes.length} onClick={()=>{soundFX.playChime(1);if(wishes[0])setSelectedWishId(wishes[0].id)}}>
            <BookOpen size={16}/> Wishes {wishes.length}/{MAX_STORED_WISHES}
          </button>
          <button aria-label="Shake the tree" disabled={!!activeFlight} onClick={handleShakeTree}>
            <Sparkles size={16}/><span>Shake the tree</span>
          </button>
        </nav>}
      </div>}

      {/* ===== 2D MODALS ===== */}
      {(wishComposerOpen || selectedWish) && <WishCard wish={selectedWish} count={wishes.length} index={wishes.findIndex(w=>w.id===selectedWishId)}
        onClose={() => {setWishComposerOpen(false); setSelectedWishId(null)}}
        onSubmit={handleCreateWish}
        step={dir => {
          soundFX.playPage();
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
