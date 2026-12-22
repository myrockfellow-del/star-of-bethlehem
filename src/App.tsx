import {Cues} from './components/scene/Performance';
import {QuestTap,useQuests} from './components/ui/LittleQuests';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  BookOpen,
  ArrowRight,
  ExternalLink,
  Mail,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ChristmasScene } from './components/scene/ChristmasScene';
import { BethlehemLogo } from './components/ui/BethlehemLogo';
import { WishCard } from './components/ui/WishComposerModal';
import { FriendCardModal } from './components/ui/FriendCardModal';
import { WishEntryModal } from './components/ui/WishEntryModal';
import { CallSantaModal } from './components/ui/CallSantaModal';
import { BlessingModal } from './components/ui/BlessingModal';
import { extractSpokenWish } from './services/santaCallService';
import {
  pickRandomBlessingVerse,
  type BlessingVerse,
} from './constants/blessings';
import { cardRepository, type FriendCard } from './services/cardRepository';
import {
  MAX_STORED_WISHES,
  wishRepository,
} from './services/wishRepository';
import type { CreateWishInput, FlightEvent, WishItem } from './types/wish';
import { soundFX } from './utils/soundEffects';
import { isInAppBrowser } from './utils/deviceTier';

export function App() {
  const quests=useQuests();
  const [ready,setReady]=useState(false);
  const openProgressRef = useRef(0);
  const celebrateUntilRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const [isOpening, setIsOpening] = useState(false);
  const [isCardOpen, setIsCardOpen] = useState(false);

  const [wishes, setWishes] = useState<WishItem[]>([]);
  const [offline,setOffline] = useState(false);
  const [elisa,setElisa] = useState(false);
  const [hintIdx, setHintIdx] = useState(0);
  const scrollTweenRef = useRef<gsap.core.Tween | null>(null);
  const flightDelayRef = useRef<number | null>(null);
  const [highlightedWishId, setHighlightedWishId] = useState<string | null>(
    null
  );
  const [selectedWishId, setSelectedWishId] = useState<string | null>(null);
  const [wishComposerOpen, setWishComposerOpen] = useState(false);
  const [santaWishDraft, setSantaWishDraft] = useState<{
    author: string;
    message: string;
    fromCall: boolean;
    nonce: number;
  } | null>(null);
  const [wishEntryOpen, setWishEntryOpen] = useState(false);
  const [santaCallOpen, setSantaCallOpen] = useState(false);
  const [activeFlight, setActiveFlight] = useState<FlightEvent | null>(null);
  const [incomingCard, setIncomingCard] = useState<FriendCard | null>(null);
  const recipientPendingRef = useRef(false);
  const [friendCardModal, setFriendCardModal] = useState<{
    open: boolean;
    card: FriendCard | null;
    isRecipient: boolean;
    nonce: number;
  }>({ open: false, card: null, isRecipient: false, nonce: 0 });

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
  const [inAppBannerOpen, setInAppBannerOpen] = useState(() => isInAppBrowser());
  const isIosDevice = useMemo(
    () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent),
    []
  );
  const externalBrowserHref = useMemo(() => {
    if (typeof window === 'undefined') return '?openExternalBrowser=1';
    const next = new URL(window.location.href);
    next.searchParams.set('openExternalBrowser', '1');
    return next.toString();
  }, []);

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
    wishComposerOpen ||
    selectedWishId !== null ||
    blessingState.open ||
    friendCardModal.open ||
    wishEntryOpen ||
    santaCallOpen;

  const openWishEntry = useCallback(() => {
    setMailboxChompSignal((c) => c + 1);
    setWishEntryOpen(true);
  }, []);

  const openFriendCardComposer = useCallback(() => {
    setMailboxChompSignal((c) => c + 1);
    setFriendCardModal((prev) => ({
      open: true,
      card: null,
      isRecipient: false,
      nonce: prev.nonce + 1,
    }));
  }, []);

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

  // Check URL ?card=<id> for an incoming friend Christmas card
  useEffect(() => {
    const cardId = new URLSearchParams(window.location.search).get('card')?.trim();
    if (!cardId) return;
    let cancelled = false;
    void cardRepository
      .getCard(cardId)
      .then((card) => {
        if (!cancelled && card) {
          setIncomingCard(card);
          recipientPendingRef.current = true;
        }
      })
      .catch(() => {
        // Ignore invalid or expired card IDs gracefully
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-open recipient card once they unfold the 3D pop-up card
  useEffect(() => {
    if (!isCardOpen || !incomingCard || !recipientPendingRef.current) return;
    recipientPendingRef.current = false;
    const timer = window.setTimeout(() => {
      setMailboxChompSignal((c) => c + 1);
      soundFX.playWishLanded();
      setFriendCardModal((prev) => ({
        open: true,
        card: incomingCard,
        isRecipient: true,
        nonce: prev.nonce + 1,
      }));
    }, 420);
    return () => window.clearTimeout(timer);
  }, [isCardOpen, incomingCard]);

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

  // Two-tap ornament preview: auto-clear highlighted wish name after 5s of inactivity
  useEffect(() => {
    if (!highlightedWishId) return;
    if (!isCardOpen || isModalOpen || activeFlight || quests.playing) {
      setHighlightedWishId(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setHighlightedWishId(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [highlightedWishId, isCardOpen, isModalOpen, activeFlight, quests.playing]);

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
    setIsOpening(targetP === 1);
    const proxy = { p: openProgressRef.current };
    scrollTweenRef.current = gsap.to(proxy, {
      p: targetP,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        openProgressRef.current = proxy.p;
        if (targetP === 1 && proxy.p >= 0.96) setIsCardOpen(true);
        if (targetP === 0 && proxy.p <= 0.08) setIsCardOpen(false);
      },
      onComplete: () => {
        openProgressRef.current = targetP;
        setIsCardOpen(targetP === 1);
        setIsOpening(false);
      },
    });
  };

  const scrollToOpenCard = () => {
    if (isCardOpen || isOpening) return;
    soundFX.unlock();
    soundFX.playPage();
    soundFX.playChime(2);
    animateCardTo(1, 1.45);
  };

  const scrollToCloseCard = () => {
    soundFX.playPage();
    soundFX.playChime(0);
    setSelectedWishId(null);
    animateCardTo(0, 1.2);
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
    setSantaWishDraft(null);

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
    }, 480);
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
    <div className="fixed inset-0 h-full w-full overflow-hidden">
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
        onSelectWish={(wish, openImmediately = false) => {
          if (activeFlight || isModalOpen) return;
          if (openImmediately || highlightedWishId === wish.id) {
            setSelectedWishId(wish.id);
            setHighlightedWishId(null);
          } else {
            setHighlightedWishId(wish.id);
          }
        }}
        onOpenWishModal={() => {
          if (isCardOpen && !activeFlight && !isModalOpen) {
            soundFX.playChime(3);
            openFriendCardComposer();
          }
        }}
        onFlightComplete={handleFlightComplete}
        onShowToast={showToast}
      />
      </Cues.Provider>
      </QuestTap.Provider>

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
      {inAppBannerOpen && !isModalOpen && !activeFlight && (
        <div className="inapp-safari-bar" role="region" aria-label="Open in external browser">
          <a
            href={externalBrowserHref}
            className="inapp-safari-link"
            onClick={() => {
              showToast(
                isIosDevice
                  ? 'Tip: If LINE stays in-app, tap ⋯ (bottom-right) → Open in Safari'
                  : 'Tip: Tap ⋮ (top-right) → Open in Chrome'
              );
            }}
          >
            <ExternalLink size={13} />
            <span>
              {isIosDevice
                ? 'Smoother 3D & Voice · Open in Safari'
                : 'Smoother 3D & Voice · Open in Chrome'}
            </span>
          </a>
          <button
            type="button"
            className="inapp-safari-close"
            aria-label="Dismiss browser tip"
            onClick={() => setInAppBannerOpen(false)}
          >
            <X size={13} />
          </button>
        </div>
      )}
      {isCardOpen&&!isModalOpen&&!activeFlight&&!quests.playing&&spotlight&&
        <button className="mobile-author" onClick={()=>{soundFX.playChime(spotlight.slotIndex??0);setSelectedWishId(spotlight.id);setHighlightedWishId(null)}}>
          <span aria-hidden>✦</span> Wish from <bdi>{spotlight.author}</bdi> · <em>Tap again to read</em>
        </button>}
      {!isCardOpen?!isOpening&&<div className="cover-invite">
        {incomingCard&&<div className="cover-recipient-pill">
          <span aria-hidden>✦</span> A Christmas card for <bdi>{incomingCard.toName}</bdi> · From <bdi>{incomingCard.fromName}</bdi>
        </div>}
        <button className="seal" onClick={scrollToOpenCard}>
          {incomingCard ? 'Open your card' : 'Open the card'} <ArrowRight size={17}/>
        </button>
        <span>{incomingCard ? 'Tap to unfold your Christmas card' : 'Tap the card to open'}</span>
      </div>:<div className="village-menu">
        {offline&&<p role="status">Tree offline. Reconnecting…</p>}
        {toast&&(!quests.playing||activeFlight)&&<p role="status">{toast}</p>}
        {incomingCard&&!activeFlight&&!isModalOpen&&!quests.playing&&
          <button
            className="recipient-reopen"
            onClick={()=>{
              soundFX.playChime(4);
              setFriendCardModal((prev)=>({open:true,card:incomingCard,isRecipient:true,nonce:prev.nonce+1}));
            }}
          >
            <Mail size={14}/> Read card from <bdi>{incomingCard.fromName}</bdi>
          </button>}
        {!activeFlight&&!isModalOpen&&quests.panel}
        {!activeFlight&&!quests.playing&&!toast&&<small className="touch-hint" key={hintIdx}>
          {hintIdx===0
            ? 'Tap any character, cloud or lamp to say hello'
            : hintIdx===1
              ? 'Tap any ornament on the tree to read wishes'
              : 'Pinch to zoom · Drag to turn'}
        </small>}
        {!quests.playing&&<nav aria-label="Tree actions">
          <button className="seal" disabled={!!activeFlight} onClick={()=>{soundFX.playChime(3);openWishEntry()}}>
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
      {(wishComposerOpen || selectedWish) && (
        <WishCard
          key={selectedWish ? selectedWish.id : `compose-${santaWishDraft?.nonce ?? 0}`}
          wish={selectedWish}
          initialDraft={
            selectedWish
              ? null
              : santaWishDraft
                ? { author: santaWishDraft.author, message: santaWishDraft.message }
                : null
          }
          fromSantaCall={!selectedWish && Boolean(santaWishDraft?.fromCall)}
          count={wishes.length}
          index={wishes.findIndex((w) => w.id === selectedWishId)}
          onClose={() => {
            setWishComposerOpen(false);
            setSelectedWishId(null);
            setSantaWishDraft(null);
          }}
          onBack={
            !selectedWish
              ? () => {
                  setWishComposerOpen(false);
                  setSantaWishDraft(null);
                  setWishEntryOpen(true);
                }
              : undefined
          }
          onSubmit={handleCreateWish}
          step={(dir) => {
            soundFX.playPage();
            const index = wishes.findIndex((w) => w.id === selectedWishId);
            setSelectedWishId(wishes[(index + dir + wishes.length) % wishes.length].id);
          }}
        />
      )}

      {wishEntryOpen && (
        <WishEntryModal
          onClose={() => setWishEntryOpen(false)}
          onChooseWrite={() => {
            setWishEntryOpen(false);
            setSelectedWishId(null);
            setSantaWishDraft(null);
            setWishComposerOpen(true);
          }}
          onChooseCall={() => {
            setWishEntryOpen(false);
            setSantaWaveSignal((c) => c + 1);
            setSantaCallOpen(true);
          }}
        />
      )}

      {santaCallOpen && (
        <CallSantaModal
          onClose={() => setSantaCallOpen(false)}
          onBack={() => {
            setSantaCallOpen(false);
            setWishEntryOpen(true);
          }}
          onSwitchToWrite={() => {
            setSantaCallOpen(false);
            setSelectedWishId(null);
            setSantaWishDraft(null);
            setWishComposerOpen(true);
          }}
          onCallFinished={(transcript, reason) => {
            setSantaCallOpen(false);
            setSelectedWishId(null);
            const rawUser = transcript.userText.trim();
            if (rawUser.length < 2) {
              showToast(
                reason === 'timeout'
                  ? '❄️ Blizzard cut the line — tap Send a wish card anytime!'
                  : 'Call ended · Tap Send a wish card anytime!'
              );
              return;
            }
            showToast('✨ Santa is passing your wish to ELISA…');
            void (async () => {
              const extracted = await extractSpokenWish(transcript);
              const cleanMessage = (extracted.wish || rawUser).trim().slice(0, 240);
              if (!cleanMessage) {
                showToast('Call ended · Tap Send a wish card anytime!');
                return;
              }
              const hasCjk = /[\u4e00-\u9fff]/.test(cleanMessage);
              const cleanAuthor =
                extracted.author.trim().slice(0, 24) || (hasCjk ? '聖誕好友' : 'A Friend');
              try {
                await handleCreateWish({
                  author: cleanAuthor,
                  message: cleanMessage,
                  isPublic: true,
                });
              } catch {
                setSantaWishDraft({
                  author: cleanAuthor,
                  message: cleanMessage,
                  fromCall: true,
                  nonce: Date.now(),
                });
                setWishComposerOpen(true);
                showToast('Could not reach the tree — tap to hang your wish!');
              }
            })();
          }}
        />
      )}

      {friendCardModal.open && (
        <FriendCardModal
          key={friendCardModal.nonce}
          initialCard={friendCardModal.card}
          isRecipientView={friendCardModal.isRecipient}
          onClose={() =>
            setFriendCardModal((prev) => ({ ...prev, open: false }))
          }
          onCreated={() => {
            setSantaWaveSignal((c) => c + 1);
            celebrateUntilRef.current = performance.now() + 2600;
          }}
          onSendReply={() => {
            openFriendCardComposer();
          }}
        />
      )}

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
