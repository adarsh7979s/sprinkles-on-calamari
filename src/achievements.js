const STORAGE_KEY = 'sprinkles_on_calamari_achievements_v2';

export const ACHIEVEMENTS = [
  // --- CHILL & CARNIVAL ---
  { id: 'play', icon: '🎟️', title: 'Ticket Punched', desc: 'Stepped onto the boardwalk. No refunds.', hint: 'Start the game.', secret: false },
  { id: 'cotton_candy', icon: '🍭', title: 'Stuck on You', desc: 'Claimed an unreasonably huge cloud of sugar.', hint: 'Visit the Cotton Candy cart near the plaza.', secret: false },
  { id: 'corndog', icon: '🌭', title: 'Questionable Meat', desc: 'Ordered calamari with rainbow sprinkles.', hint: 'Stop by the Corn Dog & Calamari booth.', secret: false },
  { id: 'limbo', icon: '🕺', title: 'Unfair Advantage', desc: 'Walked straight through the limbo pole.', hint: 'Interrupt the limbo dancers on the beach.', secret: false },
  { id: 'sandcastle', icon: '🏰', title: 'Heavy Is the Head', desc: 'Four hours of bucket work, gone in one step.', hint: 'Walk through the sandcastle on the west beach.', secret: false },
  { id: 'birds', icon: '🕊️', title: 'Gulls Wanna Have Fun', desc: 'Startled the local seagull mafia.', hint: 'Approach the bird feeder by the shore.', secret: false },
  { id: 'dunk_tank', icon: '🤡', title: 'Soggy Dignity', desc: 'Dropped a grumpy clown into lukewarm water.', hint: 'Step on the red button beside the Dunk Tank.', secret: false },
  { id: 'trampoline', icon: '🦘', title: 'Certified Acrobat', desc: 'Violated three safety posters in one bounce.', hint: 'Bounce on the trampoline near the east dunes.', secret: false },
  { id: 'tiki', icon: '🍹', title: 'Island Chill', desc: 'Vibed by the Tiki Bar & crackling campfire.', hint: 'Visit the sunny Tiki Bar on the back-west beach.', secret: false },
  { id: 'volleyball', icon: '🏐', title: 'Spike!', desc: 'Ruined a totally relaxed beach volleyball rally.', hint: 'Walk through the volleyball court on the east beach.', secret: false },
  { id: 'lobster', icon: '🦞', title: 'Do Not Feed Statues', desc: 'Paid respects to the Golden Lobster.', hint: 'Walk up to the towering golden lobster statue.', secret: false },
  { id: 'ferris', icon: '🎡', title: 'Wheel of Misfortune', desc: 'Cranked the Ferris Wheel to SPICY speeds.', hint: 'Step onto the Ferris Wheel boarding platform.', secret: false },
  { id: 'fortune', icon: '🔮', title: 'Future Looks Damp', desc: '"I foresee… massive wet noodles in your path."', hint: 'Visit the glowing purple Fortune Teller tent.', secret: false },
  { id: 'baby', icon: '👶', title: 'Bad Influence', desc: 'Found an unsupervised baby with a giant lollipop.', hint: 'Check behind the crates near the pier entrance.', secret: false },

  // --- HAUNTED PLACES & RITUALS ---
  { id: 'lighthouse', icon: '🗼', title: 'Beacon of Nope', desc: 'Reached the foggy Haunted Lighthouse Cove.', hint: 'Cross the west bridge to the lighthouse.', secret: false },
  { id: 'ritual_tide', icon: '🌀', title: 'Tide Caller', desc: 'Completed the Tide Ritual beneath the lighthouse.', hint: 'Perform the glowing cyan ritual by the lighthouse.', secret: false },
  { id: 'ritual_candle', icon: '🕯️', title: 'Wax & Whispers', desc: 'Lit the cursed altar candles on the East Dock.', hint: 'Cross the east bridge and perform the candle ritual.', secret: false },
  { id: 'ritual_tent', icon: '👁️', title: 'Cursed Garnish', desc: 'Offered sprinkles inside the Haunted Mirror Tent.', hint: 'Perform the offering ritual at the dark north-west tent.', secret: false },
  { id: 'all_rituals', icon: '💀', title: 'Master of the Odd', desc: 'Completed all 3 haunted rituals in one run!', hint: 'Complete Tide, Candle, and Offering rituals in one run.', secret: true },
  { id: 'jumpscare', icon: '😱', title: 'Heart Still Works', desc: 'Survived your very first boardwalk jumpscare.', hint: 'Perform a ritual or disturb haunted spots.', secret: false },

  // --- PIER, SEA MONSTER & ENDINGS ---
  { id: 'pier_edge', icon: '🔔', title: 'Shady Depth', desc: 'Dared the deep trench to blink first.', hint: 'Walk to the far end of the pier by the Fog Bell.', secret: false },
  { id: 'jump_sea', icon: '🌊', title: 'Cannonball!', desc: 'Elegantly flung yourself off the boardwalk.', hint: 'Jump off any pier or dock edge into the ocean.', secret: false },
  { id: 'calamari_maw', icon: '🦑', title: 'Sprinkles on Calamari', desc: 'Became the garnish. Five stars.', hint: 'Ring the Fog Bell, then dive into the Kraken’s maw.', secret: true },
  { id: 'escape', icon: '🚤', title: 'Not My Problem', desc: 'Left everyone screaming and stole the boat.', hint: 'After awakening the Kraken, board the Speedboat.', secret: true },

  // --- WEAPONS & FULL DESTRUCTION ---
  { id: 'armed', icon: '🪓', title: 'Armed & Silly', desc: 'Found your very first weapon on the island.', hint: 'Check behind the Tiki Bar, Fortune Tent, or ask NPCs.', secret: false },
  { id: 'lumberjack', icon: '🌲', title: 'Timber!', desc: 'Chopped down a tree or prop with melee power.', hint: 'Swing the Axe, Sword, or Saber at trees or booths.', secret: false },
  { id: 'ragdoll_vip', icon: '🤸', title: 'Yeeted the Locals', desc: 'Launched an NPC cleanly into the next zip code.', hint: 'Bonk or blast any NPC with a weapon.', secret: false },
  { id: 'rock_breaker', icon: '💥', title: 'Boulder B Gone', desc: 'Obliterated a big rock or building with heavy ordnance.', hint: 'Use the Missile Launcher or Rocket Launcher on rocks/buildings.', secret: false },
  { id: 'mountain_mover', icon: '⛰️', title: 'Bye Bye Mountain', desc: 'Turned an entire mountain or volcano peak into rubble!', hint: 'Fire the Rocket Launcher at a mountain or volcano peak.', secret: true },
  { id: 'cosmic_doom', icon: '🌌', title: 'Cosmic Doomholder', desc: 'Unearthed the rarest secret: the Universe Blaster!', hint: 'Search behind the darkest northern volcano crag.', secret: true },
  { id: 'ending_universe', icon: '✨', title: 'Universe Erased', desc: 'Blasted the entire world at once. Clean slate!', hint: 'Fire the secret Universe Blaster.', secret: true },

  // --- LIMITLESS / GOJO SATORU TECHNIQUES ---
  { id: 'limitless_blue', icon: '🔵', title: 'Lapse: Blue', desc: 'Collected Gojo’s attracting negative-space vortex!', hint: 'Check beside the Sakura Garden Koi Pond.', secret: false },
  { id: 'limitless_red', icon: '🔴', title: 'Reversal: Red', desc: 'Collected Gojo’s explosive repulsive RCT sphere!', hint: 'Check the eastern entrance of Volcano Ridge.', secret: false },
  { id: 'hollow_purple', icon: '🟣', title: 'Hollow: Purple', desc: 'Wielded the imaginary mass that erases everything!', hint: 'Collect Hollow Purple at Haunted Cove or mix Blue + Red.', secret: false },
  { id: 'mixed_purple', icon: '♾️', title: 'Imaginary Fusion', desc: 'Mixed Hollow Blue + Hollow Red into Hollow Purple!', hint: 'Collect both Blue and Red, then press MIX [X].', secret: true },
];

export class AchievementManager {
  constructor(onUnlock) {
    this.onUnlock = onUnlock;
    this.unlocked = this.load();
    this.runUnlocked = new Set();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.unlocked]));
    } catch {}
  }

  resetRun() { this.runUnlocked.clear(); }
  resetAll() { this.unlocked.clear(); this.runUnlocked.clear(); this.save(); }
  has(id) { return this.unlocked.has(id); }

  unlock(id) {
    if (this.unlocked.has(id)) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;
    this.unlocked.add(id);
    this.runUnlocked.add(id);
    this.save();
    if (this.onUnlock) this.onUnlock(def);
    return true;
  }

  get count() { return this.unlocked.size; }
  get total() { return ACHIEVEMENTS.length; }
  get runCount() { return this.runUnlocked.size; }
}
