
const MAX_LEVEL = 500;

const ROLE_INFO = {
    owner: { label: 'Owner', cls: 'role-owner', cover: 'cover-owner', badge: 'Founder', ico: '<i class="fi fi-rr-crown"></i>', style: 'gold' },
    admin: { label: 'Admin', cls: 'role-admin', cover: 'cover-admin', badge: 'Admin', ico: '<i class="fi fi-rr-shield"></i>', style: 'gold' },
    mod: { label: 'Mod', cls: 'role-mod', cover: 'cover-mod', badge: 'Moderator', ico: '<i class="fi fi-rr-sword"></i>', style: '' },
    jrmod: { label: 'Jr Mod', cls: 'role-jrmod', cover: 'cover-jrmod', badge: 'Jr Moderator', ico: '<i class="fi fi-rr-shield-check"></i>', style: '' },
    beta: { label: 'Beta Tester', cls: 'role-beta', cover: 'cover-beta', badge: 'Beta Tester', ico: '<i class="fi fi-rr-test-tube"></i>', style: 'beta' },
    member: { label: 'Member', cls: 'role-member', cover: '', badge: '', ico: '', style: '' }
};

function xpToNextLevel(level) {
    if (level >= MAX_LEVEL) return Infinity;
    return Math.floor(60 + 40 * Math.pow(Math.max(1, level), 1.55));
}

function levelInfo(totalXp) {
    let rem = Math.max(0, Math.floor(Number(totalXp) || 0));
    let level = 1;
    while (level < MAX_LEVEL && rem >= xpToNextLevel(level)) {
        rem -= xpToNextLevel(level);
        level++;
    }
    const need = xpToNextLevel(level);
    const pct = level >= MAX_LEVEL ? 100 : Math.min(100, Math.round((rem / need) * 100));
    return { level, into: rem, need, pct, maxed: level >= MAX_LEVEL };
}

const MILESTONE_LEVELS = [5, 10, 25, 50, 100, 250, 500];
const MILESTONE_NAMES = {
    5: 'Rising Star', 10: 'Neon Cadet', 25: 'Champion', 50: 'Elite',
    100: 'Master', 250: 'Grandmaster', 500: 'ZynkOS Legend'
};
const MILESTONE_REWARDS = {
    5: { z: 150 },
    10: { z: 250, items: ['fr-neon'] },
    25: { z: 600, items: ['nc-gold'] },
    50: { z: 1200, items: ['fr-goldshine', 'tc-gold'] },
    100: { z: 3000, items: ['fr-galaxy', 'nc-rainbow'] },
    250: { z: 7000, items: ['fr-celestial', 'tc-rainbow'] },
    500: { z: 20000, items: ['fr-celestial', 'nc-galaxy', 'tc-rainbow'] }
};

function milestoneForLevel(level) {
    const base = MILESTONE_REWARDS[level] || null;
    const isTen = level % 10 === 0 && !base;
    if (!base && !isTen) return null;
    const title = MILESTONE_NAMES[level] || null;
    let z = 0;
    const items = [];
    if (base) {
        z += base.z || 0;
        (base.items || []).forEach(id => items.push(id));
    }
    if (isTen) z += level * 10;
    const lines = [];
    if (title) lines.push(`Milestone: ${title}`);
    if (z) lines.push(`+${z} Z-credits`);
    items.forEach(id => {
        const it = findItem(id);
        if (it) lines.push(`Unlocked: ${it.name}`);
    });
    return { title, z, items, lines };
}

const FRAME_ITEMS = [
    { id: 'grad-blue', name: 'Ocean Blue', price: 0 },
    { id: 'grad-purple', name: 'Royal Purple', price: 0 },
    { id: 'grad-emerald', name: 'Emerald', price: 0 },
    { id: 'grad-sunset', name: 'Sunset', price: 0 },
    { id: 'grad-gold', name: 'Classic Gold', price: 0 },
    { id: 'grad-crimson', name: 'Crimson', price: 0 },
    { id: 'grad-cyber', name: 'Cyber', price: 0 },
    { id: 'grad-obsidian', name: 'Obsidian', price: 0 },
    { id: 'fr-ice', name: 'Frost Ring', price: 250 },
    { id: 'fr-neon', name: 'Neon Pulse', price: 350 },
    { id: 'fr-fire', name: 'Inferno Ring', price: 400 },
    { id: 'fr-void', name: "Evicly's Void Ring", price: 450 },
    { id: 'fr-aurora', name: 'Aurora Ring', price: 550 },
    { id: 'fr-goldshine', name: 'Gold Shine', price: 700 },
    { id: 'fr-galaxy', name: 'Galaxy Ring', price: 850 },
    { id: 'fr-rainbow', name: 'Rainbow Flow', price: 1000 },
    { id: 'fr-crown', name: "Entrapta's Royal Crown", price: 1400 },
    { id: 'fr-celestial', name: 'Celestial', price: 2500, minLevel: 100 },
    { id: 'fr-bubblegum', name: 'Bubblegum Ring', price: 500 },
    { id: 'fr-tidal', name: 'Tidal Ring', price: 600 },
    { id: 'fr-ember', name: 'Ember Ring', price: 600 },
    { id: 'fr-toxic', name: 'Toxic Ring', price: 700 },
    { id: 'fr-sakura', name: 'Sakura Ring', price: 750 },
    { id: 'fr-storm', name: 'Storm Ring', price: 800 },
    { id: 'fr-matrix', name: "Hacker41's Matrix Ring", price: 900 },
    { id: 'fr-holo', name: 'Holo Prism', price: 950 },
    { id: 'fr-supernova', name: 'Supernova', price: 1800, minLevel: 50 },
    { id: 'fr-candy', name: 'Candy Ring', price: 300 },
    { id: 'fr-frostbite', name: 'Frostbite Ring', price: 320 },
    { id: 'fr-blaze', name: 'Blaze Ring', price: 420 },
    { id: 'fr-abyss', name: 'Abyss Ring', price: 450 },
    { id: 'fr-rosegold', name: 'Rose Gold Ring', price: 480 },
    { id: 'fr-emeraldglow', name: 'Emerald Glow Ring', price: 460 },
    { id: 'fr-sunburst', name: 'Sunburst Ring', price: 500 },
    { id: 'fr-twilight', name: 'Twilight Ring', price: 520 },
    { id: 'fr-iridescent', name: 'Iridescent Ring', price: 600 },
    { id: 'fr-lavender', name: 'Lavender Ring', price: 280 },
    { id: 'fr-crimson', name: 'Crimson Ring', price: 380 },
    { id: 'fr-cobalt', name: 'Cobalt Ring', price: 340 },
    { id: 'fr-mint', name: 'Mint Ring', price: 260 },
    { id: 'fr-peach', name: 'Peach Ring', price: 260 },
    { id: 'fr-nebula', name: 'Nebula Ring', price: 700 },
    { id: 'fr-solar', name: 'Solar Ring', price: 560 },
    { id: 'fr-lunar', name: 'Lunar Ring', price: 540 },
    { id: 'fr-cyber', name: 'Cyber Ring', price: 640 },
    { id: 'fr-acid', name: 'Acid Ring', price: 440 },
    { id: 'fr-plasma', name: 'Plasma Ring', price: 780 },
    { id: 'fr-dragon', name: 'Dragon Ring', price: 900 },
    { id: 'fr-royalblue', name: 'Royal Blue Ring', price: 360 },
    { id: 'fr-obsidian', name: 'Obsidian Ring', price: 400 },
    { id: 'fr-pearl', name: 'Pearl Ring', price: 520 },
    { id: 'fr-prism', name: 'Prism Ring', price: 680 },
    { id: 'fr-voltage', name: 'Voltage Ring', price: 580 },
    { id: 'fr-coral', name: 'Coral Ring', price: 280 },
    { id: 'fr-forest', name: 'Forest Ring', price: 300 },
    { id: 'fr-sand', name: 'Sand Ring', price: 220 },
    { id: 'fr-velvet', name: 'Velvet Ring', price: 620 },
    { id: 'fr-cottoncandy', name: 'Cotton Candy Ring', price: 360 },
    { id: 'fr-oceanic', name: 'Oceanic Ring', price: 340 },
    { id: 'fr-phantom', name: 'Phantom Ring', price: 500 },
    { id: 'fr-chrome', name: 'Chrome Ring', price: 560 },
    { id: 'fr-rainbowpulse', name: 'Rainbow Pulse Ring', price: 1200 },
    { id: 'fr-starlight', name: 'Starlight Ring', price: 560 },
    { id: 'fr-moonlight', name: 'Moonlight Ring', price: 480 },
    { id: 'fr-blossom', name: 'Blossom Ring', price: 440 },
    { id: 'fr-electric', name: 'Electric Ring', price: 600 },
    { id: 'fr-magma', name: 'Magma Ring', price: 620 },
    { id: 'fr-frozen', name: 'Frozen Ring', price: 360 },
    { id: 'fr-venom', name: 'Venom Ring', price: 520 },
    { id: 'fr-amber', name: 'Amber Ring', price: 300 },
    { id: 'fr-sapphire', name: 'Sapphire Ring', price: 700 },
    { id: 'fr-ruby', name: 'Ruby Ring', price: 700 },
    { id: 'fr-amethyst', name: 'Amethyst Ring', price: 700 },
    { id: 'fr-topaz', name: 'Topaz Ring', price: 600 },
    { id: 'fr-jade', name: 'Jade Ring', price: 640 },
    { id: 'fr-onyx', name: 'Onyx Ring', price: 800 },
    { id: 'fr-quartz', name: 'Quartz Ring', price: 880 },
    { id: 'fr-graffiti', name: 'ZynkOS Graffiti Frame', price: 1200, set: 'graffiti', rarity: 'legendary' },
    { id: 'fr-kingdom', name: 'Kingdom Crest Frame', price: 1500, set: 'kingdom', rarity: 'mythic' },
    { id: 'fr-spray', name: 'Spray Paint Splash', price: 900, set: 'graffiti', rarity: 'epic' },
    { id: 'fr-neonpaint', name: 'Neon Paint Drip', price: 980, set: 'graffiti', rarity: 'epic' },
    { id: 'fr-stickerbomb', name: 'Sticker Bomb Frame', price: 860, set: 'graffiti', rarity: 'rare' },
    { id: 'fr-royalarmor', name: 'Royal Armor Frame', price: 1150, set: 'kingdom', rarity: 'legendary' },
    { id: 'fr-gildedcrown', name: 'Gilded Crown Frame', price: 1350, set: 'kingdom', rarity: 'legendary' },
    { id: 'fr-cyberpunk', name: 'ZynkOS Cyberdeck Frame', price: 1050, rarity: 'epic' },
    { id: 'fr-holohex', name: 'ZynkOS Holo Hex Frame', price: 1250, rarity: 'legendary' },
    { id: 'fr-voidking', name: 'Void Monarch Frame', price: 1750, rarity: 'mythic' },
    { id: 'fr-throne', name: 'Throne Gold Frame', price: 1600, set: 'kingdom', rarity: 'mythic' }
];

const NAME_COLOR_ITEMS = [
    { id: 'default', name: 'Default', price: 0 },
    { id: 'blue', name: 'Sky Blue', price: 150 },
    { id: 'cyan', name: 'Cyan', price: 150 },
    { id: 'green', name: 'Lime Green', price: 150 },
    { id: 'orange', name: 'Sunset Orange', price: 150 },
    { id: 'red', name: 'Ruby Red', price: 150 },
    { id: 'pink', name: "Entrapta's Princess Pink", price: 150 },
    { id: 'purple', name: "Evicly's Violet", price: 150 },
    { id: 'ice', name: 'Frost Shine', price: 500 },
    { id: 'fire', name: 'Flame Shine', price: 500 },
    { id: 'gold', name: 'Gold Shine', price: 650 },
    { id: 'galaxy', name: 'Galaxy', price: 900 },
    { id: 'rainbow', name: 'Rainbow', price: 1300 },
    { id: 'lime', name: 'Lime Pop', price: 200 },
    { id: 'teal', name: 'Teal Wave', price: 200 },
    { id: 'magenta', name: 'Magenta', price: 300 },
    { id: 'bubblegum', name: 'Bubblegum', price: 500 },
    { id: 'sunset', name: 'Sunset Shine', price: 550 },
    { id: 'emerald', name: 'Emerald Shine', price: 600 },
    { id: 'matrix', name: "Hacker41's Terminal Green", price: 600 },
    { id: 'coral', name: 'Coral', price: 180 },
    { id: 'nectarine', name: 'Nectarine', price: 180 },
    { id: 'sky', name: 'Sky', price: 180 },
    { id: 'indigo', name: 'Indigo', price: 200 },
    { id: 'violet', name: 'Amethyst Violet', price: 200 },
    { id: 'plum', name: 'Plum', price: 200 },
    { id: 'rose', name: 'Rose', price: 180 },
    { id: 'mint', name: 'Mint', price: 180 },
    { id: 'jade', name: 'Jade', price: 220 },
    { id: 'azure', name: 'Azure', price: 180 },
    { id: 'blush', name: 'Blush', price: 180 },
    { id: 'silver', name: 'Silver', price: 220 },
    { id: 'ivory', name: 'Ivory', price: 250 },
    { id: 'turquoise', name: 'Turquoise', price: 220 },
    { id: 'periwinkle', name: 'Periwinkle', price: 220 },
    { id: 'holo', name: 'Holo Dream', price: 700 },
    { id: 'neon', name: 'Neon Glow', price: 650 },
    { id: 'sakura', name: 'Sakura', price: 500 },
    { id: 'aurora', name: 'Aurora', price: 600 },
    { id: 'void', name: 'Void', price: 520 },
    { id: 'crown', name: 'Crown Gold', price: 800 },
    { id: 'blaze', name: 'Blaze', price: 600 },
    { id: 'frost', name: 'Frost', price: 550 },
    { id: 'cottoncandy', name: 'Cotton Candy', price: 520 },
    { id: 'summer', name: 'Summer', price: 550 },
    { id: 'forest', name: 'Forest', price: 480 },
    { id: 'ocean', name: 'Ocean', price: 480 },
    { id: 'electric', name: 'Electric', price: 620 },
    { id: 'inferno', name: 'Inferno', price: 650 },
    { id: 'unicorn', name: 'Unicorn', price: 700 },
    { id: 'cosmic', name: 'Cosmic', price: 720 },
    { id: 'steel', name: 'Steel', price: 420 },
    { id: 'toxic', name: 'Toxic', price: 520 },
    { id: 'pearl', name: 'Pearl', price: 600 },
    { id: 'lava', name: 'Lava', price: 640 },
    { id: 'cyber', name: 'Cyber', price: 680 },
    { id: 'mintshine', name: 'Mint Shine', price: 520 },
    { id: 'sunbeam', name: 'Sunbeam', price: 560 },
    { id: 'twilight', name: 'Twilight', price: 580 },
    { id: 'rosegold', name: 'Rose Gold', price: 660 },
    { id: 'graffiti', name: 'ZynkOS Graffiti Tag', price: 900, set: 'graffiti', rarity: 'legendary' },
    { id: 'kingdom', name: 'Kingdom Crown Gold', price: 1000, set: 'kingdom', rarity: 'mythic' },
    { id: 'spray', name: 'Spray Paint', price: 720, set: 'graffiti', rarity: 'epic' },
    { id: 'neonpaint', name: 'Neon Paint', price: 760, set: 'graffiti', rarity: 'epic' },
    { id: 'royalred', name: 'Royal Crimson', price: 700, set: 'kingdom', rarity: 'rare' },
    { id: 'stickerpink', name: 'Sticker Pink', price: 620, set: 'graffiti', rarity: 'rare' },
    { id: 'holoshift', name: 'ZynkOS Holo Shift', price: 1100, rarity: 'legendary' },
    { id: 'voidgold', name: 'Void Gold', price: 1400, rarity: 'mythic' }
];

const TEXT_COLOR_ITEMS = [
    { id: 'default', name: 'Default', price: 0 },
    { id: 'white', name: 'Pure White', price: 100 },
    { id: 'red', name: 'Soft Red', price: 150 },
    { id: 'orange', name: 'Peach', price: 150 },
    { id: 'yellow', name: 'Lemon', price: 150 },
    { id: 'green', name: "Hacker41's Green Glow", price: 150 },
    { id: 'cyan', name: 'Aqua', price: 150 },
    { id: 'blue', name: 'Ice Blue', price: 150 },
    { id: 'purple', name: "Evicly's Lavender", price: 150 },
    { id: 'pink', name: "Entrapta's Rose", price: 150 },
    { id: 'ice', name: 'Frost Shine', price: 500 },
    { id: 'fire', name: 'Flame Shine', price: 500 },
    { id: 'gold', name: 'Gold Shine', price: 650 },
    { id: 'rainbow', name: 'Rainbow', price: 1100 },
    { id: 'lime', name: 'Lime', price: 150 },
    { id: 'teal', name: 'Teal', price: 150 },
    { id: 'amber', name: 'Amber', price: 150 },
    { id: 'lavender', name: 'Lavender', price: 150 },
    { id: 'bubblegum', name: 'Bubblegum', price: 450 },
    { id: 'sunset', name: 'Sunset Shine', price: 550 },
    { id: 'emerald', name: 'Emerald Shine', price: 550 },
    { id: 'galaxy', name: 'Galaxy Shine', price: 900 },
    { id: 'coral', name: 'Coral', price: 100 },
    { id: 'nectarine', name: 'Nectarine', price: 100 },
    { id: 'sky', name: 'Sky', price: 100 },
    { id: 'indigo', name: 'Indigo', price: 120 },
    { id: 'violet', name: 'Violet', price: 120 },
    { id: 'plum', name: 'Plum', price: 120 },
    { id: 'rose', name: 'Rose', price: 100 },
    { id: 'mint', name: 'Mint', price: 100 },
    { id: 'jade', name: 'Jade', price: 120 },
    { id: 'azure', name: 'Azure', price: 100 },
    { id: 'blush', name: 'Blush', price: 100 },
    { id: 'silver', name: 'Silver', price: 120 },
    { id: 'ivory', name: 'Ivory', price: 140 },
    { id: 'turquoise', name: 'Turquoise', price: 120 },
    { id: 'periwinkle', name: 'Periwinkle', price: 120 },
    { id: 'neon', name: 'Neon', price: 450 },
    { id: 'holo', name: 'Holo', price: 500 },
    { id: 'aurora', name: 'Aurora', price: 420 },
    { id: 'bubbleberry', name: 'Bubbleberry', price: 380 },
    { id: 'summer', name: 'Summer', price: 380 },
    { id: 'forest', name: 'Forest', price: 320 },
    { id: 'ocean', name: 'Ocean', price: 320 },
    { id: 'electric', name: 'Electric', price: 420 },
    { id: 'inferno', name: 'Inferno', price: 450 },
    { id: 'unicorn', name: 'Unicorn', price: 500 },
    { id: 'cosmic', name: 'Cosmic', price: 500 },
    { id: 'steel', name: 'Steel', price: 260 },
    { id: 'toxic', name: 'Toxic', price: 360 },
    { id: 'pearl', name: 'Pearl', price: 420 },
    { id: 'lava', name: 'Lava', price: 450 },
    { id: 'cyber', name: 'Cyber', price: 480 },
    { id: 'mintshine', name: 'Mint Shine', price: 360 },
    { id: 'sunbeam', name: 'Sunbeam', price: 400 },
    { id: 'twilight', name: 'Twilight', price: 400 },
    { id: 'rosegold', name: 'Rose Gold', price: 450 },
    { id: 'candy', name: 'Candy', price: 380 },
    { id: 'forestfire', name: 'Forest Fire', price: 420 },
    { id: 'comet', name: 'Comet', price: 420 },
    { id: 'royalgold', name: 'Royal Gold', price: 520 },
    { id: 'frozen', name: 'Frozen', price: 380 },
    { id: 'sakura', name: 'Sakura', price: 360 },
    { id: 'nebula', name: 'Nebula', price: 500 },
    { id: 'strawberry', name: 'Strawberry', price: 340 },
    { id: 'lemonade', name: 'Lemonade', price: 320 },
    { id: 'mermaid', name: 'Mermaid', price: 480 },
    { id: 'graffiti', name: 'ZynkOS Graffiti Ink', price: 850, set: 'graffiti', rarity: 'legendary' },
    { id: 'kingdom', name: 'Royal Scroll Gold', price: 950, set: 'kingdom', rarity: 'mythic' },
    { id: 'spray', name: 'Spray Mist', price: 680, set: 'graffiti', rarity: 'epic' },
    { id: 'acidink', name: 'Acid Ink', price: 640, set: 'graffiti', rarity: 'rare' },
    { id: 'goldleaf', name: 'Gold Leaf', price: 720, set: 'kingdom', rarity: 'epic' },
    { id: 'holotext', name: 'ZynkOS Holo Text', price: 900, rarity: 'legendary' }
];

const WALLPAPER_ITEMS = [
    { id: 'rainbow', name: 'Rainbow Flow', price: 1200, kind: 'Animated' },
    { id: 'aurora', name: 'Aurora Waves', price: 900, kind: 'Animated' },
    { id: 'galaxy', name: "Entrapta's Galaxy Swirl", price: 1500, kind: 'Animated' },
    { id: 'nebula', name: "Evicly's Nebula Drift", price: 1000, kind: 'Animated' },
    { id: 'synthwave', name: 'Synthwave Night', price: 800, kind: 'Animated' },
    { id: 'matrix', name: "Hacker41's Matrix Rain", price: 700, kind: 'Animated' },
    { id: 'stars', name: 'Starfield', price: 600, kind: 'Animated' },
    { id: 'lava', name: 'Lava Lamp', price: 950, kind: 'Animated' },
    { id: 'oceanwaves', name: 'Ocean Tides', price: 850, kind: 'Animated' },
    { id: 'react-aurora', name: 'Cursor Aurora', price: 1400, kind: 'Reactive' },
    { id: 'react-rainbow', name: 'Cursor Rainbow', price: 1800, kind: 'Reactive' },
    { id: 'react-plasma', name: 'Cursor Plasma', price: 1600, kind: 'Reactive' },
    { id: 'candy', name: 'Candy Clouds', price: 800, kind: 'Animated' },
    { id: 'fireflies', name: 'Firefly Night', price: 750, kind: 'Animated' },
    { id: 'monsoon', name: 'Rain Monsoon', price: 700, kind: 'Animated' },
    { id: 'snowfall', name: 'Snow Fall', price: 650, kind: 'Animated' },
    { id: 'neonlines', name: 'Neon Grid', price: 850, kind: 'Animated' },
    { id: 'vaporwave', name: 'Vaporwave Sun', price: 900, kind: 'Animated' },
    { id: 'cherry', name: 'Cherry Blossom', price: 800, kind: 'Animated' },
    { id: 'circuit', name: 'Circuit Board', price: 780, kind: 'Animated' },
    { id: 'auroraborealis', name: 'Northern Lights', price: 950, kind: 'Animated' },
    { id: 'sunsetglow', name: 'Sunset Glow', price: 700, kind: 'Animated' },
    { id: 'deepspace', name: 'Deep Space', price: 950, kind: 'Animated' },
    { id: 'toxicwave', name: 'Toxic Wave', price: 700, kind: 'Animated' },
    { id: 'rosewater', name: 'Rose Water', price: 720, kind: 'Animated' },
    { id: 'golddust', name: 'Gold Dust', price: 820, kind: 'Animated' },
    { id: 'citylights', name: 'City Lights', price: 780, kind: 'Animated' },
    { id: 'meadow', name: 'Meadow Breeze', price: 680, kind: 'Animated' },
    { id: 'electric', name: 'Electric Storm', price: 900, kind: 'Animated' },
    { id: 'obsidian', name: 'Obsidian Glass', price: 850, kind: 'Animated' },
    { id: 'react-candy', name: 'Cursor Candy', price: 1300, kind: 'Reactive' },
    { id: 'react-ember', name: 'Cursor Ember', price: 1200, kind: 'Reactive' },
    { id: 'react-ocean', name: 'Cursor Ocean', price: 1200, kind: 'Reactive' },
    { id: 'react-neon', name: 'Cursor Neon', price: 1300, kind: 'Reactive' },
    { id: 'react-galaxy', name: 'Cursor Galaxy', price: 1400, kind: 'Reactive' },
    { id: 'react-sunset', name: 'Cursor Sunset', price: 1250, kind: 'Reactive' },
    { id: 'graffiti', name: 'ZynkOS Graffiti Wall', price: 1600, kind: 'Animated', set: 'graffiti', rarity: 'legendary' },
    { id: 'kingdom', name: 'Kingdom Throne Room', price: 1900, kind: 'Animated', set: 'kingdom', rarity: 'mythic' },
    { id: 'sprayyard', name: 'Spray Yard', price: 1150, kind: 'Animated', set: 'graffiti', rarity: 'epic' },
    { id: 'castle', name: 'Castle Dusk', price: 1350, kind: 'Animated', set: 'kingdom', rarity: 'legendary' },
    { id: 'zynkgrid', name: 'ZynkOS Grid', price: 1050, kind: 'Animated', rarity: 'epic' },
    { id: 'holoflow', name: 'ZynkOS Holo Flow', price: 1450, kind: 'Reactive', rarity: 'legendary' }
];

const LEVELUP_ITEMS = [
    { id: 'gold', name: 'Classic Gold', price: 0 },
    { id: 'neon', name: "Hacker41's Neon Pulse", price: 400 },
    { id: 'ocean', name: 'Ocean Wave', price: 450 },
    { id: 'sunset', name: 'Sunset Glow', price: 500 },
    { id: 'emerald', name: 'Emerald Flash', price: 550 },
    { id: 'inferno', name: 'Inferno', price: 650 },
    { id: 'frost', name: 'Frostbite', price: 600 },
    { id: 'galaxy', name: "Evicly's Galaxy Storm", price: 700 },
    { id: 'royal', name: "Entrapta's Royal Violet", price: 800 },
    { id: 'rainbow', name: 'Rainbow Nova', price: 1200 },
    { id: 'candy', name: 'Candy Dream', price: 500 },
    { id: 'aurora', name: 'Aurora Sky', price: 550 },
    { id: 'crimson', name: 'Crimson Fury', price: 600 },
    { id: 'ember', name: 'Ember Glow', price: 550 },
    { id: 'toxic', name: 'Toxic Lime', price: 500 },
    { id: 'sakura', name: 'Sakura Bloom', price: 520 },
    { id: 'storm', name: 'Storm Surge', price: 480 },
    { id: 'matrix', name: 'Matrix Code', price: 500 },
    { id: 'twilight', name: 'Twilight Dusk', price: 560 },
    { id: 'goldrush', name: 'Gold Rush', price: 650 },
    { id: 'bubblegum', name: 'Bubblegum Pop', price: 480 },
    { id: 'cyber', name: 'Cyber Grid', price: 600 },
    { id: 'venom', name: 'Venom', price: 540 },
    { id: 'solar', name: 'Solar Flare', price: 580 },
    { id: 'lunar', name: 'Lunar Halo', price: 560 },
    { id: 'prism', name: 'Prism Break', price: 700 },
    { id: 'rosegold', name: 'Rose Gold', price: 620 },
    { id: 'deepsea', name: 'Deep Sea', price: 540 },
    { id: 'neonpink', name: 'Neon Pink', price: 560 },
    { id: 'spectre', name: 'Spectre', price: 640 },
    { id: 'graffiti', name: 'ZynkOS Graffiti Blast', price: 900, set: 'graffiti', rarity: 'legendary' },
    { id: 'kingdom', name: 'Royal Coronation', price: 1150, set: 'kingdom', rarity: 'mythic' },
    { id: 'spray', name: 'Spray Burst', price: 720, set: 'graffiti', rarity: 'epic' },
    { id: 'crownrise', name: 'Crown Rise', price: 880, set: 'kingdom', rarity: 'epic' }
];

const LEVELUP_THEMES = {
    gold: ['#ffd700', '#fff6c2', '#f472b6', '#a78bfa', '#38bdf8', '#ffffff'],
    neon: ['#39ff14', '#00e5ff', '#ff00e5', '#ffffff', '#c8ff00', '#7c3aed'],
    ocean: ['#38bdf8', '#0ea5e9', '#22d3ee', '#a5f3fc', '#2563eb', '#ffffff'],
    sunset: ['#fb923c', '#f472b6', '#facc15', '#ef4444', '#c084fc', '#fff7ed'],
    emerald: ['#34d399', '#10b981', '#a7f3d0', '#6ee7b7', '#059669', '#ffffff'],
    inferno: ['#f97316', '#ef4444', '#facc15', '#fb7185', '#ffedd5', '#b91c1c'],
    frost: ['#e0f2fe', '#7dd3fc', '#a5b4fc', '#ffffff', '#38bdf8', '#c7d2fe'],
    galaxy: ['#a78bfa', '#f0abfc', '#60a5fa', '#f472b6', '#c4b5fd', '#ffffff'],
    royal: ['#8b5cf6', '#c084fc', '#e879f9', '#6d28d9', '#f5d0fe', '#ffffff'],
    rainbow: ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#00c7be', '#007aff', '#af52de'],
    candy: ['#ff8fd4', '#ffd6e7', '#8be9fd', '#c084fc', '#fff0f8', '#3b0a2a'],
    aurora: ['#34d399', '#22d3ee', '#818cf8', '#c084fc', '#e0fff7', '#06142a'],
    crimson: ['#fb7185', '#e11d48', '#fecdd3', '#f97316', '#ffe4e6', '#2a0508'],
    ember: ['#fb923c', '#f97316', '#fde68a', '#ef4444', '#fff1dd', '#2a0d04'],
    toxic: ['#a3e635', '#22c55e', '#d9f99d', '#0d9488', '#f2ffe0', '#08210f'],
    sakura: ['#f9a8d4', '#f472b6', '#fbcfe8', '#c084fc', '#fff0f7', '#2d1020'],
    storm: ['#93c5fd', '#3b82f6', '#cbd5e1', '#6366f1', '#e8f1ff', '#081226'],
    matrix: ['#4ade80', '#16a34a', '#86efac', '#22c55e', '#dcfce7', '#02140a'],
    twilight: ['#c084fc', '#818cf8', '#f472b6', '#a855f7', '#f0e8ff', '#120a2a'],
    goldrush: ['#ffd700', '#fff6c2', '#f59e0b', '#ffed8a', '#fffbe0', '#2a1d00'],
    bubblegum: ['#ff8fd4', '#c084fc', '#ffd6e7', '#8be9fd', '#fff0f8', '#2a0a24'],
    cyber: ['#00f0ff', '#ff00e5', '#7c4dff', '#a5f3fc', '#e8fdff', '#07102a'],
    venom: ['#bef264', '#84cc16', '#facc15', '#22c55e', '#f4ffe0', '#0a1a06'],
    solar: ['#fde047', '#fb923c', '#fff7cc', '#f97316', '#fffbe0', '#2a1500'],
    lunar: ['#e0e7ff', '#a5b4fc', '#cbd5e1', '#818cf8', '#ffffff', '#0a1026'],
    prism: ['#ff9ad5', '#fde68a', '#7dd3fc', '#99f6e4', '#ffffff', '#160a2a'],
    rosegold: ['#ff9eb5', '#ffd6a5', '#f59e0b', '#ffb3c1', '#fff2f0', '#2a1014'],
    deepsea: ['#22d3ee', '#0ea5e9', '#2dd4bf', '#1d4ed8', '#dff9ff', '#021124'],
    neonpink: ['#ff2d95', '#ff7ad9', '#ffffff', '#ff00e5', '#ffe6f6', '#22001a'],
    spectre: ['#a78bfa', '#38bdf8', '#e0e7ff', '#6d28d9', '#f0f0ff', '#0a0620'],
    graffiti: ['#ff2d95', '#00f0ff', '#ffe600', '#39ff14', '#f4f0ff', '#0a0614'],
    kingdom: ['#ffd700', '#b91c1c', '#7e22ce', '#fde68a', '#fff7e0', '#1a0707'],
    spray: ['#ff4fd8', '#00e5ff', '#f9f871', '#bcff5c', '#fff0fb', '#12071a'],
    crownrise: ['#ffe066', '#f59e0b', '#ef4444', '#fda4af', '#fffbe8', '#2a1503']
};
const LEVELUP_STYLE_IDS = new Set(LEVELUP_ITEMS.map(i => i.id));

const BADGE_CATALOG = [
    { key: 'verified', label: 'Verified', ico: '<i class="fi fi-rr-badge-check"></i>', style: 'gold' },
    { key: 'early', label: 'Early Supporter', ico: '<i class="fi fi-rr-rocket"></i>', style: 'beta' },
    { key: 'bug', label: 'Bug Hunter', ico: '<i class="fi fi-rr-bug"></i>', style: '' },
    { key: 'event', label: 'Event Winner', ico: '<i class="fi fi-rr-trophy"></i>', style: 'gold' },
    { key: 'legend', label: 'Legend', ico: '<i class="fi fi-rr-crown"></i>', style: 'rainbow' },
    { key: 'helper', label: 'Helper', ico: '<i class="fi fi-rr-handshake"></i>', style: '' },
    { key: 'staff_pick', label: 'Staff Pick', ico: '<i class="fi fi-rr-star"></i>', style: 'gold' },
    { key: 'founder', label: 'Founder Circle', ico: '<i class="fi fi-rr-gem"></i>', style: 'gold' }
];

const SHOP_CATS = {
    frame: { title: 'Avatar Frames', items: FRAME_ITEMS, field: 'frame' },
    name: { title: 'Username Colors', items: NAME_COLOR_ITEMS, field: 'name_color' },
    text: { title: 'Chat Text Colors', items: TEXT_COLOR_ITEMS, field: 'text_color' },
    levelup: { title: 'Level-Up Styles', items: LEVELUP_ITEMS, field: 'levelup_style' },
    wall: { title: 'Wallpapers & Backgrounds', items: WALLPAPER_ITEMS, field: 'wallpaper_pick' }
};

const SHOP_RARITIES = {
    common: { label: 'Common', color: '#9ca3af' },
    uncommon: { label: 'Uncommon', color: '#4ade80' },
    rare: { label: 'Rare', color: '#38bdf8' },
    epic: { label: 'Epic', color: '#a855f7' },
    legendary: { label: 'Legendary', color: '#f59e0b' },
    mythic: { label: 'Mythic', color: '#fb2a6b' },
    exclusive: { label: 'ZynkOS Exclusive', color: '#22d3ee' }
};
function shopRarityOf(item) {
    if (item && item.rarity && SHOP_RARITIES[item.rarity]) return item.rarity;
    const p = Number(item && item.price) || 0;
    if (p <= 0) return 'common';
    if (p < 350) return 'uncommon';
    if (p < 700) return 'rare';
    if (p < 1000) return 'epic';
    if (p < 1500) return 'legendary';
    return 'mythic';
}

const SHOP_SETS = {
    graffiti: { name: 'ZynkOS Graffiti', tagline: 'Street art in ZynkOS colors. Tag it, spray it, wear it.', rarity: 'legendary', color: '#ff2d95' },
    kingdom: { name: 'Kingdom', tagline: 'Royal gold, crimson banners and a crown for your profile.', rarity: 'mythic', color: '#ffd700' }
};

const SHOP_BUNDLES = [
    {
        id: 'graffiti', name: 'ZynkOS Graffiti Set', set: 'graffiti', rarity: 'legendary', price: 4200,
        desc: 'The full ZynkOS Graffiti collection: frame, name color, chat ink, animated wall and level-up blast.',
        items: [{ cat: 'frame', id: 'fr-graffiti' }, { cat: 'name', id: 'graffiti' }, { cat: 'text', id: 'graffiti' }, { cat: 'wall', id: 'graffiti' }, { cat: 'levelup', id: 'graffiti' }]
    },
    {
        id: 'kingdom', name: 'Kingdom Royal Bundle', set: 'kingdom', rarity: 'mythic', price: 5200,
        desc: 'Rule the whole profile: Kingdom Crest frame, crown gold name, royal text, Throne Room wall and coronation level-up.',
        items: [{ cat: 'frame', id: 'fr-kingdom' }, { cat: 'name', id: 'kingdom' }, { cat: 'text', id: 'kingdom' }, { cat: 'wall', id: 'kingdom' }, { cat: 'levelup', id: 'kingdom' }]
    },
    {
        id: 'royalty', name: 'Royal Collection', set: 'kingdom', rarity: 'legendary', price: 4600,
        desc: 'Royal Armor frame, Royal Crimson name, Gold Leaf text, Castle Dusk wall and Crown Rise level-up.',
        items: [{ cat: 'frame', id: 'fr-royalarmor' }, { cat: 'name', id: 'royalred' }, { cat: 'text', id: 'goldleaf' }, { cat: 'wall', id: 'castle' }, { cat: 'levelup', id: 'crownrise' }]
    },
    {
        id: 'branded', name: 'ZynkOS Branded Bundle', rarity: 'exclusive', price: 4900,
        desc: 'Show the brand: Cyberdeck frame, Holo Shift name, Holo text, ZynkOS Grid wall and Neon level-up.',
        items: [{ cat: 'frame', id: 'fr-cyberpunk' }, { cat: 'name', id: 'holoshift' }, { cat: 'text', id: 'holotext' }, { cat: 'wall', id: 'zynkgrid' }, { cat: 'levelup', id: 'neon' }]
    },
    {
        id: 'spray', name: 'Spray Yard Bundle', set: 'graffiti', rarity: 'epic', price: 3300,
        desc: 'Spray Paint Splash frame, Spray Paint name, Spray Mist text, Spray Yard wall and Spray Burst level-up.',
        items: [{ cat: 'frame', id: 'fr-spray' }, { cat: 'name', id: 'spray' }, { cat: 'text', id: 'spray' }, { cat: 'wall', id: 'sprayyard' }, { cat: 'levelup', id: 'spray' }]
    }
];

function bundleOwnedKey(id) { return 'bundle-' + id; }
function isBundleOwned(bundle) {
    if (!bundle || !currentUser) return false;
    const owned = Array.isArray(currentUser.owned_items) ? currentUser.owned_items : [];
    if (owned.includes(bundleOwnedKey(bundle.id))) return true;
    return bundle.items.every(it => {
        const def = SHOP_CATS[it.cat];
        const item = def ? def.items.find(x => x.id === it.id) : null;
        return item ? isItemOwned(it.cat, item) : false;
    });
}
function bundleValue(bundle) {
    return (bundle.items || []).reduce((sum, it) => {
        const def = SHOP_CATS[it.cat];
        const item = def ? def.items.find(x => x.id === it.id) : null;
        return sum + (item ? Number(item.price) || 0 : 0);
    }, 0);
}

const CONSUMABLE_ITEMS = [
    { id: 'xp_boost', name: 'XP Boost', rarity: 'rare', price: 500, icon: '⚡', durationMin: 30, desc: 'Double all XP you earn for 30 minutes. Using another one adds more time.' },
    { id: 'z_boost', name: 'Z-Credit Boost', rarity: 'epic', price: 650, icon: '💎', durationMin: 30, desc: 'Double all Z-credits you earn for 30 minutes. Using another one adds more time.' },
    { id: 'streak_freeze', name: 'Streak Freeze', rarity: 'epic', price: 800, icon: '❄️', desc: 'Protects your daily streak. One freeze covers one missed day and is used automatically.' },
    { id: 'streak_restore', name: 'Streak Restore', rarity: 'legendary', price: 1200, icon: '♻️', desc: 'Brings back your last broken streak. Use it from the Dashboard after a streak breaks.' }
];
const DAILY_BOOST_MS = 30 * 60 * 1000;
const DAILY_STREAK_MILESTONES = [
    { days: 3, label: 'Spark', z: 300, xp: 100 },
    { days: 7, label: 'Week Warrior', z: 1000, xp: 350 },
    { days: 14, label: 'Two Week Titan', z: 2500, xp: 800 },
    { days: 30, label: 'Monthly Legend', z: 7500, xp: 2000 },
    { days: 60, label: 'Unstoppable', z: 15000, xp: 4000 },
    { days: 100, label: 'Century Streak', z: 30000, xp: 8000 }
];
const DAILY_CYCLE_REWARDS = [
    { day: 1, z: 100, xp: 50 },
    { day: 2, z: 150, xp: 75 },
    { day: 3, z: 250, xp: 100 },
    { day: 4, z: 350, xp: 150 },
    { day: 5, z: 500, xp: 200 },
    { day: 6, z: 750, xp: 300 },
    { day: 7, z: 1500, xp: 600 }
];

function normalizeDailyState(raw) {
    const s = (raw && typeof raw === 'object') ? raw : {};
    const items = (s.items && typeof s.items === 'object') ? s.items : {};
    const out = { last: '', streak: 0, best: 0, savedStreak: 0, broken: false, milestones: {}, items: {}, boostXpUntil: 0, boostZUntil: 0, total: 0 };
    out.last = typeof s.last === 'string' ? s.last : '';
    out.streak = Math.max(0, Math.floor(Number(s.streak) || 0));
    out.best = Math.max(out.streak, Math.ceil(Number(s.best) || 0));
    out.savedStreak = Math.max(0, Math.floor(Number(s.savedStreak) || 0));
    out.broken = Boolean(s.broken) && out.savedStreak > 0;
    out.milestones = (s.milestones && typeof s.milestones === 'object') ? { ...s.milestones } : {};
    CONSUMABLE_ITEMS.forEach(it => { out.items[it.id] = Math.max(0, Math.floor(Number(items[it.id]) || 0)); });
    out.boostXpUntil = Math.max(0, Number(s.boostXpUntil) || 0);
    out.boostZUntil = Math.max(0, Number(s.boostZUntil) || 0);
    out.total = Math.max(0, Math.floor(Number(s.total) || 0));
    return out;
}
function dayKeyFromDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function parseDayKey(k) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k || '');
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
}
function daysBetweenKeys(a, b) {
    const da = parseDayKey(a), db = parseDayKey(b);
    if (!da || !db) return null;
    return Math.round((db - da) / 86400000);
}
function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dayKeyFromDate(d);
}
function dailyState() {
    if (!currentUser) return normalizeDailyState(null);
    ensureProgressionFields(currentUser);
    return currentUser.daily;
}
function dailyCycleDay(streak) {
    return ((Math.max(1, streak) - 1) % DAILY_CYCLE_REWARDS.length) + 1;
}
function dailyXpMultiplier() {
    if (!currentUser) return 1;
    const d = dailyState();
    return d.boostXpUntil > Date.now() ? 2 : 1;
}
function dailyZMultiplier() {
    if (!currentUser) return 1;
    const d = dailyState();
    return d.boostZUntil > Date.now() ? 2 : 1;
}
function addZCredits(amount) {
    const base = Math.floor(Number(amount) || 0);
    if (!currentUser || !currentUser.id || base <= 0) return base;
    const mult = dailyZMultiplier();
    const gain = Math.floor(base * mult);
    currentUser.z_credits = Math.max(0, (Number(currentUser.z_credits) || 0) + gain);
    return gain;
}
function dailyStatus() {
    if (!currentUser) return null;
    const d = dailyState();
    const today = todayKey();
    if (d.last === today) {
        return { claimedToday: true, streak: d.streak, nextStreak: d.streak + 1, cycleDay: dailyCycleDay(d.streak), missed: 0, willUseFreeze: 0, broken: d.broken, savedStreak: d.savedStreak };
    }
    const gap = d.last ? daysBetweenKeys(d.last, today) : null;
    if (!d.last || gap == null || gap <= 0) {
        return { claimedToday: false, streak: d.broken ? 0 : d.streak, nextStreak: 1, cycleDay: 1, missed: 0, willUseFreeze: 0, broken: d.broken, savedStreak: d.savedStreak };
    }
    if (gap <= 1) {
        return { claimedToday: false, streak: d.streak, nextStreak: d.streak + 1, cycleDay: dailyCycleDay(d.streak + 1), missed: 0, willUseFreeze: 0, broken: d.broken, savedStreak: d.savedStreak };
    }
    const missed = gap - 1;
    const freezes = d.items.streak_freeze || 0;
    if (freezes >= missed) {
        return { claimedToday: false, streak: d.streak, nextStreak: d.streak + 1, cycleDay: dailyCycleDay(d.streak + 1), missed, willUseFreeze: missed, broken: d.broken, savedStreak: d.savedStreak };
    }
    if (d.streak > 0) {
        d.savedStreak = Math.max(d.savedStreak || 0, d.streak);
        d.best = Math.max(d.best || 0, d.savedStreak);
        d.broken = true;
        d.streak = 0;
    }
    return { claimedToday: false, streak: 0, nextStreak: 1, cycleDay: 1, missed, willUseFreeze: 0, broken: d.broken, savedStreak: d.savedStreak };
}

function findItem(id) {
    for (const key of Object.keys(SHOP_CATS)) {
        const hit = SHOP_CATS[key].items.find(i => i.id === id);
        if (hit) return hit;
    }
    if (typeof id !== 'string') return null;
    if (id.startsWith('nc-')) {
        const hit = NAME_COLOR_ITEMS.find(i => i.id === id.slice(3));
        return hit ? { ...hit, name: hit.name + ' • Name Color' } : null;
    }
    if (id.startsWith('tc-')) {
        const hit = TEXT_COLOR_ITEMS.find(i => i.id === id.slice(3));
        return hit ? { ...hit, name: hit.name + ' • Chat Text' } : null;
    }
    if (id.startsWith('wp-')) {
        const hit = WALLPAPER_ITEMS.find(i => i.id === id.slice(3));
        return hit ? { ...hit, name: hit.name + ' • Wallpaper' } : null;
    }
    if (id.startsWith('lu-')) {
        const hit = LEVELUP_ITEMS.find(i => i.id === id.slice(3));
        return hit ? { ...hit, name: hit.name + ' • Level-Up Style' } : null;
    }
    return null;
}
function ownedKey(cat, itemId) {
    if (cat === 'name') return 'nc-' + itemId;
    if (cat === 'text') return 'tc-' + itemId;
    if (cat === 'wall') return 'wp-' + itemId;
    if (cat === 'levelup') return 'lu-' + itemId;
    return itemId;
}
const FRAME_IDS = new Set(FRAME_ITEMS.map(i => i.id));
const NAME_COLOR_IDS = new Set(NAME_COLOR_ITEMS.map(i => i.id).filter(i => i !== 'default'));
const TEXT_COLOR_IDS = new Set(TEXT_COLOR_ITEMS.map(i => i.id).filter(i => i !== 'default'));

function safeFrame(id) { return FRAME_IDS.has(id) ? id : 'grad-blue'; }
function nameColorClass(id) { return id && NAME_COLOR_IDS.has(id) ? 'nc-' + id : ''; }
function textColorClass(id) { return id && TEXT_COLOR_IDS.has(id) ? 'tc-' + id : ''; }

function applyColorClass(el, prefix, id) {
    if (!el) return;
    Array.from(el.classList).forEach(c => { if (c.startsWith(prefix)) el.classList.remove(c); });
    const cls = prefix === 'nc-' ? nameColorClass(id) : textColorClass(id);
    if (cls) el.classList.add(cls);
}

function roleChipHtml(roleKey) {
    const r = ROLE_INFO[roleKey] || ROLE_INFO.member;
    return `<span class="role-chip ${r.cls}">${escapeHtml(r.label)}</span>`;
}
function levelChipHtml(xp) {
    return `<span class="lv-chip">Lv ${levelInfo(xp).level}</span>`;
}

const LEVEL_BADGES = [
    { lvl: 5, label: 'First Steps', ico: '<i class="fi fi-rr-seedling"></i>', style: '' },
    { lvl: 10, label: 'Rising Star', ico: '<i class="fi fi-rr-star"></i>', style: 'gold' },
    { lvl: 25, label: 'Champion', ico: '<i class="fi fi-rr-trophy"></i>', style: 'gold' },
    { lvl: 50, label: 'Elite', ico: '<i class="fi fi-rr-diamond"></i>', style: 'gold' },
    { lvl: 100, label: 'Master', ico: '<i class="fi fi-rr-crown"></i>', style: 'gold' },
    { lvl: 250, label: 'Grandmaster', ico: '<i class="fi fi-rr-flame"></i>', style: 'rainbow' },
    { lvl: 500, label: 'Legend', ico: '<i class="fi fi-rr-galaxy"></i>', style: 'rainbow' }
];

function computeBadges(profile, extra = {}) {
    const out = [];
    const role = ROLE_INFO[profile.role] || ROLE_INFO.member;
    if (profile.role && profile.role !== 'member' && role.badge) {
        out.push({ label: role.badge, ico: role.ico, style: role.style });
    }
    (profile.custom_badges || []).forEach(k => {
        const cb = BADGE_CATALOG.find(b => b.key === k);
        if (cb) out.push({ label: cb.label, ico: cb.ico, style: cb.style });
    });
    const lvl = levelInfo(profile.xp || 0).level;
    LEVEL_BADGES.forEach(b => { if (lvl >= b.lvl) out.push(b); });
    if ((extra.questsClaimed || 0) >= 5) out.push({ label: 'Quest Master', ico: '<i class="fi fi-rr-scroll"></i>', style: 'gold' });
    if ((extra.followers || 0) >= 5) out.push({ label: 'Popular', ico: '<i class="fi fi-rr-star"></i>', style: '' });
    if ((extra.friends || 0) >= 3) out.push({ label: 'Friendly', ico: '<i class="fi fi-rr-handshake"></i>', style: '' });
    if (out.length === 0) out.push({ label: 'New Member', ico: '<i class="fi fi-rr-sparkles"></i>', style: '' });
    return out;
}
function badgesHtml(badges) {
    return `<div class="badge-grid">${badges.map(b => `<span class="badge-pill ${b.style ? 'b-' + b.style : ''}"><span class="b-ico">${b.ico}</span>${escapeHtml(b.label)}</span>`).join('')}</div>`;
}

const QUESTS = [
    { id: 'daily_login', kind: 'daily', name: 'Daily Check-in', desc: 'Open ZynkOS today', event: 'login', target: 1, xp: 40, z: 20 },
    { id: 'daily_chat', kind: 'daily', name: 'Chatterbox', desc: 'Send 10 chat messages', event: 'chat', target: 10, xp: 80, z: 40 },
    { id: 'daily_mail', kind: 'daily', name: 'Mail Runner', desc: 'Send 2 ZynkMail messages', event: 'mail', target: 2, xp: 70, z: 35 },
    { id: 'daily_follow', kind: 'daily', name: 'Make Connections', desc: 'Follow 2 people', event: 'follow', target: 2, xp: 60, z: 30 },
    { id: 'daily_cosmetic', kind: 'daily', name: 'Style Up', desc: 'Buy or equip a frame or color', event: 'cosmetic', target: 1, xp: 50, z: 25 },
    { id: 'daily_arcade', kind: 'daily', name: 'Arcade Break', desc: 'Finish a ZynkArcade game', event: 'arcade', target: 1, xp: 70, z: 35 },
    { id: 'once_bio', kind: 'once', name: 'Introduce Yourself', desc: 'Save a bio on your profile', event: 'bio', target: 1, xp: 120, z: 60 },
    { id: 'once_cosmetic', kind: 'once', name: 'Set Up Your Look', desc: 'Buy or equip a cosmetic item', event: 'cosmetic', target: 1, xp: 100, z: 50 },
    { id: 'once_friend', kind: 'once', name: 'Best Buds', desc: 'Add 3 friends', event: 'friend', target: 3, xp: 250, z: 150 },
    { id: 'once_chat50', kind: 'once', name: 'Town Crier', desc: 'Send 50 chat messages in total', event: 'chat', target: 50, xp: 300, z: 180, useTotal: true },
    { id: 'once_level10', kind: 'once', name: 'Rising Star', desc: 'Reach level 10', event: 'level', target: 10, xp: 300, z: 200, levelQuest: true },
    { id: 'once_level50', kind: 'once', name: 'Elite Mindset', desc: 'Reach level 50', event: 'level', target: 50, xp: 1000, z: 800, levelQuest: true }
];

function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function normalizeQuestState(q) {
    const s = (q && typeof q === 'object') ? q : {};
    const out = {
        d: todayKey(),
        dp: (s.dp && typeof s.dp === 'object') ? { ...s.dp } : {},
        dc: (s.dc && typeof s.dc === 'object') ? { ...s.dc } : {},
        op: (s.op && typeof s.op === 'object') ? { ...s.op } : {},
        oc: (s.oc && typeof s.oc === 'object') ? { ...s.oc } : {},
        t: (s.t && typeof s.t === 'object') ? { ...s.t } : {}
    };
    if (s.d !== out.d) { out.dp = {}; out.dc = {}; }
    return out;
}

function ensureProgressionFields(u) {
    u.xp = Math.max(0, Math.floor(Number(u.xp) || 0));
    u.z_credits = Math.max(0, Math.floor(Number(u.z_credits) || 0));
    u.bio = typeof u.bio === 'string' ? u.bio.slice(0, 160) : '';
    u.frame = safeFrame(u.frame || u.avatar_preset);
    u.name_color = NAME_COLOR_IDS.has(u.name_color) ? u.name_color : 'default';
    u.text_color = TEXT_COLOR_IDS.has(u.text_color) ? u.text_color : 'default';
    u.levelup_style = LEVELUP_STYLE_IDS.has(u.levelup_style) ? u.levelup_style : 'gold';
    u.role = ROLE_INFO[u.role] ? u.role : 'member';
    if (!Array.isArray(u.owned_items)) u.owned_items = [];
    u.custom_badges = Array.isArray(u.custom_badges) ? u.custom_badges.filter(k => BADGE_CATALOG.some(b => b.key === k)) : [];
    u.storage_gb = Math.max(20, Math.floor(Number(u.storage_gb) || 20));
    u.quests = normalizeQuestState(u.quests);
    u.daily = normalizeDailyState(u.daily);
}

function questProgress(q, st) {
    if (q.levelQuest) return Math.min(q.target, levelInfo(currentUser?.xp || 0).level);
    if (q.kind === 'daily') return Math.min(q.target, Number(st.dp[q.id]) || 0);
    if (q.useTotal) return Math.min(q.target, Number(st.t[q.event]) || 0);
    return Math.min(q.target, Number(st.op[q.id]) || 0);
}

function countQuestsClaimed(qState) {
    const st = normalizeQuestState(qState);
    return Object.values(st.dc).filter(Boolean).length + Object.values(st.oc).filter(Boolean).length;
}

async function persistProfile() {
    if (!currentUser) return null;
    ensureProgressionFields(currentUser);
    try { localStorage.setItem('zynkos_user', JSON.stringify(currentUser)); } catch (_) {}
    if (typeof syncAccountAndSecurityUI === 'function') syncAccountAndSecurityUI();
    if (!currentUser.id) return null;
    if (typeof sbClient === 'undefined' || !sbClient) return null;
    if (typeof zynkCloudConnected !== 'undefined' && !zynkCloudConnected) return null;
    const patch = {
        xp: currentUser.xp,
        z_credits: currentUser.z_credits,
        bio: currentUser.bio,
        frame: currentUser.frame,
        avatar_preset: currentUser.avatar_preset,
        avatar_url: currentUser.avatar_url || null,
        name_color: currentUser.name_color,
        text_color: currentUser.text_color,
        owned_items: currentUser.owned_items,
        quests: currentUser.quests
    };
    if (currentUser._lastRemoteRewardAt && Date.now() - currentUser._lastRemoteRewardAt < 5000) {
        delete patch.xp;
        delete patch.z_credits;
    }
    let saveError = null;
    try {
        const res = await sbClient.from('profiles').update(patch).eq('id', currentUser.id);
        if (res && res.error) saveError = res.error;
    } catch (err) { saveError = err; }
    try {
        await sbClient.from('profiles').update({ levelup_style: currentUser.levelup_style }).eq('id', currentUser.id);
    } catch (_) {  }
    try {
        await sbClient.from('profiles').update({ daily: currentUser.daily }).eq('id', currentUser.id);
    } catch (_) {  }
    return saveError;
}

let questSaveTimer = null;
function saveQuestStateSoon() {
    if (!currentUser) return;
    clearTimeout(questSaveTimer);
    questSaveTimer = setTimeout(() => { persistProfile(); }, 500);
}

async function qEvent(eventName, amount = 1) {
    if (!currentUser || !currentUser.id) return;
    ensureProgressionFields(currentUser);
    const st = currentUser.quests;
    let changed = false;
    if (typeof amount === 'number' && amount > 0) {
        st.t[eventName] = (Number(st.t[eventName]) || 0) + amount;
        changed = true;
    }
    QUESTS.forEach(q => {
        if (q.event !== eventName) return;
        if (q.levelQuest) {
            const lvl = levelInfo(currentUser.xp).level;
            const p = Math.min(q.target, lvl);
            if ((Number(st.op[q.id]) || 0) < p) { st.op[q.id] = p; changed = true; }
            return;
        }
        if (q.useTotal) {
            const p = Math.min(q.target, Number(st.t[eventName]) || 0);
            if ((Number(st.op[q.id]) || 0) < p) { st.op[q.id] = p; changed = true; }
            return;
        }
        if (q.kind === 'daily') {
            if (st.dc[q.id]) return;
            const p = Math.min(q.target, (Number(st.dp[q.id]) || 0) + amount);
            if (p !== (Number(st.dp[q.id]) || 0)) { st.dp[q.id] = p; changed = true; }
        } else {
            if (st.oc[q.id]) return;
            const p = Math.min(q.target, (Number(st.op[q.id]) || 0) + amount);
            if (p !== (Number(st.op[q.id]) || 0)) { st.op[q.id] = p; changed = true; }
        }
    });
    if (!changed) return;
    saveQuestStateSoon();
    renderQuestsIfOpen();
}

async function claimQuest(id) {
    if (!currentUser || !currentUser.id) {
        triggerNotification('Quests', 'Sign in to claim quests', 'profile');
        return;
    }
    ensureProgressionFields(currentUser);
    const q = QUESTS.find(x => x.id === id);
    if (!q) return;
    const st = currentUser.quests;
    const prog = questProgress(q, st);
    const claimed = q.kind === 'daily' ? Boolean(st.dc[id]) : Boolean(st.oc[id]);
    if (claimed || prog < q.target) return;
    if (q.kind === 'daily') st.dc[id] = true; else st.oc[id] = true;
    const zGain = addZCredits(q.z);
    playUiTap();
    triggerNotification('Quest Complete', `${q.name}: +${q.xp} XP, +${zGain} Z-credits`, 'profile');
    await awardXp(q.xp, q.name);
    logActivity('quest', `Completed quest: ${q.name}`);
    refreshOwnIdentityUI();
    renderQuestsIfOpen();
    renderShopIfOpen();
    renderProfileAppIfOpen();
}

async function logActivity(kind, text) {
    if (!currentUser || !currentUser.id) return;
    if (typeof sbClient === 'undefined' || !sbClient) return;
    if (typeof zynkCloudConnected !== 'undefined' && !zynkCloudConnected) return;
    try {
        await sbClient.from('activity').insert({ user_id: currentUser.id, kind: String(kind || 'event'), text: String(text || '').slice(0, 200) });
    } catch (_) {}
}

function timeAgo(iso) {
    const t = new Date(iso).getTime();
    if (!isFinite(t)) return '';
    const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
    if (s < 60) return 'now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 2592000) return Math.floor(s / 86400) + 'd ago';
    return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function activityHtml(list) {
    if (!list || !list.length) return '<div class="mini-note">No activity yet.</div>';
    return `<div class="activity-list">${list.map(a => `<div class="activity-row"><span class="activity-dot"></span><span>${escapeHtml(a.text || 'Activity')}</span><span class="activity-time">${escapeHtml(timeAgo(a.created_at))}</span></div>`).join('')}</div>`;
}

function showXpToast(text) {
    const host = document.getElementById('xp-toast-host');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'xp-toast';
    el.textContent = text;
    host.appendChild(el);
    setTimeout(() => { el.remove(); }, 2500);
}

function playLevelUpSound() {
    if (typeof soundEnabled !== 'undefined' && (!soundEnabled || masterVolume <= 0)) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const vol = (typeof masterVolume === 'number' ? masterVolume : 0.8) * 0.11;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i < 3 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.0001, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(vol, now + i * 0.09 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.6);
    });
}

let luTimer = null;
function previewLevelUpStyle(id) {
    const item = LEVELUP_ITEMS.find(i => i.id === id);
    if (!item) return;
    playUiTap();
    showLevelUpOverlay(12, item.name, ['Reached level 12!', 'Style preview: ' + item.name], 'Style preview', id);
}

function showLevelUpOverlay(level, title, lines, sub, styleOverride) {
    const ov = document.getElementById('levelup-overlay');
    if (!ov) return;
    const info = levelInfo(currentUser?.xp || 0);
    const styleId = LEVELUP_STYLE_IDS.has(styleOverride) ? styleOverride : ((currentUser && currentUser.levelup_style) || 'gold');
    Array.from(ov.classList).forEach(c => { if (c.startsWith('lu-theme-')) ov.classList.remove(c); });
    ov.classList.add('lu-theme-' + styleId);
    document.getElementById('lu-level').textContent = String(level);
    document.getElementById('lu-sub').textContent = info.maxed ? 'MAX LEVEL 500' : (sub || `Level ${level} reached`);
    document.getElementById('lu-title').textContent = title ? `${title}!` : 'Keep going!';
    const badge = document.getElementById('lu-badge');
    const name = currentUser?.display_name || currentUser?.username || 'Z';
    badge.textContent = String(name)[0].toUpperCase();
    applyAvatarClass(badge, 'grad-gold');

    const rw = document.getElementById('lu-rewards');
    rw.innerHTML = '';
    (lines || []).forEach((line, i) => {
        const el = document.createElement('div');
        el.className = 'lu-reward-line';
        el.style.animationDelay = (0.25 + i * 0.16) + 's';
        el.textContent = line;
        rw.appendChild(el);
    });

    const host = document.getElementById('lu-particles');
    host.innerHTML = '';
    const colors = LEVELUP_THEMES[styleId] || LEVELUP_THEMES.gold;
    for (let i = 0; i < 46; i++) {
        const p = document.createElement('span');
        p.className = 'lu-particle';
        const size = 5 + Math.random() * 9;
        p.style.left = (Math.random() * 100) + '%';
        p.style.width = size + 'px';
        p.style.height = size + 'px';
        p.style.background = colors[i % colors.length];
        p.style.boxShadow = `0 0 ${8 + Math.random() * 10}px ${colors[i % colors.length]}`;
        p.style.animationDelay = (Math.random() * 1.8) + 's';
        p.style.animationDuration = (2.6 + Math.random() * 1.8) + 's';
        p.style.setProperty('--drift', (Math.random() * 220 - 110) + 'px');
        host.appendChild(p);
    }
    ov.classList.add('hidden');
    void ov.offsetHeight;
    ov.classList.remove('hidden');
    ov.style.animation = 'none';
    void ov.offsetHeight;
    ov.style.animation = '';
    playLevelUpSound();
    clearTimeout(luTimer);
    luTimer = setTimeout(dismissLevelUp, 7500);
}
function dismissLevelUp() {
    const ov = document.getElementById('levelup-overlay');
    if (ov) ov.classList.add('hidden');
    clearTimeout(luTimer);
}

async function handleLevelUp(fromLevel, toLevel) {
    ensureProgressionFields(currentUser);
    let totalZ = 0;
    let topTitle = null;
    const lines = [`Reached level ${toLevel}!`];
    for (let l = fromLevel + 1; l <= toLevel; l++) {
        const ms = milestoneForLevel(l);
        if (!ms) continue;
        totalZ += ms.z;
        ms.items.forEach(id => {
            if (!currentUser.owned_items.includes(id)) currentUser.owned_items.push(id);
        });
        ms.lines.forEach(line => { if (!lines.includes(line)) lines.push(line); });
        if (ms.title) topTitle = ms.title;
    }
    if (toLevel >= MAX_LEVEL) lines.push('MAX LEVEL 500 reached!');
    if (totalZ) {
        const zGain = addZCredits(totalZ);
        if (zGain > totalZ) lines.push(`Z-Credit Boost: +${zGain - totalZ} bonus Z-credits`);
    }

    const st = currentUser.quests;
    QUESTS.filter(q => q.levelQuest).forEach(q => {
        const p = Math.min(q.target, toLevel);
        if ((Number(st.op[q.id]) || 0) < p) st.op[q.id] = p;
    });

    const sub = (toLevel - fromLevel > 1) ? `Levels ${fromLevel + 1}–${toLevel}` : `Level ${toLevel} reached`;
    showLevelUpOverlay(toLevel, topTitle, lines, sub);
    refreshOwnIdentityUI();
    renderProfileAppIfOpen();
    renderQuestsIfOpen();
    renderShopIfOpen();
    persistProfile();
    logActivity('level', `Reached level ${toLevel}${topTitle ? ' • ' + topTitle : ''}`);
}

async function awardXp(amount, reason) {
    if (!currentUser || !currentUser.id) return;
    const base = Math.floor(Number(amount) || 0);
    if (!base) return;
    ensureProgressionFields(currentUser);
    const mult = dailyXpMultiplier();
    const add = Math.floor(base * mult);
    const before = levelInfo(currentUser.xp).level;
    currentUser.xp += add;
    const after = levelInfo(currentUser.xp).level;
    if (after > before) {
        await handleLevelUp(before, after);
    } else {
        showXpToast(`+${add} XP${mult > 1 ? ' • 2× Boost' : ''}${reason ? ' • ' + reason : ''}`);
        persistProfile();
    }
}

function applyOwnCosmetics() {
    updatePrivilegedEntries();
    if (!currentUser) return;
    ensureProgressionFields(currentUser);
    const frame = safeFrame(currentUser.frame || currentUser.avatar_preset);
    ['set-avatar', 'acct-avatar'].forEach(id => {
        const el = document.getElementById(id);
        if (el) applyAvatarClass(el, frame);
    });
    applyColorClass(document.getElementById('set-display-name'), 'nc-', currentUser.name_color);
    applyColorClass(document.getElementById('acct-name'), 'nc-', currentUser.name_color);

    const role = ROLE_INFO[currentUser.role] || ROLE_INFO.member;
    const roleChip = document.getElementById('set-role-chip');
    if (roleChip) {
        roleChip.className = 'role-chip ' + role.cls;
        roleChip.textContent = role.label;
    }
    const lvlChip = document.getElementById('set-level-chip');
    if (lvlChip) lvlChip.textContent = 'Lv ' + levelInfo(currentUser.xp).level;
}
function refreshOwnIdentityUI() { applyOwnCosmetics(); }

function refreshAfterAvatarChange(opts) {
    if (!currentUser || !currentUser.id) return;
    const identity = {
        avatar_url: currentUser.avatar_url || '',
        avatar_preset: currentUser.avatar_preset || '',
        frame: currentUser.frame || '',
        display_name: currentUser.display_name || '',
        username: currentUser.username || '',
        name_color: currentUser.name_color || '',
        text_color: currentUser.text_color || ''
    };
    const broadcast = !opts || opts.broadcast !== false;
    try {
        if (typeof directoryUsers !== 'undefined' && Array.isArray(directoryUsers)) {
            const du = directoryUsers.find(u => u.id === currentUser.id);
            if (du) Object.assign(du, identity);
        }
    } catch (_) {}
    try { if (typeof syncAccountAndSecurityUI === 'function') syncAccountAndSecurityUI(); } catch (_) {}
    try { refreshOwnIdentityUI(); } catch (_) {}
    try { if (typeof renderProfileAppIfOpen === 'function') renderProfileAppIfOpen(); } catch (_) {}
    try { if (typeof renderShopIfOpen === 'function') renderShopIfOpen(); } catch (_) {}
    try { if (typeof renderDashboardIfOpen === 'function') renderDashboardIfOpen(); } catch (_) {}
    try {
        if (typeof profileModalData !== 'undefined' && profileModalData && profileModalData.prof && profileModalData.prof.id === currentUser.id) {
            Object.assign(profileModalData.prof, identity);
            if (typeof renderProfileModal === 'function') renderProfileModal();
        }
    } catch (_) {}
    try { if (typeof refreshOwnChatAvatars === 'function') refreshOwnChatAvatars(); } catch (_) {}
    try { if (typeof refreshChatIdentityForUser === 'function') refreshChatIdentityForUser(currentUser.id, identity); } catch (_) {}
    try { if (typeof renderChatThreadList === 'function') renderChatThreadList(); } catch (_) {}
    try { if (typeof loadPhoneDirectory === 'function') loadPhoneDirectory(); } catch (_) {}
    try { if (broadcast && typeof sendIdentityBroadcast === 'function') sendIdentityBroadcast(); } catch (_) {}
}
window.refreshAfterAvatarChange = refreshAfterAvatarChange;

function onProfileLoaded() {
    updatePrivilegedEntries();
    subscribeReports();
    if (!currentUser || !currentUser.id) {
        refreshOwnIdentityUI();
        return;
    }
    ensureProgressionFields(currentUser);
    qEvent('login', 1);
    if (typeof scheduleDashboardEntry === 'function') scheduleDashboardEntry();
    if (typeof initUserPresence === 'function') initUserPresence();
    refreshReportsBadge();
    refreshOwnIdentityUI();
    renderProfileAppIfOpen();
    renderQuestsIfOpen();
    renderShopIfOpen();
}

let activeProfileTab = 'profile';
let ownCounts = { followers: null, following: null, friends: null };

function switchProfileTab(tab) {
    playUiTap();
    activeProfileTab = tab;
    ['profile', 'quests', 'shop'].forEach(t => {
        const btn = document.getElementById('id-tab-' + t);
        const view = document.getElementById('id-view-' + t);
        if (btn) btn.classList.toggle('active', t === tab);
        if (view) view.classList.toggle('hidden', t !== tab);
    });
    if (typeof onPresenceContextChange === 'function') onPresenceContextChange();
    renderProfileTab();
}

function renderProfileTab() {
    if (activeProfileTab === 'profile') renderMyProfile();
    else if (activeProfileTab === 'quests') renderQuests();
    else renderShop();
}

function renderProfileApp() {
    renderProfileTab();
    refreshOwnIdentityUI();
}

function renderProfileAppIfOpen() {
    const win = document.getElementById('app-profile');
    if (!win || win.classList.contains('hidden')) return;
    renderProfileTab();
}

function renderQuestsIfOpen() {
    const win = document.getElementById('app-profile');
    if (!win || win.classList.contains('hidden') || activeProfileTab !== 'quests') return;
    renderQuests();
}

function renderShopIfOpen() {
    const win = document.getElementById('app-profile');
    const cos = document.getElementById('app-cosmetics');
    const profileOpen = win && !win.classList.contains('hidden') && activeProfileTab === 'shop';
    const cosOpen = cos && !cos.classList.contains('hidden');
    if (!profileOpen && !cosOpen) return;
    renderShop();
}

function updateBalanceLabels() {
    const z = currentUser ? (currentUser.z_credits || 0) : 0;
    ['id-top-balance', 'id-shop-balance', 'cosmetics-balance'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = `${z} Z`;
    });
}

function signInPromptHtml(text) {
    return `<div class="glass-card center-placeholder"><div class="hero-icon-box id-grad"><svg viewBox="0 0 24 24" fill="white" width="36" height="36"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg></div><h3>Sign in to ZynkOS ID</h3><p class="dim-text">${escapeHtml(text)}</p><button class="ios-btn" onclick="openSettingsSub('account')">Open ZynkOS ID</button></div>`;
}

function nextMilestoneLine(level) {
    const next = MILESTONE_LEVELS.find(l => l > level);
    if (!next) return 'You reached the top milestone. Legend!';
    const ms = milestoneForLevel(next);
    return `Next milestone: Level ${next} • ${MILESTONE_NAMES[next] || 'Reward'}${ms?.z ? ` (+${ms.z} Z)` : ''}`;
}

function renderMyProfile() {
    const root = document.getElementById('id-profile-root');
    if (!root) return;
    updateBalanceLabels();
    if (!currentUser || !currentUser.id) {
        root.innerHTML = signInPromptHtml('Your level, XP, badges, bio and cosmetics live here.');
        return;
    }
    ensureProgressionFields(currentUser);
    const u = currentUser;
    const info = levelInfo(u.xp);
    const role = ROLE_INFO[u.role] || ROLE_INFO.member;
    const name = u.display_name || u.username || 'ZynkOS User';
    const initial = String(name)[0].toUpperCase();
    const frame = safeFrame(u.frame || u.avatar_preset);
    const frameItem = findItem(frame);
    const nameItem = findItem(u.name_color) || NAME_COLOR_ITEMS[0];
    const textItem = findItem(u.text_color) || TEXT_COLOR_ITEMS[0];
    const badges = computeBadges(u, { followers: ownCounts.followers || 0, friends: ownCounts.friends || 0, questsClaimed: countQuestsClaimed(u.quests) });

    root.innerHTML = `
        <div class="profile-hero">
            <div class="profile-cover ${role.cover}"></div>
            <div class="profile-hero-body" style="padding-top:0;">
                <div class="profile-hero-avatar-row">
                    <div class="profile-avatar profile-hero-avatar ${frame}${u.avatar_url ? ' has-pfp' : ''}"${u.avatar_url ? ' style="background-image:url(' + escapeHtml(u.avatar_url) + ');"' : ''}>${u.avatar_url ? '' : escapeHtml(initial)}</div>
                    <div class="chip-row">${roleChipHtml(u.role)}${isBetaTester() ? '<span class="beta-tester-badge"><i class="fi fi-rr-test-tube"></i> Beta Tester</span>' : ''}${levelChipHtml(u.xp)}</div>
                </div>
                <div class="profile-hero-name"><span class="${nameColorClass(u.name_color)}">${escapeHtml(name)}</span></div>
                <div class="profile-handle">@${escapeHtml(u.username || 'user')} • ${escapeHtml(u.zynk_email || '')}</div>
                ${presenceCardHtml(u.id)}
                <div class="profile-bio" style="margin-bottom:6px;">${u.bio ? escapeHtml(u.bio) : '<span class="mini-note">No bio yet. Add one below.</span>'}</div>
                <div class="xp-bar"><div class="xp-fill" style="width:${info.pct}%"></div></div>
                <div class="xp-meta">
                    <span>Level ${info.level} / ${MAX_LEVEL}</span>
                    <span>${info.maxed ? 'MAX LEVEL' : `${info.into.toLocaleString()} / ${info.need.toLocaleString()} XP`}</span>
                </div>
                <div class="mini-note" style="margin-top:6px;">${escapeHtml(nextMilestoneLine(info.level))}</div>
                ${isBetaTester() ? '<div class="mini-note" style="margin-top:4px;"><i class="fi fi-rr-test-tube"></i> Beta Tester perk: your exclusive Beta Tester wallpaper theme is unlocked in Settings &gt; Display.</div>' : ''}
                <div class="profile-stats-row">
                    <div class="profile-stat"><b id="id-stat-followers">${ownCounts.followers ?? '–'}</b><span>Followers</span></div>
                    <div class="profile-stat"><b id="id-stat-following">${ownCounts.following ?? '–'}</b><span>Following</span></div>
                    <div class="profile-stat"><b id="id-stat-friends">${ownCounts.friends ?? '–'}</b><span>Friends</span></div>
                </div>
                <div class="profile-actions">
                    <button class="ios-btn secondary" onclick="openUserProfile(currentUser.id)">Public Profile</button>
                    <button class="ios-btn secondary" onclick="switchProfileTab('quests')">Quests</button>
                    <button class="ios-btn gold" onclick="switchProfileTab('shop')">Shop</button>
                </div>
            </div>
        </div>

        <div class="settings-group-title">BADGES</div>
        <div class="glass-card" style="padding:12px 14px;">${badgesHtml(badges)}</div>

        <div class="settings-group-title" style="margin-top:16px;">EDIT BIO</div>
        <div class="glass-card" style="display:flex;flex-direction:column;gap:10px;">
            <textarea class="ios-input ios-textarea" id="id-bio-input" maxlength="160" placeholder="Tell people about yourself (160 characters max)" style="min-height:84px;">${escapeHtml(u.bio || '')}</textarea>
            <button class="ios-btn full" onclick="saveMyBio()">Save Bio</button>
        </div>

        <div class="settings-group-title" style="margin-top:16px;">EQUIPPED</div>
        <div class="glass-list">
            <div class="list-row dim"><span>Frame</span><span>${escapeHtml(frameItem?.name || 'Ocean Blue')}</span></div>
            <div class="list-row dim"><span>Username Color</span><span class="${nameColorClass(u.name_color)}">${escapeHtml(nameItem.name)}</span></div>
            <div class="list-row dim"><span>Chat Text Color</span><span class="${textColorClass(u.text_color)}">${escapeHtml(textItem.name)}</span></div>
        </div>

        <div class="settings-group-title">RECENT ACTIVITY</div>
        <div id="id-my-activity"><div class="mini-note">Loading activity...</div></div>
    `;
    updatePresenceDom();
    fetchOwnCounts();
    fetchOwnActivity();
}

async function fetchOwnCounts() {
    if (!currentUser || !currentUser.id || typeof sbClient === 'undefined' || !sbClient) return;
    const me = currentUser.id;
    try {
        const [f1, f2, f3] = await Promise.all([
            sbClient.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', me),
            sbClient.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', me),
            sbClient.from('friendships').select('*', { count: 'exact', head: true }).eq('status', 'accepted').or(`requester_id.eq.${me},addressee_id.eq.${me}`)
        ]);
        ownCounts = { followers: f1.count || 0, following: f2.count || 0, friends: f3.count || 0 };
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        set('id-stat-followers', ownCounts.followers);
        set('id-stat-following', ownCounts.following);
        set('id-stat-friends', ownCounts.friends);
    } catch (_) {}
}

async function fetchOwnActivity() {
    const host = document.getElementById('id-my-activity');
    if (!host || !currentUser || !currentUser.id || typeof sbClient === 'undefined' || !sbClient) return;
    try {
        const { data } = await sbClient.from('activity').select('kind, text, created_at').eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(10);
        host.innerHTML = activityHtml(data || []);
    } catch (_) {
        host.innerHTML = '<div class="mini-note">Activity is not available right now.</div>';
    }
}

async function saveMyBio() {
    if (!currentUser || !currentUser.id) return;
    const input = document.getElementById('id-bio-input');
    const val = (input?.value || '').trim().slice(0, 160);
    playUiTap();
    currentUser.bio = val;
    persistProfile();
    if (val) {
        qEvent('bio', 1);
        logActivity('bio', 'Updated their bio');
    }
    triggerNotification('ZynkID', 'Bio saved', 'profile');
    renderProfileAppIfOpen();
    refreshOwnIdentityUI();
}

function questRowHtml(q, st) {
    const prog = questProgress(q, st);
    const claimed = q.kind === 'daily' ? Boolean(st.dc[q.id]) : Boolean(st.oc[q.id]);
    const done = prog >= q.target;
    const pct = Math.round((prog / q.target) * 100);
    const btnLabel = claimed ? 'Claimed' : (done ? 'Claim' : 'In Progress');
    return `
        <div class="quest-row">
            <div class="quest-top">
                <div>
                    <div class="quest-title">${escapeHtml(q.name)}</div>
                    <div class="quest-desc">${escapeHtml(q.desc)}</div>
                </div>
                <div class="quest-reward">+${q.xp} XP • +${q.z} Z</div>
            </div>
            <div class="quest-bottom">
                <div class="xp-bar"><div class="xp-fill" style="width:${pct}%"></div></div>
                <div class="quest-prog">${Math.min(prog, q.target)} / ${q.target}</div>
                <button class="quest-claim" ${(!done || claimed) ? 'disabled' : ''} onclick="claimQuest('${q.id}')">${btnLabel}</button>
            </div>
        </div>`;
}

function renderQuests() {
    const root = document.getElementById('id-quests-root');
    if (!root) return;
    updateBalanceLabels();
    if (!currentUser || !currentUser.id) {
        root.innerHTML = signInPromptHtml('Complete quests to earn XP and Z-credits.');
        return;
    }
    ensureProgressionFields(currentUser);
    const st = currentUser.quests;
    const dailies = QUESTS.filter(q => q.kind === 'daily');
    const onces = QUESTS.filter(q => q.kind === 'once');
    root.innerHTML = `
        <div class="glass-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px;">
            <div>
                <div style="font-weight:800;font-size:15px;">Level ${levelInfo(currentUser.xp).level} • ${currentUser.xp.toLocaleString()} XP</div>
                <div class="mini-note">Quests give XP and Z-credits. Daily quests reset every day.</div>
            </div>
            <span class="shop-balance">${currentUser.z_credits} Z</span>
        </div>
        <div class="quest-section-title">DAILY QUESTS</div>
        <div class="glass-list">${dailies.map(q => questRowHtml(q, st)).join('')}</div>
        <div class="quest-section-title">ONE-TIME QUESTS</div>
        <div class="glass-list">${onces.map(q => questRowHtml(q, st)).join('')}</div>
        <div class="reset-note">Daily quests reset at midnight on your device.</div>
    `;
}

function isItemOwned(cat, item) {
    if (item.price === 0) return true;
    const field = SHOP_CATS[cat].field;
    if (currentUser && currentUser[field] === item.id) return true;
    const key = ownedKey(cat, item.id);
    return Boolean(currentUser && Array.isArray(currentUser.owned_items) && currentUser.owned_items.includes(key));
}

const SHOP_CAT_TABS = [
    { key: 'all', label: 'All' },
    { key: 'bundles', label: 'Bundles' },
    { key: 'sets', label: 'Sets' },
    { key: 'consumables', label: 'Consumables' },
    { key: 'frame', label: 'Frames' },
    { key: 'name', label: 'Name Colors' },
    { key: 'text', label: 'Chat Text' },
    { key: 'levelup', label: 'Level-Up' },
    { key: 'wall', label: 'Wallpapers' }
];
const SHOP_SORTS = [
    { key: 'featured', label: 'Featured' },
    { key: 'price_asc', label: 'Price: Low to High' },
    { key: 'price_desc', label: 'Price: High to Low' },
    { key: 'name_asc', label: 'Name: A to Z' },
    { key: 'name_desc', label: 'Name: Z to A' }
];
const SHOP_TAG_LABELS = { frame: 'FRAME', name: 'NAME COLOR', text: 'CHAT TEXT', levelup: 'LEVEL-UP', wall: 'WALLPAPER' };
let shopState = { tab: 'all', sort: 'featured', query: '', ownedOnly: false };

function shopSortCmp(a, b) {
    const s = shopState.sort;
    if (s === 'price_asc') return a.item.price - b.item.price || a.item.name.localeCompare(b.item.name);
    if (s === 'price_desc') return b.item.price - a.item.price || a.item.name.localeCompare(b.item.name);
    if (s === 'name_asc') return a.item.name.localeCompare(b.item.name);
    if (s === 'name_desc') return b.item.name.localeCompare(a.item.name);
    return (Number(b.equipped) - Number(a.equipped)) || (Number(b.owned) - Number(a.owned)) || (a.item.price - b.item.price) || a.item.name.localeCompare(b.item.name);
}

function setShopTab(tab) {
    shopState.tab = tab;
    playUiTap();
    renderShop();
}
function setShopSort(v) {
    shopState.sort = v;
    renderShop();
}
function toggleShopOwned() {
    shopState.ownedOnly = !shopState.ownedOnly;
    playUiTap();
    renderShop();
}
function setShopQuery(v, hostId) {
    shopState.query = v || '';
    const input = document.getElementById(hostId + '-search');
    const pos = input ? input.selectionStart : null;
    renderShop();
    const again = hostId ? document.getElementById(hostId + '-search') : null;
    if (again) { again.focus(); if (pos != null) { try { again.setSelectionRange(pos, pos); } catch (_) {} } }
}

function shopItemHtml(cat, item) {
    const field = SHOP_CATS[cat].field;
    const equipped = currentUser && currentUser[field] === item.id;
    const owned = isItemOwned(cat, item);
    const lvl = currentUser ? levelInfo(currentUser.xp).level : 1;
    const levelLocked = item.minLevel && lvl < item.minLevel;
    const canAfford = currentUser && (currentUser.z_credits || 0) >= item.price;
    const initial = String(currentUser?.display_name || currentUser?.username || 'Z')[0].toUpperCase();

    let preview = '';
    if (cat === 'frame') preview = `<div class="av-preview ${item.id}"></div>`;
    else if (cat === 'name') preview = `<div class="shop-preview-name ${nameColorClass(item.id)}">Name</div>`;
    else if (cat === 'levelup') preview = `<div class="lu-shop-preview lu-theme-${item.id}"><span class="lu-shop-kicker">LEVEL UP</span><span class="lu-shop-level">12</span></div>`;
    else preview = `<div class="shop-preview-text ${textColorClass(item.id)}">Hello!</div>`;

    const priceLine = item.price === 0 ? '<span class="owned-tag">FREE</span>' : `<span class="shop-price">${item.price} Z</span>`;
    const stateTag = equipped ? '<span class="shop-state-badge on">Equipped</span>' : (owned ? '<span class="shop-state-badge">Owned</span>' : '');
    let btn;
    if (equipped) btn = `<button class="shop-btn on" onclick="shopAction('${cat}','${item.id}')">Equipped</button>`;
    else if (owned) btn = `<button class="shop-btn equip" onclick="shopAction('${cat}','${item.id}')">Equip</button>`;
    else if (levelLocked) btn = `<button class="shop-btn" disabled>Buy • ${item.price} Z</button><span class="shop-lock-note">Reach Lv ${item.minLevel}</span>`;
    else if (!canAfford) btn = `<button class="shop-btn" disabled>Buy • ${item.price} Z</button><span class="shop-lock-note">Not enough Z-credits</span>`;
    else btn = `<button class="shop-btn" onclick="shopAction('${cat}','${item.id}')">Buy • ${item.price} Z</button>`;
    const testBtn = `<button class="shop-btn ghost" onclick="previewCosmetic('${cat}','${item.id}')">Test Look</button>`;

    const rarity = shopRarityOf(item);
    const rar = SHOP_RARITIES[rarity] || SHOP_RARITIES.common;
    return `<div class="shop-item rar-${rarity} ${equipped ? 'equipped' : ''} ${owned ? 'owned' : ''} ${levelLocked && !owned ? 'locked' : ''}" style="--rar:${rar.color};">
        <div class="shop-rarity-strip"></div>
        <div class="shop-card-top"><span class="shop-cat-tag">${item.set ? escapeHtml((SHOP_SETS[item.set] || {}).name || 'SET') : (SHOP_TAG_LABELS[cat] || 'ITEM')}</span>${stateTag}</div>
        <div class="shop-preview-box">${preview}</div>
        <div class="shop-name">${escapeHtml(item.name)}</div>
        <div class="shop-rarity-label" style="color:${rar.color};">${escapeHtml(rar.label)}</div>
        <div class="shop-meta-row">${priceLine}</div>
        <div class="shop-actions">${btn}${testBtn}</div>
    </div>`;
}

function wallpaperItemHtml(item) {
    const owned = isItemOwned('wall', item);
    const curWall = (typeof localStorage !== 'undefined' && localStorage.getItem('zynkos_wall')) || '';
    const equipped = curWall === 'wall-' + item.id;
    const canAfford = currentUser && (currentUser.z_credits || 0) >= item.price;
    let btn;
    if (equipped) btn = `<button class="shop-btn on" onclick="shopAction('wall','${item.id}')">Equipped</button>`;
    else if (owned) btn = `<button class="shop-btn equip" onclick="shopAction('wall','${item.id}')">Use</button>`;
    else if (!canAfford) btn = `<button class="shop-btn" disabled>Buy</button>`;
    else btn = `<button class="shop-btn" onclick="shopAction('wall','${item.id}')">Buy</button>`;
    const rarity = shopRarityOf(item);
    const rar = SHOP_RARITIES[rarity] || SHOP_RARITIES.common;
    return `<div class="wp-card rar-${rarity} ${equipped ? 'equipped' : ''} ${owned ? 'owned' : ''}" style="--rar:${rar.color};">
        <div class="wp-preview wp-${item.id}"></div>
        <span class="wp-fx-tag">${escapeHtml(item.kind.toUpperCase())} • ${escapeHtml(rar.label)}</span>
        ${equipped ? '<span class="wp-state-badge">Equipped</span>' : (owned ? '<span class="wp-state-badge">Owned</span>' : '')}
        <div class="wp-glass">
            <div class="wp-glass-name">${escapeHtml(item.name)}</div>
            <div class="wp-glass-meta">${owned ? '<span class="owned-tag">Owned</span>' : `<span class="shop-price">${item.price} Z</span>`}<span class="wp-glass-actions"><button class="shop-btn ghost" onclick="previewCosmetic('wall','${item.id}')">Test</button>${btn}</span></div>
        </div>
    </div>`;
}

let cosPreviewCleanup = null;
function closeCosmeticPreview() {
    const ov = document.getElementById('cos-preview-overlay');
    if (ov) ov.remove();
    if (cosPreviewCleanup) { document.removeEventListener('keydown', cosPreviewCleanup); cosPreviewCleanup = null; }
}

function previewCosmetic(cat, id) {
    if (cat === 'levelup') return previewLevelUpStyle(id);
    const def = SHOP_CATS[cat];
    if (!def) return;
    const item = def.items.find(x => x.id === id);
    if (!item) return;
    playUiTap();
    closeCosmeticPreview();
    const owned = isItemOwned(cat, item);
    const equipped = cat === 'wall'
        ? ((typeof localStorage !== 'undefined' && localStorage.getItem('zynkos_wall')) || '') === 'wall-' + id
        : Boolean(currentUser && currentUser[def.field] === id);
    const initial = String(currentUser?.display_name || currentUser?.username || 'Z')[0].toUpperCase();
    let stage = '';
    let hint = '';
    if (cat === 'frame') {
        stage = `<div class="cos-preview-profile">
                <div class="profile-avatar ${safeFrame(id)} cos-preview-avatar">${escapeHtml(initial)}</div>
                <div class="cos-preview-name">Your Name</div>
                <div class="cos-preview-sub">Profile preview</div>
            </div>
            <div class="cos-preview-chat">
                <div class="msg-avatar ${safeFrame(id)}">${escapeHtml(initial)}</div>
                <div class="msg-bubble">This is how your frame looks in chat.</div>
            </div>`;
        hint = 'This frame shows around your profile avatar and your chat avatar.';
    } else if (cat === 'name') {
        stage = `<div class="cos-preview-chat big">
                <div class="msg-meta"><span class="msg-sender ${nameColorClass(id)}">Your Name</span><span class="msg-time">now</span></div>
                <div class="msg-bubble">This is how your username looks in chat.</div>
                <div class="msg-meta"><span class="msg-sender ${nameColorClass(id)}">Your Name</span><span class="mini-note">also shows on your profile and the member list</span></div>
            </div>`;
        hint = 'This color shows on your username in chat, the member list and your profile.';
    } else if (cat === 'text') {
        stage = `<div class="cos-preview-chat big">
                <div class="msg-meta"><span class="msg-sender">Your Name</span><span class="msg-time">now</span></div>
                <div class="msg-bubble"><span class="msg-text ${textColorClass(id)}">This is how your chat text looks. Hello ZynkOS!</span></div>
            </div>`;
        hint = 'This color shows on the messages you type in chat.';
    } else if (cat === 'wall') {
        stage = `<div class="cos-preview-wall-stage"><div class="wp-preview wp-${id}"></div><div class="cos-preview-wall-card"><div class="cos-preview-wall-name">${escapeHtml(item.name)}</div><div class="mini-note">${escapeHtml(item.kind)} wallpaper test look</div></div></div>`;
        hint = 'This is how the wallpaper looks behind your home screen.';
    }
    let action = '';
    if (equipped) action = '<span class="owned-tag cos-preview-equipped">Equipped</span>';
    else {
        const label = owned ? (cat === 'wall' ? 'Use' : 'Equip') : 'Buy • ' + item.price + ' Z';
        action = `<button class="ios-btn" onclick="closeCosmeticPreview(); shopAction('${cat}','${id}')">${label}</button>`;
    }
    const ov = document.createElement('div');
    ov.className = 'cos-preview-overlay';
    ov.id = 'cos-preview-overlay';
    ov.innerHTML = `<div class="cos-preview-card" role="dialog" aria-label="${escapeHtml(item.name)} test look">
        <div class="cos-preview-head">
            <div><div class="cos-preview-kicker">${SHOP_TAG_LABELS[cat] || 'COSMETIC'} • TEST LOOK</div><div class="cos-preview-title">${escapeHtml(item.name)}</div></div>
            <button class="profile-modal-close" onclick="closeCosmeticPreview()" aria-label="Close">×</button>
        </div>
        <div class="cos-preview-stage">${stage}</div>
        <div class="cos-preview-hint">${escapeHtml(hint)}</div>
        <div class="cos-preview-foot">${action}<button class="ios-btn secondary" onclick="closeCosmeticPreview()">Close</button></div>
    </div>`;
    ov.addEventListener('click', (e) => { if (e.target === ov) closeCosmeticPreview(); });
    document.body.appendChild(ov);
    cosPreviewCleanup = (e) => { if (e.key === 'Escape') closeCosmeticPreview(); };
    document.addEventListener('keydown', cosPreviewCleanup);
}
window.previewCosmetic = previewCosmetic;
window.closeCosmeticPreview = closeCosmeticPreview;

function featuredItemHtml(cat, item) {
    const rarity = shopRarityOf(item);
    const rar = SHOP_RARITIES[rarity] || SHOP_RARITIES.common;
    const initial = String(currentUser?.display_name || currentUser?.username || 'Z')[0].toUpperCase();
    let preview = '';
    const def = SHOP_CATS[cat];
    const equipped = cat === 'wall'
        ? ((typeof localStorage !== 'undefined' && localStorage.getItem('zynkos_wall')) || '') === 'wall-' + item.id
        : Boolean(currentUser && currentUser[def.field] === item.id);
    const owned = isItemOwned(cat, item);
    if (cat === 'frame') preview = `<div class="av-preview ${item.id}"></div>`;
    else if (cat === 'name') preview = `<div class="shop-preview-name ${nameColorClass(item.id)}">Name</div>`;
    else if (cat === 'text') preview = `<div class="shop-preview-text ${textColorClass(item.id)}">Hello!</div>`;
    else if (cat === 'levelup') preview = `<div class="lu-shop-preview lu-theme-${item.id}"><span class="lu-shop-kicker">LEVEL UP</span><span class="lu-shop-level">12</span></div>`;
    else preview = `<div class="wp-preview wp-${item.id}"></div>`;
    const label = equipped ? 'Equipped' : (owned ? (cat === 'wall' ? 'Use' : 'Equip') : 'Buy • ' + item.price.toLocaleString() + ' Z');
    const disabled = equipped ? '' : (owned ? '' : (currentUser.z_credits >= item.price ? '' : 'disabled'));
    const cls = equipped ? 'on' : (owned ? 'equip' : '');
    return `<div class="feat-card rar-${rarity}" style="--rar:${rar.color};">
        <div class="feat-preview">${preview}</div>
        <div class="feat-rar" style="color:${rar.color};">${escapeHtml(rar.label)}</div>
        <div class="feat-name">${escapeHtml(item.name)}</div>
        <div class="feat-actions"><button class="shop-btn ${cls}" ${disabled} onclick="shopAction('${cat}','${item.id}')">${escapeHtml(label)}</button><button class="shop-btn ghost" onclick="previewCosmetic('${cat}','${item.id}')">Test</button></div>
    </div>`;
}

function bundleCardHtml(b) {
    const owned = isBundleOwned(b);
    const value = bundleValue(b);
    const save = Math.max(0, value - b.price);
    const canAfford = currentUser && (currentUser.z_credits || 0) >= b.price;
    const rar = SHOP_RARITIES[b.rarity] || SHOP_RARITIES.common;
    const initial = String(currentUser?.display_name || currentUser?.username || 'Z')[0].toUpperCase();
    const previews = b.items.map(it => {
        const def = SHOP_CATS[it.cat];
        const item = def ? def.items.find(x => x.id === it.id) : null;
        if (!item) return '';
        if (it.cat === 'frame') return `<div class="bundle-thumb"><div class="av-preview ${item.id}" style="width:34px;height:34px;font-size:12px;"></div><span>${escapeHtml(item.name)}</span></div>`;
        if (it.cat === 'name') return `<div class="bundle-thumb"><div class="bundle-swatch ${nameColorClass(item.id)}">Aa</div><span>${escapeHtml(item.name)}</span></div>`;
        if (it.cat === 'text') return `<div class="bundle-thumb"><div class="bundle-swatch ${textColorClass(item.id)}">Aa</div><span>${escapeHtml(item.name)}</span></div>`;
        if (it.cat === 'wall') return `<div class="bundle-thumb"><div class="wp-preview wp-${item.id}" style="width:42px;height:30px;border-radius:8px;"></div><span>${escapeHtml(item.name)}</span></div>`;
        return `<div class="bundle-thumb"><div class="lu-shop-preview lu-theme-${item.id}" style="width:42px;height:30px;border-radius:8px;"><span class="lu-shop-level" style="font-size:12px;">12</span></div><span>${escapeHtml(item.name)}</span></div>`;
    }).join('');
    let btn;
    if (owned) btn = '<span class="owned-tag">OWNED</span>';
    else if (!canAfford) btn = `<button class="shop-btn big" disabled>Buy Bundle • ${b.price.toLocaleString()} Z</button><span class="shop-lock-note">Not enough Z-credits</span>`;
    else btn = `<button class="shop-btn big" onclick="buyBundle('${b.id}')">Buy Bundle • ${b.price.toLocaleString()} Z</button>`;
    return `<div class="bundle-card rar-${b.rarity} ${owned ? 'owned' : ''}" style="--rar:${rar.color};">
        <div class="bundle-head">
            <div class="bundle-kicker">${SHOP_SETS[b.set] ? escapeHtml(SHOP_SETS[b.set].name) + ' SET' : 'BUNDLE'}</div>
            <div class="bundle-name">${escapeHtml(b.name)}</div>
            <div class="bundle-rarity" style="color:${rar.color};">${escapeHtml(rar.label)}</div>
            <div class="bundle-desc">${escapeHtml(b.desc)}</div>
        </div>
        <div class="bundle-items">${previews}</div>
        <div class="bundle-foot">
            <div class="bundle-price-wrap">${save > 0 ? `<span class="bundle-old">${value.toLocaleString()} Z</span><span class="bundle-save">SAVE ${save.toLocaleString()} Z</span>` : ''}</div>
            <div class="bundle-actions">${btn}</div>
        </div>
    </div>`;
}

async function buyBundle(id) {
    if (!currentUser || !currentUser.id) { triggerNotification('Shop', 'Sign in first', 'profile'); return; }
    const b = SHOP_BUNDLES.find(x => x.id === id);
    if (!b) return;
    ensureProgressionFields(currentUser);
    if (isBundleOwned(b)) { triggerNotification('Shop', 'You already own this bundle.', 'profile'); return; }
    if ((currentUser.z_credits || 0) < b.price) { triggerNotification('Shop', 'Not enough Z-credits. Complete quests!', 'profile'); return; }
    const ok = await uiConfirm({ title: b.name, message: `Spend ${b.price.toLocaleString()} Z-credits to unlock all ${b.items.length} items in ${b.name}?`, okText: 'Buy Bundle' });
    if (!ok) return;
    playUiTap();
    currentUser.z_credits -= b.price;
    b.items.forEach(it => {
        const key = ownedKey(it.cat, it.id);
        if (!currentUser.owned_items.includes(key)) currentUser.owned_items.push(key);
    });
    const bkey = bundleOwnedKey(b.id);
    if (!currentUser.owned_items.includes(bkey)) currentUser.owned_items.push(bkey);
    logActivity('shop', `Bought ${b.name} bundle`);
    triggerNotification('Shop', `${b.name} unlocked! Open each category to equip it.`, 'profile');
    persistProfile();
    qEvent('cosmetic', 1);
    refreshOwnIdentityUI();
    renderShopIfOpen();
    renderProfileAppIfOpen();
}
window.buyBundle = buyBundle;

function consumableCardHtml(item) {
    const d = dailyState();
    const count = d.items[item.id] || 0;
    const rar = SHOP_RARITIES[item.rarity] || SHOP_RARITIES.common;
    const canAfford = currentUser && (currentUser.z_credits || 0) >= item.price;
    const active = (item.id === 'xp_boost' && d.boostXpUntil > Date.now()) || (item.id === 'z_boost' && d.boostZUntil > Date.now());
    const btn = !canAfford
        ? `<button class="shop-btn big" disabled>Buy • ${item.price} Z</button><span class="shop-lock-note">Not enough Z-credits</span>`
        : `<button class="shop-btn big" onclick="buyConsumable('${item.id}')">Buy • ${item.price} Z</button>`;
    return `<div class="consumable-card rar-${item.rarity} ${active ? 'active-boost' : ''}" style="--rar:${rar.color};">
        <div class="shop-rarity-strip"></div>
        <div class="cons-top">
            <div class="cons-icon">${item.icon}</div>
            <div><div class="cons-name">${escapeHtml(item.name)}</div><div class="shop-rarity-label" style="color:${rar.color};">${escapeHtml(rar.label)}</div></div>
        </div>
        <div class="cons-desc">${escapeHtml(item.desc)}</div>
        <div class="cons-foot"><span class="shop-price">${item.price.toLocaleString()} Z</span>${count ? `<span class="cons-owned">Owned: ${count}</span>` : ''}${active ? '<span class="cons-active">ACTIVE</span>' : ''}</div>
        <div class="shop-actions">${btn}</div>
    </div>`;
}

async function buyConsumable(id) {
    if (!currentUser || !currentUser.id) { triggerNotification('Shop', 'Sign in first', 'profile'); return; }
    if (typeof isSiteFeatureEnabled === 'function' && !isSiteFeatureEnabled('shop')) { triggerNotification('Shop', 'The Shop is turned off right now.', 'profile'); return; }
    const item = CONSUMABLE_ITEMS.find(x => x.id === id);
    if (!item) return;
    ensureProgressionFields(currentUser);
    if ((currentUser.z_credits || 0) < item.price) { triggerNotification('Shop', 'Not enough Z-credits. Complete quests and daily rewards!', 'profile'); return; }
    const ok = await uiConfirm({ title: item.name, message: `Buy 1 ${item.name} for ${item.price.toLocaleString()} Z-credits?`, okText: 'Buy' });
    if (!ok) return;
    playUiTap();
    currentUser.z_credits -= item.price;
    currentUser.daily.items[id] = (currentUser.daily.items[id] || 0) + 1;
    logActivity('shop', `Bought ${item.name}`);
    triggerNotification('Shop', `${item.name} added. Use it from the Dashboard.`, 'profile');
    persistProfile();
    refreshOwnIdentityUI();
    renderShopIfOpen();
    renderProfileAppIfOpen();
    renderDashboardIfOpen();
}
window.buyConsumable = buyConsumable;

function renderShop() {
    const hosts = ['id-shop-root', 'cosmetics-root'].map(id => document.getElementById(id)).filter(Boolean);
    if (!hosts.length) return;
    updateBalanceLabels();
    hosts.forEach(root => {
        if (!currentUser || !currentUser.id) {
            root.innerHTML = signInPromptHtml('Buy frames, username colors, chat text colors, sets, bundles and animated wallpapers with Z-credits.');
            return;
        }
        if (typeof isSiteFeatureEnabled === 'function' && !isSiteFeatureEnabled('shop')) {
            root.innerHTML = '<div class="glass-card"><p class="dim-text">The Cosmetics Shop is turned off by the site settings right now. Check back later.</p></div>';
            return;
        }
        ensureProgressionFields(currentUser);
        const uid = root.id;
        const q = shopState.query.trim().toLowerCase();
        const tab = shopState.tab;
        const showBundles = (tab === 'all' || tab === 'bundles') && !shopState.ownedOnly;
        const showFeatured = tab === 'all' && !q && !shopState.ownedOnly;
        const isSets = tab === 'sets';
        const showConsumables = (tab === 'all' || tab === 'consumables') && !shopState.ownedOnly;
        const catsSel = (tab === 'all' || tab === 'sets') ? ['frame', 'name', 'text', 'levelup', 'wall'] : (['frame', 'name', 'text', 'levelup', 'wall'].includes(tab) ? [tab] : []);
        const curWall = (typeof localStorage !== 'undefined' && localStorage.getItem('zynkos_wall')) || '';
        let ownedTotal = 0;
        let shownTotal = 0;
        let totalPrice = 0;
        Object.keys(SHOP_CATS).forEach(cat => {
            SHOP_CATS[cat].items.forEach(it => { if (isItemOwned(cat, it)) ownedTotal++; });
        });

        let bundlesHtml = '';
        if (showBundles) {
            const bundles = SHOP_BUNDLES.filter(b => !q || b.name.toLowerCase().includes(q) || b.desc.toLowerCase().includes(q) || (SHOP_SETS[b.set] && SHOP_SETS[b.set].name.toLowerCase().includes(q)));
            if (bundles.length) {
                bundlesHtml = `<div class="shop-section-head"><span class="shop-section-title">Bundles &amp; Sets</span><span class="shop-section-count">${bundles.length} bundle${bundles.length === 1 ? '' : 's'}</span></div>
                    <div class="bundle-grid">${bundles.map(bundleCardHtml).join('')}</div>`;
            }
        }

        let consumablesHtml = '';
        if (showConsumables) {
            const cons = CONSUMABLE_ITEMS.filter(it => !q || it.name.toLowerCase().includes(q) || it.desc.toLowerCase().includes(q) || ('consumable boost'.includes(q)));
            if (cons.length) {
                shownTotal += cons.length;
                totalPrice += cons.reduce((sum, it) => sum + it.price, 0);
                consumablesHtml = `<div class="shop-section-head"><span class="shop-section-title">Consumables</span><span class="shop-section-count">${cons.length} item${cons.length === 1 ? '' : 's'}</span></div>
                    <div class="shop-section-note">Boosts double what you earn. Freezes save a missed day automatically. Use them from the Dashboard.</div>
                    <div class="consumable-grid">${cons.map(consumableCardHtml).join('')}</div>`;
            }
        }

        let featuredHtml = '';
        if (showFeatured) {
            const feat = [];
            Object.keys(SHOP_CATS).forEach(cat => {
                SHOP_CATS[cat].items.forEach(item => {
                    const r = shopRarityOf(item);
                    if (item.price > 0 && (r === 'legendary' || r === 'mythic' || r === 'exclusive')) feat.push({ cat, item, price: item.price });
                });
            });
            feat.sort((a, b) => b.price - a.price);
            const picks = feat.slice(0, 8);
            if (picks.length) {
                featuredHtml = `<div class="shop-section-head"><span class="shop-section-title">Featured Today</span><span class="shop-section-count">Top tier</span></div>
                    <div class="feat-scroll">${picks.map(x => featuredItemHtml(x.cat, x.item)).join('')}</div>`;
            }
        }

        let sections = '';
        catsSel.forEach(cat => {
            const def = SHOP_CATS[cat];
            const isWall = cat === 'wall';
            const items = def.items
                .map(item => ({ item, owned: isItemOwned(cat, item), equipped: isWall ? curWall === 'wall-' + item.id : currentUser[def.field] === item.id }))
                .filter(x => (!q || x.item.name.toLowerCase().includes(q) || def.title.toLowerCase().includes(q) || (x.item.set && (SHOP_SETS[x.item.set] || {}).name.toLowerCase().includes(q))) && (!isSets || Boolean(x.item.set)) && (!shopState.ownedOnly || x.owned || x.item.price === 0))
                .sort(shopSortCmp);
            if (!items.length) return;
            shownTotal += items.length;
            totalPrice += items.reduce((sum, x) => sum + x.item.price, 0);
            sections += `
                <div class="shop-section-head">
                    <span class="shop-section-title">${escapeHtml(def.title)}</span>
                    <span class="shop-section-count">${items.length} item${items.length === 1 ? '' : 's'}</span>
                </div>`;
            if (cat === 'levelup') sections += '<div class="shop-section-note">Change the colors and effects of the level-up screen. Tap Test Look to see it full screen.</div>';
            if (isWall) sections += `<div class="wp-grid">${items.map(x => wallpaperItemHtml(x.item)).join('')}</div>`;
            else sections += `<div class="shop-grid">${items.map(x => shopItemHtml(cat, x.item)).join('')}</div>`;
        });
        const sortOpts = SHOP_SORTS.map(s => `<option value="${s.key}" ${shopState.sort === s.key ? 'selected' : ''}>${escapeHtml(s.label)}</option>`).join('');
        const tabBtns = SHOP_CAT_TABS.map(t => `<button class="shop-tab ${shopState.tab === t.key ? 'active' : ''}" onclick="setShopTab('${t.key}')">${escapeHtml(t.label)}</button>`).join('');
        root.innerHTML = `
            <div class="shop-hero shop-hero-v2">
                <div class="shop-hero-text">
                    <div class="shop-hero-kicker">ZYNKCOSMETICS • ITEM SHOP</div>
                    <div class="shop-hero-title">Cosmetics Shop</div>
                    <div class="shop-hero-sub">Earn Z-credits from quests, levels and the arcade. Grab a set or a bundle, equip it, and show it everywhere.</div>
                </div>
                <div class="shop-hero-stats">
                    <div><b>${currentUser.z_credits}</b><span>Z-credits</span></div>
                    <div><b>${ownedTotal}</b><span>Owned</span></div>
                </div>
            </div>
            <div class="shop-toolbar">
                <div class="shop-search-wrap"><i class="fi fi-rr-search"></i><input class="ios-input shop-search" id="${uid}-search" placeholder="Search cosmetics, sets and bundles..." value="${escapeHtml(shopState.query)}" oninput="setShopQuery(this.value, '${uid}')" autocomplete="off"></div>
                <div class="shop-sort-row">
                    <label class="shop-sort-label" for="${uid}-sort">Sort by</label>
                    <select class="ios-input shop-sort" id="${uid}-sort" onchange="setShopSort(this.value)">${sortOpts}</select>
                    <button class="shop-owned-toggle ${shopState.ownedOnly ? 'on' : ''}" onclick="toggleShopOwned()">${shopState.ownedOnly ? '✓ ' : ''}Owned only</button>
                </div>
                <div class="shop-tabs">${tabBtns}</div>
            </div>
            ${featuredHtml}${bundlesHtml}${consumablesHtml}${sections || ((bundlesHtml || consumablesHtml) ? '' : '<div class="glass-card"><p class="dim-text">No cosmetics match your search. Try another word or pick All.</p></div>')}
            <div class="shop-foot-note">Showing ${shownTotal} item${shownTotal === 1 ? '' : 's'} worth ${totalPrice.toLocaleString()} Z • ${ownedTotal} owned in total</div>
        `;
    });
}

async function shopAction(cat, id) {
    if (!currentUser || !currentUser.id) {
        triggerNotification('Shop', 'Sign in first', 'profile');
        return;
    }
    ensureProgressionFields(currentUser);
    const def = SHOP_CATS[cat];
    if (!def) return;
    const item = def.items.find(x => x.id === id);
    if (!item) return;
    const owned = isItemOwned(cat, item);
    if (cat === 'wall') {
        if (!owned) {
            if (currentUser.z_credits < item.price) {
                triggerNotification('Cosmetics', 'Not enough Z-credits. Complete quests!', 'profile');
                return;
            }
            currentUser.z_credits -= item.price;
            const wkey = ownedKey('wall', id);
            if (!currentUser.owned_items.includes(wkey)) currentUser.owned_items.push(wkey);
            triggerNotification('Cosmetics', `Bought ${item.name}!`, 'profile');
            logActivity('shop', `Bought ${item.name} wallpaper`);
            persistProfile();
            qEvent('cosmetic', 1);
        }
        playUiTap();
        setWallpaper('wall-' + id);
        renderShopIfOpen();
        renderProfileAppIfOpen();
        return;
    }
    if (!owned) {
        const lvl = levelInfo(currentUser.xp).level;
        if (item.minLevel && lvl < item.minLevel) {
            triggerNotification('Shop', `Reach level ${item.minLevel} first`, 'profile');
            return;
        }
        if (currentUser.z_credits < item.price) {
            triggerNotification('Shop', 'Not enough Z-credits. Complete quests!', 'profile');
            return;
        }
        currentUser.z_credits -= item.price;
        const key = ownedKey(cat, id);
        if (!currentUser.owned_items.includes(key)) currentUser.owned_items.push(key);
        triggerNotification('Shop', `Bought ${item.name}!`, 'profile');
        logActivity('shop', `Bought ${item.name}`);
    }
    currentUser[def.field] = id;
    if (cat === 'frame' && id.startsWith('grad-')) currentUser.avatar_preset = id;
    playUiTap();
    persistProfile();
    qEvent('cosmetic', 1);
    refreshOwnIdentityUI();
    if (typeof refreshAfterAvatarChange === 'function') refreshAfterAvatarChange();
    renderShopIfOpen();
    renderProfileAppIfOpen();
}

let profileModalData = null;

function closeProfileModal() {
    const m = document.getElementById('profile-modal');
    if (m) m.classList.add('hidden');
    profileModalData = null;
}

function openMyProfileApp() {
    closeProfileModal();
    openApp('profile');
}

async function openUserProfile(userId) {
    if (!userId) return;
    const modal = document.getElementById('profile-modal');
    const body = document.getElementById('profile-modal-body');
    if (!modal || !body) return;
    playUiTap();
    body.innerHTML = '<div class="modal-body-pad"><p class="dim-text">Loading profile...</p></div>';
    modal.classList.remove('hidden');
    const me = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : null;
    const cached = (typeof directoryUsers !== 'undefined' && Array.isArray(directoryUsers)) ? directoryUsers.find(u => u.id === userId) : null;
    let prof = null;
    if (typeof sbClient !== 'undefined' && sbClient) {
        const colSets = [
            'id, username, display_name, bio, avatar_preset, avatar_url, frame, name_color, text_color, role, xp, custom_badges, created_at, presence_status, presence_activity, presence_updated_at',
            'id, username, display_name, bio, avatar_preset, avatar_url, frame, name_color, text_color, role, xp, custom_badges, created_at',
            'id, username, display_name, bio, avatar_preset, avatar_url, custom_badges, created_at',
            'id, username, display_name, bio, avatar_preset, avatar_url, created_at',
            'id, username, display_name, avatar_preset, avatar_url, created_at',
            'id, username, display_name, bio, avatar_preset, created_at',
            'id, username, display_name, avatar_preset, created_at'
        ];
        for (const cols of colSets) {
            try {
                const { data, error } = await sbClient.from('profiles').select(cols).eq('id', userId).maybeSingle();
                if (!error && data) { prof = data; break; }
            } catch (_) {  }
        }
    }
    if (!prof && me && userId === me && typeof currentUser !== 'undefined' && currentUser) {
        prof = { ...currentUser, created_at: currentUser.created_at || null };
    }
    if (!prof && cached) prof = { ...cached, bio: cached.bio || '', role: cached.role || 'member', xp: cached.xp || 0 };
    if (!prof) {
        body.innerHTML = '<div class="modal-body-pad"><p class="dim-text">This profile could not be found.</p><button class="ios-btn secondary" onclick="closeProfileModal()">Close</button></div>';
        return;
    }
    rememberPresenceFallback(prof.id || userId, prof);
    const safe = (p, fallback) => Promise.resolve(p).then(r => (r && !r.error) ? r : fallback).catch(() => fallback);
    let results = [{ count: 0 }, { count: 0 }, { count: 0 }, { data: null }, { data: null }, { data: [] }];
    if (typeof sbClient !== 'undefined' && sbClient) {
        try {
            results = await Promise.all([
                safe(sbClient.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userId), { count: 0 }),
                safe(sbClient.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId), { count: 0 }),
                safe(sbClient.from('friendships').select('*', { count: 'exact', head: true }).eq('status', 'accepted').or(`requester_id.eq.${userId},addressee_id.eq.${userId}`), { count: 0 }),
                me ? safe(sbClient.from('follows').select('follower_id').eq('follower_id', me).eq('following_id', userId).maybeSingle(), { data: null }) : { data: null },
                me ? safe(sbClient.from('friendships').select('id, requester_id, addressee_id, status').or(`and(requester_id.eq.${me},addressee_id.eq.${userId}),and(requester_id.eq.${userId},addressee_id.eq.${me})`).limit(1).maybeSingle(), { data: null }) : { data: null },
                safe(sbClient.from('activity').select('kind, text, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(10), { data: [] })
            ]);
        } catch (_) {  }
    }
    const [followersRes, followingRes, friendsRes, followRes, friendRes, actRes] = results;
    try {
        profileModalData = {
            prof: {
                id: prof.id || userId,
                username: prof.username || 'user',
                display_name: prof.display_name || prof.username || 'User',
                bio: prof.bio || '',
                avatar_preset: prof.avatar_preset || 'grad-blue',
                avatar_url: (me && userId === me && typeof currentUser !== 'undefined' && currentUser) ? (currentUser.avatar_url || prof.avatar_url || '') : (prof.avatar_url || ''),
                frame: prof.frame || prof.avatar_preset || 'grad-blue',
                name_color: prof.name_color || 'default',
                text_color: prof.text_color || 'default',
                role: ROLE_INFO[prof.role] ? prof.role : 'member',
                xp: Number(prof.xp) || 0,
                custom_badges: Array.isArray(prof.custom_badges) ? prof.custom_badges : [],
                created_at: prof.created_at || null,
                presence_status: prof.presence_status || '',
                presence_activity: prof.presence_activity || '',
                presence_updated_at: prof.presence_updated_at || null
            },
            followers: (followersRes && followersRes.count) || 0,
            following: (followingRes && followingRes.count) || 0,
            friends: (friendsRes && friendsRes.count) || 0,
            isFollowing: Boolean(followRes && followRes.data),
            friendship: (friendRes && friendRes.data) || null,
            activity: (actRes && actRes.data) || [],
            isMe: Boolean(me && me === userId),
            myRole: (typeof currentUser !== 'undefined' && currentUser) ? currentUser.role : 'member'
        };
        renderProfileModal();
    } catch (err) {
        body.innerHTML = '<div class="modal-body-pad"><p class="dim-text">Could not load this profile.</p><button class="ios-btn secondary" onclick="closeProfileModal()">Close</button></div>';
    }
}

function renderProfileModal() {
    const body = document.getElementById('profile-modal-body');
    const d = profileModalData;
    if (!body || !d) return;
    const p = d.prof;
    const info = levelInfo(p.xp || 0);
    const role = ROLE_INFO[p.role] || ROLE_INFO.member;
    const frame = safeFrame(p.frame || p.avatar_preset);
    const name = p.display_name || p.username || 'User';
    const initial = String(name)[0].toUpperCase();
    const joined = p.created_at ? new Date(p.created_at).toLocaleDateString([], { month: 'short', year: 'numeric' }) : '';
    const questsClaimed = d.isMe && currentUser ? countQuestsClaimed(currentUser.quests) : 0;
    const badges = computeBadges(p, { followers: d.followers, friends: d.friends, questsClaimed });

    let actions = '';
    if (d.isMe) {
        actions = `<button class="ios-btn gold" onclick="openMyProfileApp()">Open ZynkID</button>`;
    } else if (!currentUser || !currentUser.id) {
        actions = `<button class="ios-btn secondary" onclick="closeProfileModal(); openSettingsSub('account')">Sign in to follow or add friend</button>`;
    } else {
        const followBtn = d.isFollowing
            ? `<button class="ios-btn success" onclick="toggleFollow('${p.id}')">Following <i class="fi fi-rr-check"></i></button>`
            : `<button class="ios-btn" onclick="toggleFollow('${p.id}')">+ Follow</button>`;
        let friendBtn = `<button class="ios-btn secondary" onclick="friendAction('${p.id}','request')">+ Add Friend</button>`;
        const fr = d.friendship;
        if (fr) {
            if (fr.status === 'accepted') {
                friendBtn = `<button class="ios-btn warn" onclick="friendAction('${p.id}','remove')">Friends <i class="fi fi-rr-check"></i> (Remove)</button>`;
            } else if (fr.requester_id === currentUser.id) {
                friendBtn = `<button class="ios-btn secondary" onclick="friendAction('${p.id}','cancel')">Request Sent (Cancel)</button>`;
            } else {
                friendBtn = `<button class="ios-btn success" onclick="friendAction('${p.id}','accept')">Accept Friend</button>
                    <button class="ios-btn danger" onclick="friendAction('${p.id}','decline')">Decline</button>`;
            }
        }
        const msgBtn = `<button class="ios-btn secondary" onclick="openUserDmFromModal('${p.id}')">Message</button>`;
        const reportBtn = `<button class="ios-btn danger" onclick="reportProfileFromModal('${p.id}')">Report</button>`;
        actions = `${followBtn}${friendBtn}${msgBtn}${reportBtn}`;
    }

    let roleEditor = '';
    const canEditRole = currentUser && (d.myRole === 'owner' || d.myRole === 'admin') && !d.isMe && p.role !== 'owner';
    if (canEditRole) {
        const options = d.myRole === 'owner' ? ['admin', 'mod', 'jrmod', 'beta', 'member'] : ['mod', 'jrmod', 'beta', 'member'];
        if (!options.includes(p.role) && d.myRole === 'admin') options.unshift(p.role);
        roleEditor = `
            <div class="section-title">CHANGE ROLE (${d.myRole === 'owner' ? 'OWNER' : 'ADMIN'})</div>
            <select class="ios-input" onchange="changeUserRole('${p.id}', this.value)">
                ${options.map(r => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${escapeHtml((ROLE_INFO[r] || ROLE_INFO.member).label)}</option>`).join('')}
            </select>`;
    }

    body.innerHTML = `
        <div class="profile-cover ${role.cover}"></div>
        <div class="profile-hero-body" style="padding-top:0;">
            <div class="profile-hero-avatar-row">
                <div class="profile-avatar profile-hero-avatar ${frame}${p.avatar_url ? ' has-pfp' : ''}"${p.avatar_url ? ' style="background-image:url(' + escapeHtml(p.avatar_url) + ');"' : ''}>${p.avatar_url ? '' : escapeHtml(initial)}</div>
                <div class="chip-row">${roleChipHtml(p.role)}${p.role === 'beta' ? '<span class="beta-tester-badge"><i class="fi fi-rr-test-tube"></i> Beta Tester</span>' : ''}${levelChipHtml(p.xp || 0)}</div>
            </div>
            <div class="profile-hero-name"><span class="${nameColorClass(p.name_color)}">${escapeHtml(name)}</span></div>
            <div class="profile-handle">@${escapeHtml(p.username || 'user')}${joined ? ` • Joined ${escapeHtml(joined)}` : ''}</div>
            ${presenceCardHtml(p.id)}
            <div class="profile-bio">${p.bio ? escapeHtml(p.bio) : '<span class="mini-note">This user has no bio yet.</span>'}</div>
            <div class="xp-bar"><div class="xp-fill" style="width:${info.pct}%"></div></div>
            <div class="xp-meta">
                <span>Level ${info.level} / ${MAX_LEVEL}</span>
                <span>${info.maxed ? 'MAX LEVEL' : `${info.into.toLocaleString()} / ${info.need.toLocaleString()} XP`}</span>
            </div>
            <div class="profile-stats-row">
                <div class="profile-stat"><b>${d.followers}</b><span>Followers</span></div>
                <div class="profile-stat"><b>${d.following}</b><span>Following</span></div>
                <div class="profile-stat"><b>${d.friends}</b><span>Friends</span></div>
            </div>
            <div class="profile-actions">${actions}</div>
            ${roleEditor}
            <div class="section-title">BADGES</div>
            ${badgesHtml(badges)}
            <div class="section-title">ACTIVITY</div>
            ${activityHtml(d.activity)}
        </div>`;
    updatePresenceDom();
}

function openUserDmFromModal(userId) {
    const name = profileModalData?.prof?.display_name || profileModalData?.prof?.username || 'User';
    closeProfileModal();
    openApp('messages');
    ensureThreadTab(`dm:${userId}`, `@${name}`);
    selectChatThread(`dm:${userId}`, `@${name}`);
}

async function toggleFollow(userId) {
    if (!currentUser || !currentUser.id) {
        triggerNotification('Follow', 'Sign in to follow people', 'profile');
        return;
    }
    const d = profileModalData;
    if (!d || typeof sbClient === 'undefined') return;
    if (d.isFollowing) {
        const { error } = await sbClient.from('follows').delete().eq('follower_id', currentUser.id).eq('following_id', userId);
        if (error) { triggerNotification('Follow', 'Could not unfollow. Try again.', 'profile'); return; }
        d.isFollowing = false;
        d.followers = Math.max(0, d.followers - 1);
        playUiTap();
    } else {
        const { error } = await sbClient.from('follows').insert({ follower_id: currentUser.id, following_id: userId });
        if (error) { triggerNotification('Follow', 'Could not follow. Try again.', 'profile'); return; }
        d.isFollowing = true;
        d.followers++;
        qEvent('follow', 1);
        logActivity('follow', `Started following @${d.prof.username}`);
        awardXp(10, 'New follow');
    }
    if (ownCounts.following !== null) ownCounts.following = Math.max(0, ownCounts.following + (d.isFollowing ? 1 : -1));
    renderProfileModal();
}

async function friendAction(userId, action) {
    if (!currentUser || !currentUser.id) {
        triggerNotification('Friends', 'Sign in to add friends', 'profile');
        return;
    }
    const d = profileModalData;
    if (!d || typeof sbClient === 'undefined') return;
    const me = currentUser.id;
    try {
        if (action === 'request') {
            const { error } = await sbClient.from('friendships').insert({ requester_id: me, addressee_id: userId });
            if (error) {
                const msg = String(error.code || '').includes('23505') || /duplicate/i.test(error.message || '')
                    ? 'A friend request already exists.' : 'Could not send friend request.';
                triggerNotification('Friends', msg, 'profile');
                return;
            }
            triggerNotification('Friends', `Friend request sent to @${d.prof.username}`, 'profile');
        } else if (action === 'accept' && d.friendship) {
            const { error } = await sbClient.from('friendships').update({ status: 'accepted' }).eq('id', d.friendship.id);
            if (error) { triggerNotification('Friends', 'Could not accept the request.', 'profile'); return; }
            d.friendship.status = 'accepted';
            d.friends++;
            qEvent('friend', 1);
            logActivity('friend', `Became friends with @${d.prof.username}`);
            awardXp(25, 'New friend');
        } else if ((action === 'decline' || action === 'cancel' || action === 'remove') && d.friendship) {
            const wasAccepted = d.friendship.status === 'accepted';
            const { error } = await sbClient.from('friendships').delete().eq('id', d.friendship.id);
            if (error) { triggerNotification('Friends', 'Could not update friends.', 'profile'); return; }
            d.friendship = null;
            if (wasAccepted) d.friends = Math.max(0, d.friends - 1);
        } else {
            return;
        }
        playUiTap();
        const { data: fr } = await sbClient
            .from('friendships')
            .select('id, requester_id, addressee_id, status')
            .or(`and(requester_id.eq.${me},addressee_id.eq.${userId}),and(requester_id.eq.${userId},addressee_id.eq.${me})`)
            .limit(1)
            .maybeSingle();
        d.friendship = fr || null;
        if (ownCounts.friends !== null && action === 'accept' && fr) ownCounts.friends++;
        if (ownCounts.friends !== null && action === 'remove') ownCounts.friends = Math.max(0, ownCounts.friends - 1);
        renderProfileModal();
    } catch (_) {
        triggerNotification('Friends', 'Something went wrong. Try again.', 'profile');
    }
}

async function changeUserRole(userId, newRole) {
    if (!currentUser || !currentUser.id) return;
    if (typeof sbClient === 'undefined') return;
    const { error } = await sbClient.rpc('set_user_role', { p_target: userId, p_role: newRole });
    if (error) {
        triggerNotification('Roles', error.message || 'Could not change the role.', 'profile');
        renderProfileModal();
        return;
    }
    playUiTap();
    triggerNotification('Roles', `Role changed to ${(ROLE_INFO[newRole] || ROLE_INFO.member).label}`, 'profile');
    if (profileModalData) {
        profileModalData.prof.role = newRole;
        if (typeof directoryUsers !== 'undefined' && Array.isArray(directoryUsers)) {
            const du = directoryUsers.find(u => u.id === userId);
            if (du) du.role = newRole;
        }
        await logActivity('role', `Changed @${profileModalData.prof.username} to ${(ROLE_INFO[newRole] || ROLE_INFO.member).label}`);
        renderProfileModal();
    }
}

let lastPrivSig = '';
let adminTab = 'overview';
let adminUsersCache = [];
let adminSelectedUserId = null;
let adminSearchTerm = '';
let reportFilter = 'open';
let reportsCache = [];
let reportsChannel = null;
let reportsBadgeCount = 0;
let pendingReport = null;

let auditLocalFallback = [];
function logAudit(action, details) {
    const entry = {
        id: 'local-' + Date.now(),
        actor_name: (currentUser && (currentUser.display_name || currentUser.username)) || 'Founder',
        action: String(action || 'action').slice(0, 60),
        details: String(details || '').slice(0, 240),
        created_at: new Date().toISOString(),
        local: true
    };
    try {
        auditLocalFallback.unshift(entry);
        auditLocalFallback = auditLocalFallback.slice(0, 100);
    } catch (_) {}
    try {
        if (typeof sbClient !== 'undefined' && sbClient && currentUser && currentUser.id) {
            sbClient.from('audit_logs').insert({
                actor_id: currentUser.id,
                actor_name: entry.actor_name,
                action: entry.action,
                details: entry.details
            }).then(({ error }) => {
                if (error) { try { console.warn('Audit log not saved. Run the latest SQL patch.', error.message); } catch (_) {} }
            }).catch(() => {});
        }
    } catch (_) {}
}
window.logAudit = logAudit;

function canUseAdminPanel() {
    return Boolean(typeof currentUser !== 'undefined' && currentUser && currentUser.id && currentUser.role === 'owner');
}
function isStaffUser() {
    return Boolean(typeof currentUser !== 'undefined' && currentUser && currentUser.id && ['owner', 'admin', 'mod', 'jrmod'].includes(currentUser.role));
}

function isBetaTester() {
    return Boolean(typeof currentUser !== 'undefined' && currentUser && currentUser.id && currentUser.role === 'beta');
}
function canUseBetaLab() {
    return isBetaTester() || isStaffUser();
}

function canSeeAppId(id) {
    if (id === 'admin') return canUseAdminPanel();
    if (id === 'reports') return isStaffUser();
    if (id === 'beta') return canUseBetaLab();
    return true;
}

function updatePrivilegedEntries() {
    const founder = canUseAdminPanel();
    const staff = isStaffUser();
    const beta = canUseBetaLab();
    const adminBtn = document.getElementById('home-admin-btn');
    const repBtn = document.getElementById('home-reports-btn');
    const betaBtn = document.getElementById('home-beta-btn');
    if (adminBtn) adminBtn.classList.toggle('hidden', !founder);
    if (repBtn) repBtn.classList.toggle('hidden', !staff);
    if (betaBtn) betaBtn.classList.toggle('hidden', !beta);
    const betaWall = document.getElementById('set-beta-wall');
    if (betaWall) betaWall.classList.toggle('hidden', !isBetaTester());
    if (!staff) {
        const badge = document.getElementById('reports-badge');
        if (badge) badge.classList.add('hidden');
    }
    const sig = `${founder}|${staff}|${beta}`;
    if (sig !== lastPrivSig) {
        lastPrivSig = sig;
        try {
            if (typeof osHomeLayout !== 'undefined' && osHomeLayout && typeof renderHomeLayout === 'function') renderHomeLayout();
            if (typeof filterAppLibrary === 'function') {
                const sp = document.getElementById('spotlight-input');
                filterAppLibrary(sp ? sp.value : '');
            }
            if (typeof renderAppStore === 'function') renderAppStore();
            if (typeof renderFilesApp === 'function') renderFilesApp();
            if (typeof renderStorageSettings === 'function') renderStorageSettings();
        } catch (_) {}
    }
}

function switchAdminTab(tab) {
    playUiTap();
    adminTab = tab;
    ['overview', 'users', 'updatelog', 'release', 'settings', 'credits', 'audit'].forEach(t => {
        const btn = document.getElementById('admin-tab-' + t);
        const view = document.getElementById('admin-view-' + t);
        if (btn) btn.classList.toggle('active', t === tab);
        if (view) view.classList.toggle('hidden', t !== tab);
    });
    renderAdminTab();
}

function renderAdminApp() {
    if (!canUseAdminPanel()) {
        triggerNotification('Admin Panel', 'Only the Founder can open the Admin Panel.', 'admin');
        return;
    }
    renderAdminTab();
}

function renderAdminTab() {
    if (!canUseAdminPanel()) return;
    if (adminTab === 'users') {
        if (adminUsersCache.length === 0) loadAdminUsers();
        else renderAdminUsers();
    } else if (adminTab === 'updatelog') {
        renderAdminUpdateLog();
    } else if (adminTab === 'release') {
        renderAdminRelease();
    } else if (adminTab === 'settings') {
        renderAdminSiteSettings();
    } else if (adminTab === 'credits') {
        renderAdminCredits();
    } else if (adminTab === 'audit') {
        renderAdminAudit();
    } else {
        renderAdminOverview();
    }
}

async function renderAdminOverview() {
    const root = document.getElementById('admin-overview-root');
    if (!root || !canUseAdminPanel()) return;
    root.innerHTML = '<div class="mini-note">Loading overview...</div>';
    try {
        const [u, s, open, resolved, dismissed] = await Promise.all([
            sbClient.from('profiles').select('*', { count: 'exact', head: true }),
            sbClient.from('profiles').select('*', { count: 'exact', head: true }).in('role', ['owner', 'admin', 'mod', 'jrmod']),
            sbClient.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'open'),
            sbClient.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'resolved'),
            sbClient.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'dismissed')
        ]);
        const totalReports = (open.count || 0) + (resolved.count || 0) + (dismissed.count || 0);
        root.innerHTML = `
            <div class="glass-card" style="margin-bottom:14px;background:linear-gradient(135deg,rgba(255,215,0,0.22),rgba(139,92,246,0.22));">
                <div class="dim-text" style="font-size:11px;font-weight:700;letter-spacing:0.6px;">FOUNDER ACCESS</div>
                <h3 style="font-size:21px;margin:4px 0;">Welcome, ${escapeHtml(currentUser.display_name || currentUser.username)}</h3>
                <p class="dim-text">Only the Founder sees this panel. Staff reports are in the Staff Desk app.</p>
            </div>
            <div class="admin-stat-grid">
                <div class="admin-stat"><b>${u.count || 0}</b><span>Users</span></div>
                <div class="admin-stat"><b>${s.count || 0}</b><span>Staff</span></div>
                <div class="admin-stat"><b>${open.count || 0}</b><span>Open Reports</span></div>
                <div class="admin-stat"><b>${totalReports}</b><span>All Reports</span></div>
            </div>
            <div class="glass-list">
                <button class="list-row" onclick="switchAdminTab('users')"><span class="row-left">Manage Users</span><span class="row-arrow">XP, Z-credits, items, roles ›</span></button>
                <button class="list-row" onclick="switchAdminTab('updatelog')"><span class="row-left">Update Log &amp; Version</span><span class="row-arrow">Post changes, set version ›</span></button>
                <button class="list-row" onclick="switchAdminTab('release')"><span class="row-left">Release Update</span><span class="row-arrow">Push to everyone, notify refresh ›</span></button>
                <button class="list-row" onclick="switchAdminTab('settings')"><span class="row-left">Site Settings</span><span class="row-arrow">Channels, DMs, shop ›</span></button>
                <button class="list-row" onclick="switchAdminTab('credits')"><span class="row-left">Credits Page</span><span class="row-arrow">Add people, photos, profile links ›</span></button>
                <button class="list-row" onclick="switchAdminTab('audit')"><span class="row-left">Audit Log</span><span class="row-arrow">Who did what ›</span></button>
                <button class="list-row" onclick="openApp('reports')"><span class="row-left">Open Staff Desk</span><span class="row-arrow">Reports, mute, ban ›</span></button>
            </div>
            <div class="settings-group-title">FOUNDER POWERS</div>
            <div class="glass-card"><p class="dim-text" style="text-align:left;line-height:1.7;">• Give or take XP and Z-credits for any user. They get it right away.<br>• Grant frames, username colors, chat text colors and level-up styles.<br>• Set any role (Admin, Mod, Jr Mod, Beta Tester, Member).<br>• Increase or lower any user's zCloud storage.<br>• Add or remove profile badges for any user.<br>• Reset a user's quests.<br>• Add update log entries and change the version shown on the site.<br>• Release updates so everyone gets a Refresh to Update prompt.<br>• Change site settings like channels, DMs and the shop.<br>• Edit the Credits page and link people's profiles.<br>• Read the audit log.<br>• Handle reports, temp or perma mute, temp or perma ban and warnings in the Staff Desk.</p></div>
        `;
    } catch (_) {
        root.innerHTML = '<div class="glass-card"><p class="dim-text">Could not load the overview. Run the latest SQL script first.</p></div>';
    }
}

async function loadAdminUsers() {
    if (!canUseAdminPanel()) return;
    const root = document.getElementById('admin-users-root');
    if (root) root.innerHTML = '<div class="mini-note">Loading users...</div>';
    let { data, error } = await sbClient
        .from('profiles')
        .select('id, username, display_name, role, xp, z_credits, owned_items, avatar_preset, frame, avatar_url')
        .order('username', { ascending: true })
        .limit(200);
    if (error) {
        const fallbackSets = [
            'id, username, display_name, role, xp, z_credits',
            'id, username, display_name, role',
            'id, username, display_name'
        ];
        for (const cols of fallbackSets) {
            const legacy = await sbClient.from('profiles').select(cols).order('username', { ascending: true }).limit(200);
            if (!legacy.error) { data = legacy.data; error = null; break; }
            error = legacy.error;
        }
    }
    if (error) {
        if (root) root.innerHTML = '<div class="glass-card"><p class="dim-text">Could not load users. Run the latest SQL script first.</p></div>';
        return;
    }
    adminUsersCache = data || [];
    try {
        const extra = await sbClient.from('profiles').select('id, storage_gb, custom_badges').limit(200);
        if (!extra.error && Array.isArray(extra.data)) {
            const map = {};
            extra.data.forEach(x => { map[x.id] = x; });
            adminUsersCache.forEach(u => {
                const x = map[u.id] || {};
                u.storage_gb = x.storage_gb == null ? 20 : Number(x.storage_gb);
                u.custom_badges = Array.isArray(x.custom_badges) ? x.custom_badges : [];
            });
        }
    } catch (_) {}
    adminUsersCache.forEach(u => {
        if (u.storage_gb == null) u.storage_gb = 20;
        if (!Array.isArray(u.custom_badges)) u.custom_badges = [];
    });
    if (adminSelectedUserId && !adminUsersCache.some(u => u.id === adminSelectedUserId)) adminSelectedUserId = null;
    renderAdminUsers();
}

function searchAdminUsers(term) {
    adminSearchTerm = term || '';
    const list = document.getElementById('admin-users-list');
    if (list) list.innerHTML = adminUsersListHtml();
}

function selectAdminUser(id) {
    adminSelectedUserId = id;
    playUiTap();
    renderAdminUsers();
}

function adminUsersListHtml() {
    const q = adminSearchTerm.trim().toLowerCase();
    const list = adminUsersCache.filter(u => !q || (u.username || '').toLowerCase().includes(q) || (u.display_name || '').toLowerCase().includes(q));
    if (!list.length) return '<div class="mini-note" style="padding:10px 12px;">No users found.</div>';
    return list.map(u => {
        const name = u.display_name || u.username || 'User';
        const li = levelInfo(u.xp || 0);
        const selected = u.id === adminSelectedUserId ? 'selected' : '';
        return `<button class="list-row admin-user-row ${selected}" onclick="selectAdminUser('${u.id}')">
            <span class="row-left">
                <span class="profile-avatar ${safeFrame(u.frame || u.avatar_preset)}${u.avatar_url ? ' has-pfp' : ''}" style="width:32px;height:32px;font-size:13px;${u.avatar_url ? 'background-image:url(' + escapeHtml(u.avatar_url) + ');' : ''}">${u.avatar_url ? '' : escapeHtml(String(name)[0].toUpperCase())}</span>
                <span><b>${escapeHtml(name)}</b><br><span class="mini-note">@${escapeHtml(u.username || 'user')} • Lv ${li.level} • ${u.z_credits ?? 0} Z</span></span>
            </span>
            ${roleChipHtml(u.role || 'member')}
        </button>`;
    }).join('');
}

function adminUserPanelHtml(u) {
    const name = u.display_name || u.username || 'User';
    const li = levelInfo(u.xp || 0);
    const itemOptions = [
        ...FRAME_ITEMS.map(i => ({ key: ownedKey('frame', i.id), label: `${i.name} (Frame)` })),
        ...NAME_COLOR_ITEMS.filter(i => i.id !== 'default').map(i => ({ key: ownedKey('name', i.id), label: `${i.name} (Name Color)` })),
        ...TEXT_COLOR_ITEMS.filter(i => i.id !== 'default').map(i => ({ key: ownedKey('text', i.id), label: `${i.name} (Chat Text)` })),
        ...LEVELUP_ITEMS.filter(i => i.id !== 'gold').map(i => ({ key: ownedKey('levelup', i.id), label: `${i.name} (Level-Up Style)` }))
    ];
    const roleOpts = ['admin', 'mod', 'jrmod', 'beta', 'member'];
    return `
    <div class="glass-card" style="display:flex;flex-direction:column;gap:10px;text-align:left;">
        <div class="row-left" style="gap:10px;">
            <div class="profile-avatar ${safeFrame(u.frame || u.avatar_preset)}${u.avatar_url ? ' has-pfp' : ''}" style="width:48px;height:48px;font-size:19px;${u.avatar_url ? 'background-image:url(' + escapeHtml(u.avatar_url) + ');' : ''}">${u.avatar_url ? '' : escapeHtml(String(name)[0].toUpperCase())}</div>
            <div>
                <div style="font-weight:800;font-size:16px;">${escapeHtml(name)}</div>
                <div class="mini-note">@${escapeHtml(u.username || 'user')} • Lv ${li.level} • ${(Number(u.xp) || 0).toLocaleString()} XP • ${u.z_credits ?? 0} Z</div>
            </div>
        </div>
        <div class="chip-row">${roleChipHtml(u.role || 'member')}<button class="ios-link-btn" onclick="closeApp(); openUserProfile('${u.id}')">Open Profile</button></div>
        <div class="settings-group-title" style="margin:4px 0 0;">GIVE REWARDS</div>
        <div class="admin-form-row">
            <input type="number" class="ios-input" id="admin-xp-amount" placeholder="XP (e.g. 500)" min="-100000" max="100000">
            <input type="number" class="ios-input" id="admin-z-amount" placeholder="Z-credits (e.g. 250)" min="-1000000" max="1000000">
        </div>
        <button class="ios-btn full" onclick="adminGive('${u.id}')">Give XP &amp; Z-credits</button>
        <div class="settings-group-title" style="margin:4px 0 0;">GRANT AN ITEM</div>
        <select class="ios-input" id="admin-item-select">${itemOptions.map(o => `<option value="${o.key}">${escapeHtml(o.label)}</option>`).join('')}</select>
        <button class="ios-btn secondary full" onclick="adminGrantItem('${u.id}')">Grant Item</button>
        <div class="settings-group-title" style="margin:4px 0 0;">ZCLOUD STORAGE</div>
        <div class="mini-note">Current plan: <b>${formatStorageSize(Number(u.storage_gb) || 20)}</b>. Raise or lower the limit for this user. It saves to their account.</div>
        <div class="admin-storage-row">
            <input type="number" class="ios-input" id="admin-storage-gb" min="20" max="102400" step="10" value="${Number(u.storage_gb) || 20}">
            <button class="ios-btn secondary" onclick="adminSetStorage('${u.id}')">Set (GB)</button>
        </div>
        <div class="admin-gb-presets">${[20, 50, 100, 250, 500, 1024, 2048, 3072, 5120, 10240].map(g => `<button onclick="adminQuickStorage('${u.id}', ${g})">${formatStorageSize(g)}</button>`).join('')}</div>
        <div class="settings-group-title" style="margin:4px 0 0;">BADGES</div>
        <div class="mini-note">Tap a badge to add or remove it. Changes show on the user's profile.</div>
        <div class="admin-badge-grid">${BADGE_CATALOG.map(b => {
            const on = Array.isArray(u.custom_badges) && u.custom_badges.includes(b.key);
            return `<button class="admin-badge-toggle ${on ? 'on' : ''}" onclick="adminToggleBadge('${u.id}','${b.key}')">${b.ico}${escapeHtml(b.label)}${on ? ' ✓' : ''}</button>`;
        }).join('')}</div>
        <div class="settings-group-title" style="margin:4px 0 0;">ROLE &amp; QUESTS</div>
        ${u.role === 'owner' ? '<div class="mini-note">The Founder role cannot be changed.</div>' : `<select class="ios-input" id="admin-role-select">${roleOpts.map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${ROLE_INFO[r].label}</option>`).join('')}</select><button class="ios-btn secondary full" onclick="adminSetRole('${u.id}')">Set Role</button>`}
        <button class="ios-btn warn full" onclick="adminResetQuests('${u.id}')">Reset Quests</button>
    </div>`;
}

async function adminSetStorage(targetId, gbOverride) {
    if (!canUseAdminPanel() || !currentUser) return;
    const raw = gbOverride != null ? gbOverride : document.getElementById('admin-storage-gb')?.value;
    const gb = Math.floor(Number(raw) || 0);
    if (gb < 20) {
        triggerNotification('Admin Panel', 'Storage must be at least 20 GB.', 'admin');
        return;
    }
    playUiTap();
    let ok = false;
    let errMsg = '';
    try {
        const rpc = await sbClient.rpc('owner_set_storage', { p_target: targetId, p_gb: gb });
        if (!rpc.error) ok = true;
        else errMsg = rpc.error.message || '';
    } catch (e) { errMsg = e.message || ''; }
    if (!ok) {
        const upd = await sbClient.from('profiles').update({ storage_gb: gb }).eq('id', targetId).select('id, storage_gb');
        if (!upd.error && Array.isArray(upd.data) && upd.data.length) ok = true;
        else errMsg = upd.error ? (upd.error.message || errMsg) : 'The account was not changed. Run the latest SQL script in Supabase.';
    }
    if (!ok) {
        triggerNotification('Admin Panel', `Could not set storage. ${errMsg || 'Run the latest SQL script in Supabase.'}`, 'admin');
        return;
    }
    const u = adminUsersCache.find(x => x.id === targetId);
    if (u) u.storage_gb = gb;
    if (targetId === currentUser.id) {
        currentUser.storage_gb = gb;
        persistProfile();
        if (typeof renderStorageSettings === 'function') renderStorageSettings();
        if (typeof renderStorageSummary === 'function') renderStorageSummary();
    } else {
        sendProfileEvent(targetId, { kind: 'founder', storage_gb: gb });
    }
                logAudit('Storage', `Set storage for ${u ? '@' + u.username : targetId} to ${formatStorageSize(gb)}`);
    triggerNotification('Admin Panel', `Storage set to ${formatStorageSize(gb)}.`, 'admin');
    renderAdminUsers();
}

function adminQuickStorage(targetId, gb) { adminSetStorage(targetId, gb); }

async function adminToggleBadge(targetId, key) {
    if (!canUseAdminPanel() || !currentUser) return;
    const def = BADGE_CATALOG.find(b => b.key === key);
    if (!def) return;
    const u = adminUsersCache.find(x => x.id === targetId);
    let cur = Array.isArray(u?.custom_badges) ? u.custom_badges.slice() : [];
    try {
        const fresh = await sbClient.from('profiles').select('custom_badges').eq('id', targetId).maybeSingle();
        if (!fresh.error && fresh.data && Array.isArray(fresh.data.custom_badges)) cur = fresh.data.custom_badges.slice();
    } catch (_) {}
    const has = cur.includes(key);
    const next = has ? cur.filter(k => k !== key) : cur.concat([key]);
    playUiTap();
    let ok = false;
    let errMsg = '';
    try {
        const rpc = await sbClient.rpc('owner_set_badges', { p_target: targetId, p_badges: next });
        if (!rpc.error) ok = true;
        else errMsg = rpc.error.message || '';
    } catch (e) { errMsg = e.message || ''; }
    if (!ok) {
        const upd = await sbClient.from('profiles').update({ custom_badges: next }).eq('id', targetId).select('id, custom_badges');
        if (!upd.error && Array.isArray(upd.data) && upd.data.length) ok = true;
        else errMsg = upd.error ? (upd.error.message || errMsg) : 'The account was not changed. Run the latest SQL script in Supabase.';
    }
    if (!ok) {
        triggerNotification('Admin Panel', `Could not update badges. ${errMsg || 'Run the latest SQL script in Supabase.'}`, 'admin');
        return;
    }
    if (u) u.custom_badges = next;
    if (targetId === currentUser.id) {
        currentUser.custom_badges = next;
        if (typeof refreshOwnIdentityUI === 'function') refreshOwnIdentityUI();
        if (typeof renderProfileAppIfOpen === 'function') renderProfileAppIfOpen();
    } else {
        sendProfileEvent(targetId, { kind: 'founder', custom_badges: next });
        refreshCachedUserProfile(targetId, { custom_badges: next });
    }
    logAudit('Badges', `${def.label} ${has ? 'removed from' : 'added to'} ${u ? '@' + u.username : targetId}`);
    triggerNotification('Admin Panel', `${def.label} ${has ? 'removed' : 'added'}.`, 'admin');
    renderAdminUsers();
}

function renderAdminUsers() {
    const root = document.getElementById('admin-users-root');
    if (!root || !canUseAdminPanel()) return;
    const sel = adminUsersCache.find(u => u.id === adminSelectedUserId);
    root.innerHTML = `
        <div class="glass-card" style="padding:12px;margin-bottom:12px;">
            <input class="ios-input" id="admin-user-search" placeholder="Search users..." value="${escapeHtml(adminSearchTerm)}" oninput="searchAdminUsers(this.value)">
        </div>
        <div class="glass-list">${adminUsersListHtml()}</div>
        ${sel ? adminUserPanelHtml(sel) : '<div class="glass-card"><p class="dim-text">Pick a user above to give rewards, items, or roles.</p></div>'}
    `;
}

async function adminGive(targetId) {
    if (!canUseAdminPanel() || !currentUser) return;
    const xp = parseInt(document.getElementById('admin-xp-amount')?.value || '0', 10) || 0;
    const z = parseInt(document.getElementById('admin-z-amount')?.value || '0', 10) || 0;
    if (!xp && !z) {
        triggerNotification('Admin Panel', 'Enter an XP or Z-credit amount first.', 'admin');
        return;
    }
    playUiTap();
    const { data, error } = await sbClient.rpc('owner_give_rewards', { p_target: targetId, p_xp: xp, p_credits: z });
    if (error) {
        triggerNotification('Admin Panel', error.message || 'Could not give rewards.', 'admin');
        return;
    }
    const u = adminUsersCache.find(x => x.id === targetId);
    const nextXp = data && data.xp != null ? Number(data.xp) : Math.max(0, (Number(u?.xp) || 0) + xp);
    const nextZ = data && data.z_credits != null ? Number(data.z_credits) : Math.max(0, (Number(u?.z_credits) || 0) + z);
    if (u) {
        u.xp = nextXp;
        u.z_credits = nextZ;
    }
    if (targetId === currentUser.id) {
        const before = levelInfo(currentUser.xp).level;
        currentUser.xp = nextXp;
        currentUser.z_credits = nextZ;
        const after = levelInfo(currentUser.xp).level;
        if (after > before) await handleLevelUp(before, after);
        else { refreshOwnIdentityUI(); persistProfile(); }
    } else {
        sendProfileEvent(targetId, { kind: 'founder', xp: nextXp, z_credits: nextZ });
    }
    logAudit('Give rewards', `Gave ${xp} XP and ${z} Z-credits to ${u ? '@' + u.username : targetId}`);
    triggerNotification('Admin Panel', `Gave ${xp} XP and ${z} Z-credits.`, 'admin');
    renderAdminUsers();
}

async function adminGrantItem(targetId) {
    if (!canUseAdminPanel() || !currentUser) return;
    const itemKey = document.getElementById('admin-item-select')?.value;
    if (!itemKey) return;
    playUiTap();
    const { data, error } = await sbClient.rpc('owner_grant_item', { p_target: targetId, p_item: itemKey });
    if (error) {
        triggerNotification('Admin Panel', error.message || 'Could not grant the item.', 'admin');
        return;
    }
    const u = adminUsersCache.find(x => x.id === targetId);
    if (u && Array.isArray(data)) u.owned_items = data;
    if (targetId === currentUser.id && Array.isArray(data)) {
        currentUser.owned_items = data;
        refreshOwnIdentityUI();
        renderShopIfOpen();
    } else if (Array.isArray(data)) {
        sendProfileEvent(targetId, { kind: 'founder', owned_items: data });
    }
    const it = findItem(itemKey);
    logAudit('Grant item', `Granted ${it ? it.name : itemKey} to ${u ? '@' + u.username : targetId}`);
    triggerNotification('Admin Panel', `Granted ${it ? it.name : itemKey} to the user.`, 'admin');
    renderAdminUsers();
}

async function adminSetRole(targetId) {
    if (!canUseAdminPanel() || !currentUser) return;
    const role = document.getElementById('admin-role-select')?.value;
    if (!role || !ROLE_INFO[role]) return;
    playUiTap();
    const { error } = await sbClient.rpc('set_user_role', { p_target: targetId, p_role: role });
    if (error) {
        triggerNotification('Admin Panel', error.message || 'Could not change the role.', 'admin');
        return;
    }
    const u = adminUsersCache.find(x => x.id === targetId);
    if (u) {
        u.role = role;
        logActivity('role', `Changed @${u.username} to ${ROLE_INFO[role].label}`);
    }
    if (typeof directoryUsers !== 'undefined' && Array.isArray(directoryUsers)) {
        const du = directoryUsers.find(x => x.id === targetId);
        if (du) du.role = role;
    }
    if (targetId !== currentUser.id) sendProfileEvent(targetId, { kind: 'founder', role });
    logAudit('Set role', `Set ${u ? '@' + u.username : targetId} to ${ROLE_INFO[role].label}`);
    triggerNotification('Admin Panel', `Role set to ${ROLE_INFO[role].label}.`, 'admin');
    renderAdminUsers();
}

async function adminResetQuests(targetId) {
    if (!canUseAdminPanel() || !currentUser) return;
    if (!(await uiConfirm({ title: 'Reset Quests', message: 'Clear all quest progress for this user?', okText: 'Reset', danger: true }))) return;
    playUiTap();
    const { error } = await sbClient.rpc('owner_reset_quests', { p_target: targetId });
    if (error) {
        triggerNotification('Admin Panel', error.message || 'Could not reset quests.', 'admin');
        return;
    }
    if (targetId === currentUser.id) {
        currentUser.quests = normalizeQuestState({});
        persistProfile();
        refreshOwnIdentityUI();
        renderQuestsIfOpen();
    }
    logAudit('Reset quests', `Cleared quest progress for ${targetId}`);
    triggerNotification('Admin Panel', 'Quest progress cleared.', 'admin');
    renderAdminUsers();
}

async function renderAdminUpdateLog() {
    const root = document.getElementById('admin-updatelog-root');
    if (!root || !canUseAdminPanel()) return;
    const U = window.ZynkUpdates;
    if (!U) {
        root.innerHTML = '<div class="glass-card"><p class="dim-text">Update Log is not ready. Refresh the app and try again.</p></div>';
        return;
    }
    if (typeof U.refresh === 'function') { try { await U.refresh(); } catch (_) {} }
    const current = U.version;
    const entries = U.entries;
    const icons = U.icons || ['fi-rr-sparkles'];
    root.innerHTML = `
        <div class="glass-card" style="margin-bottom:14px;text-align:left;">
            <div class="settings-group-title" style="margin:0 0 8px;">SITE VERSION</div>
            <p class="dim-text" style="margin-bottom:10px;">This version shows on the About page, Settings and the update log for every user. Current: <b>ZynkOS ${escapeHtml(current)}</b>.</p>
            <div class="admin-storage-row">
                <input class="ios-input" id="admin-site-version" placeholder="e.g. 2.8.1" value="${escapeHtml(current)}" autocomplete="off" maxlength="12">
                <button class="ios-btn secondary" onclick="adminSaveSiteVersion()">Save Version</button>
            </div>
        </div>
        <div class="glass-card" style="margin-bottom:14px;text-align:left;">
            <div class="settings-group-title" style="margin:0 0 8px;">ADD UPDATE LOG ENTRY</div>
            <div class="admin-log-form">
                <input class="ios-input" id="admin-log-title" placeholder="Title (e.g. New game mode)" maxlength="80" autocomplete="off">
                <textarea class="ios-input ios-textarea" id="admin-log-text" placeholder="What changed? This shows in the update log popup." maxlength="900" style="min-height:96px;"></textarea>
                <div class="admin-storage-row">
                    <input class="ios-input" id="admin-log-version" placeholder="Version (e.g. ${escapeHtml(current)})" value="${escapeHtml(current)}" maxlength="12" autocomplete="off">
                    <select class="ios-input" id="admin-log-icon">${icons.map(ic => `<option value="${ic}">${ic.replace('fi-rr-', '')}</option>`).join('')}</select>
                </div>
                <button class="ios-btn full" onclick="adminAddLogEntry()">Add to Update Log</button>
                <div class="mini-note">Entries save to the site for all users. If the latest supabase-setup.sql is not run yet, they save on this device only and you get an error message.</div>
            </div>
        </div>
        <div class="settings-group-title">FOUNDER UPDATE LOG ENTRIES (${entries.length})</div>
        <div class="glass-list">${entries.length ? entries.map(e => `<div class="list-row dim admin-log-row"><span class="row-left" style="align-items:flex-start;"><span><b>${escapeHtml(e.title)}</b> <span class="mini-note">${e.version ? 'ZynkOS ' + escapeHtml(e.version) + ' • ' : ''}${escapeHtml(e.date || '')}</span><br><span class="mini-note">${escapeHtml(e.text)}</span></span></span><button class="ios-link-btn admin-log-del" onclick="adminRemoveLogEntry('${escapeHtml(String(e.id))}')">Remove</button></div>`).join('') : '<div class="list-row dim"><span>No Founder entries yet. The built-in update log still shows.</span></div>'}</div>`;
}

async function adminSaveSiteVersion() {
    if (!canUseAdminPanel()) return;
    const input = document.getElementById('admin-site-version');
    const U = window.ZynkUpdates;
    if (!U) return;
    playUiTap();
    const r = await U.setVersion(input ? input.value : '');
    if (!r.ok) {
        triggerNotification('Admin Panel', r.message || 'Could not save the version.', 'admin');
        return;
    }
    if (typeof renderAboutDevice === 'function') renderAboutDevice();
    logAudit('Site version', 'Changed site version to ' + (input ? input.value : ''));
    triggerNotification('Admin Panel', 'Site version saved for all users.', 'admin');
    renderAdminUpdateLog();
}

async function adminAddLogEntry() {
    if (!canUseAdminPanel()) return;
    const U = window.ZynkUpdates;
    if (!U) return;
    const title = document.getElementById('admin-log-title')?.value || '';
    const text = document.getElementById('admin-log-text')?.value || '';
    const version = document.getElementById('admin-log-version')?.value || '';
    const icon = document.getElementById('admin-log-icon')?.value || 'fi-rr-sparkles';
    playUiTap();
    const r = await U.addEntry({ title, text, version, icon });
    if (!r.ok) {
        triggerNotification('Admin Panel', r.message || 'Could not add the entry.', 'admin');
        return;
    }
    logAudit('Update log', 'Added entry: ' + title);
    triggerNotification('Admin Panel', r.shared ? 'Update log entry added for all users.' : ('Entry saved on this device only. ' + (r.message || 'Run the latest supabase-setup.sql in Supabase.')), 'admin');
    renderAdminUpdateLog();
}

async function adminRemoveLogEntry(id) {
    if (!canUseAdminPanel()) return;
    const U = window.ZynkUpdates;
    if (!U) return;
    playUiTap();
    const r = await U.removeEntry(id);
    logAudit('Update log', 'Removed entry ' + id);
    triggerNotification('Admin Panel', r.shared ? 'Entry removed for all users.' : ('Entry removed on this device only. ' + (r.message || '')), 'admin');
    renderAdminUpdateLog();
}

function adminNextVersionGuess(v) {
    const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v || ''));
    if (!m) return String(v || '2.9.1');
    return m[1] + '.' + m[2] + '.' + (Number(m[3]) + 1);
}

async function renderAdminRelease() {
    const root = document.getElementById('admin-release-root');
    if (!root || !canUseAdminPanel()) return;
    const U = window.ZynkUpdates;
    if (!U) { root.innerHTML = '<div class="glass-card"><p class="dim-text">Update tools are not ready. Refresh the app and try again.</p></div>'; return; }
    if (typeof U.refresh === 'function') { try { await U.refresh(); } catch (_) {} }
    const current = U.version;
    const rel = U.release || null;
    let pending = null;
    try { pending = JSON.parse(localStorage.getItem('zynkos_release_pending') || 'null'); } catch (_) {}
    const fmt = (iso) => { try { return new Date(iso).toLocaleString(); } catch (_) { return ''; } };
    root.innerHTML = `
        <div class="glass-card release-hero" style="margin-bottom:14px;text-align:left;">
            <div class="settings-group-title" style="margin:0 0 6px;">RELEASE GATE</div>
            <p class="dim-text" style="line-height:1.7;">GitHub commits no longer change the live site for signed-in users right away. The service worker keeps the last released build. When every file is ready, hit <b>Release Update</b>. It bumps the version, writes the update log, and everyone signed in gets a glass prompt and a <b>Refresh to Update</b> banner.</p>
            <div class="release-meta">
                <div><span>Live version</span><b>ZynkOS ${escapeHtml(current)}</b></div>
                <div><span>Last release</span><b>${rel && rel.at ? escapeHtml(fmt(rel.at)) : 'Not released yet'}</b></div>
            </div>
            ${pending ? `<div class="release-pending"><i class="fi fi-rr-bell"></i> This device has a pending update: <b>ZynkOS ${escapeHtml(pending.version || '')}</b>. <button class="ios-link-btn" onclick="applySiteRelease()">Refresh now</button></div>` : ''}
        </div>
        <div class="glass-card" style="margin-bottom:14px;text-align:left;">
            <div class="settings-group-title" style="margin:0 0 8px;">RELEASE A NEW UPDATE</div>
            <div class="admin-log-form">
                <input class="ios-input" id="admin-release-version" placeholder="New version (e.g. ${escapeHtml(adminNextVersionGuess(current))})" value="${escapeHtml(current)}" maxlength="12" autocomplete="off">
                <input class="ios-input" id="admin-release-title" placeholder="Release title (e.g. ZynkOS 2.9.1 update)" maxlength="80" autocomplete="off">
                <textarea class="ios-input ios-textarea" id="admin-release-notes" placeholder="What should everyone know? This shows in the refresh prompt and the update log." maxlength="900" style="min-height:96px;"></textarea>
                <label class="release-check"><input type="checkbox" id="admin-release-log" checked> Also add this to the Update Log</label>
                <button class="ios-btn full" onclick="adminReleaseUpdate()"><i class="fi fi-rr-rocket"></i> Release Update</button>
                <div class="mini-note">Everyone signed in gets a prompt right away. Anyone who is offline gets it on their next open. If the latest SQL patch is not run yet, the release cannot save.</div>
            </div>
        </div>
        <div class="glass-card" style="text-align:left;">
            <div class="settings-group-title" style="margin:0 0 8px;">RE-SEND REFRESH PROMPT</div>
            <p class="dim-text" style="margin-bottom:10px;">Send the Refresh to Update prompt again for the current release. Good if someone missed it.</p>
            <button class="ios-btn secondary full" onclick="adminResendReleasePrompt()"><i class="fi fi-rr-bell"></i> Notify Everyone to Refresh</button>
        </div>`;
}

async function adminReleaseUpdate() {
    if (!canUseAdminPanel()) return;
    const U = window.ZynkUpdates;
    if (!U) return;
    const version = (document.getElementById('admin-release-version')?.value || '').trim();
    const title = (document.getElementById('admin-release-title')?.value || '').trim();
    const notes = (document.getElementById('admin-release-notes')?.value || '').trim();
    const logEntry = Boolean(document.getElementById('admin-release-log')?.checked);
    if (!version) { triggerNotification('Release', 'Enter the new version first.', 'admin'); return; }
    const ok = await uiConfirm({ title: 'Release Update', message: `Release ZynkOS ${version} to everyone now? Everyone signed in will get a Refresh to Update prompt.`, okText: 'Release Update' });
    if (!ok) return;
    playUiTap();
    const r = await U.releaseUpdate({ version: version, title: title, notes: notes, logEntry: logEntry });
    if (!r.ok) {
        triggerNotification('Release', r.message || 'Could not release the update.', 'admin');
        return;
    }
    logAudit('Release update', `Released ZynkOS ${version}`);
    triggerNotification('Release', `ZynkOS ${version} released. Everyone was notified to refresh.`, 'admin');
    renderAdminRelease();
}

async function adminResendReleasePrompt() {
    if (!canUseAdminPanel()) return;
    const U = window.ZynkUpdates;
    if (!U) return;
    const rel = U.release || { id: U.version + '-manual-' + Date.now(), version: U.version, title: 'ZynkOS ' + U.version + ' is ready', notes: 'Refresh to load the newest build.', at: new Date().toISOString() };
    const info = Object.assign({}, rel, { id: rel.id || (U.version + '-manual-' + Date.now()) });
    playUiTap();
    try { if (typeof U.notifyRelease === 'function') await U.notifyRelease(info); } catch (_) {}
    logAudit('Release prompt', `Re-sent refresh prompt for ZynkOS ${info.version || U.version}`);
    triggerNotification('Release', 'Sent the Refresh to Update prompt to everyone signed in.', 'admin');
}

async function renderAdminSiteSettings() {
    const root = document.getElementById('admin-settings-root');
    if (!root || !canUseAdminPanel()) return;
    const U = window.ZynkUpdates;
    if (!U) { root.innerHTML = '<div class="glass-card"><p class="dim-text">Settings are not ready. Refresh and try again.</p></div>'; return; }
    const st = U.settings || {};
    const ch = st.channels || {};
    const toggle = (id, label, desc, on) => `<button class="list-row admin-setting-row" onclick="adminToggleSetting('${id}')"><span class="row-left"><span><b style="font-weight:600;">${label}</b><br><span class="mini-note">${desc}</span></span></span><span class="toggle-pill ${on ? 'on' : ''}"></span></button>`;
    root.innerHTML = `
        <div class="glass-card" style="margin-bottom:14px;text-align:left;">
            <div class="settings-group-title" style="margin:0 0 6px;">SITE SETTINGS</div>
            <p class="dim-text" style="line-height:1.7;">These settings apply to every account right away after you save. Turn a channel off and it hides from the chat list and stops new messages. DMs and the Cosmetics Shop can also be switched off.</p>
        </div>
        <div class="settings-group-title">PUBLIC CHANNELS</div>
        <div class="glass-list">
            ${toggle('ch:announcements', '# announcements', 'Staff announcements channel', ch.announcements !== false)}
            ${toggle('ch:general', '# general', 'Main public chat channel', ch.general !== false)}
            ${toggle('ch:off-topic', '# off-topic', 'Random talk channel', ch['off-topic'] !== false)}
        </div>
        <div class="settings-group-title">FEATURES</div>
        <div class="glass-list">
            ${toggle('dms', 'Direct Messages', 'Let people send private DMs', st.dms !== false)}
            ${toggle('shop', 'Cosmetics Shop', 'Show and sell cosmetics in the shop', st.shop !== false)}
            ${toggle('mail', 'ZynkMail', 'Mail sending label for the site', st.mail !== false)}
        </div>
        <button class="ios-btn full" style="margin-top:14px;" onclick="adminSaveSiteSettings()"><i class="fi fi-rr-check"></i> Save Site Settings</button>
        <div class="mini-note" style="margin-top:10px;text-align:left;">Saved settings reach every signed-in user right away, and everyone else on next load.</div>`;
}

let adminSettingsDraft = null;
async function adminToggleSetting(key) {
    if (!canUseAdminPanel()) return;
    const U = window.ZynkUpdates;
    if (!U) return;
    if (!adminSettingsDraft) {
        const st = U.settings || {};
        adminSettingsDraft = { channels: Object.assign({}, st.channels || {}), dms: st.dms !== false, shop: st.shop !== false, mail: st.mail !== false };
    }
    playUiTap();
    if (key.startsWith('ch:')) {
        const c = key.slice(3);
        adminSettingsDraft.channels[c] = adminSettingsDraft.channels[c] === false;
    } else {
        adminSettingsDraft[key] = adminSettingsDraft[key] === false;
    }
    renderAdminSettingsDraft();
}
function renderAdminSettingsDraft() {
    const root = document.getElementById('admin-settings-root');
    if (!root || !adminSettingsDraft) return;
    const st = adminSettingsDraft;
    const ch = st.channels;
    const pill = (on) => `<span class="toggle-pill ${on ? 'on' : ''}"></span>`;
    root.querySelectorAll('.admin-setting-row').forEach(btn => {
        const id = btn.getAttribute('onclick') || '';
        let on = false;
        if (id.includes("'ch:announcements'")) on = ch.announcements !== false;
        else if (id.includes("'ch:general'")) on = ch.general !== false;
        else if (id.includes("'ch:off-topic'")) on = ch['off-topic'] !== false;
        else if (id.includes("'dms'")) on = st.dms !== false;
        else if (id.includes("'shop'")) on = st.shop !== false;
        else if (id.includes("'mail'")) on = st.mail !== false;
        const t = btn.querySelector('.toggle-pill');
        if (t) t.className = 'toggle-pill' + (on ? ' on' : '');
    });
}
async function adminSaveSiteSettings() {
    if (!canUseAdminPanel()) return;
    const U = window.ZynkUpdates;
    if (!U) return;
    playUiTap();
    const st = adminSettingsDraft || U.settings || {};
    const r = await U.saveSettings(st);
    if (!r.ok) { triggerNotification('Site Settings', r.message || 'Could not save settings.', 'admin'); return; }
    adminSettingsDraft = null;
    logAudit('Site settings', 'Updated site settings');
    triggerNotification('Site Settings', 'Saved for everyone.', 'admin');
    renderAdminSiteSettings();
}

let adminCreditImageData = '';
let adminEditingCreditId = null;
async function renderAdminCredits() {
    const root = document.getElementById('admin-credits-root');
    if (!root || !canUseAdminPanel()) return;
    let rows = [];
    let loadErr = '';
    try {
        if (typeof sbClient !== 'undefined' && sbClient) {
            const r = await sbClient.from('site_credits').select('id, name, role_text, description, image_url, profile_user_id, profile_username, sort_order').order('sort_order', { ascending: true }).order('created_at', { ascending: true });
            if (!r.error) rows = Array.isArray(r.data) ? r.data : [];
            else loadErr = r.error.message || '';
        }
    } catch (e) { loadErr = (e && e.message) || ''; }
    const editing = adminEditingCreditId ? rows.find(x => x.id === adminEditingCreditId) : null;
    const ev = editing || {};
    const imgHtml = adminCreditImageData ? `<img class="credit-img" src="${adminCreditImageData}" alt="Credit photo">` : (ev.image_url ? `<img class="credit-img" src="${escapeHtml(ev.image_url)}" alt="Credit photo">` : '<div class="credit-img credit-img-fallback">?</div>');
    root.innerHTML = `
        <div class="glass-card" style="margin-bottom:14px;text-align:left;">
            <div class="settings-group-title" style="margin:0 0 6px;">${editing ? 'EDIT CREDIT' : 'ADD A PERSON TO THE CREDITS PAGE'}</div>
            <div class="credit-form">
                <div class="credit-img-preview" id="admin-credit-img-preview">${imgHtml}</div>
                <input class="ios-input" id="admin-credit-name" placeholder="Name" maxlength="60" value="${escapeHtml(ev.name || '')}" autocomplete="off">
                <input class="ios-input" id="admin-credit-role" placeholder="Role (e.g. Main Developer)" maxlength="60" value="${escapeHtml(ev.role_text || '')}" autocomplete="off">
                <textarea class="ios-input ios-textarea" id="admin-credit-desc" placeholder="What did they do? (description)" maxlength="400" style="min-height:80px;">${escapeHtml(ev.description || '')}</textarea>
                <input class="ios-input" id="admin-credit-username" placeholder="Link profile (ZynkOS username, optional)" maxlength="40" value="${escapeHtml(ev.profile_username || '')}" autocomplete="off">
                <label class="ios-btn secondary full" style="cursor:pointer;"><i class="fi fi-rr-upload"></i> Upload Photo<input type="file" id="admin-credit-img-file" accept="image/*" class="hidden" onchange="adminCreditImageFile(event)"></label>
                <div class="admin-form-row">
                    <button class="ios-btn" onclick="adminSaveCredit()">${editing ? 'Save Changes' : 'Add Credit'}</button>
                    ${editing || adminCreditImageData ? '<button class="ios-btn secondary" onclick="adminResetCreditForm()">Cancel</button>' : ''}
                </div>
                <div class="mini-note">Photos are resized to 320px and saved on the page. Link a username to show a View Profile button under their card.</div>
            </div>
        </div>
        ${loadErr ? '<div class="mini-note" style="text-align:left;margin-bottom:10px;">Could not load saved credits yet. Run the latest supabase-setup.sql in Supabase.</div>' : ''}
        <div class="settings-group-title">PEOPLE ON THE CREDITS PAGE (${rows.length})</div>
        <div class="glass-list">${rows.length ? rows.map((c, i) => `<div class="list-row dim" style="align-items:flex-start;gap:10px;"><span class="row-left" style="align-items:flex-start;">${c.image_url ? `<img class="credit-mini" src="${escapeHtml(c.image_url)}" alt="">` : `<span class="credit-mini credit-mini-fallback">${escapeHtml(String(c.name || '?').charAt(0).toUpperCase())}</span>`}<span><b>${escapeHtml(c.name || 'Unnamed')}</b> <span class="mini-note">${escapeHtml(c.role_text || '')}</span><br><span class="mini-note">${escapeHtml(c.description || '')}${c.profile_username ? ' • @' + escapeHtml(c.profile_username) : ''}</span></span></span><span class="credit-row-actions"><button class="ios-link-btn" onclick="adminMoveCredit('${escapeHtml(String(c.id))}', -1)" ${i === 0 ? 'disabled' : ''}>↑</button><button class="ios-link-btn" onclick="adminMoveCredit('${escapeHtml(String(c.id))}', 1)" ${i === rows.length - 1 ? 'disabled' : ''}>↓</button><button class="ios-link-btn" onclick="adminPickCredit('${escapeHtml(String(c.id))}')">Edit</button><button class="ios-link-btn" style="color:#f87171;" onclick="adminRemoveCredit('${escapeHtml(String(c.id))}')">Remove</button></span></div>`).join('') : '<div class="list-row dim"><span>No credits added yet. The built-in team list shows on the page.</span></div>'}</div>`;
}
function adminResetCreditForm() {
    adminCreditImageData = '';
    adminEditingCreditId = null;
    renderAdminCredits();
}
function adminPickCredit(id) {
    adminEditingCreditId = id;
    adminCreditImageData = '';
    playUiTap();
    renderAdminCredits();
}
function adminCreditImageFile(e) {
    const f = e && e.target && e.target.files && e.target.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) { triggerNotification('Credits', 'Pick an image file.', 'admin'); return; }
    if (f.size > 8 * 1024 * 1024) { triggerNotification('Credits', 'Pick an image under 8 MB.', 'admin'); return; }
    const reader = new FileReader();
    reader.onload = () => {
        const img = new Image();
        img.onload = () => {
            try {
                const c = document.createElement('canvas');
                const max = 320;
                const scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
                c.width = Math.max(1, Math.round((img.width || 1) * scale));
                c.height = Math.max(1, Math.round((img.height || 1) * scale));
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                adminCreditImageData = c.toDataURL('image/jpeg', 0.82);
                const pv = document.getElementById('admin-credit-img-preview');
                if (pv) pv.innerHTML = `<img class="credit-img" src="${adminCreditImageData}" alt="Credit photo">`;
            } catch (_) { triggerNotification('Credits', 'Could not prepare that image.', 'admin'); }
        };
        img.onerror = () => triggerNotification('Credits', 'Could not read that image.', 'admin');
        img.src = reader.result;
    };
    reader.readAsDataURL(f);
}
async function adminSaveCredit() {
    if (!canUseAdminPanel()) return;
    const name = (document.getElementById('admin-credit-name')?.value || '').trim();
    const roleText = (document.getElementById('admin-credit-role')?.value || '').trim();
    const desc = (document.getElementById('admin-credit-desc')?.value || '').trim();
    const unameRaw = (document.getElementById('admin-credit-username')?.value || '').trim().replace(/^@/, '');
    if (!name) { triggerNotification('Credits', 'Add a name first.', 'admin'); return; }
    playUiTap();
    let profId = null;
    let profUser = '';
    if (unameRaw) {
        try {
            const r = await sbClient.from('profiles').select('id, username').ilike('username', unameRaw).limit(1);
            if (r.data && r.data[0]) { profId = r.data[0].id; profUser = r.data[0].username || unameRaw; }
            else { triggerNotification('Credits', `No ZynkOS user named @${unameRaw}.`, 'admin'); return; }
        } catch (_) { triggerNotification('Credits', 'Could not check that username.', 'admin'); return; }
    }
    const editing = adminEditingCreditId ? { id: adminEditingCreditId } : null;
    let prev = null;
    if (editing) {
        try { const r = await sbClient.from('site_credits').select('image_url, sort_order').eq('id', editing.id).maybeSingle(); prev = r.data || null; } catch (_) {}
    }
    const row = {
        id: editing ? editing.id : ('cr-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
        name: name.slice(0, 60),
        role_text: roleText.slice(0, 60),
        description: desc.slice(0, 400),
        image_url: adminCreditImageData || (prev && prev.image_url) || '',
        profile_user_id: profId,
        profile_username: profUser,
        sort_order: prev && prev.sort_order != null ? prev.sort_order : Date.now()
    };
    const { error } = await sbClient.from('site_credits').upsert(row, { onConflict: 'id' });
    if (error) {
        triggerNotification('Credits', (error.message || 'Could not save the credit.') + ' Run the latest supabase-setup.sql in Supabase.', 'admin');
        return;
    }
    logAudit('Credits', `${editing ? 'Updated' : 'Added'} credit: ${row.name}`);
    triggerNotification('Credits', editing ? 'Credit saved.' : 'Credit added to the Credits page.', 'admin');
    adminCreditImageData = '';
    adminEditingCreditId = null;
    renderAdminCredits();
}
async function adminRemoveCredit(id) {
    if (!canUseAdminPanel()) return;
    const ok = await uiConfirm({ title: 'Remove Credit', message: 'Remove this person from the Credits page?', okText: 'Remove', danger: true });
    if (!ok) return;
    playUiTap();
    const { error } = await sbClient.from('site_credits').delete().eq('id', id);
    if (error) { triggerNotification('Credits', error.message || 'Could not remove the credit.', 'admin'); return; }
    logAudit('Credits', 'Removed credit ' + id);
    triggerNotification('Credits', 'Credit removed.', 'admin');
    renderAdminCredits();
}
async function adminMoveCredit(id, dir) {
    if (!canUseAdminPanel()) return;
    playUiTap();
    try {
        const r = await sbClient.from('site_credits').select('id, sort_order, created_at').order('sort_order', { ascending: true }).order('created_at', { ascending: true });
        const rows = Array.isArray(r.data) ? r.data.slice() : [];
        const i = rows.findIndex(x => String(x.id) === String(id));
        const j = i + (dir < 0 ? -1 : 1);
        if (i < 0 || j < 0 || j >= rows.length) return;
        const tmp = rows[i]; rows[i] = rows[j]; rows[j] = tmp;
        let changed = false;
        for (let k = 0; k < rows.length; k++) {
            if (Number(rows[k].sort_order) !== (k + 1) * 10) {
                await sbClient.from('site_credits').update({ sort_order: (k + 1) * 10 }).eq('id', rows[k].id);
                changed = true;
            }
        }
        if (changed) logAudit('Credits', 'Reordered credits page');
    } catch (_) {}
    renderAdminCredits();
}

async function renderAdminAudit() {
    const root = document.getElementById('admin-audit-root');
    if (!root || !canUseAdminPanel()) return;
    root.innerHTML = '<div class="mini-note">Loading audit log...</div>';
    let rows = [];
    let tableOk = false;
    try {
        const r = await sbClient.from('audit_logs').select('id, actor_name, action, details, created_at').order('created_at', { ascending: false }).limit(120);
        if (!r.error) { tableOk = true; rows = Array.isArray(r.data) ? r.data : []; }
    } catch (_) {}
    if (!tableOk) rows = auditLocalFallback.slice();
    root.innerHTML = `
        <div class="glass-card" style="margin-bottom:14px;text-align:left;">
            <div class="settings-group-title" style="margin:0 0 6px;">AUDIT LOG</div>
            <p class="dim-text">Every admin action is saved here with who did it and when. ${tableOk ? '' : 'Shared audit log is not ready yet. Run the latest supabase-setup.sql. Showing this device only.'}</p>
            <button class="ios-btn secondary full" style="margin-top:10px;" onclick="renderAdminAudit()">Refresh</button>
        </div>
        <div class="glass-list">${rows.length ? rows.map(e => `<div class="list-row dim" style="align-items:flex-start;"><span class="row-left" style="align-items:flex-start;"><span><b>${escapeHtml(e.action || 'Action')}</b> <span class="mini-note">by ${escapeHtml(e.actor_name || 'Staff')} • ${escapeHtml(timeAgo(e.created_at))}</span><br><span class="mini-note">${escapeHtml(e.details || '')}</span></span></span></div>`).join('') : '<div class="list-row dim"><span>No audit entries yet.</span></div>'}</div>`;
}

function openReportModal(info) {
    if (!currentUser || !currentUser.id) {
        triggerNotification('Report', 'Sign in to send a report.', 'reports');
        return;
    }
    pendingReport = info || null;
    const line = document.getElementById('report-target-line');
    if (line) {
        const kind = pendingReport?.type === 'profile' ? 'profile' : 'message';
        line.textContent = `Reporting ${pendingReport?.targetName || 'a user'} (${kind}). A staff member will review it.`;
    }
    const det = document.getElementById('report-details');
    if (det) det.value = '';
    const sel = document.getElementById('report-reason');
    if (sel) sel.selectedIndex = 0;
    const m = document.getElementById('report-modal');
    if (m) m.classList.remove('hidden');
}
function closeReportModal() {
    const m = document.getElementById('report-modal');
    if (m) m.classList.add('hidden');
    pendingReport = null;
}
function reportProfileFromModal(userId) {
    const d = profileModalData;
    if (!d) return;
    openReportModal({
        type: 'profile',
        targetId: userId,
        targetUserId: userId,
        targetName: d.prof.display_name || d.prof.username || 'User',
        excerpt: (d.prof.bio || '').slice(0, 140)
    });
}
async function submitReport() {
    if (!currentUser || !currentUser.id) {
        triggerNotification('Report', 'Sign in to send a report.', 'reports');
        return;
    }
    if (!pendingReport || !pendingReport.targetUserId) return;
    const reason = document.getElementById('report-reason')?.value || 'Other';
    const details = (document.getElementById('report-details')?.value || '').trim().slice(0, 500);
    playUiTap();
    const { error } = await sbClient.from('reports').insert({
        reporter_id: currentUser.id,
        target_user_id: pendingReport.targetUserId,
        target_type: pendingReport.type || 'message',
        target_id: pendingReport.targetId ? String(pendingReport.targetId) : null,
        target_excerpt: String(pendingReport.excerpt || '').slice(0, 200),
        reason,
        details
    });
    if (error) {
        triggerNotification('Report', error.message || 'Could not send the report. Try again.', 'reports');
        return;
    }
    closeReportModal();
    triggerNotification('Report', 'Report sent to the staff team. Thank you.', 'reports');
    logActivity('report', 'Sent a report to staff');
}

function modUserActiveBan(u) {
    if (!u) return false;
    if (u.ban_permanent) return true;
    const t = u.banned_until ? new Date(u.banned_until).getTime() : 0;
    return isFinite(t) && t > Date.now();
}
function modUserActiveMute(u) {
    if (!u) return false;
    if (u.mute_permanent) return true;
    const t = u.muted_until ? new Date(u.muted_until).getTime() : 0;
    return isFinite(t) && t > Date.now();
}
function formatTimeLeft(iso) {
    const t = new Date(iso).getTime();
    if (!isFinite(t)) return '';
    let s = Math.max(0, Math.floor((t - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60);
    if (d > 0) return d + 'd ' + h + 'h';
    if (h > 0) return h + 'h ' + m + 'm';
    if (m > 0) return m + 'm';
    return Math.max(1, s) + 's';
}
function formatModUntil(iso) {
    const t = new Date(iso);
    if (!isFinite(t.getTime())) return '';
    return t.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
function muteNoticeText() {
    if (!currentUser) return 'You are muted.';
    const left = currentUser.mute_permanent ? 'permanently' : 'for ' + formatTimeLeft(currentUser.muted_until);
    return 'You are muted ' + left + '.' + (currentUser.mute_reason ? ' Reason: ' + currentUser.mute_reason : '');
}
function banNoticeText(info) {
    const d = info || {};
    if (d.permanent) return 'Your account is banned permanently.';
    if (d.until) return 'Your account is banned until ' + formatModUntil(d.until) + '.';
    return 'Your account is banned.';
}

function applyModerationEffects(prevState) {
    if (!currentUser) return;
    const st = prevState || {};
    if (modUserActiveBan(currentUser)) {
        if (typeof enforceBannedAccount === 'function') enforceBannedAccount({ permanent: Boolean(currentUser.ban_permanent), until: currentUser.banned_until || null, reason: currentUser.banned_reason || '' });
        return;
    }
    const nowMuted = modUserActiveMute(currentUser);
    if (nowMuted && !st.wasMuted) {
        triggerNotification('You are muted', muteNoticeText(), 'messages');
    } else if (!nowMuted && st.wasMuted) {
        triggerNotification('Mute removed', 'You can send messages and mail again.', 'messages');
    }
    const warns = Array.isArray(currentUser.warnings) ? currentUser.warnings : [];
    const oldCount = Number.isFinite(st.oldWarnCount) ? st.oldWarnCount : warns.length;
    if (warns.length > oldCount) {
        const last = warns[warns.length - 1] || {};
        triggerNotification('Staff Warning', (last.reason || 'Warning') + (last.by ? ' • by ' + last.by : '') + ' (' + warns.length + ')', 'messages');
    } else if (warns.length < oldCount && warns.length === 0) {
        triggerNotification('Warnings cleared', 'Staff cleared your warnings.', 'messages');
    }
}

async function enforceBannedAccount(info) {
    const ban = info || (currentUser ? { permanent: Boolean(currentUser.ban_permanent), until: currentUser.banned_until || null, reason: currentUser.banned_reason || '' } : {});
    try { if (typeof window.supabaseSignOutAction === 'function') await window.supabaseSignOutAction(); } catch (_) {}
    if (typeof window.showBanScreen === 'function') window.showBanScreen(ban);
}

function applyProfileDelta(next, opts) {
    if (!currentUser || !currentUser.id) return false;
    const o = opts || {};
    const n = next || {};
    const from = o.from || null;
    ensureProgressionFields(currentUser);

    const clampInt = (v, min) => Math.max(min, Math.floor(Number(v) || 0));
    const oldXp = clampInt(from && from.xp != null ? from.xp : currentUser.xp, 0);
    const oldZ = clampInt(from && from.z_credits != null ? from.z_credits : currentUser.z_credits, 0);
    const oldStorage = Math.max(20, Math.floor(Number(from && from.storage_gb != null ? from.storage_gb : currentUser.storage_gb) || 20));
    const oldItems = Array.isArray(from && from.owned_items) ? from.owned_items.slice() : (Array.isArray(currentUser.owned_items) ? currentUser.owned_items.slice() : []);
    const oldBadges = Array.isArray(from && from.custom_badges) ? from.custom_badges.slice() : (Array.isArray(currentUser.custom_badges) ? currentUser.custom_badges.slice() : []);
    const oldRole = (from && from.role) || currentUser.role || 'member';
    const oldModSource = from || currentUser;
    const wasMuted = modUserActiveMute(oldModSource);
    const oldWarnCount = Array.isArray(oldModSource.warnings) ? oldModSource.warnings.length : (Array.isArray(currentUser.warnings) ? currentUser.warnings.length : 0);

    const notes = [];
    let changed = false;

    if (n.xp != null || n.z_credits != null) currentUser._lastRemoteRewardAt = Date.now();
    const nextXp = n.xp != null ? clampInt(n.xp, 0) : oldXp;
    if (n.xp != null && nextXp !== oldXp) {
        currentUser.xp = nextXp;
        const diff = nextXp - oldXp;
        notes.push((diff > 0 ? '+' : '') + diff.toLocaleString() + ' XP');
        changed = true;
    }
    const nextZ = n.z_credits != null ? clampInt(n.z_credits, 0) : oldZ;
    if (n.z_credits != null && nextZ !== oldZ) {
        currentUser.z_credits = nextZ;
        const diff = nextZ - oldZ;
        notes.push((diff > 0 ? '+' : '') + diff.toLocaleString() + ' Z-credits');
        changed = true;
    }
    const nextStorage = n.storage_gb != null ? Math.max(20, Math.floor(Number(n.storage_gb) || 20)) : oldStorage;
    if (n.storage_gb != null && nextStorage !== oldStorage) {
        currentUser.storage_gb = nextStorage;
        notes.push('Storage is now ' + (typeof formatStorageSize === 'function' ? formatStorageSize(nextStorage) : nextStorage + ' GB'));
        changed = true;
    }
    if (Array.isArray(n.owned_items)) {
        const fresh = n.owned_items.filter(k => !oldItems.includes(k));
        n.owned_items.forEach(k => { if (!currentUser.owned_items.includes(k)) currentUser.owned_items.push(k); });
        if (fresh.length) {
            const names = fresh.map(k => { const it = findItem(k); return it ? it.name : k; });
            notes.push('New item' + (names.length > 1 ? 's' : '') + ': ' + names.join(', '));
            changed = true;
        }
    }
    if (Array.isArray(n.custom_badges)) {
        const added = n.custom_badges.filter(k => !oldBadges.includes(k));
        const removed = oldBadges.filter(k => !n.custom_badges.includes(k));
        currentUser.custom_badges = n.custom_badges.slice();
        if (added.length) {
            const labels = added.map(k => { const b = BADGE_CATALOG.find(x => x.key === k); return b ? b.label : k; });
            notes.push('New badge: ' + labels.join(', '));
            changed = true;
        }
        if (removed.length) {
            const labels = removed.map(k => { const b = BADGE_CATALOG.find(x => x.key === k); return b ? b.label : k; });
            notes.push('Badge removed: ' + labels.join(', '));
            changed = true;
        }
    }
    if (n.role && ROLE_INFO[n.role] && n.role !== oldRole) {
        currentUser.role = n.role;
        currentUser.is_admin = STAFF_ROLES.includes(n.role);
        notes.push('Your role is now ' + ROLE_INFO[n.role].label);
        changed = true;
    }
    if (n.levelup_style && LEVELUP_STYLE_IDS.has(n.levelup_style) && currentUser.levelup_style !== n.levelup_style) {
        currentUser.levelup_style = n.levelup_style;
        changed = true;
    }

    let modFieldsChanged = false;
    ['ban_permanent', 'banned_until', 'banned_reason', 'mute_permanent', 'muted_until', 'mute_reason', 'warnings'].forEach(k => {
        if (k in n) {
            const a = JSON.stringify(currentUser[k] == null ? null : currentUser[k]);
            const b = JSON.stringify(n[k] == null ? null : n[k]);
            if (a !== b) { currentUser[k] = n[k]; modFieldsChanged = true; }
        }
    });

    if (!changed && !modFieldsChanged) return false;

    try { localStorage.setItem('zynkos_user', JSON.stringify(currentUser)); } catch (_) {}

    if (notes.length && !o.silent) {
        triggerNotification(o.title || 'Founder Gift', notes.join(' • '), 'profile');
    }

    if (changed) {
        refreshOwnIdentityUI();
        if (typeof updateBalanceLabels === 'function') updateBalanceLabels();
        renderProfileAppIfOpen();
        renderShopIfOpen();
        if (typeof renderStorageSettings === 'function') renderStorageSettings();
        if (typeof renderStorageSummary === 'function') renderStorageSummary();
        if (typeof syncAccountAndSecurityUI === 'function') syncAccountAndSecurityUI();
        if (oldRole !== (currentUser.role || 'member')) {
            if (typeof loadDmDirectory === 'function') { try { loadDmDirectory(); } catch (_) {} }
        }
    }

    if (modFieldsChanged) applyModerationEffects({ wasMuted: wasMuted, oldWarnCount: oldWarnCount });
    if (!currentUser) return true;

    const beforeLevel = levelInfo(oldXp).level;
    const afterLevel = levelInfo(currentUser.xp || 0).level;
    if (afterLevel > beforeLevel && !o.noLevelUp && !modUserActiveBan(currentUser)) {
        handleLevelUp(beforeLevel, afterLevel);
    }
    return true;
}

function refreshCachedUserProfile(targetId, patch) {
    if (!targetId || !patch) return;
    try {
        if (typeof directoryUsers !== 'undefined' && Array.isArray(directoryUsers)) {
            const du = directoryUsers.find(u => u.id === targetId);
            if (du) Object.assign(du, patch);
        }
    } catch (_) {}
    try {
        if (typeof profileModalData !== 'undefined' && profileModalData && profileModalData.prof && profileModalData.prof.id === targetId) {
            Object.assign(profileModalData.prof, patch);
            if (typeof renderProfileModal === 'function') renderProfileModal();
        }
    } catch (_) {}
}
window.refreshCachedUserProfile = refreshCachedUserProfile;

function handleProfileBroadcast(p) {
    if (!p || !currentUser || !currentUser.id) return;
    if (p.from && p.from === currentUser.id) return;
    if (p.kind === 'identity') {
        const id = p.from;
        if (!id) return;
        const patch = {};
        ['avatar_url', 'display_name', 'username', 'avatar_preset', 'frame', 'name_color', 'text_color'].forEach(k => { if (p[k] !== undefined) patch[k] = p[k]; });
        try {
            if (typeof directoryUsers !== 'undefined' && Array.isArray(directoryUsers)) {
                const du = directoryUsers.find(u => u.id === id);
                if (du) Object.assign(du, patch);
            }
        } catch (_) {}
        refreshCachedUserProfile(id, patch);
        try { if (typeof refreshChatIdentityForUser === 'function') refreshChatIdentityForUser(id, patch); } catch (_) {}
        try { if (typeof renderChatThreadList === 'function') renderChatThreadList(); } catch (_) {}
        return;
    }
    if (p.kind === 'presence') {
        if (p.from && typeof storeRemotePresence === 'function') storeRemotePresence(p.from, p);
        return;
    }
    const targetId = p.targetId || currentUser.id;
    if (p.kind === 'moderation') {
        if (targetId !== currentUser.id) return;
        applyProfileDelta({
            ban_permanent: p.ban_permanent, banned_until: p.banned_until, banned_reason: p.banned_reason,
            mute_permanent: p.mute_permanent, muted_until: p.muted_until, mute_reason: p.mute_reason,
            warnings: p.warnings
        }, { silent: true });
        return;
    }
    if (targetId !== currentUser.id) {
        const patch = {};
        ['xp', 'z_credits', 'storage_gb', 'owned_items', 'custom_badges', 'role', 'levelup_style'].forEach(k => {
            if (p[k] !== undefined) patch[k] = p[k];
        });
        refreshCachedUserProfile(targetId, patch);
        return;
    }
    const next = {};
    ['xp', 'z_credits', 'storage_gb', 'owned_items', 'custom_badges', 'role', 'levelup_style'].forEach(k => { if (p[k] !== undefined) next[k] = p[k]; });
    applyProfileDelta(next, { title: p.title || 'Founder Gift' });
}

function handleProfileRowUpdate(row) {
    if (!row || !currentUser || row.id !== currentUser.id) return;
    const next = {};
    ['xp', 'z_credits', 'storage_gb', 'custom_badges', 'role', 'levelup_style', 'ban_permanent', 'banned_until', 'banned_reason', 'mute_permanent', 'muted_until', 'mute_reason', 'warnings'].forEach(k => { if (k in row) next[k] = row[k]; });
    if (Array.isArray(row.owned_items)) next.owned_items = row.owned_items;
    let identityChanged = false;
    if ('avatar_url' in row && (row.avatar_url || '') !== (currentUser.avatar_url || '')) { currentUser.avatar_url = row.avatar_url || ''; identityChanged = true; }
    if (row.avatar_preset && row.avatar_preset !== currentUser.avatar_preset) { currentUser.avatar_preset = row.avatar_preset; identityChanged = true; }
    if (row.frame && row.frame !== currentUser.frame) { currentUser.frame = row.frame; identityChanged = true; }
    if (row.display_name && row.display_name !== currentUser.display_name) { currentUser.display_name = row.display_name; identityChanged = true; }
    applyProfileDelta(next, { title: 'Account updated' });
    if (identityChanged) {
        try { localStorage.setItem('zynkos_user', JSON.stringify(currentUser)); } catch (_) {}
        refreshAfterAvatarChange({ broadcast: false });
    }
}

function applyStoredProfileChanges(prevStored, nextUser) {
    if (!currentUser || !prevStored || !nextUser || prevStored.id !== currentUser.id) return;
    const keys = ['xp', 'z_credits', 'storage_gb', 'owned_items', 'custom_badges', 'role', 'levelup_style', 'ban_permanent', 'banned_until', 'banned_reason', 'mute_permanent', 'muted_until', 'mute_reason', 'warnings'];
    const next = {};
    const from = {};
    keys.forEach(k => {
        next[k] = nextUser[k];
        from[k] = prevStored[k];
    });
    if (!Array.isArray(next.owned_items)) next.owned_items = [];
    if (!Array.isArray(next.custom_badges)) next.custom_badges = [];
    if (!Array.isArray(next.warnings)) next.warnings = [];
    applyProfileDelta(next, { from: from, title: 'Founder Gift' });
}

let staffDeskTab = 'reports';
let modUsersCache = [];
let modSelectedUserId = null;
let modSearchTerm = '';
let modSelectedAction = '';

function switchStaffTab(tab) {
    playUiTap();
    staffDeskTab = tab === 'moderation' ? 'moderation' : 'reports';
    ['reports', 'moderation'].forEach(t => {
        const b = document.getElementById('staff-tab-' + t);
        const v = document.getElementById('staff-view-' + t);
        if (b) b.classList.toggle('active', t === staffDeskTab);
        if (v) v.classList.toggle('hidden', t !== staffDeskTab);
    });
    if (staffDeskTab === 'moderation') {
        if (!modUsersCache.length) loadModerationUsers();
        else renderModeration();
    } else {
        renderReports();
    }
}

function refreshStaffDesk() {
    if (!isStaffUser()) return;
    if (staffDeskTab === 'moderation') loadModerationUsers();
    else loadReports();
}

function modCanModerate(u) {
    if (!currentUser || !u) return false;
    if (u.id === currentUser.id) return false;
    if (u.role === 'owner') return false;
    const me = currentUser.role || 'member';
    if (me === 'owner') return true;
    if (me === 'admin') return u.role !== 'admin';
    return !['admin', 'mod', 'jrmod'].includes(u.role);
}

function searchModUsers(term) {
    modSearchTerm = term || '';
    const list = document.getElementById('staff-mod-list');
    if (list) list.innerHTML = modUsersHtml();
}

function selectModUser(id) {
    modSelectedUserId = id;
    modSelectedAction = '';
    playUiTap();
    renderModeration();
}

function modUsersHtml() {
    const q = modSearchTerm.trim().toLowerCase();
    const list = modUsersCache.filter(u => !q || (u.username || '').toLowerCase().includes(q) || (u.display_name || '').toLowerCase().includes(q));
    if (!list.length) return '<div class="mini-note" style="padding:10px 12px;">No users found.</div>';
    return list.map(u => {
        const name = u.display_name || u.username || 'User';
        const banned = modUserActiveBan(u);
        const muted = modUserActiveMute(u);
        const warns = Array.isArray(u.warnings) ? u.warnings.length : 0;
        return `<button class="list-row admin-user-row ${u.id === modSelectedUserId ? 'selected' : ''}" onclick="selectModUser('${u.id}')">
            <span class="row-left">
                <span class="profile-avatar ${safeFrame(u.frame || u.avatar_preset)}${u.avatar_url ? ' has-pfp' : ''}" style="width:32px;height:32px;font-size:13px;${u.avatar_url ? 'background-image:url(' + escapeHtml(u.avatar_url) + ');' : ''}">${u.avatar_url ? '' : escapeHtml(String(name)[0].toUpperCase())}</span>
                <span><b>${escapeHtml(name)}</b><br><span class="mini-note">@${escapeHtml(u.username || 'user')}${banned ? ' • Banned' : ''}${muted ? ' • Muted' : ''}${warns ? ' • ' + warns + ' warning' + (warns === 1 ? '' : 's') : ''}</span></span>
            </span>
            ${roleChipHtml(u.role || 'member')}
        </button>`;
    }).join('');
}

function modActionOptionsHtml(u) {
    const banned = modUserActiveBan(u);
    const muted = modUserActiveMute(u);
    const opts = [];
    if (banned) opts.push(['unban', 'Remove ban (revert)']);
    if (muted) opts.push(['unmute', 'Remove mute (revert)']);
    opts.push(['mute_temp', 'Timeout: mute for a set time']);
    opts.push(['mute_perm', 'Perma mute (until reverted)']);
    opts.push(['ban_temp', 'Temp ban: block sign in for a set time']);
    opts.push(['ban_perm', 'Perma ban (until reverted)']);
    opts.push(['warn', 'Warn user']);
    if (Array.isArray(u.warnings) && u.warnings.length) opts.push(['clear_warnings', 'Clear warnings']);
    return `<option value="">Choose an action...</option>` + opts.map(([v, l]) => `<option value="${v}" ${modSelectedAction === v ? 'selected' : ''}>${escapeHtml(l)}</option>`).join('');
}

function setModAction(val) {
    modSelectedAction = val || '';
    playUiTap();
    renderModeration();
}

function moderationUserPanelHtml(u) {
    const name = u.display_name || u.username || 'User';
    const banned = modUserActiveBan(u);
    const muted = modUserActiveMute(u);
    const warns = Array.isArray(u.warnings) ? u.warnings : [];
    if (!modCanModerate(u)) {
        const why = u.id === currentUser.id ? 'You cannot moderate yourself.' : (u.role === 'owner' ? 'The Founder cannot be moderated.' : 'You can only moderate lower roles.');
        return `<div class="glass-card"><div class="mini-note" style="text-align:left;">${escapeHtml(why)}</div></div>`;
    }
    const act = modSelectedAction;
    const needsTime = act === 'mute_temp' || act === 'ban_temp';
    const needsReason = act === 'mute_temp' || act === 'mute_perm' || act === 'ban_temp' || act === 'ban_perm' || act === 'warn';
    const durList = act === 'ban_temp'
        ? [['60', '1 hour'], ['360', '6 hours'], ['1440', '1 day'], ['10080', '7 days'], ['43200', '30 days'], ['custom', 'Custom time...']]
        : [['5', '5 minutes'], ['15', '15 minutes'], ['60', '1 hour'], ['360', '6 hours'], ['1440', '1 day'], ['10080', '7 days'], ['43200', '30 days'], ['custom', 'Custom time...']];
    const durDefault = act === 'ban_temp' ? '1440' : '60';
    const durHtml = needsTime ? `<div class="mod-field"><span class="mod-field-label">${act === 'ban_temp' ? 'Ban duration' : 'Mute duration'}</span><select class="ios-input" id="mod-duration">${durList.map(([v, l]) => `<option value="${v}" ${v === durDefault ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` : '';
    const reasonPlaceholder = act === 'warn' ? 'Warning reason' : (act === 'ban_temp' || act === 'ban_perm' ? 'Ban reason (optional)' : 'Mute reason (optional)');
    const reasonHtml = needsReason ? `<div class="mod-field"><span class="mod-field-label">${act === 'warn' ? 'Reason' : 'Reason (optional)'}</span><input class="ios-input" id="mod-reason" maxlength="200" placeholder="${reasonPlaceholder}" autocomplete="off"></div>` : '';
    const applyLabel = act === 'mute_temp' ? 'Apply Timeout' : act === 'mute_perm' ? 'Apply Perma Mute' : act === 'ban_temp' ? 'Apply Temp Ban' : act === 'ban_perm' ? 'Apply Perma Ban' : act === 'warn' ? 'Send Warning' : act === 'clear_warnings' ? 'Clear Warnings' : act === 'unban' ? 'Remove Ban' : act === 'unmute' ? 'Remove Mute' : '';
    const applyClass = (act === 'ban_temp' || act === 'ban_perm' || act === 'clear_warnings') ? 'danger' : (act === 'mute_temp' || act === 'mute_perm') ? 'warn' : (act === 'unban' || act === 'unmute') ? 'success' : 'secondary';
    return `
    <div class="glass-card mod-panel" style="display:flex;flex-direction:column;gap:10px;text-align:left;">
        <div class="row-left" style="gap:10px;">
            <div class="profile-avatar ${safeFrame(u.frame || u.avatar_preset)}${u.avatar_url ? ' has-pfp' : ''}" style="width:48px;height:48px;font-size:19px;${u.avatar_url ? 'background-image:url(' + escapeHtml(u.avatar_url) + ');' : ''}">${u.avatar_url ? '' : escapeHtml(String(name)[0].toUpperCase())}</div>
            <div>
                <div style="font-weight:800;font-size:16px;">${escapeHtml(name)}</div>
                <div class="mini-note">@${escapeHtml(u.username || 'user')}</div>
                <div class="chip-row" style="margin-top:4px;">${roleChipHtml(u.role || 'member')}${banned ? `<span class="mod-chip ban">${u.ban_permanent ? 'Banned permanently' : 'Banned • ' + escapeHtml(formatTimeLeft(u.banned_until)) + ' left'}</span>` : ''}${muted ? `<span class="mod-chip mute">${u.mute_permanent ? 'Muted permanently' : 'Muted • ' + escapeHtml(formatTimeLeft(u.muted_until)) + ' left'}</span>` : ''}</div>
            </div>
        </div>
        ${banned ? `<div class="mod-status-note">Ban reason: ${escapeHtml(u.banned_reason || 'No reason given')}${u.ban_permanent ? '' : ' • Ends ' + escapeHtml(formatModUntil(u.banned_until))}</div>` : ''}
        ${muted ? `<div class="mod-status-note">Mute reason: ${escapeHtml(u.mute_reason || 'No reason given')}${u.mute_permanent ? '' : ' • Ends ' + escapeHtml(formatModUntil(u.muted_until))}</div>` : ''}
        <div class="settings-group-title" style="margin:4px 0 0;">MODERATION ACTION</div>
        <select class="ios-input mod-action-select" id="mod-action" onchange="setModAction(this.value)">${modActionOptionsHtml(u)}</select>
        ${durHtml}
        ${reasonHtml}
        ${act ? `<button class="ios-btn ${applyClass} full" onclick="modApplySelected('${u.id}')">${applyLabel}</button>` : '<div class="mini-note">Pick an action from the list. Only the fields you need will show.</div>'}
        <div class="settings-group-title" style="margin:4px 0 0;">WARNINGS (${warns.length})</div>
        ${warns.length ? `<div class="glass-list">${warns.map(w => `<div class="list-row dim"><span class="row-left" style="align-items:flex-start;"><span><b>${escapeHtml(w.reason || 'Warning')}</b><br><span class="mini-note">by ${escapeHtml(w.by || 'staff')}${w.at ? ' • ' + escapeHtml(timeAgo(w.at)) : ''}</span></span></span></div>`).join('')}</div>` : '<div class="mini-note">No warnings yet.</div>'}
        <div class="mini-note">Temp mutes and bans end by themselves when the time is over. Use Remove in the action list to undo one early.</div>
    </div>`;
}

function renderModeration() {
    const root = document.getElementById('staff-mod-root');
    if (!root || !isStaffUser()) return;
    const scroller = root.closest('.app-body');
    const keepScroll = scroller ? scroller.scrollTop : 0;
    const sel = modUsersCache.find(u => u.id === modSelectedUserId);
    root.innerHTML = `
        <div class="glass-card" style="padding:12px;margin-bottom:12px;">
            <input class="ios-input" id="mod-user-search" placeholder="Search users..." value="${escapeHtml(modSearchTerm)}" oninput="searchModUsers(this.value)">
        </div>
        <div class="glass-list" id="staff-mod-list">${modUsersHtml()}</div>
        ${sel ? moderationUserPanelHtml(sel) : '<div class="glass-card"><p class="dim-text">Pick a user above to mute, ban, warn or revert.</p></div>'}
    `;
    if (scroller) scroller.scrollTop = keepScroll;
}

async function loadModerationUsers() {
    if (!isStaffUser()) return;
    const root = document.getElementById('staff-mod-root');
    if (!root) return;
    root.innerHTML = '<div class="mini-note">Loading users...</div>';
    if (typeof sbClient === 'undefined' || !sbClient) { root.innerHTML = '<div class="glass-card"><p class="dim-text">Moderation needs a connection.</p></div>'; return; }
    let res = await sbClient.from('profiles').select('id, username, display_name, role, frame, avatar_preset, avatar_url, banned_until, ban_permanent, banned_reason, muted_until, mute_permanent, mute_reason, warnings').order('username', { ascending: true }).limit(200);
    if (res.error) {
        root.innerHTML = '<div class="glass-card"><p class="dim-text">Moderation needs the latest supabase-setup.sql. Run it in Supabase, then open this tab again.</p></div>';
        return;
    }
    modUsersCache = res.data || [];
    if (modSelectedUserId && !modUsersCache.some(u => u.id === modSelectedUserId)) modSelectedUserId = null;
    renderModeration();
}

async function modReadDuration(selectId) {
    const v = document.getElementById(selectId)?.value || '60';
    if (v !== 'custom') return parseInt(v, 10);
    const ans = await uiPrompt({ title: 'Custom Time', message: 'How many minutes should it last?', placeholder: 'Minutes (for example 120)', okText: 'Use Time' });
    if (ans === null) return null;
    const mins = Math.floor(Number(String(ans).trim()));
    if (!isFinite(mins) || mins < 1 || mins > 5256000) {
        triggerNotification('Moderation', 'Enter a number of minutes between 1 and 5,256,000.', 'reports');
        return null;
    }
    return mins;
}

function modPickFields(data) {
    const out = {};
    if (!data || typeof data !== 'object') return out;
    ['ban_permanent', 'banned_until', 'banned_reason', 'mute_permanent', 'muted_until', 'mute_reason', 'warnings'].forEach(k => { if (k in data) out[k] = data[k]; });
    return out;
}

async function moderateUser(targetId, action, opts) {
    if (!isStaffUser() || !currentUser) return null;
    if (typeof sbClient === 'undefined' || !sbClient) return null;
    const o = opts || {};
    const { data, error } = await sbClient.rpc('staff_moderate', {
        p_target: targetId,
        p_action: action,
        p_reason: o.reason || '',
        p_minutes: o.minutes || 0,
        p_permanent: Boolean(o.permanent)
    });
    if (error) {
        triggerNotification('Moderation', error.message || 'Could not update the user. Run the latest supabase-setup.sql in Supabase.', 'reports');
        return null;
    }
    const u = modUsersCache.find(x => x.id === targetId);
    const fields = modPickFields(data);
    if (u) Object.assign(u, fields);
    if (typeof logActivity === 'function') logActivity('mod', action + ' @' + (u ? u.username : targetId));
    if (targetId !== currentUser.id) sendProfileEvent(targetId, Object.assign({ kind: 'moderation', action: action, at: Date.now() }, fields));
    return data || fields;
}

async function modApplySelected(targetId) {
    const act = document.getElementById('mod-action')?.value || '';
    if (!act) { triggerNotification('Moderation', 'Choose an action first.', 'reports'); return; }
    if (act === 'unban' || act === 'unmute') return modRevert(targetId, act);
    if (act === 'warn') return modWarnUser(targetId);
    if (act === 'clear_warnings') return modClearWarnings(targetId);
    if (act === 'mute_temp' || act === 'mute_perm') return modApplyMute(targetId, act === 'mute_perm');
    if (act === 'ban_temp' || act === 'ban_perm') return modApplyBan(targetId, act === 'ban_perm');
}

async function modApplyMute(targetId, permanent) {
    const reason = (document.getElementById('mod-reason')?.value || '').trim().slice(0, 200);
    let minutes = 0;
    if (!permanent) {
        minutes = await modReadDuration('mod-duration');
        if (minutes === null) return;
    }
    playUiTap();
    const data = await moderateUser(targetId, 'mute', { reason: reason, minutes: minutes, permanent: permanent });
    if (!data) return;
    modSelectedAction = '';
    triggerNotification('Moderation', permanent ? 'User muted permanently.' : `User muted for ${minutes} minute${minutes === 1 ? '' : 's'}.`, 'reports');
    renderModeration();
}

async function modApplyBan(targetId, permanent) {
    const reason = (document.getElementById('mod-reason')?.value || '').trim().slice(0, 200);
    let minutes = 0;
    if (!permanent) {
        minutes = await modReadDuration('mod-duration');
        if (minutes === null) return;
    }
    const who = modUsersCache.find(x => x.id === targetId);
    const label = who ? (who.display_name || who.username || 'this user') : 'this user';
    if (!(await uiConfirm({ title: permanent ? 'Perma Ban' : 'Temp Ban', message: permanent ? `Ban ${label} permanently? They cannot sign in.` : `Ban ${label} for ${minutes} minute${minutes === 1 ? '' : 's'}? They cannot sign in until it ends.`, okText: 'Ban', danger: true }))) return;
    playUiTap();
    const data = await moderateUser(targetId, 'ban', { reason: reason, minutes: minutes, permanent: permanent });
    if (!data) return;
    modSelectedAction = '';
    triggerNotification('Moderation', permanent ? 'User banned permanently.' : `User banned for ${minutes} minute${minutes === 1 ? '' : 's'}.`, 'reports');
    renderModeration();
}

async function modRevert(targetId, action) {
    if (action !== 'unban' && action !== 'unmute') return;
    playUiTap();
    const data = await moderateUser(targetId, action, {});
    if (!data) return;
    modSelectedAction = '';
    triggerNotification('Moderation', action === 'unban' ? 'Ban removed.' : 'Mute removed.', 'reports');
    renderModeration();
}

async function modWarnUser(targetId) {
    let clean = (document.getElementById('mod-reason')?.value || '').trim().slice(0, 200);
    if (!clean) {
        const reason = await uiPrompt({ title: 'Warn User', message: 'What did the user do? The warning shows on their account.', placeholder: 'Warning reason', okText: 'Warn' });
        if (reason === null) return;
        clean = String(reason).trim().slice(0, 200);
    }
    if (!clean) { triggerNotification('Moderation', 'Add a reason for the warning.', 'reports'); return; }
    playUiTap();
    const data = await moderateUser(targetId, 'warn', { reason: clean });
    if (!data) return;
    modSelectedAction = '';
    triggerNotification('Moderation', 'Warning added.', 'reports');
    renderModeration();
}

async function modClearWarnings(targetId) {
    if (!(await uiConfirm({ title: 'Clear Warnings', message: 'Remove all warnings for this user?', okText: 'Clear', danger: true }))) return;
    playUiTap();
    const data = await moderateUser(targetId, 'clear_warnings', {});
    if (!data) return;
    modSelectedAction = '';
    triggerNotification('Moderation', 'Warnings cleared.', 'reports');
    renderModeration();
}

function subscribeReports() {
    if (typeof sbClient === 'undefined' || !sbClient) return;
    if (!isStaffUser()) {
        if (reportsChannel) {
            try { sbClient.removeChannel(reportsChannel); } catch (_) {}
            reportsChannel = null;
        }
        return;
    }
    if (reportsChannel) return;
    reportsChannel = sbClient
        .channel('staff:reports')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, (payload) => {
            if (!isStaffUser()) return;
            if (payload.eventType === 'INSERT') {
                const r = payload.new || {};
                if (currentUser && r.reporter_id !== currentUser.id) {
                    triggerNotification('Staff Desk', r.target_type === 'ban_appeal' ? 'New ban appeal' : `New report: ${r.reason || 'Report'}`, 'reports');
                }
            }
            refreshReportsBadge();
            const win = document.getElementById('app-reports');
            if (win && !win.classList.contains('hidden')) loadReports(true);
        })
        .subscribe();
}

function unsubscribeReports() {
    if (reportsChannel && typeof sbClient !== 'undefined' && sbClient) {
        try { sbClient.removeChannel(reportsChannel); } catch (_) {}
    }
    reportsChannel = null;
}

async function refreshReportsBadge() {
    if (!isStaffUser() || typeof sbClient === 'undefined' || !sbClient) return;
    try {
        const { count, error } = await sbClient.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'open');
        if (error) return;
        reportsBadgeCount = count || 0;
        const badge = document.getElementById('reports-badge');
        if (badge) {
            badge.textContent = reportsBadgeCount;
            badge.classList.toggle('hidden', reportsBadgeCount === 0);
        }
    } catch (_) {}
}

function setReportFilter(f) {
    playUiTap();
    reportFilter = f;
    ['open', 'closed', 'all'].forEach(x => {
        const b = document.getElementById('rep-filter-' + x);
        if (b) b.classList.toggle('active', x === f);
    });
    renderReports();
}

async function loadReports(silent) {
    if (!isStaffUser()) return;
    const root = document.getElementById('reports-root');
    if (!root) return;
    if (!silent) root.innerHTML = '<div class="mini-note">Loading reports...</div>';
    const cols = 'id, reporter_id, target_user_id, target_type, target_id, target_excerpt, reason, details, status, handled_by, resolution, created_at, handled_at, reporter:profiles!reports_reporter_id_fkey(username, display_name), target:profiles!reports_target_user_id_fkey(username, display_name), handler:profiles!reports_handled_by_fkey(username, display_name)';
    let { data, error } = await sbClient.from('reports').select(cols).order('created_at', { ascending: false }).limit(100);
    if (error) {
        const fb = await sbClient.from('reports').select('*').order('created_at', { ascending: false }).limit(100);
        data = fb.data;
        error = fb.error;
    }
    if (error) {
        root.innerHTML = '<div class="glass-card"><p class="dim-text">Could not load reports. Run the latest SQL script first.</p></div>';
        return;
    }
    reportsCache = data || [];
    renderReports();
}

function reportCardHtml(r) {
    const statusLabel = r.status === 'open' ? 'Open' : r.status === 'resolved' ? 'Resolved' : 'Dismissed';
    const statusCls = r.status === 'open' ? 'rep-open' : r.status === 'resolved' ? 'rep-resolved' : 'rep-dismissed';
    const isAppeal = r.target_type === 'ban_appeal';
    const targetName = r.target?.display_name || r.target?.username || (isAppeal ? 'Banned member' : (r.target_type === 'broken_link' ? 'Broken game or link' : 'Unknown user'));
    const reporterName = r.reporter?.display_name || r.reporter?.username || 'Unknown';
    const handlerName = r.handler?.display_name || r.handler?.username || 'staff';
    const canDeleteMsg = r.target_type === 'message' && r.target_id;
    const canUnban = isAppeal && r.target_user_id && r.status === 'open';
    const typeLabel = isAppeal ? 'ban appeal' : r.target_type;
    return `
    <div class="report-card">
        <div class="report-top">
            <span class="report-reason">${escapeHtml(r.reason || 'Report')}</span>
            <span class="report-status ${statusCls}">${statusLabel}</span>
            <span class="activity-time">${escapeHtml(timeAgo(r.created_at))}</span>
        </div>
        <div class="report-line"><b>${isAppeal ? 'User:' : 'Target:'}</b> ${escapeHtml(targetName)}${r.target_type ? ` <span class="mini-note">(${escapeHtml(typeLabel)})</span>` : ''}${r.target_user_id ? ` <button class="ios-link-btn" onclick="closeApp(); openUserProfile('${escapeHtml(r.target_user_id)}')">View Profile</button>` : ''}</div>
        <div class="report-line mini-note">${isAppeal ? 'Appeal from' : 'Reported by'} ${escapeHtml(reporterName)}</div>
        ${r.target_excerpt ? `<div class="report-excerpt">"${escapeHtml(r.target_excerpt)}"</div>` : ''}
        ${r.details ? `<div class="report-line"><b>Details:</b> ${escapeHtml(r.details)}</div>` : ''}
        ${r.handled_at ? `<div class="report-line mini-note">${statusLabel} by ${escapeHtml(handlerName)}${r.resolution ? ` • ${escapeHtml(r.resolution)}` : ''} • ${escapeHtml(timeAgo(r.handled_at))}</div>` : ''}
        ${r.status === 'open' ? `
        <div class="report-actions">
            ${canUnban ? `<button class="ios-btn success" onclick="unbanFromAppeal('${r.id}')">Remove Ban</button>` : `<button class="ios-btn success" onclick="resolveReport('${r.id}')">Resolve</button>`}
            <button class="ios-btn secondary" onclick="dismissReport('${r.id}')">Dismiss</button>
            ${canDeleteMsg ? `<button class="ios-btn danger" onclick="deleteReportedMessage('${r.id}')">Delete Message</button>` : ''}
        </div>` : ''}
    </div>`;
}

function renderReports() {
    if (!isStaffUser()) return;
    const root = document.getElementById('reports-root');
    if (!root) return;
    const rows = reportsCache.filter(r => reportFilter === 'all' ? true : reportFilter === 'open' ? r.status === 'open' : r.status !== 'open');
    if (!rows.length) {
        const label = reportFilter === 'open' ? 'open ' : reportFilter === 'closed' ? 'closed ' : '';
        root.innerHTML = `<div class="glass-card center-placeholder"><p class="dim-text">No ${label}reports.</p></div>`;
        return;
    }
    root.innerHTML = rows.map(reportCardHtml).join('');
}

async function setReportStatus(id, status, resolution) {
    if (!isStaffUser() || !currentUser) return false;
    const nowIso = new Date().toISOString();
    const { error } = await sbClient.from('reports').update({
        status, resolution, handled_by: currentUser.id, handled_at: nowIso
    }).eq('id', id);
    if (error) {
        triggerNotification('Staff Desk', error.message || 'Could not update the report.', 'reports');
        return false;
    }
    const r = reportsCache.find(x => x.id === id);
    if (r) {
        r.status = status;
        r.resolution = resolution;
        r.handled_by = currentUser.id;
        r.handled_at = nowIso;
        r.handler = { username: currentUser.username, display_name: currentUser.display_name };
    }
    refreshReportsBadge();
    renderReports();
    return true;
}

async function resolveReport(id) {
    const note = await uiPrompt({ title: 'Resolve Report', message: 'Add a resolution note (optional).', value: 'Resolved', placeholder: 'Resolution note', okText: 'Resolve' });
    if (note === null) return;
    playUiTap();
    if (await setReportStatus(id, 'resolved', (note || 'Resolved').slice(0, 200))) {
        triggerNotification('Staff Desk', 'Report resolved.', 'reports');
    }
}

async function dismissReport(id) {
    const note = await uiPrompt({ title: 'Dismiss Report', message: 'Add a reason to dismiss (optional).', value: 'Dismissed', placeholder: 'Reason', okText: 'Dismiss' });
    if (note === null) return;
    playUiTap();
    if (await setReportStatus(id, 'dismissed', (note || 'Dismissed').slice(0, 200))) {
        triggerNotification('Staff Desk', 'Report dismissed.', 'reports');
    }
}

async function unbanFromAppeal(id) {
    if (!isStaffUser() || !currentUser) return;
    const r = reportsCache.find(x => x.id === id);
    if (!r || !r.target_user_id) return;
    const who = r.target?.display_name || r.target?.username || 'this user';
    if (!(await uiConfirm({ title: 'Remove Ban', message: `Remove the ban for ${who} and close this appeal?`, okText: 'Remove Ban' }))) return;
    playUiTap();
    const data = await moderateUser(r.target_user_id, 'unban', {});
    if (!data) return;
    if (await setReportStatus(id, 'resolved', 'Ban removed by staff')) {
        await refreshReportsBadge();
        logActivity('mod', `Removed the ban for @${r.target?.username || 'user'} (appeal)`);
        triggerNotification('Staff Desk', 'Ban removed and appeal resolved.', 'reports');
    }
}

async function deleteReportedMessage(id) {
    if (!isStaffUser() || !currentUser) return;
    const r = reportsCache.find(x => x.id === id);
    if (!r || !r.target_id) return;
    if (!(await uiConfirm({ title: 'Delete Message', message: 'Delete the reported message? This cannot be undone.', okText: 'Delete', danger: true }))) return;
    playUiTap();
    const { error } = await sbClient.from('messages').delete().eq('id', r.target_id);
    if (error) {
        triggerNotification('Staff Desk', error.message || 'Could not delete the message.', 'reports');
        return;
    }
    await setReportStatus(id, 'resolved', 'Message deleted');
    logActivity('mod', `Deleted a reported message from @${r.target?.username || 'user'}`);
    triggerNotification('Staff Desk', 'Message deleted and report resolved.', 'reports');
}

let betaTab = 'report';
let betaCache = [];

function switchBetaTab(tab) {
    playUiTap();
    betaTab = tab === 'board' ? 'board' : 'report';
    ['report', 'board'].forEach(t => {
        const b = document.getElementById('beta-tab-' + t);
        const v = document.getElementById('beta-view-' + t);
        if (b) b.classList.toggle('active', t === betaTab);
        if (v) v.classList.toggle('hidden', t !== betaTab);
    });
    renderBetaApp();
}

function renderBetaApp() {
    if (!canUseBetaLab()) {
        triggerNotification('Beta Lab', 'Only Beta Testers and staff can open the Beta Lab.', 'beta');
        return;
    }
    renderBetaReport();
    loadBetaFeedback(betaTab !== 'board');
}

function renderBetaReport() {
    const root = document.getElementById('beta-report-root');
    if (!root || !currentUser) return;
    const isBeta = isBetaTester();
    root.innerHTML = `
        <div class="glass-card beta-hero">
            <div class="beta-hero-top"><span class="beta-flask"><i class="fi fi-rr-test-tube"></i></span><div><div class="dim-text" style="font-size:11px;font-weight:700;letter-spacing:.6px;">BETA LAB</div><h3 style="font-size:20px;margin:2px 0;">Welcome, ${escapeHtml(currentUser.display_name || currentUser.username)}</h3></div></div>
            <p class="dim-text" style="text-align:left;">${isBeta ? 'You are a Beta Tester. Test new features early and send bugs or ideas here. The team can mark each note fixed.' : 'You have staff access to the Beta Lab. You can read and close feedback from testers.'}</p>
            <div class="chip-row">${roleChipHtml(currentUser.role)}<span class="beta-tag">Early builds</span></div>
        </div>
        <div class="settings-group-title">SEND FEEDBACK</div>
        <div class="glass-card" style="display:flex;flex-direction:column;gap:10px;">
            <select class="ios-input" id="beta-area"><option>Arcade</option><option>Chat</option><option>Sign in</option><option>App Store</option><option>Music</option><option>Profile and Shop</option><option>Other</option></select>
            <select class="ios-input" id="beta-severity"><option value="Low">Low: small problem</option><option value="Medium" selected>Medium: normal bug</option><option value="High">High: blocks me</option></select>
            <input class="ios-input" id="beta-title" maxlength="90" placeholder="Short title (e.g. Chess move is slow)">
            <textarea class="ios-input ios-textarea" id="beta-details" maxlength="800" placeholder="What did you do? What went wrong? Which device?" style="min-height:100px;"></textarea>
            <button class="ios-btn full" onclick="submitBetaFeedback()">Send to the Beta Board</button>
        </div>
        <div class="mini-note">Beta Testers see every note on the board. Everyone sees their own notes.</div>`;
}

async function submitBetaFeedback() {
    if (!currentUser || !currentUser.id) { triggerNotification('Beta Lab', 'Sign in first.', 'beta'); return; }
    const area = document.getElementById('beta-area')?.value || 'Other';
    const severity = document.getElementById('beta-severity')?.value || 'Medium';
    const title = (document.getElementById('beta-title')?.value || '').trim().slice(0, 90);
    const details = (document.getElementById('beta-details')?.value || '').trim().slice(0, 800);
    if (!title) { triggerNotification('Beta Lab', 'Add a short title first.', 'beta'); return; }
    playUiTap();
    if (typeof sbClient === 'undefined' || !sbClient) { triggerNotification('Beta Lab', 'Beta feedback needs a connection.', 'beta'); return; }
    const { error } = await sbClient.from('beta_feedback').insert({ user_id: currentUser.id, area, severity, title, details });
    if (error) { triggerNotification('Beta Lab', error.message || 'Could not send feedback. Run the latest SQL script.', 'beta'); return; }
    const t = document.getElementById('beta-title'); if (t) t.value = '';
    const d = document.getElementById('beta-details'); if (d) d.value = '';
    triggerNotification('Beta Lab', 'Feedback sent. Thank you!', 'beta');
    logActivity('beta', `Sent beta feedback: ${title}`);
    betaTab = 'board';
    switchBetaTab('board');
}

async function loadBetaFeedback(silent) {
    if (!canUseBetaLab() || typeof sbClient === 'undefined' || !sbClient) return;
    const root = document.getElementById('beta-board-root');
    if (!root) return;
    if (!silent) root.innerHTML = '<div class="glass-card"><p class="dim-text">Loading the feedback board...</p></div>';
    const cols = 'id, user_id, area, severity, title, details, status, created_at, handled_at, profiles!beta_feedback_user_id_fkey(username, display_name)';
    let { data, error } = await sbClient.from('beta_feedback').select(cols).order('created_at', { ascending: false }).limit(80);
    if (error) {
        const fb = await sbClient.from('beta_feedback').select('id, user_id, area, severity, title, details, status, created_at, handled_at').order('created_at', { ascending: false }).limit(80);
        data = fb.data;
        error = fb.error;
    }
    if (error) {
        if (!silent) root.innerHTML = '<div class="glass-card"><p class="dim-text">Could not load beta feedback. Run the latest SQL script first.</p></div>';
        return;
    }
    betaCache = data || [];
    if (betaTab === 'board') renderBetaBoard();
}

function renderBetaBoard() {
    const root = document.getElementById('beta-board-root');
    if (!root) return;
    if (!betaCache.length) {
        root.innerHTML = '<div class="glass-card center-placeholder"><p class="dim-text">No beta feedback yet. Send the first note!</p></div>';
        return;
    }
    const staff = isStaffUser();
    const openCount = betaCache.filter(r => r.status === 'open').length;
    root.innerHTML = `<div class="mini-note" style="margin-bottom:8px;">${betaCache.length} note${betaCache.length === 1 ? '' : 's'} \u2022 ${openCount} open</div>` + betaCache.map(r => {
        const pf = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
        const who = (pf && (pf.display_name || pf.username)) || ('@' + String(r.user_id || '').slice(0, 6));
        const status = r.status === 'fixed' ? 'Fixed' : r.status === 'dismissed' ? 'Dismissed' : 'Open';
        const cls = r.status === 'fixed' ? 'rep-resolved' : r.status === 'dismissed' ? 'rep-dismissed' : 'rep-open';
        const sevCls = r.severity === 'High' ? 'rep-open' : r.severity === 'Low' ? 'rep-dismissed' : 'rep-resolved';
        return `<div class="report-card beta-card">
            <div class="report-top"><span class="report-reason">${escapeHtml(r.area || 'Other')}</span><span class="report-status ${cls}">${status}</span><span class="report-status ${sevCls}">${escapeHtml(r.severity || 'Medium')}</span><span class="activity-time">${escapeHtml(timeAgo(r.created_at))}</span></div>
            <div class="report-line"><b>${escapeHtml(r.title || 'No title')}</b></div>
            ${r.details ? `<div class="report-line">${escapeHtml(r.details)}</div>` : ''}
            <div class="report-line mini-note">From ${escapeHtml(who)}</div>
            ${staff && r.status === 'open' ? `<div class="report-actions"><button class="ios-btn success" onclick="setBetaStatus('${r.id}','fixed')">Mark Fixed</button><button class="ios-btn secondary" onclick="setBetaStatus('${r.id}','dismissed')">Dismiss</button></div>` : ''}
        </div>`;
    }).join('');
}

async function setBetaStatus(id, status) {
    if (!isStaffUser() || !currentUser || typeof sbClient === 'undefined' || !sbClient) return;
    playUiTap();
    const { error } = await sbClient.from('beta_feedback').update({ status, handled_by: currentUser.id, handled_at: new Date().toISOString() }).eq('id', id);
    if (error) { triggerNotification('Beta Lab', error.message || 'Could not update the note.', 'beta'); return; }
    const r = betaCache.find(x => x.id === id);
    if (r) { r.status = status; r.handled_at = new Date().toISOString(); }
    triggerNotification('Beta Lab', `Marked ${status}.`, 'beta');
    renderBetaBoard();
}

if (typeof currentUser !== 'undefined' && currentUser) {
    ensureProgressionFields(currentUser);
    refreshOwnIdentityUI();
}

let dashboardAnnouncements = [];
let dashboardAnnouncementsAt = 0;
let dashboardAnnouncementsLoading = false;
let dashboardTicker = null;
let dailyFxTimer = null;
let _dashAutoOpenedFor = null;

function resetDashboardEntry() { _dashAutoOpenedFor = null; }
function scheduleDashboardEntry() {
    if (!currentUser || !currentUser.id) return;
    if (_dashAutoOpenedFor === currentUser.id) return;
    _dashAutoOpenedFor = currentUser.id;
    setTimeout(() => {
        if (!currentUser || !currentUser.id) return;
        if (document.body.classList.contains('auth-locked')) return;
        if (typeof openApp === 'function') openApp('dashboard');
    }, 600);
}

function formatCountdown(ms) {
    const s = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${sec}s`;
    return `${sec}s`;
}
function msUntilMidnight() {
    const n = new Date();
    const t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 0);
    return t - n;
}
function startDashboardTicker() {
    if (dashboardTicker) { clearInterval(dashboardTicker); dashboardTicker = null; }
    dashboardTicker = setInterval(() => {
        const win = document.getElementById('app-dashboard');
        if (!win || win.classList.contains('hidden')) return;
        let expired = false;
        document.querySelectorAll('#app-dashboard .dash-countdown').forEach(el => {
            const until = Number(el.getAttribute('data-until')) || 0;
            el.textContent = formatCountdown(until - Date.now());
            if (Date.now() >= until) expired = true;
        });
        if (expired) renderDashboardIfOpen();
    }, 1000);
}
function stopDashboardTicker() {
    if (dashboardTicker) { clearInterval(dashboardTicker); dashboardTicker = null; }
}

async function loadDashboardAnnouncements(force) {
    if (dashboardAnnouncementsLoading) return;
    if (!force && Date.now() - dashboardAnnouncementsAt < 45000) return;
    if (typeof sbClient === 'undefined' || !sbClient) {
        dashboardAnnouncements = [];
        dashboardAnnouncementsAt = Date.now();
        renderDashboardIfOpen();
        return;
    }
    dashboardAnnouncementsLoading = true;
    try {
        const { data, error } = await sbClient.from('messages').select('id, content, created_at, user_id').eq('channel', 'announcements').order('created_at', { ascending: false }).limit(6);
        if (!error && Array.isArray(data)) {
            const names = {};
            try {
                const ids = Array.from(new Set(data.map(m => m.user_id).filter(Boolean)));
                if (ids.length) {
                    const pr = await sbClient.from('profiles').select('id, username, display_name').in('id', ids);
                    if (!pr.error && Array.isArray(pr.data)) pr.data.forEach(u => { names[u.id] = u.display_name || u.username || 'Staff'; });
                }
            } catch (_) {}
            dashboardAnnouncements = data.map(m => ({ id: m.id, content: m.content || '', created_at: m.created_at, author: names[m.user_id] || 'Staff' }));
        } else {
            dashboardAnnouncements = [];
        }
    } catch (_) { dashboardAnnouncements = []; }
    dashboardAnnouncementsLoading = false;
    dashboardAnnouncementsAt = Date.now();
    renderDashboardIfOpen();
}

function openDashboardAnnouncements() {
    playUiTap();
    openApp('messages');
    setTimeout(() => { if (typeof selectChatThread === 'function') selectChatThread('ch:announcements', '# announcements'); }, 250);
}
window.openDashboardAnnouncements = openDashboardAnnouncements;

function playDailyClaimSound() {
    if (typeof soundEnabled !== 'undefined' && (!soundEnabled || (typeof masterVolume !== 'undefined' && masterVolume <= 0))) return;
    if (typeof getAudioContext !== 'function') return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const vol = (typeof masterVolume === 'number' ? masterVolume : 0.8) * 0.11;
    const now = ctx.currentTime;
    [659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i < 2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.0001, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(vol, now + i * 0.07 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.55);
    });
}

function playDailyClaimFx(reward) {
    const ov = document.getElementById('daily-claim-fx');
    if (!ov) return;
    const title = document.getElementById('dfx-title');
    const sub = document.getElementById('dfx-sub');
    const kicker = document.getElementById('dfx-kicker');
    const linesBox = document.getElementById('dfx-lines');
    if (title) title.textContent = `+${Number(reward.z || 0).toLocaleString()} Z-credits`;
    if (sub) sub.textContent = `Day ${reward.streak} streak • Day ${reward.cycleDay} reward`;
    if (kicker) kicker.textContent = (reward.milestone ? 'STREAK MILESTONE' : 'DAILY REWARD');
    const lines = [`+${Number(reward.xp || 0).toLocaleString()} XP`, ...(reward.extra || [])];
    if (linesBox) linesBox.innerHTML = lines.map((t, i) => `<div class="dfx-line" style="animation-delay:${0.35 + i * 0.12}s">${escapeHtml(t)}</div>`).join('');
    const host = document.getElementById('dfx-particles');
    if (host) {
        host.innerHTML = '';
        const colors = ['#ffd700', '#f472b6', '#a78bfa', '#38bdf8', '#4ade80', '#fb923c', '#ffffff'];
        for (let i = 0; i < 44; i++) {
            const p = document.createElement('span');
            p.className = 'dfx-particle';
            const a = Math.random() * Math.PI * 2;
            const dist = 120 + Math.random() * 270;
            p.style.setProperty('--dx', (Math.cos(a) * dist).toFixed(1) + 'px');
            p.style.setProperty('--dy', (Math.sin(a) * dist).toFixed(1) + 'px');
            p.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
            const size = 5 + Math.random() * 8;
            p.style.width = size + 'px';
            p.style.height = size + 'px';
            p.style.background = colors[i % colors.length];
            p.style.animationDelay = (Math.random() * 0.18).toFixed(2) + 's';
            host.appendChild(p);
        }
    }
    ov.classList.remove('hidden');
    clearTimeout(dailyFxTimer);
    dailyFxTimer = setTimeout(dismissDailyClaimFx, 5600);
}
function dismissDailyClaimFx() {
    const ov = document.getElementById('daily-claim-fx');
    if (ov) ov.classList.add('hidden');
    clearTimeout(dailyFxTimer);
}
window.dismissDailyClaimFx = dismissDailyClaimFx;

async function claimDailyReward() {
    if (!currentUser || !currentUser.id) {
        triggerNotification('Daily Rewards', 'Sign in to claim daily rewards.', 'dashboard');
        if (typeof openSettingsSub === 'function') openSettingsSub('account');
        return;
    }
    ensureProgressionFields(currentUser);
    const d = currentUser.daily;
    const today = todayKey();
    if (d.last === today) {
        triggerNotification('Daily Rewards', 'You already claimed today. Come back tomorrow!', 'dashboard');
        return;
    }
    const gap = d.last ? daysBetweenKeys(d.last, today) : null;
    let newStreak = 1;
    let usedFreezes = 0;
    if (!d.last || gap == null || gap <= 0) {
        newStreak = 1;
    } else if (gap === 1) {
        newStreak = Math.max(1, d.streak) + 1;
    } else {
        const missed = gap - 1;
        if ((d.items.streak_freeze || 0) >= missed) {
            d.items.streak_freeze -= missed;
            usedFreezes = missed;
            newStreak = Math.max(1, d.streak) + 1;
        } else {
            if (d.streak > 0) {
                d.savedStreak = Math.max(d.savedStreak || 0, d.streak);
                d.broken = true;
            }
            newStreak = 1;
        }
    }
    d.last = today;
    d.streak = newStreak;
    d.best = Math.max(d.best || 0, newStreak);
    d.total = (d.total || 0) + 1;
    const cycleDay = dailyCycleDay(newStreak);
    const base = DAILY_CYCLE_REWARDS[cycleDay - 1] || DAILY_CYCLE_REWARDS[0];
    const extra = [];
    let bonusZ = 0, bonusXp = 0, hitMilestone = false;
    DAILY_STREAK_MILESTONES.forEach(ms => {
        if (newStreak >= ms.days && !d.milestones[ms.days]) {
            d.milestones[ms.days] = true;
            bonusZ += ms.z;
            bonusXp += ms.xp;
            hitMilestone = true;
            extra.push(`${ms.days}-day milestone: ${ms.label} • +${ms.z} Z-credits, +${ms.xp} XP`);
        }
    });
    const baseZ = base.z + bonusZ;
    const zGain = addZCredits(baseZ);
    const xpMult = dailyXpMultiplier();
    const xpGain = Math.floor((base.xp + bonusXp) * xpMult);
    const beforeLvl = levelInfo(currentUser.xp).level;
    currentUser.xp += xpGain;
    const afterLvl = levelInfo(currentUser.xp).level;
    if (usedFreezes) extra.push(`${usedFreezes} Streak Freeze${usedFreezes === 1 ? '' : 's'} used to save your streak`);
    if (d.broken) extra.push(`Streak broke. Use a Streak Restore to bring back your ${d.savedStreak}-day streak.`);
    if (zGain !== baseZ) extra.push('Z-Credit Boost applied: 2× Z-credits');
    if (xpMult > 1) extra.push('XP Boost applied: 2× XP');
    playDailyClaimSound();
    playDailyClaimFx({ z: zGain, xp: xpGain, streak: newStreak, cycleDay, extra, milestone: hitMilestone });
    triggerNotification('Daily Reward', `+${zGain} Z-credits and +${xpGain} XP • Day ${newStreak} streak`, 'dashboard');
    logActivity('daily', `Claimed daily reward • Day ${newStreak} streak`);
    logAudit('daily_reward', `Claimed daily reward (day ${newStreak})`);
    persistProfile();
    updateBalanceLabels();
    refreshOwnIdentityUI();
    renderProfileAppIfOpen();
    renderShopIfOpen();
    renderDashboardIfOpen();
    if (afterLvl > beforeLvl) setTimeout(() => { handleLevelUp(beforeLvl, afterLvl); }, 2600);
}
window.claimDailyReward = claimDailyReward;
window.useDailyConsumable = useDailyConsumable;

async function useDailyConsumable(id) {
    if (!currentUser || !currentUser.id) {
        triggerNotification('Dashboard', 'Sign in first.', 'dashboard');
        return;
    }
    ensureProgressionFields(currentUser);
    const d = currentUser.daily;
    const item = CONSUMABLE_ITEMS.find(i => i.id === id);
    if (!item) return;
    if ((d.items[id] || 0) <= 0) {
        triggerNotification('Consumables', `You do not have any ${item.name}. Get one in the Shop.`, 'dashboard');
        return;
    }
    if (id === 'streak_freeze') {
        triggerNotification('Consumables', 'Streak Freezes are used automatically when you miss a day.', 'dashboard');
        return;
    }
    if (id === 'streak_restore') {
        if (!d.broken || !d.savedStreak) {
            triggerNotification('Consumables', 'You have no broken streak to restore.', 'dashboard');
            return;
        }
        const ok = await uiConfirm({ title: 'Use Streak Restore', message: `Bring back your ${d.savedStreak}-day streak?`, okText: 'Use Restore' });
        if (!ok) return;
        playUiTap();
        const restored = d.savedStreak;
        d.items.streak_restore -= 1;
        if (d.last === todayKey()) d.streak = Math.max(d.streak || 0, restored + 1);
        else { d.last = yesterdayKey(); d.streak = restored; }
        d.broken = false;
        d.savedStreak = 0;
        d.best = Math.max(d.best || 0, d.streak);
        triggerNotification('Streak Restored', `Your ${restored}-day streak is back!`, 'dashboard');
        logAudit('daily_restore', `Restored a ${restored}-day streak`);
        persistProfile();
        renderDashboardIfOpen();
        renderShopIfOpen();
        return;
    }
    playUiTap();
    const key = id === 'xp_boost' ? 'boostXpUntil' : 'boostZUntil';
    const now = Date.now();
    d.items[id] -= 1;
    d[key] = Math.max(now, Number(d[key]) || 0) + DAILY_BOOST_MS;
    triggerNotification('Boost Active', `${item.name} is on: 2× ${id === 'xp_boost' ? 'XP' : 'Z-credits'} for 30 minutes.`, 'dashboard');
    logAudit('daily_boost', `Used ${item.name}`);
    persistProfile();
    renderDashboardIfOpen();
    renderShopIfOpen();
}

function dashConsumableRow(item, d, st) {
    const count = d.items[item.id] || 0;
    let action = '';
    if (item.id === 'streak_freeze') {
        action = `<span class="dash-cons-note">${count ? 'Auto • saves a missed day' : 'Buy in Shop'}</span>`;
    } else if (item.id === 'streak_restore') {
        if (count > 0 && d.broken && d.savedStreak > 0) action = `<button class="dash-mini-btn" onclick="useDailyConsumable('streak_restore')">Use</button>`;
        else action = `<span class="dash-cons-note">${count ? (d.savedStreak ? 'No broken streak' : 'Nothing to restore') : 'Buy in Shop'}</span>`;
    } else if (item.id === 'xp_boost') {
        action = count > 0 ? `<button class="dash-mini-btn" onclick="useDailyConsumable('xp_boost')">Use</button>` : '<span class="dash-cons-note">Buy in Shop</span>';
    } else if (item.id === 'z_boost') {
        action = count > 0 ? `<button class="dash-mini-btn" onclick="useDailyConsumable('z_boost')">Use</button>` : '<span class="dash-cons-note">Buy in Shop</span>';
    }
    return `<div class="dash-cons-row">
        <div class="dash-cons-icon">${item.icon}</div>
        <div class="dash-cons-body"><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.desc)}</small></div>
        <div class="dash-cons-side"><span class="dash-cons-count">×${count}</span>${action}</div>
    </div>`;
}

function renderDashboard(force) {
    const root = document.getElementById('dashboard-root');
    if (!root) return;
    updateBalanceLabels();
    if (!currentUser || !currentUser.id) {
        stopDashboardTicker();
        root.innerHTML = signInPromptHtml('Sign in to claim daily rewards, keep your streak, use boosts and read announcements.');
        return;
    }
    ensureProgressionFields(currentUser);
    if (force) { dashboardAnnouncementsAt = 0; if (typeof window.ZynkUpdates === 'object' && window.ZynkUpdates && typeof window.ZynkUpdates.refresh === 'function') { try { window.ZynkUpdates.refresh(); } catch (_) {} } }
    const d = currentUser.daily;
    const st = dailyStatus();
    const info = levelInfo(currentUser.xp || 0);
    const name = currentUser.display_name || currentUser.username || 'friend';
    const initial = String(name)[0].toUpperCase();
    const hour = new Date().getHours();
    const greet = hour < 5 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const shownDay = st.claimedToday ? st.cycleDay : st.cycleDay;
    const reward = DAILY_CYCLE_REWARDS[shownDay - 1] || DAILY_CYCLE_REWARDS[0];
    const curStreak = st.claimedToday ? d.streak : st.streak;
    const freezes = d.items.streak_freeze || 0;
    const xpUntil = d.boostXpUntil || 0, zUntil = d.boostZUntil || 0;
    const xpOn = xpUntil > Date.now(), zOn = zUntil > Date.now();

    const daysHtml = DAILY_CYCLE_REWARDS.map(item => {
        const done = st.claimedToday ? item.day <= shownDay : item.day < shownDay;
        const isToday = !st.claimedToday && item.day === shownDay;
        const isNext = st.claimedToday && item.day === (shownDay % 7) + 1;
        return `<div class="dash-day ${done ? 'done' : ''} ${isToday ? 'today' : ''} ${isNext ? 'next' : ''}">
            <div class="dash-day-num">Day ${item.day}</div>
            <div class="dash-day-gift">${done ? '✓' : (item.day === 7 ? '🏆' : '🎁')}</div>
            <div class="dash-day-reward">${item.z} Z</div>
            <div class="dash-day-xp">+${item.xp} XP</div>
        </div>`;
    }).join('');

    let claimArea = '';
    if (st.claimedToday) {
        const until = Date.now() + msUntilMidnight();
        claimArea = `<button class="dash-claim-btn claimed" disabled>✓ Claimed for today</button>
            <div class="dash-claim-note">Next reward unlocks in <b class="dash-countdown" data-until="${until}">${formatCountdown(msUntilMidnight())}</b></div>`;
    } else {
        claimArea = `<button class="dash-claim-btn" onclick="claimDailyReward()">Claim Day ${shownDay} • ${reward.z} Z + ${reward.xp} XP</button>`;
        if (st.willUseFreeze) claimArea += `<div class="dash-claim-note warn">You missed ${st.missed} day${st.missed === 1 ? '' : 's'}. ${st.willUseFreeze} Streak Freeze${st.willUseFreeze === 1 ? '' : 's'} will be used automatically when you claim.</div>`;
        if (st.broken && st.savedStreak > 0) claimArea += `<div class="dash-claim-note warn">Your ${st.savedStreak}-day streak broke. ${(d.items.streak_restore || 0) > 0 ? 'Use a Streak Restore below to bring it back.' : 'Buy a Streak Restore in the Shop to bring it back.'}</div>`;
    }

    const msHtml = DAILY_STREAK_MILESTONES.map(ms => {
        const done = Boolean(d.milestones[ms.days]) || curStreak >= ms.days;
        const pct = Math.min(100, Math.round((curStreak / ms.days) * 100));
        return `<div class="dash-ms ${done ? 'done' : ''}">
            <div class="dash-ms-head"><b>${ms.days}-day • ${escapeHtml(ms.label)}</b><span>${done ? 'Reached' : curStreak + ' / ' + ms.days}</span></div>
            <div class="dash-ms-bar"><i style="width:${pct}%"></i></div>
            <div class="dash-ms-reward">+${ms.z.toLocaleString()} Z • +${ms.xp.toLocaleString()} XP</div>
        </div>`;
    }).join('');

    const boostsHtml = `${xpOn ? `<div class="dash-boost on"><span>⚡ XP Boost active • 2× XP</span><b class="dash-countdown" data-until="${xpUntil}">${formatCountdown(xpUntil - Date.now())}</b></div>` : ''}${zOn ? `<div class="dash-boost on"><span>💎 Z-Credit Boost active • 2× Z-credits</span><b class="dash-countdown" data-until="${zUntil}">${formatCountdown(zUntil - Date.now())}</b></div>` : ''}`;
    const consHtml = CONSUMABLE_ITEMS.map(it => dashConsumableRow(it, d, st)).join('');

    if (!dashboardAnnouncementsAt && !dashboardAnnouncementsLoading) setTimeout(() => loadDashboardAnnouncements(), 0);
    let annHtml = '';
    if (dashboardAnnouncementsLoading && !dashboardAnnouncements.length) {
        annHtml = '<div class="mini-note">Loading announcements…</div>';
    } else if (!dashboardAnnouncements.length) {
        annHtml = '<div class="mini-note">No announcements yet. Staff posts show up here.</div>';
    } else {
        annHtml = dashboardAnnouncements.map(a => `<div class="dash-ann"><div class="dash-ann-body">${escapeHtml(a.content || '').replace(/\n/g, '<br>')}</div><div class="dash-ann-meta">${escapeHtml(a.author || 'Staff')} • ${escapeHtml(timeAgo(a.created_at))}</div></div>`).join('');
    }

    root.innerHTML = `
        <div class="dash-hero">
            <div class="dash-hero-top">
                                 <div class="profile-avatar ${safeFrame(currentUser.frame || currentUser.avatar_preset)}${currentUser.avatar_url ? ' has-pfp' : ''}" style="width:54px;height:54px;font-size:22px;${currentUser.avatar_url ? 'background-image:url(' + escapeHtml(currentUser.avatar_url) + ');' : ''}">${currentUser.avatar_url ? '' : escapeHtml(initial)}</div>
                <div class="dash-hero-text">
                    <div class="dash-greet">${greet}, ${escapeHtml(name)}</div>
                    <div class="dash-sub">Level ${info.level} • ${info.maxed ? 'MAX LEVEL' : info.into + ' / ' + info.need + ' XP to next level'}</div>
                </div>
            </div>
            <div class="dash-xp-bar"><i style="width:${info.pct}%"></i></div>
            <div class="dash-stats">
                <div class="dash-stat"><b>${(currentUser.z_credits || 0).toLocaleString()}</b><span>Z-credits</span></div>
                <div class="dash-stat"><b>🔥 ${curStreak}</b><span>Day streak</span></div>
                <div class="dash-stat"><b>${d.best || curStreak}</b><span>Best streak</span></div>
                <div class="dash-stat"><b>${d.total || 0}</b><span>Days claimed</span></div>
            </div>
        </div>

        <div class="dash-card dash-daily">
            <div class="dash-card-head">
                <div><div class="dash-kicker">DAILY REWARDS</div><div class="dash-card-title">${st.claimedToday ? 'Claimed today' : 'Your reward is ready'}</div></div>
                <div class="dash-streak-pill">🔥 ${curStreak > 0 ? curStreak + ' day streak' : 'Start a streak'}</div>
            </div>
            <div class="dash-days">${daysHtml}</div>
            <div class="dash-claim-wrap">${claimArea}</div>
            <div class="dash-freeze-line">❄️ Streak Freezes: <b>${freezes}</b>${d.broken && d.savedStreak ? ` • Broken streak to restore: <b>${d.savedStreak}</b> days` : ''}</div>
        </div>

        <div class="dash-card">
            <div class="dash-card-head"><div><div class="dash-kicker">STREAK MILESTONES</div><div class="dash-card-title">Keep the flame alive</div></div></div>
            <div class="dash-ms-list">${msHtml}</div>
        </div>

        <div class="dash-card">
            <div class="dash-card-head"><div><div class="dash-kicker">BOOSTS &amp; CONSUMABLES</div><div class="dash-card-title">Your power-ups</div></div><button class="dash-link-btn" onclick="openApp('profile'); switchProfileTab('shop')">Open Shop ›</button></div>
            ${boostsHtml ? `<div class="dash-boosts">${boostsHtml}</div>` : '<div class="mini-note" style="margin-bottom:10px;">No boosts active. Use an XP Boost or Z-Credit Boost below.</div>'}
            <div class="dash-cons-list">${consHtml}</div>
        </div>

        <div class="dash-card">
            <div class="dash-card-head"><div><div class="dash-kicker">ANNOUNCEMENTS</div><div class="dash-card-title">From the team</div></div><button class="dash-link-btn" onclick="openDashboardAnnouncements()"># announcements ›</button></div>
            <div class="dash-ann-list">${annHtml}</div>
        </div>

        <div class="dash-quick-row">
            <button class="dash-quick" onclick="openApp('profile'); switchProfileTab('quests')"><span>📜</span><b>Quests</b></button>
            <button class="dash-quick" onclick="openApp('profile'); switchProfileTab('shop')"><span>🛍️</span><b>Shop</b></button>
            <button class="dash-quick" onclick="openApp('profile'); switchProfileTab('profile')"><span>🪪</span><b>ZynkID</b></button>
            <button class="dash-quick" onclick="openApp('arcade')"><span>🕹️</span><b>Arcade</b></button>
        </div>
    `;
    startDashboardTicker();
}
window.renderDashboard = renderDashboard;

function renderDashboardIfOpen() {
    const win = document.getElementById('app-dashboard');
    if (!win || win.classList.contains('hidden')) return;
    renderDashboard();
}
window.renderDashboardIfOpen = renderDashboardIfOpen;

const PRESENCE_IDLE_MS = 5 * 60 * 1000;
const PRESENCE_STALE_MS = 95 * 1000;
const PRESENCE_HEARTBEAT_MS = 30 * 1000;
const PRESENCE_ACTIVITY_LABELS = {
    dashboard: 'Checking the Dashboard',
    messages: 'In zMessages',
    mail: 'Reading ZynkMail',
    phone: 'On Phone',
    browser: 'Browsing the Web',
    appstore: 'In the App Store',
    arcade: 'Playing ZynkArcade',
    weather: 'Checking the Weather',
    camera: 'Using Camera',
    photos: 'Viewing Photos',
    voicememos: 'Recording Voice Memos',
    terminal: 'Using Terminal',
    sketch: 'Drawing in Sketchpad',
    profile: 'Viewing ZynkID',
    files: 'In Files',
    cosmetics: 'Browsing Cosmetics',
    notes: 'Writing Notes',
    calculator: 'Using Calculator',
    calendar: 'Checking Calendar',
    clock: 'Using Clock',
    music: 'Listening to Music',
    settings: 'In Settings',
    admin: 'In the Admin Panel',
    reports: 'In the Staff Desk',
    beta: 'In the Beta Lab'
};
const PRESENCE_SETTINGS_LABELS = {
    account: 'In Account Settings',
    wifi: 'In Wi-Fi Settings',
    notifications: 'In Notification Settings',
    storage: 'In zCloud Storage',
    about: 'In About Device',
    legal: 'In Legal & Privacy',
    general: 'In General Settings',
    display: 'In Display Settings',
    sounds: 'In Sound Settings',
    battery: 'In Battery Settings',
    passcode: 'In Passcode Settings',
    credits: 'Reading Credits'
};
let presenceMap = {};
let presenceFallback = {};
let myPresence = { status: 'offline', activity: '', updatedAt: 0 };
let presenceLastInput = Date.now();
let presenceDbTimer = null;
let presenceHeartbeatTimer = null;
let presenceWatchTimer = null;
let presenceBound = false;
let presenceLastDbKey = '';

function presenceTimestamp(v) {
    if (!v) return 0;
    if (typeof v === 'number') return v;
    const t = Date.parse(v);
    return isFinite(t) ? t : 0;
}
function effectivePresence(raw) {
    const p = raw || {};
    const updatedAt = presenceTimestamp(p.updatedAt);
    let status = (p.status === 'online' || p.status === 'idle') ? p.status : 'offline';
    if (status !== 'offline' && (!updatedAt || Date.now() - updatedAt > PRESENCE_STALE_MS)) status = 'offline';
    return { status, activity: String(p.activity || '').slice(0, 120), updatedAt };
}
function presenceLabel(status) {
    if (status === 'online') return 'Online';
    if (status === 'idle') return 'Away';
    return 'Offline';
}
function presenceSubline(p) {
    if (p.status === 'offline') {
        return p.updatedAt ? `Last seen ${timeAgo(new Date(p.updatedAt).toISOString())}` : 'Not online right now';
    }
    if (p.status === 'idle') return p.activity ? `Away • ${p.activity}` : 'Away';
    return p.activity || 'On ZynkOS';
}
function rememberPresenceFallback(userId, row) {
    if (!userId || !row) return;
    const updatedAt = presenceTimestamp(row.presence_updated_at);
    if (row.presence_status || row.presence_activity || updatedAt) {
        presenceFallback[userId] = {
            status: row.presence_status || 'offline',
            activity: row.presence_activity || '',
            updatedAt
        };
    }
}
function storeRemotePresence(userId, p) {
    if (!userId || !p) return;
    presenceMap[userId] = {
        status: p.status || 'offline',
        activity: String(p.activity || '').slice(0, 120),
        updatedAt: Number(p.at) || Date.now()
    };
    updatePresenceDom();
}
window.storeRemotePresence = storeRemotePresence;

function getPresenceFor(userId) {
    if (!userId) return effectivePresence(null);
    if (currentUser && currentUser.id === userId && myPresence.updatedAt) return effectivePresence(myPresence);
    const raw = presenceMap[userId] || presenceFallback[userId];
    return effectivePresence(raw);
}
function presenceCardHtml(userId) {
    return `<div class="presence-card pres-offline" data-presence-user="${escapeHtml(String(userId || ''))}">
        <span class="presence-dot offline"></span>
        <div class="presence-meta"><b class="presence-status-label">Offline</b><span class="presence-activity-label">Not online right now</span></div>
    </div>`;
}
function updatePresenceDom() {
    document.querySelectorAll('[data-presence-user]').forEach(el => {
        const uid = el.getAttribute('data-presence-user');
        const p = getPresenceFor(uid);
        el.className = 'presence-card pres-' + p.status;
        const dot = el.querySelector('.presence-dot');
        if (dot) dot.className = 'presence-dot ' + p.status;
        const sl = el.querySelector('.presence-status-label');
        if (sl) sl.textContent = presenceLabel(p.status);
        const al = el.querySelector('.presence-activity-label');
        if (al) al.textContent = presenceSubline(p);
    });
}
window.updatePresenceDom = updatePresenceDom;

function computePresenceActivity() {
    if (!currentUser || !currentUser.id) return '';
    const win = document.querySelector('.app-window:not(.hidden)');
    if (!win) return 'Browsing ZynkOS';
    const rawId = String(win.id || '').replace(/^app-/, '');
    if (rawId.startsWith('settings-')) return PRESENCE_SETTINGS_LABELS[rawId.slice(9)] || 'In Settings';
    if (rawId === 'messages') {
        if (win.classList.contains('chat-open') && typeof activeThread !== 'undefined' && activeThread) {
            const t = String(activeThread);
            if (t.startsWith('ch:')) return `Chatting in #${t.slice(3)}`;
            if (t.startsWith('dm:')) {
                const uid = t.slice(3);
                let name = 'someone';
                if (typeof directoryUsers !== 'undefined' && Array.isArray(directoryUsers)) {
                    const u = directoryUsers.find(x => x.id === uid);
                    if (u) name = '@' + (u.username || 'user');
                }
                return `Chatting with ${name}`;
            }
            if (t.startsWith('grp:')) {
                let gname = 'a group';
                if (typeof userGroups !== 'undefined' && Array.isArray(userGroups)) {
                    const g = userGroups.find(x => x.id === t.slice(4));
                    if (g) gname = g.name || 'a group';
                }
                return `Chatting in ${gname}`;
            }
            return 'Chatting in zMessages';
        }
        return 'In zMessages';
    }
    if (rawId === 'profile' && typeof activeProfileTab !== 'undefined') {
        if (activeProfileTab === 'quests') return 'Doing Quests';
        if (activeProfileTab === 'shop') return 'Browsing the Shop';
    }
    return PRESENCE_ACTIVITY_LABELS[rawId] || 'On ZynkOS';
}
function computeSelfPresenceStatus() {
    if (!currentUser || !currentUser.id) return 'offline';
    if (document.visibilityState === 'hidden') return 'idle';
    if (Date.now() - presenceLastInput > PRESENCE_IDLE_MS) return 'idle';
    return 'online';
}
function queuePresenceDbWrite(status, activity, immediate) {
    if (typeof sbClient === 'undefined' || !sbClient || !currentUser || !currentUser.id) return;
    const key = status + '|' + activity;
    if (!immediate && key === presenceLastDbKey) return;
    const write = () => {
        presenceDbTimer = null;
        if (!currentUser || !currentUser.id || typeof sbClient === 'undefined' || !sbClient) return;
        const s = myPresence.status, a = myPresence.activity, ts = new Date().toISOString();
        presenceLastDbKey = s + '|' + a;
        try {
            sbClient.from('profiles').update({
                presence_status: s,
                presence_activity: String(a || '').slice(0, 120),
                presence_updated_at: ts
            }).eq('id', currentUser.id).then(() => {}, () => {});
        } catch (_) {}
    };
    if (immediate) {
        if (presenceDbTimer) { clearTimeout(presenceDbTimer); presenceDbTimer = null; }
        write();
        return;
    }
    if (presenceDbTimer) return;
    presenceDbTimer = setTimeout(write, 1200);
}
function publishPresence(forceDb) {
    if (!currentUser || !currentUser.id) return;
    const status = computeSelfPresenceStatus();
    const activity = computePresenceActivity();
    const now = Date.now();
    myPresence = { status, activity, updatedAt: now };
    presenceMap[currentUser.id] = { ...myPresence };
    if (typeof sendPresenceBroadcast === 'function') sendPresenceBroadcast({ status, activity, at: now });
    updatePresenceDom();
    queuePresenceDbWrite(status, activity, Boolean(forceDb));
}
function onPresenceContextChange() {
    if (!currentUser || !currentUser.id) return;
    presenceLastInput = Date.now();
    publishPresence(false);
}
window.onPresenceContextChange = onPresenceContextChange;

function goPresenceOffline() {
    if (!currentUser || !currentUser.id) return;
    const id = currentUser.id;
    const now = Date.now();
    myPresence = { status: 'offline', activity: '', updatedAt: now };
    presenceMap[id] = { ...myPresence };
    if (typeof sendPresenceBroadcast === 'function') sendPresenceBroadcast({ status: 'offline', activity: '', at: now });
    updatePresenceDom();
    if (presenceDbTimer) { clearTimeout(presenceDbTimer); presenceDbTimer = null; }
    if (typeof sbClient !== 'undefined' && sbClient) {
        try {
            sbClient.from('profiles').update({ presence_status: 'offline', presence_activity: '', presence_updated_at: new Date(now).toISOString() }).eq('id', id).then(() => {}, () => {});
        } catch (_) {}
    }
}
window.goPresenceOffline = goPresenceOffline;

function bindPresenceEvents() {
    if (presenceBound) return;
    presenceBound = true;
    const bump = () => {
        presenceLastInput = Date.now();
        if (myPresence.status === 'idle') publishPresence(false);
    };
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(ev => window.addEventListener(ev, bump, { passive: true }));
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) presenceLastInput = Date.now();
        publishPresence(false);
    });
    window.addEventListener('focus', () => {
        presenceLastInput = Date.now();
        publishPresence(false);
    });
    window.addEventListener('pagehide', () => { if (currentUser && currentUser.id) goPresenceOffline(); });
    window.addEventListener('pageshow', () => {
        if (currentUser && currentUser.id) {
            presenceLastInput = Date.now();
            publishPresence(true);
        }
    });
}
function initUserPresence() {
    if (!currentUser || !currentUser.id) return;
    presenceLastInput = Date.now();
    bindPresenceEvents();
    if (presenceHeartbeatTimer) clearInterval(presenceHeartbeatTimer);
    presenceHeartbeatTimer = setInterval(() => {
        if (!currentUser || !currentUser.id) return;
        publishPresence(true);
    }, PRESENCE_HEARTBEAT_MS);
    if (presenceWatchTimer) clearInterval(presenceWatchTimer);
    presenceWatchTimer = setInterval(() => { updatePresenceDom(); }, 15000);
    publishPresence(true);
}
window.initUserPresence = initUserPresence;
