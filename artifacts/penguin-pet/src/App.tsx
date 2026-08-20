import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  ChevronRight,
  CircleDot,
  CloudSnow,
  Compass,
  Cookie,
  Crown,
  Footprints,
  Gamepad2,
  Hand,
  Heart,
  Moon,
  Palette,
  RotateCcw,
  Save,
  Settings2,
  Shirt,
  Smile,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Thermometer,
  Timer,
  Utensils,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';

const queryClient = new QueryClient();
const STORAGE_KEY = 'penguin-pet-save-v1';

type PetState = {
  name: string;
  hunger: number;
  warmth: number;
  joy: number;
  energy: number;
  bond: number;
  color: string;
  hat: string;
  scarf: string;
};

type Point = { x: number; y: number };

const defaultPet: PetState = {
  name: 'Mochi',
  hunger: 74,
  warmth: 82,
  joy: 67,
  energy: 88,
  bond: 42,
  color: '#182e3a',
  hat: 'aurora',
  scarf: 'coral',
};

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

function loadPet(): PetState {
  if (typeof window === 'undefined') return defaultPet;
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    return saved ? { ...defaultPet, ...saved } : defaultPet;
  } catch {
    return defaultPet;
  }
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <RoutedErrorBoundary>
            <Switch>
              <Route path="/" component={Home} />
              <Route component={NotFound} />
            </Switch>
          </RoutedErrorBoundary>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function Home() {
  const [pet, setPet] = useState<PetState>(loadPet);
  const [position, setPosition] = useState<Point>({ x: 52, y: 58 });
  const penguinPosition = useRef<Point>({ x: 40, y: 50 });
  const [companionPosition, setCompanionPosition] = useState<Point>(penguinPosition.current);
  const keysRef = useRef(new Set<string>());
  const joystickRef = useRef<Point>({ x: 0, y: 0 });
  const [joystick, setJoystick] = useState<Point>({ x: 0, y: 0 });
  const [reaction, setReaction] = useState('Mochi is waiting for an adventure.');
  const [reactionId, setReactionId] = useState(0);
  const [happy, setHappy] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [miniOpen, setMiniOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [savePulse, setSavePulse] = useState(false);
  const [trail, setTrail] = useState<Point[]>([]);
  const audioRef = useRef<AudioContext | null>(null);

  const chirp = (frequency = 460, duration = 0.08) => {
    if (!soundOn || typeof window === 'undefined') return;
    try {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      audioRef.current ??= new AudioContextClass();
      const context = audioRef.current;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';
      gain.gain.setValueAtTime(0.045, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + duration);
    } catch {
      // Sound is an enhancement; some browsers deny AudioContext until a gesture.
    }
  };

  const celebrate = (message: string, frequency = 520) => {
    setReaction(message);
    setReactionId((id) => id + 1);
    setHappy(true);
    chirp(frequency);
    window.setTimeout(() => setHappy(false), 1100);
  };

  const updatePet = (updates: Partial<PetState>) => {
    setPet((current) => ({ ...current, ...updates }));
    setSavePulse(true);
    window.setTimeout(() => setSavePulse(false), 700);
  };

  const care = (kind: 'feed' | 'warm' | 'play' | 'rest') => {
    if (kind === 'feed') {
      updatePet({ hunger: clamp(pet.hunger + 18), joy: clamp(pet.joy + 4), bond: clamp(pet.bond + 2) });
      celebrate('A crunchy fish snack for Mochi.', 580);
    }
    if (kind === 'warm') {
      updatePet({ warmth: clamp(pet.warmth + 15), joy: clamp(pet.joy + 7), bond: clamp(pet.bond + 3) });
      celebrate('Mochi tucks into your warm mitten.', 640);
    }
    if (kind === 'play') {
      setMiniOpen(true);
      chirp(500);
    }
    if (kind === 'rest') {
      updatePet({ energy: clamp(pet.energy + 20), warmth: clamp(pet.warmth + 5) });
      celebrate('A quiet little snow-nap.', 390);
    }
  };

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
        event.preventDefault();
        keysRef.current.add(key);
      }
    };
    const up = (event: KeyboardEvent) => keysRef.current.delete(event.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    let animationFrame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(34, now - previous);
      previous = now;
      const keys = keysRef.current;
      let dx = 0;
      let dy = 0;
      if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
      if (keys.has('arrowright') || keys.has('d')) dx += 1;
      if (keys.has('arrowup') || keys.has('w')) dy -= 1;
      if (keys.has('arrowdown') || keys.has('s')) dy += 1;
      dx += joystickRef.current.x;
      dy += joystickRef.current.y;
      const magnitude = Math.hypot(dx, dy);
      if (magnitude > 0.05) {
        const normalized = Math.min(1, magnitude);
        const move = (elapsed / 16) * 0.9 * normalized;
        setPosition((current) => ({
          x: clamp(current.x + (dx / magnitude) * move, 8, 92),
          y: clamp(current.y + (dy / magnitude) * move, 13, 83),
        }));
      }
      const target = position;
      const companion = penguinPosition.current;
      const follow = Math.min(0.12, elapsed / 180);
      const next = { x: companion.x + (target.x - companion.x) * follow, y: companion.y + (target.y - companion.y) * follow };
      penguinPosition.current = next;
      setCompanionPosition(next);
      animationFrame = window.requestAnimationFrame(tick);
    };
    animationFrame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [position]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPet((current) => ({ ...current, hunger: clamp(current.hunger - 1), energy: clamp(current.energy - 0.4), warmth: clamp(current.warmth - 0.15) }));
    }, 12000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pet));
    setSavePulse(true);
    const timeout = window.setTimeout(() => setSavePulse(false), 650);
    return () => window.clearTimeout(timeout);
  }, [pet]);

  const handleFieldPointer = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button, .penguin, .joystick-zone')) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const point = { x: clamp(((event.clientX - rect.left) / rect.width) * 100, 8, 92), y: clamp(((event.clientY - rect.top) / rect.height) * 100, 13, 83) };
    setPosition(point);
    setTrail((old) => [...old.slice(-5), point]);
    chirp(360, 0.05);
  };

  const handleJoystick = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const radius = rect.width / 2;
    const x = event.clientX - (rect.left + radius);
    const y = event.clientY - (rect.top + radius);
    const distance = Math.min(radius - 22, Math.hypot(x, y));
    const angle = Math.atan2(y, x);
    const next = { x: Math.cos(angle) * (distance / (radius - 22)), y: Math.sin(angle) * (distance / (radius - 22)) };
    joystickRef.current = next;
    setJoystick(next);
  };

  const clearJoystick = () => {
    joystickRef.current = { x: 0, y: 0 };
    setJoystick({ x: 0, y: 0 });
  };

  return (
    <main className="app-shell app-noise" data-testid="page-penguin-pet">
      <header className="topbar">
        <div className="flex items-center gap-3">
          <div className="brand-mark" aria-hidden="true"><Snowflake size={20} strokeWidth={2.5} /></div>
          <div className="brand-copy">
            <div className="font-display text-[19px] font-bold tracking-[-.02em]">little north</div>
            <p className="m-0 text-[10px] font-semibold uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))]">a pocket winter playground</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-[10px] font-semibold uppercase tracking-[.12em] text-[hsl(var(--muted-foreground))] sm:inline">Day 04 · 08:42</span>
          <button className={`topbar-action ${soundOn ? 'active' : ''}`} onClick={() => { setSoundOn((value) => !value); chirp(700); }} aria-label={soundOn ? 'Mute sounds' : 'Enable sounds'} data-testid="button-toggle-sound">
            {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <button className={`topbar-action ${customizeOpen ? 'active' : ''}`} onClick={() => setCustomizeOpen(true)} aria-label="Customize Mochi" data-testid="button-open-customize"><Settings2 size={17} /></button>
        </div>
      </header>

      <section className="game-layout">
        <div className="playfield-wrap">
          <div className="playfield" onPointerDown={handleFieldPointer} data-testid="game-playfield">
            <div className="aurora" />
            <div className="snow-layer" aria-hidden="true">
              {Array.from({ length: 18 }, (_, index) => <i className="snow-dot" key={index} style={{ left: `${(index * 37) % 100}%`, top: `${(index * 19) % 52}%`, animationDelay: `${(index % 8) * -1.4}s`, animationDuration: `${7 + (index % 5)}s` }} />)}
            </div>
            <div className="mountain one" /><div className="mountain two" /><div className="horizon" /><div className="snow-bank" />
            <div className="ice-shard" style={{ left: '20%', bottom: '26%' }} /><div className="ice-shard two" style={{ right: '16%', bottom: '34%' }} />
            <div className="play-hud">
              <div className="hud-pill"><Compass size={14} /><span>Wander anywhere</span></div>
              <div className="hud-pill"><Footprints size={14} /><span>2,481 steps together</span></div>
            </div>
            {trail.map((point, index) => <i className="trail" key={`${point.x}-${point.y}-${index}`} style={{ left: `${point.x}%`, top: `${point.y}%`, opacity: .25 + index * .1 }} />)}
            <div className="waypoint" style={{ left: `${position.x}%`, top: `${position.y}%` }} aria-hidden="true" />
            <Penguin position={companionPosition} pet={pet} happy={happy} thought={reaction} onTap={() => care('warm')} />
            <div className="joystick-zone" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); handleJoystick(event); }} onPointerMove={handleJoystick} onPointerUp={clearJoystick} onPointerCancel={clearJoystick} data-testid="joystick-control">
              <div className="joystick-knob" style={{ transform: `translate(${joystick.x * 27}px, ${joystick.y * 27}px)` }}><CircleDot size={18} /></div>
            </div>
            <div className="play-instruction"><span className="keycap">W</span><span className="keycap">A</span><span className="keycap">S</span><span className="keycap">D</span><span>or arrow keys to move</span></div>
            {reactionId > 0 && <div className="toast-reaction" key={reactionId} data-testid="status-reaction">{reaction}</div>}
          </div>
          <div className="flex items-center justify-between px-1 text-[10px] font-semibold uppercase tracking-[.14em] text-[hsl(var(--muted-foreground))]">
            <span className="flex items-center gap-1.5"><CloudSnow size={13} /> Fresh snow, good company</span>
            <span className="flex items-center gap-1.5"><Save size={12} className={savePulse ? 'text-[hsl(var(--primary))]' : ''} /> {savePulse ? 'Saving your day' : 'Saved locally'}</span>
          </div>
        </div>

        <aside className="care-panel" aria-label="Mochi care panel">
          <section className="panel-card profile-card" data-testid="card-pet-profile">
            <div className="flex items-center justify-between"><span className="eyebrow">your companion</span><span className="level-chip"><Star size={11} fill="currentColor" /> level 3</span></div>
            <div className="profile-title"><h1 data-testid="text-pet-name">{pet.name}</h1><span className="text-[hsl(174_77%_74%)]"><Smile size={27} /></span></div>
            <p className="profile-sub">Small feet. Big feelings. Always ready to follow.</p>
            <div className="flex items-center justify-between text-[10px] font-semibold text-[hsl(174_34%_78%)]"><span>friendship</span><span>{Math.round(pet.bond)} / 100</span></div>
            <div className="bond-line mt-2"><span style={{ width: `${pet.bond}%` }} /></div>
          </section>

          <section className="panel-card status-flash" key={`${pet.hunger}-${pet.warmth}-${pet.joy}-${pet.energy}`} data-testid="card-status-meters">
            <div className="flex items-center justify-between"><span className="eyebrow">how is Mochi?</span><span className="text-[10px] text-[hsl(var(--muted-foreground))]">right now</span></div>
            <div className="meter-list">
              <Meter label="Fullness" value={pet.hunger} color="#f2ad62"><Utensils size={14} /></Meter>
              <Meter label="Warmth" value={pet.warmth} color="#69ded1"><Thermometer size={14} /></Meter>
              <Meter label="Cheer" value={pet.joy} color="#d39de9"><Heart size={14} /></Meter>
              <Meter label="Energy" value={pet.energy} color="#f5d46f"><Zap size={14} /></Meter>
            </div>
          </section>

          <section className="panel-card" data-testid="card-care-actions">
            <div className="flex items-center justify-between"><span className="eyebrow">care for Mochi</span><Sparkles size={15} className="text-[hsl(var(--secondary))]" /></div>
            <div className="action-grid">
              <CareAction icon={<Cookie size={18} />} label="Snack time" hint="+fullness" color="#f2ad62" onClick={() => care('feed')} testId="button-feed" />
              <CareAction icon={<Hand size={18} />} label="Warm hug" hint="+warmth" color="#69ded1" onClick={() => care('warm')} testId="button-warm" />
              <CareAction icon={<Gamepad2 size={18} />} label="Snowflake dash" hint="mini-game" color="#d39de9" onClick={() => care('play')} testId="button-play" />
              <CareAction icon={<Moon size={18} />} label="Tuck in" hint="+energy" color="#f5d46f" onClick={() => care('rest')} testId="button-rest" />
            </div>
          </section>

          <div className="utility-row">
            <button className="utility-btn primary" onClick={() => setCustomizeOpen(true)} data-testid="button-customize"><Palette size={15} /> style Mochi <ChevronRight size={14} /></button>
            <button className="utility-btn" onClick={() => { setTrail([]); setPosition({ x: 52, y: 58 }); celebrate('Back to the cozy starting spot.', 430); }} data-testid="button-reset-walk"><RotateCcw size={15} /> reset stroll</button>
          </div>
          <div className="save-note"><Save size={12} /> progress is saved on this device</div>
        </aside>
      </section>

      {miniOpen && <MiniGame onClose={() => setMiniOpen(false)} onWin={(score) => { setMiniOpen(false); updatePet({ joy: clamp(pet.joy + Math.min(14, score * 2)), bond: clamp(pet.bond + Math.min(8, score)) }); celebrate(score > 3 ? 'Mochi caught a whole constellation!' : 'A sweet little snowflake chase.', 680); }} />}
      {customizeOpen && <CustomizeDrawer pet={pet} onChange={updatePet} onClose={() => setCustomizeOpen(false)} />}
    </main>
  );
}

function Meter({ label, value, color, children }: { label: string; value: number; color: string; children: ReactNode }) {
  return (
    <div className="meter-row" style={{ '--meter-color': color } as React.CSSProperties} data-testid={`meter-${label.toLowerCase()}`}>
      <span className="meter-icon">{children}</span><span className="meter-label">{label}</span>
      <div className="meter-bar"><span style={{ width: `${clamp(value)}%` }} /></div><span className="meter-value">{Math.round(value)}</span>
    </div>
  );
}

function CareAction({ icon, label, hint, color, onClick, testId }: { icon: ReactNode; label: string; hint: string; color: string; onClick: () => void; testId: string }) {
  return <button className="care-action" onClick={onClick} style={{ '--action-color': color } as React.CSSProperties} data-testid={testId}><span className="action-icon">{icon}</span><span className="action-copy"><span>{label}</span><small>{hint}</small></span></button>;
}

function Penguin({ position, pet, happy, thought, onTap }: { position: Point; pet: PetState; happy: boolean; thought: string; onTap: () => void }) {
  return (
    <button className={`penguin ${happy ? 'happy' : ''}`} style={{ left: `${position.x}%`, top: `${position.y}%` }} onClick={onTap} aria-label="Tap Mochi for a warm hug" data-testid="button-penguin">
      <span className="thought-bubble">{thought}</span>
      <span className="heart-pop">+</span>
      {pet.hat !== 'none' && <span className="absolute left-[24px] top-[-2px] z-[4] h-[20px] w-[46px] rounded-t-[22px] rounded-b-[5px]" style={{ background: pet.hat === 'aurora' ? '#69ded1' : pet.hat === 'sunset' ? '#f2ad62' : '#d39de9' }}><span className="absolute -bottom-[4px] left-[-3px] h-[6px] w-[52px] rounded-full bg-[hsl(var(--foreground))]" /></span>}
      <span className="flipper left" style={{ background: pet.color }} /><span className="flipper right" style={{ background: pet.color }} />
      <span className="penguin-body" style={{ background: pet.color }} /><span className="penguin-belly" />
      {pet.scarf !== 'none' && <span className="absolute left-[24px] top-[47px] z-[3] h-[10px] w-[47px] rounded-[5px]" style={{ background: pet.scarf === 'coral' ? '#f2ad62' : pet.scarf === 'mint' ? '#69ded1' : '#d39de9' }}><span className="absolute right-[1px] top-[8px] h-[25px] w-[9px] rounded-b-[7px]" style={{ background: pet.scarf === 'coral' ? '#f2ad62' : pet.scarf === 'mint' ? '#69ded1' : '#d39de9' }} /></span>}
      <span className="penguin-head" style={{ background: pet.color }} /><i className="eye left" /><i className="eye right" /><i className="beak" /><i className="foot left" /><i className="foot right" />
    </button>
  );
}

function MiniGame({ onClose, onWin }: { onClose: () => void; onWin: (score: number) => void }) {
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(15);
  const [target, setTarget] = useState({ x: 42, y: 43 });
  const ended = time <= 0;
  useEffect(() => {
    const timer = window.setInterval(() => setTime((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const catchFlake = () => {
    if (ended) return;
    setScore((current) => current + 1);
    setTarget({ x: 14 + Math.random() * 70, y: 16 + Math.random() * 67 });
  };
  return (
    <div className="modal-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="game-title" data-testid="modal-mini-game">
        <div className="modal-head"><div><span className="eyebrow">quick play</span><h2 id="game-title">Snowflake dash</h2><p>Catch the drifting flakes before the little timer melts.</p></div><button className="icon-close" onClick={onClose} aria-label="Close mini-game" data-testid="button-close-game"><X size={17} /></button></div>
        <div className="game-board">
          {ended ? <div className="absolute inset-0 grid place-items-center text-center"><div><Snowflake size={35} className="mx-auto mb-3 text-[hsl(var(--primary))]" /><p className="m-0 font-display text-[26px]">Time for a tiny victory lap.</p><p className="mt-2 text-[12px] text-[hsl(var(--muted-foreground))]">Mochi caught {score} {score === 1 ? 'flake' : 'flakes'}.</p></div></div> : <button className="snow-target" style={{ left: `${target.x}%`, top: `${target.y}%`, transform: 'translate(-50%, -50%)' }} onClick={catchFlake} aria-label="Catch snowflake" data-testid="button-catch-snowflake"><Snowflake size={24} /></button>}
        </div>
        <div className="game-stats"><span className="flex items-center gap-2"><Timer size={14} /> {ended ? 'finished' : `${time}s left`}</span><span>score <strong>{score}</strong></span></div>
        <div className="modal-footer"><button className="utility-btn" onClick={onClose} data-testid="button-cancel-game">close</button>{ended && <button className="utility-btn primary" onClick={() => { setScore(0); setTime(15); setTarget({ x: 42, y: 43 }); }} data-testid="button-replay-game"><Sparkles size={14} /> play again</button>}{ended && <button className="utility-btn primary" onClick={() => onWin(score)} data-testid="button-collect-game"><Star size={14} /> collect</button>}</div>
      </section>
    </div>
  );
}

function CustomizeDrawer({ pet, onChange, onClose }: { pet: PetState; onChange: (updates: Partial<PetState>) => void; onClose: () => void }) {
  const colors = [{ name: 'deep fjord', value: '#182e3a' }, { name: 'plum dusk', value: '#352642' }, { name: 'blueberry', value: '#203c58' }, { name: 'charcoal', value: '#283038' }];
  return (
    <>
      <div className="drawer-overlay" onClick={onClose} data-testid="button-close-drawer-overlay" />
      <aside className="customize-drawer" aria-label="Customize Mochi" data-testid="drawer-customize">
        <div className="flex items-start justify-between"><div><span className="eyebrow">little wardrobe</span><h2 className="m-0 mt-1 font-display text-[28px]">Mochi, but make it yours.</h2><p className="mt-2 text-[12px] text-[hsl(var(--muted-foreground))]">Tiny details for a very important penguin.</p></div><button className="icon-close" onClick={onClose} aria-label="Close customization" data-testid="button-close-customize"><X size={17} /></button></div>
        <div className="custom-section"><h3><Shirt size={14} className="mr-2 inline" /> body color</h3><div className="swatches">{colors.map((color) => <button key={color.value} className={`swatch ${pet.color === color.value ? 'selected' : ''}`} style={{ background: color.value }} aria-label={`Choose ${color.name}`} onClick={() => onChange({ color: color.value })} data-testid={`button-color-${color.name.replace(' ', '-')}`} />)}</div></div>
        <div className="custom-section"><h3><Crown size={14} className="mr-2 inline" /> headwear</h3><div className="choice-row">{['none', 'aurora', 'sunset'].map((hat) => <button key={hat} className={`choice ${pet.hat === hat ? 'selected' : ''}`} onClick={() => onChange({ hat })} data-testid={`button-hat-${hat}`}><div className="choice-mark">{hat === 'none' ? <CircleDot size={17} className="mx-auto" /> : hat === 'aurora' ? <Sparkles size={19} className="mx-auto text-[hsl(var(--primary))]" /> : <Sun size={19} className="mx-auto text-[hsl(var(--secondary))]" />}</div>{hat}</button>)}</div></div>
        <div className="custom-section"><h3><Wind size={14} className="mr-2 inline" /> scarf</h3><div className="choice-row">{['none', 'coral', 'mint', 'lilac'].map((scarf) => <button key={scarf} className={`choice ${pet.scarf === scarf ? 'selected' : ''}`} onClick={() => onChange({ scarf })} data-testid={`button-scarf-${scarf}`}><div className="choice-mark">{scarf === 'none' ? <CircleDot size={17} className="mx-auto" /> : <span className="mx-auto block h-4 w-7 rounded bg-[hsl(var(--secondary))]" style={{ background: scarf === 'coral' ? '#f2ad62' : scarf === 'mint' ? '#69ded1' : '#d39de9' }} />}</div>{scarf}</button>)}</div></div>
        <div className="mt-5 rounded-xl border border-[hsl(195_34%_27%)] bg-[hsl(198_28%_17%)] p-3 text-[11px] text-[hsl(var(--muted-foreground))]"><div className="flex items-center gap-2 text-[hsl(var(--foreground))]"><Sparkles size={14} className="text-[hsl(var(--secondary))]" /> outfit saved automatically</div><p className="mb-0 mt-2 leading-relaxed">Mochi wears every look on the next stroll. Try a new palette when the sky changes.</p></div>
      </aside>
    </>
  );
}

function NotFound() {
  return <div className="grid min-h-[100dvh] place-items-center bg-[hsl(var(--background))] p-6 text-center"><div><Snowflake className="mx-auto mb-4 text-[hsl(var(--primary))]" /><h1 className="font-display text-4xl">This snowdrift is empty.</h1><p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">Head back to Mochi's playground.</p></div></div>;
}

export default App;