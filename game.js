const W = 640, H = 360, ink = '#0d0d1b', white = '#fff1cb', gold = '#ffbf55', red = '#ff6952', blue = '#72ebe6', muted = '#b4afca', panel = '#201e33';
const { sin, cos, PI, atan2, hypot, floor, min, max, random } = Math, tau = PI * 2;
const clamp = (x, a, b) => max(a, min(b, x)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y), angle = (a, b) => atan2(b.y - a.y, b.x - a.x);
let c, tex, canvas, clock = 0, mode = 'title', buttons = [], mouse = { x: -5, y: -5 }, keys = {}, held = false, audio, volume = true, shakeOn = true;
let seed = '', rng = 1, stage = 0, room = 0, rooms = [], hero, foes = [], shots = [], fx = [], loot = [], props = [], hazards = [], bag = [], gear = [], run, training = false, endless = false, slot = 0, shake = 0, notice = '', ttl = 0, db, ready = false, origin = 'title';
let save = { seen: Array.from({ length: 12 }, (_, i) => i + ':0'), history: [], wins: 0, checkpoint: null, unlocks: 0 };
function persist() {
    save.revision = (save.revision || 0) + 1;
    try {
        localStorage.setItem('shell-v1', JSON.stringify(save));
    }
    catch { }
    if (db)
        db.transaction('game', 'readwrite').objectStore('game').put(save, 'save');
}
function rosterReady() { migrateRoster(); ready = true; }
function load() {
    try {
        save = JSON.parse(localStorage.getItem('shell-v1')) || save;
    }
    catch { }
    try {
        let req = indexedDB.open('shellbound', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('game');
        req.onerror = rosterReady;
        req.onsuccess = () => {
            db = req.result;
            let q = db.transaction('game').objectStore('game').get('save');
            q.onsuccess = () => { if (q.result && (q.result.revision || 0) >= (save.revision || 0))
                save = q.result; rosterReady(); };
            q.onerror = rosterReady;
        };
    }
    catch {
        rosterReady();
    }
}
function rand() { rng = (Math.imul(1664525, rng) + 1013904223) >>> 0; return rng / 4294967296; }
function pick(n) { return floor(rand() * n); }
function tone(f, d = .09, type = 'square', gain = .035, end = f / 2) {
    if (!audio || !volume)
        return;
    let o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type;
    o.frequency.value = f;
    o.frequency.exponentialRampToValueAtTime(end, t + d);
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(t + d);
}
function msg(s) { notice = s; ttl = 2; }
function rect(x, y, w, h, color) { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function box(x, y, w, h, bg = panel, line = '#55465e') { rect(x, y, w, h, line); rect(x + 1, y + 1, w - 2, h - 2, bg); }
function txt(s, x, y, size = 10, color = white, align = 'left', weight = 500) {
    c.font = size >= 50 ? '700 ' + size + 'px Pixel,monospace' : (weight >= 700 || size <= 10 ? 700 : 500) + ' ' + size + 'px Vault,Pixel,monospace';
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(String(s), Math.round(x), Math.round(y));
}
function mid(s, y, size = 12, col = white) { txt(s, 320, y, size, col, 'center', 700); }
function btn(s, x, y, w, h, fn, on = false) {
    let hot = mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
    let surface = c.createLinearGradient(0, y, 0, y + h);
    surface.addColorStop(0, hot ? '#fff9d8' : on ? '#ffda86' : '#352d48');
    surface.addColorStop(1, hot ? '#ffdc98' : on ? '#f19b42' : '#19172b');
    box(x, y, w, h, surface, hot || on ? gold : '#65506a');
    txt(s, x + w / 2, y + h / 2, 11, hot || on ? ink : white, 'center', 700);
    gild(x, y, w, h, hot || on ? '#fff2b5' : '#9d7f78');
    if (hot)
        buttons.push(fn);
}
function glow(x, y, r, color) { let g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'transparent'); rect(x - r, y - r, 2 * r, 2 * r, g); }
function disk(x, y, r, color) { for (let i = -r; i <= r; i++) {
    let a = floor(Math.sqrt(r * r - i * i));
    rect(x - a, y + i, 2 * a + 1, 1, color);
} }
// Floor / guardian / accent / carved tile / volley / movement
const atlas = `Forgotten Catacombs|The Gravekeeper|ff985e|3c7eff99997e2424|0|0
Abandoned Armory|Iron Sentinel|bdcbea|8142241818244281|1|1
Poisoned Sewers|The Infested|93ee61|183c7effff7e3c18|2|2
Crystal Caverns|Prism Warden|57dafa|183c7edb5a3c1800|3|3
Molten Foundry|Furnace King|ff5238|081a3b7fef663c18|4|4
Clockwork Citadel|The Architect|e9b543|18db7ee7e77edb18|5|0
Celestial Ruins|Fallen Seraph|ffeac1|8142997e3c181818|6|1
Hollow Keep|The Hollow Crown|cf87ff|8142a5ffbd7e7e00|7|2
Verdant Weald|Antler Regent|78de92|01071f3d7b770e10|8|3
Saltwind Cliffs|Admiral Rook|4fdacb|183c181899995a3c|9|4
Saffron Dunes|The Sand Reader|f4be79|ff423c18183c42ff|1|2
Witchlight Fen|Mother Mire|b1df62|183c7eff0018183c|2|3
Stormspire|Copper Roc|84a4ff|0e1c387e1c387060|3|4
Winter Orchard|Lady Rime|acfcff|995a3cff3c5a9900|4|0
Scarlet Chapel|The Bell Eater|f83c63|183c7e6666ff0018|5|1
Sunken Library|Archivist Nacre|87c4da|0066ff999999ff66|6|2
Brass Menagerie|The Keymaker|f9b540|3c66663c181c181e|7|3
Gilded Bazaar|Prince of Coins|fee376|3c7edbbdbddb7e3c|8|4
Mothlight Grove|Velvet Monarch|db92dd|4266ff7e3cff6642|9|0
Fossil Beds|Old Jaw|ffc994|4266ff8100ff6642|0|1
Mirror Court|The Counterfeit|94f0ff|183c66c3c3663c18|2|4
Ink Reservoir|The Scribe|8786f9|071f3f7e7c7c4080|3|0
Blistering Caldera|Red Colossus|ff7948|2418183c245ac3ff|4|1
Hive of Amber|Matron Hex|ffd141|3c66c39999c3663c|5|2
Lantern Marsh|Wick Walker|b8fc98|183c7e5a5a7e3c18|6|3
Ivory Theatre|The Last Actor|ffd8c7|fff799ffbdc37e3c|7|4
Thorn Labyrinth|Briar Duchess|ef7d95|dbc37e183c5a9918|8|0
Cobalt Mines|The Deep Delver|519aff|7ec3181818181818|9|1
Skyrail Depot|Conductor Glint|c49b67|42ff4242ff4242ff|0|2
Broken Observatory|The Red Comet|fb8498|03071e3cf8f0c000|1|3
Drowned Basilica|Bishop of Tides|45dffe|183c187e18181818|3|1
Pearl Gardens|The Oyster Queen|ffb9d1|1899dbff7e3c1800|4|2
Obsidian Steps|Night Mason|9995de|03030f0f3f3fffff|5|3
Copper Canopy|The Coil Ape|ff9462|7ec39da5bd81ff00|6|4
Lunar Quarry|The Pale Hound|ccd9ff|1e3870e0e070381e|7|0
Windmill Fields|Gale Reaper|cbe79b|0c0cdf3cfb303000|8|1
Glass Reef|Shardfin|50f6d0|040c1c3c7cfe00ff|9|2
Ember Carnival|The Laughing Torch|ff9d37|183c7eff5a5a5aff|0|3
Ashen Gardens|Cinder Rose|e96b78|2466db7e3c185a18|1|4
Starless Theatre|The Marionette|c679ed|ff2424187e185a81|2|0
Thunder Plateau|The Drum Lord|bd9cff|81427effdbdbff7e|4|3
Silent Ossuary|Bone Harp|d6e6cf|81ffdbdbdb7e3c18|5|4
Opal Grotto|The Prism Eel|e6aafc|3c66183c66663c00|6|0
Royal Mint|The Tax Collector|ffde90|187e987e197e1800|7|1
Eclipse Monastery|Vowbreaker|f06999|3c7ec38181c37e3c|8|2
Aurora Shelf|Northstar|65fdd8|18183cffff3c1818|9|3
Meteor Forge|Anvil of Worlds|ff7654|03ff7e3c18183c7e|0|4
Gravity Well|The Black Lens|857aff|3c4299a5a599423c|1|0
Throne of Hours|The Final Minute|ffcb67|3c4291918d81423c|2|1
The Abyss|Sovereign of Silence|f69aff|8142bdff7e3c5a99|3|2`.split('\n').map(row => {
    let [place, boss, col, mark, pattern, motion] = row.split('|');
    return { place, boss, col: '#' + col, mark, pattern: +pattern, motion: +motion };
});
const floors = atlas.map(t => t.place), bosses = atlas.map(t => t.boss);
function rune(f, x, y, scale, color) {
    let hex = atlas[f].mark;
    for (let j = 0; j < 8; j++) {
        let row = parseInt(hex.slice(j * 2, j * 2 + 2), 16);
        for (let k = 0; k < 8; k++)
            if (row & (128 >> k))
                rect(x + k * scale, y + j * scale, scale, scale, color);
    }
}
const habitats = 'crypt forge swamp gem lava brass sky shadow leaf sea sand swamp storm frost crypt sea brass sand leaf crypt gem shadow lava brass swamp sky leaf gem brass storm sea sea shadow leaf frost leaf sea lava lava shadow storm crypt gem brass shadow frost lava shadow brass shadow'.split(' ');
function biome(f, col) {
    let style = habitats[f], dark = tint(col.slice(1), .32);
    c.save();
    c.beginPath();
    c.rect(40, 48, 560, 272);
    c.clip();
    for (let i = 0; i < 20; i++) {
        let x = 43 + i * 28, y = 48, h = 8 + floor(6 * sin(i * 38 + f)) + i % 8;
        for (let side = 0; side < 2; side++) {
            c.save();
            c.translate(x, side ? 320 : y);
            c.scale(1, side ? -1 : 1);
            switch (style) {
                case 'crypt':
                    rect(0, 0, 28, 3, dark);
                    break;
                case 'forge':
                case 'brass':
                    box(0, 0, 28, h, dark, ink);
                    for (let j = 0; j < 3; j++)
                        rect(4 + j * 8, 3, 4, h - 3, ink);
                    rect(12, h, 4, 3, col);
                    break;
                case 'swamp':
                case 'leaf':
                    for (let j = 0; j < h; j += 3) {
                        rect(10 + sin(j) * 4, j, 6, 6, dark);
                        rect(6 + sin(j) * 5, j, 5, 3, col + '9a');
                    }
                    break;
                case 'gem':
                case 'frost':
                    for (let j = 0; j < h + 8; j += 2) {
                        let w = floor((h + 8 - j) / 3);
                        rect(14 - w, j, w, 2, dark);
                        rect(14, j, w, 2, col + '99');
                    }
                    break;
                case 'lava':
                    for (let j = 0; j < 7; j++) {
                        rect(j * 4, 0, 4, h + sin(i + j + clock * 2) * 3, dark);
                        rect(j * 4, 0, 4, h * .5 + sin(i + j + clock * 2) * 3, col + 'aa');
                    }
                    break;
                case 'sand':
                case 'sea':
                    for (let j = 0; j < 7; j++) {
                        let t = sin((i * 7 + j) * .3 + (style === 'sea' ? clock * 2 : 0)) * 5;
                        rect(j * 4, 0, 4, 14 + t, dark);
                        rect(j * 4, 14 + t, 4, 2, col + '88');
                    }
                    break;
                case 'shadow':
                    rect(0, 0, 28, h, ink);
                    break;
                default:
                    disk(14, 0, h, dark);
                    disk(14, 0, h - 4, col + '55');
            }
            c.restore();
        }
    }
    for (let j = 0; j < 34; j++) {
        let x = 40 + ((j * 71 + f * 18 + clock * 11) % 560), y = 48 + ((j * 51 + clock * (style === 'storm' ? 133 : 15)) % 272);
        if (style === 'storm')
            rect(x, y, 1, 11, col + '70');
        else if (style === 'leaf' || style === 'swamp') {
            rect(x, y, 4, 2, col + '66');
            rect(x + 2, y - 2, 4, 2, col + '66');
        }
        else if (style === 'frost' || style === 'sky') {
            rect(x - 1, y, 5, 1, col + '77');
            rect(x + 1, y - 2, 1, 5, col + '77');
        }
        else if (style === 'shadow' || style === 'sea')
            rect(x, 360 - y, 5, 1, col + '66');
    }
    c.restore();
}
let archiveIndex = 0;
function gallery() {
    const f = archiveIndex, t = atlas[f];
    let a = t.col;
    for (let j = 0; j < 50; j++) {
        let x = 22 + j % 10 * 30, y = 70 + floor(j / 10) * 42, hot = mouse.x >= x && mouse.x < x + 28 && mouse.y >= y && mouse.y < y + 39;
        box(x, y, 28, 39, j === f ? '#493952' : ink, hot || j === f ? gold : '#53435b');
        rune(j, x + 6, y + 4, 2, atlas[j].col);
        txt(j + 1, x + 14, y + 30, 10, white, 'center');
        if (hot)
            buttons.push(() => archiveIndex = j);
    }
    txt('Choose a seal to inspect its guardian.', 23, 297, 12, muted);
    btn('<', 22, 313, 54, 25, () => archiveIndex = (f + 49) % 50);
    btn('>', 266, 313, 54, 25, () => archiveIndex = (f + 1) % 50);
    txt('FLOOR   ' + (f + 1) + ' / 50', 170, 326, 12, gold, 'center');
    box(335, 60, 286, 278, ink, a);
    c.save();
    c.beginPath();
    c.rect(336, 61, 284, 180);
    c.clip();
    c.translate(316, 41);
    c.scale(.51, .63);
    rect(40, 30, 560, 300, tint(t.col.slice(1), .2));
    biome(f, a);
    scenery(f, a);
    c.restore();
    c.save();
    c.translate(478, 157);
    c.scale(2.2, 2.2);
    guardian({ x: 0, y: 0, flash: 0 }, f);
    c.restore();
    fitText(t.place, 347, 256, 260, 13, a);
    fitText(t.boss, 347, 279, 260, 18);
    fitText(creatures[f].score.join('   >   ').toUpperCase(), 347, 302, 260, 11, gold);
    fitText(creatures[f].mobs.join(' / '), 347, 321, 260, 10, muted);
}
// Loot belongs to the room, including after a checkpoint.
function spill(e) {
    var _a;
    let piles = (_a = rooms[room]).coins ?? (_a.coins = []);
    if (e.boss)
        supply(e, 'coins', 30);
    for (let j = 0; j < (e.boss ? 5 : 1); j++) {
        let a = e.phase + j * tau / 5;
        let p = { x: clamp(e.x + cos(a) * (e.boss ? 25 : 4), 49, 591), y: clamp(e.y + sin(a) * (e.boss ? 25 : 4), 62, 303), age: 0, value: 1 };
        for (let o of props)
            if (o.hp > 0 && dist(o, p) < 21)
                p.x = o.x + (p.x < o.x ? -22 : 22);
        piles.push(safeLoot(p));
    }
}
function collect(dt) {
    let piles = rooms[room].coins ?? [], total = 0;
    for (let j = piles.length - 1; j >= 0; j--) {
        let p = piles[j];
        p.age += dt;
        if (p.age > .18 && dist(hero, p) < (run.pet === 5 ? evolved(5) ? 170 : 90 : 18)) {
            total += p.bag ? p.value : 1;
            piles.splice(j, 1);
            burst(p, gold, 6);
        }
    }
    if (total) {
        run.gold += total;
        tone(960, .14, 'triangle', .12, 1740);
        fx.push({ x: hero.x, y: hero.y - 14, vx: 0, vy: -35, t: .72, caption: '+' + total + ' G' });
        invoke('collect', hero);
        if (rooms[room].clear)
            checkpoint();
    }
}
function drawCoins() {
    for (let p of rooms[room].coins || []) {
        if (p.bag) {
            drawSupply(p);
            continue;
        }
        let x = p.x, y = p.y - 12 * Math.abs(sin(min(1, p.age * 3) * PI)), w = 2 + floor(3 * Math.abs(sin(clock * 4 + x)));
        rect(x - 6, p.y + 4, 12, 2, ink);
        glow(x, y, 15, '#ffac3566');
        coin(x, y, w);
        if (sin(clock * 5 + x) > .8) {
            rect(x + 3, y - 9, 1, 5, white);
            rect(x + 1, y - 7, 5, 1, white);
        }
    }
}
// Each relic has a unique event, delivery and impact combination.
const events = ['fire', 'reload', 'roll', 'alt', 'collect', 'hurt', 'kill', 'impact', 'enter', 'pulse'];
const triggers = ['Every sixth shot', 'On reload', 'On dodge', 'On ultimate', 'Every 5th coin pickup (half damage)', 'When hit', 'On kill', 'Every eighth hit', 'On room entry', 'Every 7 seconds'];
const paths = ['seeker', 'ricochet fan', 'returning axe', 'orbiting saw', 'falling spears', 'crossfire', 'spiral', 'piercing lance', 'reverse wave', 'twin helix', 'sentry', 'scatter mine'];
const elements = ['frost', 'ember', 'siphon', 'shock', 'gravity', 'gust', 'venom', 'silence', 'shatter', 'ward'];
function signature(p) {
    if (p.i === 3 && p.j === 0)
        return { disabled: true, text: 'No passive' };
    let event = (p.cut + p.i * 3) % 10, element = (p.family + event * 3 + p.i * 2) % 10, form = (p.i + element * 5 + event * 7) % 12;
    return { event, element, form, text: triggers[event] + ' • ' + elements[element] + ' ' + paths[form] };
}
let procTimers = {}, counts = {}, fields = [];
function invoke(event, point) {
    if (!hero || hero.hp <= 0)
        return;
    let id = events.indexOf(event), n = counts[event] = (counts[event] || 0) + 1;
    if ((id === 4 && n % 5) || (id === 0 && n % 6) || (id === 7 && n % 8))
        return;
    for (let p of gear) {
        if (p.empty)
            continue;
        let a = signature(p);
        if (a.disabled || a.event !== id || (procTimers[p.id] || 0) > run.time)
            continue;
        procTimers[p.id] = run.time + (id === 4 ? 12 : id === 5 ? 1.5 : 2.4);
        let target = foes.filter(e => e.hp > 0).sort((a, b) => dist(point, a) - dist(point, b))[0] || mouse;
        cast(a, point, target, p, (id === 4 ? 2.5 : 5) * powerAt());
    }
}
function cast({ form, element }, point, target, p, power = 5 * powerAt()) {
    let origin = { x: point.x, y: point.y }, dir = angle(point, target), damage = power;
    let opts = { relic: true, element, ammo: part(2, element * 10 + form % 10), t: 1.6 };
    let launch = (a, speed = 235, o = {}, from = origin) => projectile(from, a, speed, damage, { ...opts, ...o });
    burst(point, '#' + pigments[element], 6);
    switch (form) {
        case 0:
            launch(dir, 270, { home: true, pierce: true });
            break;
        case 1:
            for (let k = -1; k <= 1; k++)
                launch(dir + k * .42, 280, { bounce: 3 });
            break;
        case 2:
            launch(dir, 320, { back: true, pierce: true, t: 1.18 });
            break;
        case 3:
            launch(dir, 1, { orbit: dir, pierce: true, t: 2.1 });
            break;
        case 4:
            for (let k = -1; k <= 1; k++)
                launch(PI / 2, 340, { pierce: true }, { x: target.x + 24 * k, y: 52 });
            break;
        case 5:
            for (let x of [43, 597])
                launch(x === 43 ? 0 : PI, 360, { pierce: true }, { x, y: target.y });
            break;
        case 6:
            for (let k = 0; k < 5; k++)
                launch(dir + k * tau / 5, 220, { turn: 1.8 });
            break;
        case 7:
            launch(dir, 720, { pierce: true });
            shots.at(-1).d *= 2;
            break;
        case 8:
            for (let k = 0; k < 6; k++) {
                let a = k * tau / 6;
                launch(a + PI, 215, { t: .54 }, { x: clamp(target.x + cos(a) * 98, 42, 598), y: clamp(target.y + sin(a) * 98, 53, 314) });
            }
            break;
        case 9:
            for (let s of [-1, 1])
                launch(dir, 255, { wave: s, base: dir, pierce: true });
            break;
        case 10:
        case 11:
            fields.push({ ...origin, opts, damage, life: form === 10 ? 3 : 1.3, mine: form === 11, cd: .1 });
            break;
    }
}
function magic(dt) {
    if ((hero.pulse = (hero.pulse || 0) + dt) >= 7) {
        hero.pulse = 0;
        invoke('pulse', hero);
    }
    for (let f of fields) {
        f.cd -= dt;
        f.life -= dt;
        let target = foes.filter(e => e.hp > 0).sort((a, b) => dist(f, a) - dist(f, b))[0];
        if (f.mine) {
            if (f.life <= 0 || target && dist(f, target) < 46) {
                for (let i = 0; i < 8; i++)
                    projectile(f, tau * i / 8, 230, f.damage, { ...f.opts, t: .48 });
                f.life = 0;
            }
        }
        else if (target) {
            f.aim = angle(f, target);
            if (f.cd <= 0) {
                projectile(f, f.aim, 260, f.damage, f.opts);
                f.cd = .79;
            }
        }
    }
    fields = fields.filter(f => f.life > 0);
}
function trajectory(s, dt) {
    if (s.back && s.t < .63) {
        let a = angle(s, hero);
        s.vx = cos(a) * 320;
        s.vy = sin(a) * 320;
        if (dist(s, hero) < 8)
            s.t = 0;
    }
    if (s.orbit != null) {
        s.orbit += dt * 6;
        s.vx = (hero.x + cos(s.orbit) * 52 - s.x) / dt;
        s.vy = (hero.y + sin(s.orbit) * 52 - s.y) / dt;
    }
    if (s.wave) {
        let a = s.base + s.wave * sin(s.t * 15) * .62;
        s.vx = cos(a) * 255;
        s.vy = sin(a) * 255;
    }
}
// Gravity groups enemies sideways. Never add velocity toward the knight.
function queueGravity(e, center) {
    if (training || e.hp <= 0 || e === center)
        return;
    const dx = e.x - hero.x, dy = e.y - hero.y, r = hypot(dx, dy);
    if (!r)
        return;
    const offset = ((center.y - e.y) * dx - (center.x - e.x) * dy) / r;
    // Only the strongest pull applies, regardless of pellets or collision substeps.
    if (Math.abs(offset) > Math.abs(e.gravityOffset || 0))
        e.gravityOffset = offset;
}
function resolveGravity(dt) {
    for (const e of foes) {
        const offset = e.gravityOffset;
        if (!offset)
            continue;
        e.gravityOffset = 0;
        if (e.hp <= 0)
            continue;
        const x = e.x, y = e.y, r = dist(e, hero);
        if (!r)
            continue;
        const move = clamp(offset * 2, -42, 42) * dt / r;
        travel(e, (hero.y - y) * move, (x - hero.x) * move, enemyBox(e));
        // Wall sliding can remove one component of a sideways movement.
        if (dist(e, hero) < r) {
            e.x = x;
            e.y = y;
        }
    }
}
function enchant(s, e) {
    if (!s.relic) {
        invoke('impact', e);
        return;
    }
    switch (s.element) {
        case 0:
            e.slow = 2.6;
            break;
        case 1:
            e.burn = 2;
            e.burnOwner = s.companion;
            break;
        case 2:
            siphon(1.2);
            break;
        case 3:
            for (let u of foes)
                if (u !== e && dist(u, e) < 105)
                    hit(u, s.d * .6, false, false, s.companion);
            break;
        case 4:
            for (let u of foes)
                if (dist(u, e) < 150)
                    queueGravity(u, e);
            break;
        case 5:
            burst(e, '#b5fccc', 5);
            break;
        case 6:
            e.poison = 4;
            e.poisonOwner = s.companion;
            break;
        case 7:
            e.cd = max(e.cd, e.boss ? .45 : 1.6);
            break;
        case 8:
            for (let j = 0; j < 5; j++)
                projectile(e, tau * j / 5, 185, 4 * powerAt(), { relic: true, companion: s.companion, t: .34, used: new Set([e]), ammo: s.ammo });
            break;
        case 9:
            hero.inv = max(hero.inv, .22);
            break;
    }
}
let postBattle = false;
const BOSS_ROOM = 49, SECRET_ROOM = 60;
function buildFloor() {
    rooms = Array.from({ length: 61 }, (_, i) => ({
        clear: training || i >= 50 && i < 55 || i === SECRET_ROOM, seen: false, loot: [], props: [], hazards: [], coins: [], supplies: [],
        exits: [-1, -1, -1, -1], main: i, type: i === 49 ? 'Boss' : i === 60 ? 'Secret' : i >= 55 ? 'Crypt' : i >= 50 ? 'Shop' : i === 0 ? 'Gate' : 'Hall'
    }));
    for (let i = 0; i <= BOSS_ROOM; i++) {
        rooms[i].exits[0] = i - 1;
        rooms[i].exits[1] = i === BOSS_ROOM ? -2 : i + 1;
    }
    function branch(i, main, dir) {
        rooms[main].exits[dir] = i;
        rooms[i].exits[dir ^ 1] = main;
        rooms[i].main = main;
    }
    for (let j = 0; j < 5; j++) {
        branch(50 + j, 10 * j + 2 + pick(3), 2);
        cryptDoor(10 * j + 5 + pick(4), 55 + j);
    }
    branch(SECRET_ROOM, 1 + 10 * pick(5), 3);
    rooms[SECRET_ROOM].hidden = true;
    for (let i = 0; i < rooms.length; i++) {
        let t = rooms[i];
        if (t.type === "Crypt")
            t.prize = rollItem(true);
        t.pattern = pick(4);
        if (training) {
            roomGeometry(t, i);
            continue;
        }
        if (t.clear)
            for (let j = 0; j < 3; j++)
                t.loot.push(drop(225 + j * 95, 183, i === SECRET_ROOM ? 0 : 20 + pick(24) + min(160, stage * 4)));
        let rare = (i < 49 || t.type === 'Crypt') && rand() < (t.type === 'Crypt' ? .16 : .045) ? pick(6) : -1;
        for (let j = 0; j < 6; j++) {
            let golden = j === rare;
            let x = 124 + (j % 3) * 166 + pick(61), y = 83 + floor(j / 3) * 169 + pick(22) + (j < 3 ? 1 : -1) * (t.pattern === j % 3 ? 35 : 0);
            // Keep the central aisle and both branch landings open.
            if (Math.abs(x - 320) < 33)
                x = x < 320 ? 276 : 364;
            t.props.push({ x, y, golden, barrel: !golden && pick(2), hp: golden ? 45 : 22 });
        }
        roomGeometry(t, i);
    }
    addResidentRooms();
}
// Add branches after generation so legacy seeds and loot rolls stay intact.
const firstResident = 61;
const chamberNames = ['Fortune', 'Black market', 'Library', 'Forge', 'Altar', 'Sealed dial'];
function addResidentRooms() {
    if (training || run.arena || run.trial)
        return;
    let key = Array.from(run.seed).reduce((v, ch) => Math.imul(v ^ ch.charCodeAt(0), 16777619), stage + 1) >>> 0;
    const pool = [0, 1, 2, 3, 4, 5];
    for (let i = 55; i < 60; i++) {
        let t = rooms[i];
        t.visitor ?? (t.visitor = pool.splice(key % pool.length, 1)[0]);
        key = (Math.imul(key, 1664525) + 1013904223) >>> 0;
    }
    if (rooms[firstResident]) {
        for (let t of rooms.slice(firstResident))
            furnish(t);
        return;
    }
    chamberNames.forEach((type, host) => {
        let id = firstResident + host, main = 1 + host * 8;
        // Keep side doors off shop, secret and crypt landings.
        while (rooms[main].exits.slice(2).some(d => d >= 0) || main === 2)
            main++;
        let t = { type, main, host, clear: true, seen: false, loot: [], props: [], hazards: [], coins: [], supplies: [], exits: [-1, -1, -1, main], pattern: (host + stage) % 4 };
        rooms[id] = t;
        rooms[main].exits[2] = id;
        roomGeometry(t, id);
        furnish(t);
        t.weather = null;
        t.devices = [{ kind: 'spikes', x: 111, y: 183, offset: 1.2 }, { kind: 'vent', x: 529, y: 183, offset: 2.6 }];
    });
}
function links(i) { return rooms[i].exits; }
function danger(i = room) { return min(stage, 75) + rooms[i].main / 49 + (rooms[i].type === 'Crypt' ? 1 : 0); }
function vitality(kind, i) {
    return Math.round((102 + kind * 6) * basePower(i) * (1 + .006 * progressAt(i)) * (rooms[i].type === 'Crypt' ? 1.25 : 1));
}
function resources() {
    return { stamina: 10, rest: 0, healing: 0, wounds: 0 };
}
function restoreSave() {
    const legacy = !rooms[0]?.exits;
    hero = { ...resources(), ...hero, hp: clamp(Math.ceil(hero.hp / 5) * 5, 5, 100) };
    if (legacy) {
        // Carry a v4 loadout to the equivalent point on the longer route.
        const old = rooms, oldRoom = room;
        buildFloor();
        const mapping = [0, 1, 50, 3, 49, 60, 2, 55];
        for (let i of [0, 1, 6, 3, 2, 5, 7, 4]) {
            if (!old[i])
                continue;
            let target = rooms[mapping[i]];
            for (let key of ['clear', 'seen', 'props', 'hazards', 'loot', 'coins'])
                if (old[i][key] != null)
                    target[key] = old[i][key];
        }
        rooms[60].hidden = old[5]?.hidden ?? true;
        room = mapping[oldRoom] ?? 0;
        if (room === 49)
            for (let j = 0; j < 49; j++)
                rooms[j].clear = rooms[j].seen = true;
    }
    addResidentRooms();
    delete hero.hunger;
    delete hero.starve;
    rooms.forEach((t, i) => {
        t.supplies = (t.supplies || []).filter(p => p.kind === 'heart');
        for (let p of t.coins || [])
            if (!p.bag)
                p.value = 1;
        if (t.layout === 7 && !legacy)
            spaceTraps(t, i);
        else if (t.layout !== 71 || legacy) {
            t.hazards = t.hazards.filter(h => h.expires);
            roomGeometry(t, i);
        }
        if (!t.seen && t.walls?.[0]?.style == null) {
            buildCover(t, i);
            seatDevices(t);
        }
    });
}
function consumeStamina(cost) {
    if (hero.stamina + 1e-7 < cost)
        return false;
    hero.stamina = max(0, hero.stamina - cost);
    hero.rest = .75;
    return true;
}
function survival(dt) {
    let h = hero;
    h.rest = max(0, h.rest - dt);
    if (!h.rest)
        h.stamina = min(10, h.stamina + dt * (1 + run.recovery) * 1.5 * (1 + companionBuff('Tender')));
}
function siphon(amount) {
    if (hero.hp <= 0 || hero.hp >= maxLife() || training)
        return;
    if (run.time < (hero.nextLeech || 0))
        return;
    hero.nextLeech = run.time + .24;
    hero.healing += amount * .12;
    if (hero.healing >= 5) {
        hero.healing -= 5;
        changeHealth(5);
    }
}
function healthDamage(n) {
    // Accumulate armor rounding across hits but only break half hearts.
    let amount = (n / 8) * stats().armor * (1 + .35 * stats().curse) * (1 + min(.65, danger() * .013));
    let raw = amount + hero.wounds, halves = max(1, floor(raw));
    hero.wounds = max(0, raw - halves);
    changeHealth(-halves * 5);
}
function supply(pos, kind, value = 1) {
    let p = { x: clamp(pos.x, 52, 588), y: clamp(pos.y, 65, 300), kind, value, age: 0 };
    for (let o of props)
        if (o.hp > 0 && dist(o, p) < 23)
            p.x = o.x + (p.x < o.x ? -24 : 24);
    safeLoot(p);
    if (kind === 'coins')
        rooms[room].coins.push({ ...p, bag: value > 1 });
    else
        rooms[room].supplies.push(p);
}
function spoils(e) {
    if (e.boss)
        return;
    if (rand() < .08)
        supply({ x: e.x + 13, y: e.y }, 'heart');
}
function breakCrate(o) {
    if (o.broken || training)
        return;
    o.broken = true;
    let r = rand();
    if (o.golden) {
        burst(o, gold, 26);
        tone(720, .24, 'triangle', .09, 1220);
        if (r < .48) {
            let item = drop(o.x, o.y);
            item.p = part(r < .24 ? pick(8) : 8 + pick(4), item.p.j);
            loot.push(safeLoot(item));
        }
        else if (r < .82)
            supply(o, 'heart');
        else
            supply(o, 'coins', 25 + pick(26));
    }
    else if (r < .12)
        supply(o, 'coins');
    else if (r < .12 + 1 / 30)
        supply(o, 'heart');
}
function collectSupplies(dt) {
    let pile = rooms[room].supplies, changed = false;
    for (let i = pile.length - 1; i >= 0; i--) {
        let p = pile[i];
        p.age += dt;
        if (p.age < .14 || dist(hero, p) > 19)
            continue;
        if (hero.hp >= maxLife() || hero.hp <= 0)
            continue;
        changeHealth(10);
        pile.splice(i, 1);
        changed = true;
        tone(570, .22, 'triangle', .08, 920);
        burst(p, red, 8);
    }
    if (changed && rooms[room].clear)
        checkpoint();
}
function throughGate(dx, dy) {
    if (training || run.arena || !rooms[room].clear)
        return;
    let i = nearDoor();
    if (i < 0 || dist(hero, doorPoint(i)) > 27 || [-dx, dx, -dy, dy][doorSide(i)] <= 0)
        return;
    if ((room === BOSS_ROOM || rooms[room].awakened) && shots.some(s => s.resolving))
        return;
    let dest = links(room)[i];
    if (dest === -2) {
        if (run.trial) {
            finish(true);
            return;
        }
        if (stage % 50 === 49 && !endless) {
            finish(true);
            return;
        }
        stage++;
        buildFloor();
        enter(0);
    }
    else {
        let side = doorSide(i), portal = rooms[dest].exits[4] === room ? rooms[dest].portal : null;
        enter(dest, side ^ 1);
        if (portal) {
            hero.x = portal.x + [32, -32, 0, 0][portal.side];
            hero.y = portal.y + [0, 0, 32, -32][portal.side];
            freePoint(hero);
        }
    }
}
function clearRoom() {
    const t = rooms[room];
    if (t.clear)
        return;
    t.clear = true;
    freePoint(hero);
    if (!t.awakened)
        loot.push(drop(320, 183));
    run.clears = (run.clears || 0) + 1;
    if (run.pet === 1 && run.clears % (evolved(1) ? 2 : 3) === 0)
        changeHealth(5);
    if (run.arena) {
        let pool = [0, 1, 2, 3, 4];
        t.draft = [0, 1, 2].map(() => pool.splice(pick(pool.length), 1)[0]);
    }
    if (t.type === 'Boss' || t.awakened) {
        postBattle = shots.length > 0;
        for (let shot of shots)
            shot.resolving = true;
        if (!run.trial && !run.arena && !t.awakened)
            save.unlocks = max(save.unlocks, min(50, stage + 1));
        if (!t.awakened)
            loot.push(drop(390, 183));
    }
    if (t.type === 'Crypt' || t.type === 'Boss' || t.awakened) {
        // Bank a heart on the ground if the knight is already at full health.
        if (hero.hp === maxLife())
            supply({ x: 254, y: 183 }, 'heart');
        else {
            changeHealth(10);
            burst(hero, red, 12);
        }
    }
    msg(run.arena ? 'Wave clear   /   N to draft' : t.awakened ? 'Secret guardian defeated' : t.type === 'Boss' ? 'Guardian defeated   /   East gate' : t.type === 'Crypt' ? 'Crypt cleared   /   +1 heart' : 'Room clear   /   Walk through a gate');
    honorClear(t);
    checkpoint();
    tone(380, .4, 'triangle', .1, 950);
}
const lifeGlyph = ['01100110', '11111111', '11111111', '11111111', '01111110', '00111100', '00011000'];
function lifeIcon(x, y, halves, scale = 1) {
    for (let j = 0; j < 7; j++)
        for (let i = 0; i < 8; i++)
            if (lifeGlyph[j][i] === '1') {
                let filled = i < 4 * halves;
                c.fillStyle = filled ? (j > 4 ? '#b12b4e' : j === 1 && i === 2 ? '#ffdbbd' : '#ff5168') : '#48334a';
                c.fillRect(x + i * scale, y + j * scale, scale, scale);
            }
}
function meters() {
    const h = hero, t = rooms[room], z = stats();
    let grad = c.createLinearGradient(0, 0, 0, 30);
    grad.addColorStop(0, '#261f36');
    grad.addColorStop(1, '#100f1e');
    rect(5, 4, 630, 24, grad);
    for (let x of [143, 272, 401, 536, 583]) {
        rect(x, 7, 1, 17, '#49394d');
        rect(x, 14, 1, 3, '#ae8156');
    }
    function header(x, end, label, value, col) {
        txt(label, x, 10, 9, col, 'left', 700);
        txt(value, end, 10, 9, white, 'right', 700);
    }
    function segments(x, w, total, amount, col, highlight) {
        let width = w / total;
        for (let j = 0; j < total; j++) {
            let left = x + j * width, fill = (width - 1) * clamp(amount - j, 0, 1);
            c.fillStyle = '#44384e';
            c.fillRect(left, 17, width - 1, 7);
            c.fillStyle = col;
            c.fillRect(left, 17, fill, 7);
            c.fillStyle = highlight;
            c.fillRect(left, 17, fill, 1);
        }
    }
    header(11, 136, 'HEALTH', h.hp / 10 + '/' + maxLife() / 10, '#ff7a88');
    for (let j = 0; j < maxLife() / 10; j++)
        lifeIcon(Math.round(22 + j * 25.3) / 2, 17, clamp(h.hp / 5 - j * 2, 0, 2));
    header(151, 264, 'STAMINA', floor(h.stamina) + '/10', blue);
    segments(151, 113, 10, h.stamina, h.stamina >= 3 ? '#43cbc8' : '#956fb3', '#aafaf2');
    const cap = z.cap, units = cap <= 32 ? cap : 20;
    if (run.blade) {
        let flying = shots.find(s => s.blade);
        header(280, 394, 'BLADE', flying ? flying.returning ? 'BACK' : 'OUT' : 'READY', colors[6]);
        segments(280, 115, 1, flying ? .15 : 1, colors[6], white);
    }
    else {
        header(280, 394, h.reload ? 'RELOAD' : 'AMMO', h.ammo + '/' + cap, gold);
        segments(280, 115, units, (h.reload ? 1 - h.reload / z.reload : h.ammo / cap) * units, h.reload ? muted : gold, white);
    }
    fitText(training ? 'TRAINING GROUNDS' : floors[stage % 50], 408, 10, 121, 10, training ? blue : atlas[stage % 50].col);
    fitText(training ? floor(run.damage) + ' DAMAGE' : run.trial ? run.trial.kind + '  ' + (run.trial.kind === 'Daily' ? (room === 49 ? 10 : room + 1) + '/10  ' : '') + floor(run.time) + 's' : run.arena ? 'Wave ' + run.wave + '   ' + t.type : 'F' + (stage + 1) + '   /   ' + (t.main + 1) + ' of 50   ' + t.type, 408, 21, 121, 9, white);
    txt('GOLD', 559, 10, 9, gold, 'center', 700);
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 10px Vault,Pixel,monospace';
    c.fillStyle = white;
    c.fillText(String(run.gold), 559, 21, 40);
    c.restore();
    for (let [label, cost, cd, y] of [['ROLL', 3, h.roll, 10], ['ULT', 5, h.alt, 21]]) {
        let color = h.stamina >= cost && !cd ? blue : muted;
        txt(label, 588, y, 8, color, 'left', 700);
        txt(cd ? cd.toFixed(1) + 's' : cost, 629, y, 8, color, 'right', 700);
    }
}
function drawSupply(p) {
    const x = p.x, y = p.y + sin(clock * 4 + p.x) * 1.7;
    let col = p.kind === 'heart' ? red : gold;
    shadow(x, p.y + 7, 8);
    glow(x, y, 20, col + '66');
    if (p.bag) {
        box(x - 7, y - 3, 15, 11, ink, col);
        rect(x - 5, y - 6, 11, 4, '#b17345');
        rect(x - 3, y - 8, 7, 2, gold);
        coin(x, y + 2, 3);
        box(x - 13, y - 21, 27, 12, ink, '#a77532');
        txt(p.value + 'G', x, y - 15, 9, gold, 'center');
    }
    else
        lifeIcon(x - 8, y - 7, 2, 2);
}
// Mirrored half-sprites, eye line, articulated motion, attack score, native species.
const creatures = `0f1f3f3f33737f1f0b1f373333|4|dig|grave fan grave cross|Skull Wisp/Grave Rat/Bone Guard
8183c77f3fffff7f671f3733|5|piston|wall rail wheel|Bolt Beetle/Shield Pup/Rust Drone
10385c3f7ff73f7bdf36336c|4|ooze|spore split brood|Sludge Tick/Mire Slug/Gas Toad
0103070f573f7f3f1f0f070301|5|refract|mirror prism mirror rain|Quartz Bat/Glass Mite/Shard Spider
4143673f3f197fffbf3f7f77|4|stoke|kiln wave kiln flare|Coal Imp/Slag Ox/Ashling
185a7e5aff877eff5a7e1818|5|ratchet|cog orbit cog rail|Gear Flea/Brass Crow/Spring Knight
814327171f7ffff7331b0f0701|5|soar|feather rain dive|Dawn Finch/Halo Eye/Wing Guard
4145637f3f3f3313071f3363|6|haunt|eclipse cage spiral|Void Leech/Crown Shade/Keep Ghost
44547627173f3f1f0f1b3333|6|rear|antler root charge|Bark Boar/Fern Owl/Twigkin
0103073fff0f1f077f371b33|6|sail|broadside anchor tide|Salt Crab/Cliff Gull/Rope Eel
071f373f1f0f1f3f67f31f7f|4|drift|sand hourglass gust|Dune Viper/Scarab/Dust Jackal
03061f7fff0f0b1f3f7fff63|6|brew|bubbles spore trap|Bog Fly/Bog Hag/Willow Toad
8040e3f7ff3f1f0f03731b0c|5|swoop|fork dive bolt|Spark Hawk/Wire Wasp/Storm Ram
111b3f071f3f331f0f1f3f7f|6|bloom|snow hail frost|Ice Hare/Rime Wolf/Orchard Spirit
03071f3f3f373f7fff000303|5|toll|bell echo pulse|Choir Bat/Wax Child/Blood Monk
01031ffbf7ff7f3737376666|5|swim|pages ink tide|Bookworm/Scroll Ray/Quill Eel
071f1b1f0703031f731f030f|2|turn|key lock cage|Latch Lynx/Key Mouse/Lockjaw
0307273f1f7ffff31f3f3363|4|toss|coin tax rain|Coin Mimic/Carpet Asp/Gold Scarab
604173f7ff7f3ff7e3614000|4|flutter|butterfly dust spiral|Silk Moth/Pollen Sprite/Loom Beetle
0f3f7f73633f33007f3f190f|3|snap|fang jaws fang roar|Fossil Bug/Bone Drake/Tar Hound
031f33313f737f3f33311f03|5|reflect|twin mirror twin rail|Silver Echo/Glass Duelist/Copycat
03071f3f3f1f77377f66c4c6|4|write|scribe ink pages|Ink Blob/Pen Squid/Blot Bat
030f1f7fffdfdf7f37377773|4|quake|quake kiln wave|Cinder Brute/Lava Skink/Magma Tick
4143371f7fefbf1f0f1f0f03|3|buzz|hex brood sting|Honey Ant/Worker Bee/Amber Grub
03031f373f331f07031f3333|5|flicker|wick flare trap|Wick Fly/Reed Ghost/Lamp Lizard
30387f7f733f1f0b071b3733|4|bow|curtain mask echo|Mask Imp/Stage Rat/Ivory Puppet
1143577f1f3f330f1f373f7f|6|twine|hedge root thorn|Thorn Cat/Briar Bud/Vine Drake
031f3f7f0f1f3f77773f1b33|4|strike|pick cave rail|Tin Mole/Drill Bug/Ore Worm
1f1f7f0f0b0f7fff373f7b33|4|steam|train wall whistle|Rail Dog/Soot Crow/Boiler Bot
804023177f3f3b1f0f070301|6|streak|comet orbit meteor|Rock Wisp/Star Flea/Comet Pup
0103070f1f1b0f77371f3f7f|5|pray|font tide cross|Kelp Monk/Chapel Fish/Flood Wraith
1147757f373f0f037f3f1f07|5|open|pearl bubbles shell|Coral Crab/Pearl Slime/Shell Ray
3f3f0f1f7fff9f1f3f1b3b73|3|build|steps wall hammer|Stone Roach/Basalt Dog/Brick Ogre
070f3f7f771f3f7ff3f36373|4|pound|coil charge quake|Cable Ape/Coil Snake/Copper Wren
404067371f3f331f0f1b3737|6|howl|moon howl fang|Moon Cub/Chalk Bat/Silver Hound
1060331f7f1f1b1f073f63c1|6|reap|wind scythe gust|Hay Imp/Field Crow/Mill Rat
01038fc77f3f1f0b0f073360|7|fin|fin shard dive|Reef Shark/Glass Urchin/Needlefish
42277f1f3f330b1f3f376363|5|juggle|juggle flare mask|Torch Jester/Fire Bat/Spark Clown
032377ff7f371f0333630303|5|unfurl|rose thorn ash|Ash Bee/Petal Wisp/Charred Bud
ff2222371f0f1f77d3071b33|5|strings|strings curtain trap|String Doll/Velvet Bat/Thread Spider
2227331f777fff7f7f3f1b33|3|drum|drum pulse fork|Drum Imp/Thunder Goat/Cloud Ray
414377371f1717171f3f7303|4|pluck|harp echo cage|Rib Bat/Skull Piper/Bone Locust
03070f1f3f1b0f03070e1c38|5|slither|eel prism wave|Opal Eel/Cave Shrimp/Glow Fish
030f7f1f1b0f773f7f7f3733|4|weigh|audit coin lock|Purse Thief/Mint Drone/Stamp Golem
0143671f3f330f1f7fbb1b33|5|kneel|vow eclipse rail|Sun Monk/Umbra Fox/Void Nun
010303477fff3f0f47030301|5|shine|star snow orbit|Frost Elk/Aurora Owl/Snow Hare
80ff7f3f1f0f071f3f3f7763|4|forge|anvil hammer meteor|Forge Tick/Star Ox/Comet Beetle
071f3f73e1c1c1e1733f1f07|5|lens|lens spiral collapse|Lens Orb/Gravity Eel/Dark Mite
031f37737b7f7f773f1f3763|5|tick|clock hourglass chime|Clock Mouse/Minute Hand/Time Moth
814367371f7fffbf731f372363|5|ascend|silence collapse star eclipse|Hush Wraith/Abyss Eye/Null Knight`.split('\n').map((row, f) => {
    let [bits, line, motion, score, mobs] = row.split('|');
    return { rows: bits.match(/../g).map(s => parseInt(s, 16)), eye: +line, motion, score: score.split(' '), mobs: mobs.split('/') };
});
function pose(f, t, wind) {
    let motion = creatures[f].motion, w = sin(t), u = cos(t), swing = sin(t * 2), l = .46, b = 1, j = 5, x = 0, y = 0;
    switch (motion) {
        case 'dig':
            y += b * wind * 7 - w * 2;
            break;
        case 'piston':
            y += j < 4 ? 6 * wind : 2 * swing;
            break;
        case 'ooze':
            x = sin(t + j) * 3;
            y += 4 * w * l;
            break;
        case 'refract':
            x = sin(t + j * PI) * wind * 4;
            break;
        case 'stoke':
            y += j < 4 ? sin(t * 3 + j) * 4 : w;
            break;
        case 'ratchet':
            x = floor(w * 3) * (b ? 1 : -1);
            break;
        case 'soar':
            y += 5 * w - 3 * wind;
            x = u * 2;
            break;
        case 'haunt':
            x = sin(t + j * .4) * l * 6;
            y += 3 * u;
            break;
        case 'rear':
            y -= wind * (1 - l) * 8;
            x = 3 * w * l;
            break;
        case 'sail':
            x = y * .2 * w;
            y += 2 * u;
            break;
        case 'drift':
            x = l * l * 7 * swing;
            y += 3 * w;
            break;
        case 'brew':
            x = (1 - l) * 4 * u;
            y += b * 3 * w;
            break;
        case 'swoop':
            y += 6 * swing;
            x = 5 * w;
            break;
        case 'bloom':
            y *= 1 + .18 * w;
            x = u;
            break;
        case 'toll':
            x = l * 9 * w;
            y -= Math.abs(u) * 4;
            break;
        case 'swim':
            x = sin(j * .7 + t) * 4;
            y += u * 3;
            break;
        case 'turn':
            x = b ? 4 * w : 0;
            y += wind * 4;
            break;
        case 'toss':
            y -= j < 3 ? 8 * Math.abs(w) : u;
            break;
        case 'flutter':
            y += sin(t * 4) * 3;
            x = 4 * u;
            break;
        case 'snap':
            y += j > 6 ? 6 * (1 - wind) : 0;
            break;
        case 'reflect':
            x = swing * (b ? 4 : -4);
            break;
        case 'write':
            x = b ? sin(t * 2 + j) * 5 : u * 2;
            break;
        case 'quake':
            y += Math.abs(swing) * 4;
            x = wind * sin(8 * t) * 3;
            break;
        case 'buzz':
            x = sin(9 * t) * 2;
            y += 4 * u;
            break;
        case 'flicker':
            x = j < 5 ? sin(t * 4 + j) * 2 : 0;
            y += u * 2;
            break;
        case 'bow':
            x = 6 * wind * (1 - l);
            y += 4 * wind;
            break;
        case 'twine':
            x = sin(2 * t + j * .5) * 3;
            break;
        case 'strike':
            y -= Math.pow(Math.abs(w), 4) * 6;
            break;
        case 'steam':
            y += j < 4 ? 3 * swing : 1;
            x = 3 * wind;
            break;
        case 'streak':
            x = 6 * u;
            y += 3 * u + sin(t + j) * 2;
            break;
        case 'pray':
            y -= wind * 6 * l;
            break;
        case 'open':
            y += j < 7 ? -6 * wind : 2 * wind;
            break;
        case 'build':
            x = j % 3 === 0 ? 4 * w : 0;
            y -= 2 * wind;
            break;
        case 'pound':
            y += j > 6 ? 5 * swing : 2 * w;
            break;
        case 'howl':
            x = 4 * u;
            y -= wind * 7 * (1 - l);
            break;
        case 'reap':
            x = w * (1 - l) * 8;
            y += swing * 2;
            break;
        case 'fin':
            x = sin(t + l) * 6;
            y += 3 * swing;
            break;
        case 'juggle':
            x = 4 * w;
            y += j < 4 ? 4 * u : -2 * u;
            break;
        case 'unfurl':
            y += j < 7 ? 3 * sin(t + j * .4) : 0;
            break;
        case 'strings':
            y += j < 3 ? 0 : 5 * swing;
            x = 3 * l * u;
            break;
        case 'drum':
            y += wind * 4 + (b ? 0 : 3 * swing);
            break;
        case 'pluck':
            x = j > 3 && j < 9 ? sin(j + t * 5) * 3 : 0;
            break;
        case 'slither':
            x = sin(l * 5 + t * 2) * 7;
            break;
        case 'weigh':
            y += j < 6 ? w * 3 : -w * 3;
            break;
        case 'kneel':
            y += wind * (1 - l) * 10;
            break;
        case 'shine':
            y *= 1 + .24 * wind;
            break;
        case 'forge':
            y += wind * wind * 6;
            x = sin(t * 6) * wind;
            break;
        case 'lens':
            y += 4 * sin(l * 6 + t);
            break;
        case 'tick':
            x = Math.round(w) * 3;
            y += Math.round(u) * 2;
            break;
        case 'ascend':
            y -= wind * 8;
            x = sin(t + j * .7) * 2;
            break;
    }
    return { x, y };
}
function barrage(e) {
    const f = stage % 50, { score } = creatures[f], q = e.volley || 0, move = score[q % score.length], a = angle(e, hero), v = 123 + f * 1.08, side = q % 2 ? 1 : -1;
    e.volley = q + 1;
    e.cd = (e.hp <= e.max * .25 ? .92 : e.hp <= e.max * .5 ? 1.1 : 1.55) + .1 * cos(q);
    e.attack = move;
    const fire = (dir, speed = 1, point = e, extra = {}) => projectile(point, dir, v * speed, 10 + f * .12, { bad: true, t: 4, ammo: part(2, (f * 7 + 10) % 100), ...extra });
    function ring(n, phase = 0, turn = 0, speed = 1) { for (let i = 0; i < n; i++)
        fire(phase + i * tau / n, speed, e, { turn }); }
    function fan(n, step, dir = a, turn = 0) { for (let i = 0; i < n; i++)
        fire(dir + (i - (n - 1) / 2) * step, 1, e, { turn }); }
    function rain(n, dir = PI / 2) { for (let i = 0; i < n; i++)
        fire(dir, .93, { x: 59 + (i + .5) * 512 / n, y: 56 }); }
    function wall(n, angle = 0) { for (let i = 0; i < n; i++)
        if (i !== q % n)
            fire(side > 0 ? angle : PI - angle, 1, { x: side > 0 ? 46 : 594, y: 65 + i * 235 / n }); }
    function converge(n, r, offset = 0) { for (let i = 0; i < n; i++) {
        let t = i * tau / n;
        fire(t + PI + offset, .82, { x: clamp(hero.x + r * cos(t), 48, 592), y: clamp(hero.y + r * sin(t), 60, 303) });
    } }
    function traps(n) { for (let i = 0; i < n; i++)
        hazards.push({ x: clamp(hero.x + sin(i * 2) * 60, 60, 577), y: clamp(hero.y + i * 16, 65, 293), offset: 2 - run.time, expires: run.time + 2 }); }
    switch (move) {
        case 'grave':
            for (let i = -2; i <= 2; i++)
                fire(-PI / 2, .84, { x: clamp(hero.x + i * 43, 48, 590), y: 306 });
            break;
        case 'wall':
            wall(9);
            break;
        case 'spore':
            ring(8, a, .76, .67);
            break;
        case 'mirror':
            for (let i = -2; i <= 2; i++)
                fire(a + i * .34, 1, e, { bounce: 2 });
            break;
        case 'kiln':
            traps(4);
            fan(5, .35);
            break;
        case 'cog':
            ring(12, clock, .9);
            ring(6, -clock, -.8);
            break;
        case 'feather':
            rain(10, PI / 2 + .35);
            break;
        case 'eclipse':
            converge(11, 144, .28);
            break;
        case 'antler':
            fan(4, .19, a - .5, .6);
            fan(4, .19, a + .5, -.6);
            break;
        case 'broadside':
            wall(7, .23);
            fan(3, .22);
            break;
        case 'sand':
            for (let j = 0; j < 14; j++)
                fire(a + sin(j * 7) * .5, .55 + j / 18);
            break;
        case 'bubbles':
            ring(9, q, .42, .46);
            fan(2, .31);
            break;
        case 'fork':
            for (let k of [-1, 1])
                fan(4, .17, a + k * .25, k * .48);
            break;
        case 'snow':
            ring(6, 0, .3);
            ring(6, PI / 6, -.3, .72);
            break;
        case 'bell':
            ring(10);
            ring(10, .18, 0, .64);
            break;
        case 'pages':
            wall(8, -.2);
            rain(6);
            break;
        case 'key':
            ring(7, a);
            for (let i = 0; i < 4; i++)
                fire(a, .6 + i * .23);
            break;
        case 'coin':
            for (let k = 0; k < 9; k++)
                fire(k * tau / 9, 1, e, { bounce: 1 });
            break;
        case 'butterfly':
            for (let k = 0; k < 20; k++)
                fire(k * PI / 10, .5 + Math.abs(sin(k * PI / 5)) * .6);
            break;
        case 'fang':
            for (let k of [-1, 1])
                for (let j = 0; j < 5; j++)
                    fire(a + k * .09 * j, 1.5 - j * .17);
            break;
        case 'twin':
            for (let i = -3; i <= 3; i++) {
                fire(a + i * .2);
                let p = { x: 640 - e.x, y: 360 - e.y };
                fire(angle(p, hero) + i * .2, 1, p);
            }
            break;
        case 'scribe':
            for (let j = 0; j < 10; j++)
                fire(a + sin(j) * .24, .6 + j * .09, e, { turn: sin(j) * .62 });
            break;
        case 'quake':
            traps(6);
            ring(9, a);
            break;
        case 'hex':
            for (let i = 0; i < 6; i++)
                fan(3, .12, a + i * PI / 3);
            break;
        case 'wick':
            fire(a, 1.6);
            converge(5, 85, -.2);
            break;
        case 'curtain':
            rain(15);
            fan(4, .32);
            break;
        case 'hedge':
            wall(11);
            side > 0 ? fan(4, .4) : rain(5);
            break;
        case 'pick':
            for (let k = 0; k < 7; k++)
                fire(a + (k - 3) * .18, 1.6 - Math.abs(k - 3) * .22, e, { bounce: 1 });
            break;
        case 'train':
            for (let i = 0; i < 7; i++)
                for (let dy of [-24, 24])
                    fire(0, 1.5, { x: 44 + i * 17, y: clamp(hero.y + dy, 58, 307) });
            break;
        case 'comet':
            for (let i = 0; i < 11; i++)
                fire(a + .03 * i, 1.65 - i * .1, e, { turn: -.32 });
            break;
        case 'font':
            for (let k = 0; k < 9; k++)
                fire(-PI / 2 + (k - 4) * .2, 1, { x: 320, y: 300 }, { turn: side * .8 });
            break;
        case 'pearl':
            converge(8, 115);
            ring(7, a, .6);
            break;
        case 'steps':
            for (let i = 0; i < 10; i++)
                fire(0, 1, { x: 48 + i * 21, y: 61 + i * 25 });
            break;
        case 'coil':
            for (let j = 0; j < 15; j++)
                fire(a + j * .45, .5 + .05 * j, e, { turn: 1.45 });
            break;
        case 'moon':
            fan(13, .22, a, .56);
            break;
        case 'wind':
            for (let j = 0; j < 4; j++)
                for (let n = 1; n <= 4; n++)
                    fire(clock + j * PI / 2, n * .33, e, { turn: 1 });
            break;
        case 'fin':
            for (let i = 0; i < 8; i++)
                fire(a + (i - 4) * .32, 1.3, e, { wave: 1, base: a + (i - 4) * .32 });
            break;
        case 'juggle':
            for (let k of [-1, 1])
                fan(6, .17, -PI / 2 + k * .6, k * 1.9);
            break;
        case 'rose':
            for (let i = 0; i < 25; i++)
                fire(tau * i / 25, .45 + .68 * Math.abs(cos(i * PI / 5)));
            break;
        case 'strings':
            for (let j = 0; j < 5; j++)
                for (let k = 0; k < 3; k++)
                    fire(PI / 2, 1, { x: 90 + j * 111, y: 56 + k * 24 });
            break;
        case 'drum':
            for (let j = 0; j < 3; j++)
                ring(7, a + j * .23, 0, .6 + .3 * j);
            break;
        case 'harp':
            for (let j = 0; j < 12; j++)
                fire(0, .8 + j / 22, { x: 52, y: 64 + j * 21 }, { wave: 1, base: 0 });
            break;
        case 'eel':
            for (let k of [-1, 1])
                for (let j = 0; j < 6; j++)
                    fire(a, .65 + j * .17, e, { wave: k, base: a });
            break;
        case 'audit':
            wall(10);
            converge(6, 130, .16);
            break;
        case 'vow':
            for (let k = 0; k < 4; k++)
                fan(5, .15, a + k * PI / 2, .35);
            break;
        case 'star':
            for (let k = 0; k < 5; k++)
                for (let j = -2; j <= 2; j++)
                    fire(a + k * tau / 5 + j * .1, 1.3 - .29 * Math.abs(j));
            break;
        case 'anvil':
            traps(5);
            rain(12);
            break;
        case 'lens':
            converge(17, 202, .48);
            ring(6, a, -1);
            break;
        case 'clock':
            ring(12, 0, .19, .75);
            fan(5, .085, clock);
            fan(3, .1, a);
            break;
        case 'silence':
            for (let j = 0; j < 3; j++)
                ring(8, j * .28, (j - 1) * .73, .68 + .28 * j);
            break;
        case 'brood':
            if (foes.length < 5)
                for (let i = 0; i < 2; i++)
                    foes.push({ ...e, x: e.x + 10 * i, hp: 90, max: 90, boss: false, species: i, type: morph(f, i), kind: i, r: 8, cd: 1 });
            ring(5);
            break;
        case 'cross':
        case 'lock':
        case 'hammer':
        case 'mask':
            ring(4, a);
            ring(4, a + .18, 0, 1.4);
            break;
        case 'prism':
        case 'spiral':
        case 'orbit':
        case 'dust':
        case 'ash':
            ring(14, q, side * .95);
            break;
        case 'flare':
        case 'pulse':
        case 'roar':
        case 'howl':
        case 'chime':
        case 'shell':
            ring(16, a);
            break;
        case 'rail':
        case 'dive':
        case 'charge':
        case 'bolt':
        case 'sting':
        case 'whistle':
            fan(3, .13);
            fire(a, 1.8);
            break;
        case 'rain':
        case 'hail':
        case 'meteor':
        case 'cave':
            rain(10, PI / 2 - .14);
            break;
        case 'tide':
        case 'gust':
        case 'wave':
        case 'jaws':
        case 'ink':
        case 'echo':
            wall(8);
            break;
        case 'root':
        case 'trap':
        case 'tax':
        case 'anchor':
            traps(3);
            fan(3, .3);
            break;
        case 'cage':
        case 'collapse':
        case 'hourglass':
        case 'frost':
            converge(9, 140);
            break;
        case 'wheel':
        case 'scythe':
        case 'thorn':
        case 'split':
        case 'shard':
            fan(7, .32, a, side * .58);
            break;
        default: fan(5, .2);
    }
}
// Species use a skeletal profile, then grow the armor, tails and spines of their realm.
const profiles = [
    ['wing', '180c1f3f7f173300'], ['crawler', '00010f3f7b3f7360'], ['knight', '071f1f0f3f371f1b'],
    ['hound', '11191f0f1f3f3313'], ['serpent', '070f0f0306070e1c'], ['floating', '030f1f1f0f071502'],
    ['insect', '21131f371f371321'], ['fish', '04160f3f7f1f0704'], ['plant', '04151f0f03130b1f'],
    ['brute', '131f3f3f77731b1b'], ['caster', '01030f1f0b071f3f'], ['spider', '0001377f1f376141']
];
function morph(f, id) {
    let name = creatures[f].mobs[id];
    let match = [/Bat|Crow|Hawk|Gull|Owl|Finch|Moth|Wren|Roc/, /Slug|Crab|Rat|Mouse|Mole|Roach|Lizard|Skink/, /Guard|Knight|Duelist|Golem|Puppet|Bot/, /Boar|Hound|Wolf|Lynx|Cub|Dog|Fox|Cat|Hare|Ram|Jackal/, /Eel|Snake|Asp|Viper|Worm|Leech/, /Wisp|Wraith|Shade|Ghost|Orb|Eye|Spirit|Echo|Drone/, /Beetle|Fly|Bee|Wasp|Locust|Ant|Mite|Tick|Flea|Bug/, /Fish|Ray|Shark|Squid|Shrimp|Toad|Slime/, /Bud|Twig|Sprite|Urchin|Grub/, /Ox|Ogre|Goat|Brute|Ape|Elk|Drake/, /Monk|Hag|Nun|Imp|Jester|Clown|Thief|Piper/, /Spider|Doll/].findIndex(r => r.test(name));
    return match < 0 ? (f * 3 + id) % 12 : match;
}
function stalk(e, a, v, d) {
    let t = run.time + e.phase;
    switch (e.type) {
        case 0:
            a += sin(t * 5) * .9;
            break;
        case 1:
            v *= sin(t * 6) > 0 ? 1.5 : .35;
            break;
        case 2:
            if (e.cd < .4)
                v *= .1;
            break;
        case 3: break; // Hounds pursue at their normal pace throughout the attack.
        case 4:
            a += sin(t * 3) * 1.1;
            break;
        case 5:
            a += d < 110 ? 1.55 : .35;
            break;
        case 6:
            v *= 1 + .58 * sin(t * 12);
            break;
        case 7:
            a += .72 * cos(t * 2);
            break;
        case 8:
            v *= .18;
            break;
        case 9:
            v *= .68;
            break;
        case 10:
            if (d < 95)
                a = angle(hero, e);
            break;
        case 11: a += Math.sign(sin(t * 3)) * .77;
    }
    return [a, v];
}
// Draw the forged profile at high resolution, then sample it onto a 64px grid.
function workshop(base, trim, iron = '#8195b7') {
    const src = document.createElement('canvas');
    src.width = src.height = 256;
    const b = src.getContext('2d', { willReadFrequently: true });
    b.scale(4, 4);
    const edge = '#090d1b', light = '#fff5df', black = '#182035', brass = '#eca94d';
    function mix(col, other, t) {
        let rgb = [1, 3, 5].map(i => Math.round(parseInt(col.slice(i, i + 2), 16) * (1 - t) + parseInt(other.slice(i, i + 2), 16) * t));
        return '#' + rgb.map(n => n.toString(16).padStart(2, '0')).join('');
    }
    function path(d, col = iron, w = 1.4, outline = edge) {
        let p = new Path2D(d);
        b.lineJoin = 'round';
        b.lineCap = 'round';
        if (col) {
            b.fillStyle = col;
            b.fill(p);
        }
        if (w) {
            b.strokeStyle = outline;
            b.lineWidth = w;
            b.stroke(p);
        }
    }
    function line(d, col = light, w = 1) { path(d, null, w, col); }
    function mirror(fn) { for (let j = 0; j < 2; j++) {
        b.save();
        if (j) {
            b.translate(64, 0);
            b.scale(-1, 1);
        }
        fn(j);
        b.restore();
    } }
    function metal(col, y, h, side = false) {
        const g = side ? b.createLinearGradient(y, 0, y + h, 0) : b.createLinearGradient(0, y, 0, y + h);
        for (let [t, k] of [[0, .6], [.15, .17], [.27, .55], [.34, .05], [.62, -.18], [.66, -.49], [.88, -.36], [1, -.65]])
            g.addColorStop(t, mix(col, k < 0 ? edge : light, Math.abs(k)));
        return g;
    }
    function plate(x, y, w, h, col = iron, r = 2, side = false) {
        r = min(r, h / 2, w / 2);
        path('M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'l' + r + ' ' + r + 'v' + (h - 2 * r) + 'l-' + r + ' ' + r + 'h-' + (w - 2 * r) + 'l-' + r + ' -' + r + 'v-' + (h - 2 * r) + 'Z', metal(col, y + (side ? x - y : 0), side ? w : h, side));
    }
    function circle(x, y, r, col = iron, w = 1.4) {
        b.beginPath();
        b.arc(x, y, r, 0, tau);
        b.fillStyle = col;
        b.fill();
        b.strokeStyle = edge;
        b.lineWidth = w;
        if (w)
            b.stroke();
    }
    function gem(x, y, r, col = base) {
        circle(x, y, r + 1, black);
        circle(x, y, r, metal(col, y - r, 2 * r), .7);
        circle(x - r * .26, y - r * .35, max(.9, r * .21), light, 0);
    }
    function raster() {
        let cv = document.createElement('canvas');
        cv.width = cv.height = 64;
        let ctx = cv.getContext('2d', { willReadFrequently: true }), pixels = ctx.createImageData(64, 64), data = b.getImageData(0, 0, 256, 256).data;
        for (let y = 0; y < 64; y++)
            for (let x = 0; x < 64; x++) {
                let i = ((4 * y + 2) * 256 + 4 * x + 2) * 4, j = (64 * y + x) * 4;
                if (data[i + 3] < 120)
                    continue;
                for (let k = 0; k < 3; k++)
                    pixels.data[j + k] = Math.round(data[i + k] / 8) * 8;
                pixels.data[j + 3] = 255;
            }
        ctx.putImageData(pixels, 0, 0);
        return cv;
    }
    return { b, path, line, mirror, metal, plate, circle, gem, raster, edge, light, black, brass, mix };
}
function icon(p) {
    if (icons.has(p.id))
        return icons.get(p.id);
    if (p.trophy != null)
        return trophyArt(p);
    if (p.i === 12)
        return bladeIcon(p);
    let { i, q, family: f, cut: d } = p;
    const base = '#' + pigments[f], trim = '#' + trims[f], iron = ['#8291ae', '#a06558', '#96bad2', '#769680', '#608f9d', '#717aa4', '#baa277', '#917bab', '#8b667a', '#666e99'][f];
    const { b, path: P, line: L, mirror: M, metal: G, plate: R, circle: C, gem: J, raster, edge: E, light: W, black: B, brass: A, mix } = workshop(base, trim, iron);
    let dark = mix(iron, E, .57), mid = mix(base, E, .29), n = q % 5, t = floor(q / 5), z = f % 5;
    function badge(x, y, r = 5) {
        C(x, y, r + 1, G(A, y - r, r * 2));
        C(x, y, r - 1, B, .6);
        for (let j = 0; j < 5; j++)
            for (let k = 0; k < 5; k++)
                if (iconsBySchool[f][j][k] === '1') {
                    b.fillStyle = trim;
                    b.fillRect(x + k - 2.5, y + j - 2.5, 1.1, 1.1);
                }
    }
    // Heavy and light cuts have different uninterrupted profiles.
    b.translate(32, 32);
    b.scale(.84 + d * .017, .87 + f * .015);
    b.translate(-32, -32);
    if ([0, 3, 4, 5, 6].includes(i)) {
        b.translate(32, 32);
        b.rotate(-.58);
        b.translate(-32, -32);
    }
    if (i === 0) {
        let h = [6, 12, 4, 9, 7, 10, 6, 14, 11, 4, 9, 7, 9, 6, 15][q], end = 60 - z;
        if ([1, 3, 8, 12].includes(q)) {
            let count = q === 3 ? 2 : q === 1 ? 4 : 3;
            for (let j = 0; j < count; j++)
                R(15, 32 - h + j * (2 * h / count), 44, 2 * h / count, iron, 1);
            R(42, 30 - h, 5, 4 + 2 * h, base);
        }
        else
            R(8, 32 - h, end - 8, 2 * h, iron);
        if ([2, 9, 11].includes(q)) {
            R(14, 26, 19, 12, base);
            R(22, 18, 16, 6, iron);
            R(20, 17, 5, 8, base);
            R(27, 23, 3, 5, dark);
        }
        if (q === 4 || q === 10) {
            for (let y of [20, 39])
                R(18, y, 37, 5, base);
            L('M28 32H55', trim, 2);
        }
        if (q === 5 || q === 7 || q === 14) {
            R(11, 17, 32, 29, iron, 6);
            for (let j = 0; j < 5; j++)
                L('M' + (16 + j * 5) + ' 24v14', B, 2);
        }
        R(4, 22 - t, 14 + z, 20 + 2 * t, base, 3);
        R(3, 24, 4, 16, iron, 1);
        R(end - 6, 30 - h, 7, 2 * h + 4, base);
        L('M' + (end - 1) + ' ' + (34 - h) + 'v' + (2 * h - 4), B, 2);
        for (let j = 0; j < 2 + d % 4; j++)
            R(19 + j * 4, 31 - h, 2, 2 * h + 2, j % 2 ? dark : iron, 0);
        badge(12, 32, 4);
    }
    else if (i === 1) {
        let w = 10 + n * 2, x = 32 - w, bottom = 48 + t * 4, skew = [1, 0, 9, -6, 1, 7, 0, 10, -7, 0, 0, 3, 0, 8, -4][q];
        b.translate(32, 32);
        b.rotate(.23);
        b.translate(-32, -32);
        for (let j = 0; j < 3; j++)
            R(22 + 7 * j, 5, 6, 13, A, 3);
        if ([1, 9, 10, 12, 14].includes(q)) {
            R(21, 10, 22, 18, iron);
            C(32, 36, 18 + z, G(iron, 14, 44));
            C(32, 36, 14 + z, G(base, 18, 36));
            for (let j = 0; j < 6 + n; j++) {
                let a = tau * j / (6 + n);
                C(32 + 12 * cos(a), 36 + 12 * sin(a), 2, trim, 1);
            }
            badge(32, 36, 7);
        }
        else {
            P('M' + x + ' 12h' + (2 * w) + 'q0 20 ' + skew + ' ' + (bottom - 12) + 'h-' + (2 * w) + 'Q' + x + ' 32 ' + x + ' 12Z', G(iron, x, w * 2, true));
            for (let j = 0; j < 3; j++)
                L('M' + (x + 5 + j * (w - 5)) + ' 19q0 17 ' + skew + ' ' + (bottom - 21), B, 2);
            R(x - 2 + skew, bottom - 4, 2 * w + 4, 7, base);
            if ([5, 7, 13].includes(q))
                for (let j = 0; j < 4; j++)
                    R(x - 5 + j, 19 + j * 7, 2 * w + 9, 5, j % 2 ? A : base);
            badge(32, 30);
        }
        R(x - 2, 10, w * 2 + 4, 7, base);
    }
    else if (i === 2) {
        b.translate(32, 32);
        b.rotate(.42);
        b.translate(-32, -32);
        let w = [9, 13, 9, 10, 6, 8, 10, 11, 14, 10, 15, 7, 9, 8, 12][q], h = 23 + z;
        let tips = ['M23 27V16Q32 -6 41 16V27Z', 'M19 27L22 12L29 7H35L42 12L45 27Z', 'M23 28L18 17L26 20L32 3L38 20L46 17L41 28Z', 'M22 27L20 9L27 17L32 5L37 17L44 9L42 27Z', 'M26 27L32 2L38 27Z', 'M24 27L29 18H22L37 3L33 14H41L36 27Z', 'M22 28Q14 22 26 11L27 17L34 3Q48 19 42 28Z', 'M21 28V17Q26 13 25 7H39Q38 13 43 17V28Z', 'M18 26L17 13L26 19L28 8H36L38 19L47 13L46 26Z', 'M22 28Q18 21 32 4Q46 21 42 28Z', 'M17 27V13L23 8H41L47 13V27Z', 'M25 27V19L32 3L39 19V27Z', 'M23 28L21 18L32 4L43 18L41 28Z', 'M24 27Q23 10 32 4Q41 10 40 27Z', 'M20 28L15 8L26 17L32 4L38 17L49 8L44 28Z'];
        P(tips[q], G(base, 32 - w, w * 2, true));
        L('M30 17L30 24', trim, 2);
        R(32 - w, h, 2 * w, 32, iron, 3, true);
        R(30 - w, h, 2 * w + 4, 5, base);
        R(30 - w, 52, 2 * w + 4, 6, A, 1);
        badge(32, 39, min(6, w - 1));
        for (let j = 0; j < t + 1; j++)
            L('M' + (33 - w) + ' ' + (50 - 2 * j) + 'h' + (w * 2 - 2), B, 1);
    }
    else if (i === 3) {
        let len = 43 + 2 * z;
        P('M7 23H48L55 33L34 37L28 49L15 47L19 34H7Z', G(iron, 23, 25));
        R(8, 19 - n, 24 + z, 10 + n, base, 3);
        R(4, 23, len, 12, iron);
        R(46, 20 - t * 2, 11, 17 + t * 3, base);
        if ([7, 12, 9].includes(q))
            for (let k = 0; k < 1 + t; k++)
                J(18 + k * 10, 30, 6);
        else
            for (let j = 0; j < 2 + n; j++)
                L('M' + (9 + 4 * j) + ' 26l2 5', B, 2);
        R(14, 40, 13, 8, dark);
        badge(37, 29);
        if (q === 3 || q === 8 || q === 14)
            R(24, 12, 24, 6, base);
    }
    else if (i === 4) {
        let h = 9 + n + z;
        R(8, 25, 26, 14, iron);
        R(7, 23, 7, 18, base);
        if ([1, 6, 7, 12, 14].includes(q)) {
            let count = 2 + t;
            for (let j = 0; j < count; j++) {
                b.save();
                b.translate(27, 32);
                b.rotate((j - (count - 1) / 2) * .43);
                R(0, -5, 30, 10, iron);
                R(23, -6, 5, 12, base);
                b.restore();
            }
        }
        else {
            P('M20 22L53 ' + (32 - h) + 'v' + (h * 2) + 'L20 42Z', G(iron, 32 - h, h * 2));
            for (let j = 0; j < 2 + d % 5; j++)
                L('M' + (31 + j * 3) + ' 26v12', B, 1.8);
            R(50, 30 - h, 7, h * 2 + 4, base);
        }
        R(17, 19, 11 + z, 26, base);
        badge(23, 32, 4);
    }
    else if (i === 5) {
        let h = 9 + n + z;
        P('M6 ' + (32 - h) + 'L31 22H57V33H41L13 ' + (32 + h) + 'H6Z', G([0, 6, 12].includes(q) ? '#b86f42' : iron, 17, 30));
        if ([1, 4, 7, 8, 10, 13].includes(q))
            P('M14 28H36L14 38Z', B);
        else
            for (let k = 0; k < 4; k++)
                L('M' + (16 + k * 3) + ' 26l-3 10', dark, 1);
        R(3, 30 - h, 8, h * 2 + 4, base);
        R(44, 20, 14, 16, iron);
        R(12, 17 - t, 19 + z, 7 + t, base);
        badge(39, 28, 4);
    }
    else if (i === 6) {
        R(8, 14, 48, 7, iron);
        for (let j = 0; j < 5; j++)
            R(11 + 9 * j, 11, 6, 5, dark, 1);
        if (q === 0 || q === 6 || q === 12) {
            R(20, 19, 20 + z, 30, base, 4);
            for (let j = 0; j < 4; j++)
                R(18, 28 + j * 6, 24, 4, iron);
        }
        else {
            let h = 7 + n + z;
            R(7, 20, 47, 2 * h, iron, 5);
            if ([2, 8, 10].includes(q))
                L('M17 27H53', base, 3);
            if ([1, 3, 4, 9].includes(q))
                R(12, 30, 32, 17, base, 5);
            if ([5, 7, 11, 13, 14].includes(q))
                for (let j = 0; j < 3; j++)
                    R(32, 19 + j * 8, 25, 8, base);
            R(49, 19, 8, h * 2 + 2, dark);
            badge(20, 31, 6);
        }
    }
    else if (i === 7) {
        let count = [4, 3, 6, 5, 8, 6, 3, 4, 12, 2, 5, 7, 9, 8, 6][q], r = 18 + z;
        for (let j = 0; j < count; j++) {
            b.save();
            b.translate(32, 32);
            b.rotate(tau * j / count + d * .11);
            P('M-6 -14L-' + (3 + n) + ' -23L0 -' + (26 + z) + 'L' + (3 + t) + ' -24L6 -14Z', G(base, -28, 15));
            b.restore();
        }
        C(32, 32, r, G(iron, 10, 43));
        C(32, 32, r - 4, B);
        for (let j = 0; j < count; j++) {
            let a = tau * j / count + d * .11;
            C(32 + (r - 2) * cos(a), 32 + (r - 2) * sin(a), 1.5, trim, .6);
        }
        for (let j = 0; j < 3 + n; j++) {
            let a = tau * j / (3 + n) + d;
            lineCore(a);
        }
        function lineCore(a) { L('M32 32L' + (32 + 12 * cos(a)) + ' ' + (32 + 12 * sin(a)), base, 2); }
        J(32, 32, 10);
        badge(32, 32);
    }
    else {
        if (i === 8) {
            let w = 17 + z, y = 12 + n, h = 47 + t * 3;
            if ([0, 3, 5, 7, 13].includes(q))
                P('M27 18Q23 0 44 4Q56 5 57 22Q53 13 44 15L49 19Q36 14 35 19Z', G(base, 3, 16));
            if (q === 2 || q === 8)
                P('M32 5Q9 10 12 38L4 53L32 58L60 53L52 38Q55 10 32 5Z', G(base, 6, 53));
            P('M' + (32 - w) + ' 33Q' + (32 - w) + ' ' + y + ' 32 ' + (y - 2) + 'Q' + (32 + w) + ' ' + y + ' ' + (32 + w) + ' 33L48 49L32 ' + (h + 5) + 'L16 49Z', G(iron, 12, 40, true));
            P('M14 29L32 32L50 29L46 40L32 48L18 40Z', B);
            M(() => {
                if (q === 1) {
                    P('M12 27L6 18L16 21L25 25Z', G(A, 15, 12));
                    P('M13 37L24 38L18 54L12 45Z', G(iron, 37, 17));
                }
                if (q === 5)
                    P('M24 23L14 16L6 6L9 22L14 28Z', G(iron, 7, 22));
                if (q === 6)
                    P('M20 22L13 6L23 13L29 19Z', G(base, 6, 15));
                if (q === 11)
                    P('M14 27L10 37L14 54L21 48L22 35Z', G(base, 27, 24));
                if ([3, 14].includes(q))
                    P('M17 33Q4 26 5 ' + (6 + z) + 'L12 17L11 11L22 23Z', G(base, 10, 24));
                if ([4, 9, 12].includes(q))
                    P('M11 30L8 9L19 21L24 11L32 25V31Z', G(A, 9, 22));
                if (q === 10 || q === 13)
                    R(5, 24, 28, 7, base, 3);
                P('M19 32L29 35L27 37L21 36Z', trim, 0);
                if (![2, 4, 8, 9].includes(q)) {
                    P('M16 36L31 40L32 ' + (h + 6) + 'L14 ' + (h + 2) + 'Z', G(iron, 35, 20));
                    for (let k = 0; k < 3; k++)
                        L('M' + (19 + 4 * k) + ' 41l1 ' + (h - 43), B, 1.5);
                }
                L('M14 26L32 30', base, 2);
            });
            if (q !== 2 && q !== 9)
                P('M29 24H35L34 ' + (42 + t * 3) + 'L32 48L30 42Z', G(base, 24, 24));
            if (q === 0)
                P('M15 37L25 34L46 35L50 40L38 43L17 42Z', G(iron, 34, 9));
            if (q === 1)
                L('M13 32Q32 41 51 32', base, 3);
            if (q === 3)
                P('M23 39L32 34L41 39L32 53Z', G(A, 34, 19));
            if (q === 6) {
                P('M16 36L32 40L48 36L43 51L32 55L21 51Z', G(base, 36, 18));
                M(() => L('M21 41L28 47L26 50', B, 2));
            }
            if (q === 7)
                R(14, 35, 36, 7, base);
            if (q === 8) {
                P('M16 35Q32 41 48 35L52 51Q32 59 12 51Z', G(iron, 35, 20));
                for (let j = 0; j < 6; j++)
                    for (let y of [42, 47, 51])
                        C(19 + j * 5, y, 1.4, dark, .5);
            }
            if (q === 9)
                P('M10 26L15 20L32 25L49 20L54 26L32 33Z', G(A, 20, 13));
            if (q === 11)
                P('M22 40L32 45L42 40L38 54L26 54Z', B);
            if (q === 12)
                P('M15 38L32 35L49 38L32 55Z', G(iron, 34, 20));
            if (q === 13)
                P('M17 36L32 41L47 36L44 50L32 48L20 50Z', G(dark, 36, 14));
            if (q === 14) {
                R(12, 22, 40, 8, base);
                R(25, 12, 14, 34, iron);
                L('M32 14V44', A, 2);
            }
            badge(32, 24, 4);
        }
        else if (i === 9) {
            let width = 21 + z, waist = 11 + n;
            P('M10 18L21 10Q32 22 43 10L54 18L' + (32 + waist) + ' 47L43 54L32 59L21 54L' + (32 - waist) + ' 47Z', G(iron, 10, 49));
            M(() => {
                if ([2, 3, 8, 12, 13].includes(q))
                    P('M16 10L5 17L4 51L15 43L19 26Z', G(base, 8, 42));
                P('M32 21L14 14L12 29L32 ' + (40 + n) + 'Z', G(iron, 14, 25));
                for (let j = 0; j < 2 + t; j++)
                    L('M17 ' + (33 + j * 5) + 'L32 ' + (41 + j * 4), dark, 1.8);
                if (q !== 4 && q !== 6) {
                    P('M22 12Q6 ' + (6 + n) + ' ' + (27 - width) + ' ' + (25 + z) + 'L16 ' + (31 + t) + 'L23 21Z', G(base, 10, 22));
                    L('M' + (28 - width) + ' ' + (23 + z) + 'L16 ' + (29 + t), trim, 2);
                    if (q === 5 || q === 7 || q === 14)
                        P('M9 18L6 4L17 14Z', G(A, 4, 15));
                }
                L('M19 16L32 25', trim, 2);
            });
            R(32 - waist, 47, waist * 2, 6, base);
            badge(32, 51, 4);
            badge(32, 31, 6);
        }
        else if (i === 10) {
            M(() => {
                let x = 10 + z;
                P('M10 10H32V28L27 34L26 57H' + x + 'L9 29Z', G(iron, 10, 22, true));
                P('M10 13L29 18L27 ' + (29 + t) + 'L' + x + ' ' + (34 + n) + 'L7 24Z', G(base, 13, 22));
                for (let k = 0; k < 1 + n; k++)
                    L('M11 ' + (17 + 3 * k) + 'l15 4', dark, 1);
                if (q === 12 || q === 1 || q === 3)
                    P('M13 14L5 40L21 35L26 17Z', G(base, 14, 26));
                R(x - 1, 52, 28 - x, 6, base);
                P('M' + x + ' 36L20 31L28 36L25 45L20 ' + (49 + z) + 'L12 45Z', G(iron, 31, 17));
                J(20, 39, 3);
            });
            R(9, 7, 46, 9, iron);
            badge(32, 11);
        }
        else {
            for (let k of [0, 1]) {
                b.save();
                b.translate(k ? 1 : 17, k ? 7 : -3);
                let h = 9 + n * 3;
                P('M8 ' + h + 'H29L27 32L36 39Q45 38 45 49H10L8 34Z', G(iron, 8, 22, true));
                P('M9 34L26 30L37 39L27 47L12 45Z', G(base, 30, 17));
                R(8, 46, 39, 5 + t, dark);
                P('M26 46L33 38Q45 36 46 46Z', G(iron, 38, 9));
                R(6, h - 3, 25, 8 + z, base);
                for (let j = 0; j < 2 + t; j++)
                    L('M13 ' + (h + 7 + j * 3) + 'l11 -2', B, 1.6);
                if ([2, 6, 8, 13].includes(q))
                    P('M14 35L3 29L10 28L4 21L18 28Z', G(A, 21, 13));
                badge(18, 34, 4);
                b.restore();
            }
        }
    }
    // Integrated trim on housings and pauldrons.
    if ([0, 3, 4, 5, 6].includes(i)) {
        const x = [9, 0, 0, 29, 15, 42, 29][i], y = [21, 0, 0, 20, 20, 21, 13][i];
        if (f === 1)
            P('M' + x + ' ' + y + 'l5 -6l-1 4l8 -5l-4 9Z', G(base, y - 7, 10));
        if (f === 2)
            P('M' + x + ' ' + y + 'l4 -9l3 9l3 -4l-1 7Z', G(trim, y - 8, 12));
        if (f === 3)
            P('M' + x + ' ' + y + 'q4 -8 15 -5q-5 8 -15 5Z', G(base, y - 7, 9));
        if (f === 4)
            P('M' + x + ' ' + y + 'l1 -6l4 4l3 -6l4 11Z', G(base, y - 7, 10));
        if (f === 5)
            L('M' + x + ' ' + y + 'l6 -5l-1 5l6 -4', trim, 2);
        if (f === 6)
            R(x, y - 4, 9, 6, A);
        if (f === 7)
            J(x + 4, y, 4, base);
        if (f === 8)
            P('M' + x + ' ' + y + 'l3 -7l4 8l3 -5l2 8Z', G(base, y - 8, 12));
        if (f === 9)
            R(x, y - 3, 12, 5, dark);
    }
    const art = raster();
    icons.set(p.id, art);
    return art;
}
const drawings = new Map();
function cached(key, make) {
    if (!drawings.has(key))
        drawings.set(key, make());
    return drawings.get(key);
}
// Player in player.ts
function wildlife(e, f) {
    const id = e.species || 0, t = clock * 7 + e.phase, k = e.type ?? morph(f, id), frame = floor(t * 1.4) % 4;
    let pic = cached('mob' + f + '/' + id + '/' + frame, () => {
        let a = atlas[f].col, { b, path: P, line: L, mirror: M, metal: G, plate: R, circle: C, gem: J, raster, edge: E, light: W, black: B, brass: A, mix } = workshop(a, white);
        let col = mix(a, [W, '#92dfea', '#ff9373'][id], .24), h = G(col, 10, 42), shade = mix(col, E, .5), wing = sin(frame * PI / 2) * 7;
        if (k === 0 || k === 6)
            M(() => { P('M27 32L3 ' + (9 + wing) + 'L6 25L2 38L13 33L21 43Z', h); L('M6 21L19 30L12 31', W, 2); });
        if (k === 1 || k === 6 || k === 11)
            M(() => { for (let j = 0; j < 3; j++)
                L('M18 ' + (29 + j * 6) + 'l-10 ' + (j * 9 - 7) + 'l-4 8', col, 4); });
        if (k === 4 || k === 7) {
            L('M27 32Q2 22 9 51L20 54', shade, 9);
            L('M27 31Q2 21 9 49L20 52', col, 4);
        }
        if (k === 5 || k === 8 || k === 10)
            P('M14 35Q9 51 6 56L23 51L32 60L38 51L53 54L49 28Z', h);
        if ([2, 3, 9].includes(k))
            M(() => R(14, 39, 12, 16, col));
        if (k === 9)
            M(() => C(12, 39, 10, h));
        if (k === 10 || k === 2) {
            L('M10 52L12 14', A, 4);
            J(12, 12, 6);
        }
        let r = 14 + f % 5;
        C(32, 31, r, h);
        if ([0, 3, 4, 9].includes(k))
            M(() => P('M24 20L11 6L14 27Z', h));
        if (k === 7)
            P('M18 32L3 18V48Z', h);
        if (k === 8)
            M(() => P('M31 19Q25 0 8 7Q15 21 31 19Z', h));
        if (k === 11 || k === 6)
            M(() => L('M27 20L18 6L10 9', col, 3));
        if (k === 2 || k === 10)
            P('M10 25L29 4L45 8L55 25Z', G(col, 4, 21));
        if (k === 5) {
            C(32, 29, 13, W);
            J(32, 29, 9, a);
            C(33, 28, 4, E);
        }
        else {
            P('M15 24L32 29L49 24L43 38H21Z', B);
            M(() => L('M21 30L27 32', W, 3));
        }
        if (k === 3 || k === 9)
            P('M23 37L40 37L33 48Z', shade);
        if (k === 1 || k === 11)
            M(() => P('M19 35L21 49L26 36Z', W));
        if (id === 0) {
            M(() => P('M26 21L15 9L18 22Z', G(a, 9, 14)));
        }
        if (id === 1) {
            L('M22 18Q32 9 42 18', A, 3);
        }
        if (id === 2) {
            M(() => P('M25 20L21 7L31 15L32 24Z', G(a, 7, 18)));
        }
        J(32, 16, 3 + f % 3, id === 1 ? blue : A);
        // Minions use a compact palette and a coarse native grid.
        let src = raster(), mini = document.createElement('canvas');
        mini.width = mini.height = 16;
        let ctx = mini.getContext('2d', { willReadFrequently: true });
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(src, 0, 0, 16, 16);
        let pix = ctx.getImageData(0, 0, 16, 16);
        let shades = [E, shade, col, mix(col, W, .42), W].map(hex => [1, 3, 5].map(x => parseInt(hex.slice(x, x + 2), 16)));
        for (let j = 0; j < pix.data.length; j += 4) {
            if (!pix.data[j + 3])
                continue;
            let l = (pix.data[j] * 3 + pix.data[j + 1] * 5 + pix.data[j + 2] * 2) / 10;
            pix.data.set(shades[l < 35 ? 0 : l < 85 ? 1 : l < 155 ? 2 : l < 211 ? 3 : 4], j);
        }
        ctx.putImageData(pix, 0, 0);
        if (k !== 5) {
            ctx.fillStyle = E;
            ctx.fillRect(5, 7, 6, 2);
            ctx.fillStyle = W;
            ctx.fillRect(6, 7, 1, 1);
            ctx.fillRect(9, 7, 1, 1);
        }
        return mini;
    });
    let y = e.y + sin(t) * ([0, 5, 7].includes(k) ? 3 : 1);
    c.drawImage(pic, Math.round(e.x) - 12, Math.round(y) - 12, 24, 24);
    if (e.flash > 0 || e.slow > 0 || e.burn > 0) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = e.flash > 0 ? .85 : .28;
        c.drawImage(pic, Math.round(e.x) - 12, Math.round(y) - 12, 24, 24);
        c.restore();
    }
    if (e.cd < .32)
        glow(e.x, y, 18, '#ff51365e');
    if (dist(e, mouse) < 16)
        fitText(creatures[f].mobs[id], clamp(e.x - 33, 40, 526), e.y - 23, 78, 10, white);
}
function storage(o) {
    let pic = cached(o.golden ? 'golden' : o.barrel ? 'keg' : 'chest', () => {
        let { b, path: P, line: L, metal: G, plate: R, circle: C, gem: J, raster, edge: E, light: W, black: B, brass: A } = workshop(gold, white);
        if (o.golden) {
            R(5, 8, 54, 49, '#ad570b', 4);
            R(8, 11, 48, 42, '#ffcb38', 3);
            R(14, 15, 36, 34, '#9f520e', 2);
            L('M15 16L49 48M15 48L49 16', '#ffe180', 6);
            for (let x of [10, 54])
                for (let y of [13, 51])
                    C(x, y, 3, W);
            J(32, 32, 9, '#60fff2');
        }
        else if (o.barrel) {
            P('M13 11H51Q60 32 51 55H13Q4 32 13 11Z', G('#aa542f', 8, 48, true));
            for (let x of [17, 27, 37, 47])
                L('M' + x + ' 14V53', '#48292a', 2);
            for (let y of [15, 43])
                R(9, y, 46, 7, '#bf4234');
            C(32, 11, 20, G('#b57242', 7, 10));
            b.clearRect(0, 0, 64, 10);
            R(12, 9, 40, 8, '#c95d40', 4);
            L('M32 25V32M32 36v1', W, 4);
        }
        else {
            R(5, 6, 54, 51, '#895139', 3);
            for (let j = 0; j < 5; j++)
                R(9 + j * 9, 9, 9, 43, '#ad6a39', 1, true);
            L('M11 12L52 52M11 52L52 12', '#4e2a21', 10);
            L('M11 12L52 52M11 52L52 12', '#d49456', 6);
            for (let x of [5, 49])
                R(x, 6, 9, 51, '#ae6a44');
            for (let y of [6, 49])
                R(5, y, 53, 9, '#d58447');
            for (let x of [10, 53])
                for (let y of [10, 53])
                    C(x, y, 2, B);
        }
        return raster();
    });
    if (o.golden) {
        glow(o.x, o.y, 31, "#ffbb4499");
        for (let j = 0; j < 3; j++)
            rect(o.x - 12 + j * 10, o.y - 14 - (j * 5 + clock * 12) % 10, 2, 2, white);
    }
    shadow(o.x, o.y + 10, 14);
    c.drawImage(pic, o.x - 13, o.y - 15, 26, 28);
}
function shadow(x, y, r) { c.fillStyle = '#080919aa'; c.beginPath(); c.ellipse(x, y, r, r * .36, 0, 0, tau); c.fill(); }
function seal(x, y, n, col) {
    let hot = n > 2.3, a = hot ? red : col;
    c.save();
    c.translate(x, y);
    glow(0, 0, 24, a + (hot ? '9e' : '33'));
    c.rotate(clock * .8);
    for (let j = 0; j < 8; j++) {
        c.rotate(PI / 4);
        rect(-2, 13, 4, 2, a);
    }
    c.beginPath();
    c.arc(0, 0, 11, 0, tau);
    c.fillStyle = n > 3 ? '#de4530' : '#221a30';
    c.fill();
    c.lineWidth = 1;
    c.strokeStyle = a;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 13, -PI / 2, tau * n / 4 - PI / 2);
    c.stroke();
    c.restore();
    txt('!', x, y, 13, white, 'center');
}
function torch(x, y, col) {
    glow(x, y, 61 + sin(clock * 6 + x) * 4, col + '88');
    rect(x - 3, y, 6, 9, ink);
    rect(x - 4, y, 8, 2, gold);
    for (let i = 0; i < 9; i++) {
        let v = sin(clock * 10 + i * .5 + x) * i * .18;
        rect(x - 4 + i * .38 + v, y - i, 8 - i * .7, 1.5, i < 4 ? white : i < 7 ? gold : col);
    }
}
function masonry(f) {
    if (!drawings.has('floor' + f))
        for (let key of drawings.keys())
            if (key.startsWith('floor'))
                drawings.delete(key);
    let img = cached('floor' + f, () => {
        let page = document.createElement('canvas');
        page.width = 1280;
        page.height = 720;
        let ctx = page.getContext('2d'), old = c;
        c = ctx;
        c.scale(2, 2);
        for (let j = 0; j < 19; j++)
            for (let i = 0; i < 32; i++) {
                let x = i * 20, y = j * 16 + 32, h = (i * 283 + j * 93 + i * j * 7 + f * 11) % 103, wall = x < 40 || x > 580 || !j || j === 18;
                rect(x, y, 20, 16, wall ? '#11101e' : '#201d2d');
                rect(x + .5, y + .5, 19, 15, wall ? '#494259' : ['#292637', '#312d41', '#322c40', '#292638', '#342e41', '#302b3e', '#2d283b'][h % 7]);
                c.fillStyle = wall ? '#706173' : '#ffffff0e';
                c.fillRect(x + 1, y + .5, 18, wall ? 1 : .5);
                c.fillRect(x + .5, y + 1, .5, 13);
                c.fillStyle = wall ? '#211b31' : '#12112030';
                c.fillRect(x + 1, y + 14, 19, wall ? 2 : 1);
                for (let k = 0; k < 7; k++) {
                    c.fillStyle = k % 2 ? '#ffffff09' : '#09081822';
                    c.fillRect(x + 2 + (h * k * 3) % 16, y + 2 + (k * h) % 12, .5 + k % 3, .5);
                }
                if (h % 8 === 0) {
                    c.strokeStyle = '#16112180';
                    c.lineWidth = .55;
                    c.stroke(new Path2D('M' + (x + 5) + ' ' + y + 'l4 3l-2 3l5 2l3 3'));
                }
            }
        rect(40, 48, 560, 272, atlas[f].col + '18');
        c = old;
        return page;
    });
    c.drawImage(img, 0, 0, 640, 360);
}
function gild(x, y, w, h, col) {
    for (let dx of [0, w - 1])
        for (let dy of [0, h - 1]) {
            c.fillStyle = col;
            c.fillRect(x + dx, y + dy, dx ? -5 : 5, .75);
            c.fillRect(x + dx, y + dy, .75, dy ? -4 : 4);
        }
}
function backdrop() {
    let gr = c.createLinearGradient(0, 0, 0, 360);
    gr.addColorStop(0, '#261e39');
    gr.addColorStop(.8, '#10101e');
    gr.addColorStop(1, '#191527');
    rect(0, 0, 640, 360, gr);
    for (let i = 0; i < 72; i++) {
        let x = i * 179 % 640, y = (i * 47 + clock * 3) % 360;
        c.fillStyle = '#ffd19744';
        c.fillRect(x, y, 1, .75);
    }
    gild(6, 6, 628, 348, '#77617a');
}
function gate(i, p, clear) {
    const col = clear ? gold : red;
    c.save();
    c.translate(p.x, p.y);
    if (i < 2)
        c.rotate(PI / 2);
    glow(0, 0, 31, col + '44');
    box(-23, -7, 46, 14, ink, '#917455');
    for (let s of [-1, 1]) {
        box(20 * s - 4, -10, 8, 20, '#45384a', '#937457');
        rect(20 * s - 3, -7, 6, 1, gold);
        rect(20 * s - 3, 6, 6, 1, gold);
        if (!clear)
            for (let x = 1; x < 5; x++)
                rect(s * x * 3, -6, 1, 12, '#744854');
    }
    c.restore();
    let color = clear ? gold : red;
    if (!clear) {
        c.beginPath();
        c.arc(p.x, p.y - 1, 3.5, PI, 2 * PI);
        c.strokeStyle = color;
        c.lineWidth = 1.6;
        c.stroke();
        box(p.x - 4, p.y - 1, 9, 6, color, color);
        rect(p.x, p.y, 1, 3, ink);
    }
    else
        txt(['<', '>', '^', 'v'][i], p.x, p.y, 15, gold, 'center');
}
function coin(x, y, w) {
    c.save();
    c.translate(x, y);
    c.scale((w + 1) / 6, 1);
    c.beginPath();
    c.arc(0, 0, 5, 0, tau);
    c.fillStyle = '#ffce4d';
    c.fill();
    c.strokeStyle = '#9d481e';
    c.lineWidth = 1.2;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 3.4, 0, tau);
    c.strokeStyle = '#ea8e2a';
    c.stroke();
    c.fillStyle = white;
    c.fillRect(-2, -4, 3, 1);
    c.fillStyle = '#b3651b';
    c.fillRect(-.65, -2, 1.3, 4);
    c.restore();
}
function forgedGun(x, y, a, s, g) {
    let image = cached('gun' + g.slice(0, 8).map(p => p.id).join('/'), () => {
        let [tube, clip, ammo, frame, tip, butt, lower, heart] = g.map(p => '#' + pigments[p.family]);
        let { b, path: P, line: L, plate: R, metal: G, circle: C, gem: J, raster, black: B, edge: E } = workshop(tube, white);
        const steel = '#8d9db5', n = g[0].q, u = g[4].q;
        P('M4 28L21 26L23 35L7 42L3 40Z', G(steel, 26, 16));
        R(2, 26, 5, 17, butt);
        L('M9 31L16 30', butt, 2);
        P('M20 33H28L25 46L17 45Z', G(B, 33, 14));
        R(31, 34, 8, 13, clip);
        L('M34 38V43', E, 1);
        if ([1, 9, 10].includes(g[1].q))
            J(35, 40, 7, clip);
        R(30, 26, 27, 10, steel);
        if ([1, 3, 8, 12].includes(n))
            R(36, 34, 22, 6, tube);
        if ([2, 4, 9].includes(n)) {
            R(22, 16, 16, 6, steel);
            R(31, 15, 6, 8, frame);
            R(24, 22, 5, 4, B);
        }
        R(42, 24, 5, 14, tube);
        R(53, 24 - u % 3, 8, 14 + 2 * (u % 3), tip);
        R(57, 26, 4, 10, B);
        L('M59 28V33', ammo, 1.5);
        R(15, 23, 22, 14, frame, 3);
        R(18, 20, 12, 4, steel);
        for (let j = 0; j < 3; j++)
            L('M' + (28 + j * 3) + ' 26l-1 5', B, 1.5);
        J(21, 30, 4, heart);
        if (g[6].q)
            R(39, 38, 12, 5, lower);
        return raster();
    });
    c.save();
    c.translate(x, y);
    c.rotate(a);
    if (cos(a) < 0)
        c.scale(1, -1);
    c.drawImage(image, -12 * s, -16 * s, 32 * s, 32 * s);
    c.restore();
}
// Local 24x24 rig. Feet are driven by actual distance travelled.
const actor = document.createElement('canvas');
actor.width = actor.height = 24;
const pen = actor.getContext('2d');
function knightHD(x, y, size, g, flash = false, pose = null) {
    const t = pose?.time ?? clock, walking = pose?.walking, step = walking ? sin(pose.stride) : 0;
    const tuck = pose?.rolling, hit = pose?.hit || 0, aim = pose?.aim || 0;
    const [helm, coat, leg, shoe] = g.slice(8).map(p => p.j ? '#' + pigments[p.family] : '#abbdd1');
    const steel = '#63728d', deep = '#343c5a', edge = '#0c0d1c', shine = '#f8f9ef', cloth = '#e34846', hem = '#852642';
    pen.clearRect(0, 0, 24, 24);
    const r = (x, y, w, h, col) => { pen.fillStyle = col; pen.fillRect(Math.round(x), Math.round(y), w, h); };
    function boot(side) {
        let dx = tuck ? side * 2 : side * (2.5 + step * 2.2), lift = tuck ? 3 : walking ? max(0, side * cos(pose.stride) * 3) : 0;
        let a = 9 + dx, h = 19 - lift;
        r(a, 16 - lift, 5, 6, edge);
        r(a + 1, 17 - lift, 3, 3, leg);
        r(a, h, 7, 4, edge);
        r(a + 1, h, 4, 2, shoe);
        r(a + 1, h + 2, 5, 1, steel);
        r(a + 2, h, 2, 1, shine);
    }
    const bob = tuck ? 2 : walking ? Math.round(Math.abs(step) * 1.4) : sin(t * 3) > .35 ? 1 : 0;
    const lean = hit ? -2 : tuck ? 1 : walking ? 1 : 0;
    pen.save();
    pen.translate(lean, bob);
    // Separate cloth strips follow the torso with progressively more lag.
    for (let j = 0; j < 9; j++) {
        let lag = sin(t * (walking ? 12 : 5) - j * .67), h = 12 + j * .7 + lag * 1.2 - (walking ? j * .34 : 0);
        r(9 - j, h, 2, 6 - (j % 3), edge);
        r(9 - j, h + 1, 2, 4 - (j % 3), hem);
        r(9 - j, h + 1, 2, 1, cloth);
    }
    pen.restore();
    boot(-1);
    boot(1);
    pen.save();
    pen.translate(lean, bob);
    r(7, 11, 11, 8, edge);
    r(8, 12, 9, 5, coat);
    r(8, 15, 8, 2, steel);
    r(9, 13, 6, 1, shine);
    r(8, 17, 9, 1, '#904532');
    r(12, 16, 3, 2, gold);
    pen.save();
    pen.translate(hit ? -1 : 0, Math.round(aim));
    // Helmet and independently swaying plume.
    for (let j = 0; j < 10; j++) {
        let h = 1 + .13 * (j - 4) ** 2 + sin(t * 5 - .52 * j) * j * .13;
        r(12 - j, h, 1, 4, edge);
        r(12 - j, h + 1, 1, 2, cloth);
        r(12 - j, h + 1, 1, 1, j > 7 ? hem : '#ff9563');
    }
    r(9, 4, 8, 10, edge);
    r(7, 6, 12, 7, edge);
    r(6, 8, 14, 4, edge);
    r(10, 5, 6, 1, shine);
    r(8, 6, 10, 3, helm);
    r(9, 6, 5, 1, shine);
    r(8, 7, 3, 1, shine);
    r(7, 9, 11, 3, deep);
    r(10, 9, 10, 4, edge);
    r(7, 8, 13, 1, gold);
    r(7, 9, 3, 3, steel);
    r(8, 9, 1, 2, gold);
    if (aim > -.85) {
        r(13, 10, 2, 1, blue);
        r(17, 10, 2, 1, blue);
        r(11, 12, 8, 2, helm);
        for (let j = 0; j < 3; j++)
            r(12 + j * 2, 13, 1, 1, deep);
    }
    else {
        r(10, 9, 9, 4, steel);
        r(11, 9, 7, 2, helm);
        r(16, 10, 2, 1, shine);
    }
    if (g[8].q % 2) {
        r(5, 5, 2, 4, gold);
        r(6, 8, 2, 2, gold);
    }
    pen.restore();
    // Pauldron, bent elbow and fist.
    let arm = pose?.reload ? Math.round(pose.reload * 3) : tuck ? -2 : Math.round(aim * 2 - hit);
    r(5, 12, 6, 5, edge);
    r(6, 13, 4, 3, coat);
    r(7, 13, 2, 1, shine);
    r(6, 15, 4, 1, steel);
    r(8, 15, 5, 3, edge);
    r(9, 15, 3, 2, steel);
    r(11, 14 + arm, 4, 4, edge);
    r(12, 15 + arm, 2, 2, helm);
    pen.restore();
    if (flash) {
        pen.globalCompositeOperation = 'source-atop';
        r(0, 0, 24, 24, '#ffcab8aa');
        pen.globalCompositeOperation = 'source-over';
    }
    c.drawImage(actor, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
}
function drawPlayer(a) {
    let h = hero, face = cos(a) < 0 ? -1 : 1, tilt = sin(a), moving = h.walking, rolling = h.dash > 0;
    let reload = h.reload ? sin(PI * clamp(h.reload / stats().reload, 0, 1)) : 0;
    let kick = h.kick / .09, hit = h.inv > .6 && h.hp < 100 && h.inv < .79 ? 1 : 0;
    let pose = { stride: h.stride || 0, time: run.time, aim: tilt, hit, walking: moving, rolling, reload };
    shadow(h.x, h.y + 12, 13);
    function weapon() {
        let yaw = a - face * (.2 * kick + .95 * reload), gx = h.x + cos(a) * (9 - 4 * kick), gy = h.y + 2 + tilt * 9 + (moving ? Math.abs(sin(pose.stride)) : 0);
        if (run.blade) {
            if (!shots.some(s => s.blade))
                stamp(run.blade, gx - 10, gy - 14, 21);
        }
        else
            gun(gx, gy, yaw, .87, gear);
        c.save();
        c.translate(gx, gy);
        c.rotate(yaw);
        if (face < 0)
            c.scale(1, -1);
        box(-6, 0, 6, 5, '#96aac0', ink);
        rect(-5, 1, 3, 1, white);
        box(4, 1 + reload * 4, 5, 4, '#8495b6', ink);
        if (reload > .2)
            box(1, 3 + reload * 5, 4, 6, gold, ink);
        if (kick > .62 && !run.blade) {
            glow(16, 0, 17, '#ffb441cc');
            rect(14, -1, 7, 3, white);
            rect(16, -3, 2, 7, gold);
        }
        c.restore();
    }
    if (!rolling && tilt < -.72)
        weapon();
    c.save();
    c.translate(Math.round(h.x), Math.round(h.y - 2));
    if (rolling)
        c.rotate((1 - h.dash / .18) * tau * (h.dx < 0 ? -1 : 1));
    c.scale(face, 1);
    knightHD(0, 0, rolling ? 30 : 36, gear, hit || h.inv > 0 && h.hp < 100 && floor(clock * 14) % 2, pose);
    c.restore();
    if (!rolling && tilt >= -.72)
        weapon();
}
// Jointed 64px portraits. Each pose is cached for the arena and atlas.
const portraitCache = new Map();
function portrait(f, frame, attack = false) {
    let key = f + ':' + frame + ':' + attack;
    if (portraitCache.has(key))
        return portraitCache.get(key);
    let color = atlas[f].col, time = frame * PI / 6, s = sin(time), u = cos(time), rush = attack ? 1 : 0;
    let { b, path: P, line: L, circle: C, gem: J, mirror: M, metal: G, edge: E, light: W, brass: A, black: B, mix, raster } = workshop(color, white);
    let D = mix(color, E, .64), H = mix(color, W, .48), S = mix(color, E, .31), M1 = G(color, 14, 39), steel = G('#9ba7c1', 12, 40), fire = attack ? '#ff472d' : color;
    function eyes(y = 29, dx = 5) { M(() => { P('M' + (28 - dx) + ' ' + (y - 3) + 'l7 2l-1 4l-5 -1Z', E, .8); C(31 - dx, y, 1.45, attack ? red : W, 0); }); }
    function wings(kind = 0) {
        M(() => {
            b.save();
            b.translate(24, 32);
            b.rotate(.23 * s - .23 * rush);
            b.translate(-24, -32);
            if (kind === 0) {
                P('M26 35Q9 36 4 9L14 19L12 10L28 28Z', M1);
                P('M24 35L4 26L13 38L7 36L17 45L26 39Z', G(H, 22, 24));
                L('M21 31L10 21M20 35L11 32', D, 1.5);
            }
            if (kind === 1) {
                P('M26 29Q20 11 3 10L6 22L2 29Q15 27 19 42L26 37Z', M1);
                L('M7 14L20 27L13 23M24 31L9 19', D, 2);
                P('M26 36Q6 31 6 47Q11 60 25 44Z', G(color, 32, 20));
                J(13, 44, 4);
            }
            if (kind === 2) {
                P('M27 35L18 12L3 5L9 23L2 41L12 34L17 42L22 38Z', M1);
                L('M6 9L15 24L4 39M15 24L17 40M15 24L24 34', H, 1.5);
            }
            b.restore();
        });
    }
    function horns(kind = 0) {
        M(() => {
            if (kind === 0)
                P('M25 27Q8 25 10 5Q14 19 26 17Z', G(A, 5, 22));
            if (kind === 1) {
                L('M25 24L14 16L11 6M16 18L18 7M14 16L5 13L4 8', E, 5);
                L('M25 24L14 16L11 6M16 18L18 7M14 16L5 13L4 8', H, 2.4);
            }
            if (kind === 2)
                P('M26 22L11 7L14 30Z', M1);
        });
    }
    function body(w = 16) { P('M32 15Q' + (32 - w - 5) + ' 19 ' + (32 - w) + ' 35Q' + (32 - w) + ' 48 32 52Q' + (32 + w) + ' 48 ' + (32 + w) + ' 35Q' + (32 + w + 5) + ' 19 32 15Z', M1); J(32, 43, 4); }
    function hood() { P('M32 9Q16 11 14 36L23 43L42 43L50 36Q48 11 32 9Z', M1); P('M32 18Q19 26 21 36L32 41L43 36Q45 26 32 18Z', B); eyes(31); }
    function robe() { P('M24 23L40 23L55 54L44 50L37 60L30 51L19 58L10 51Z', G(S, 19, 38)); M(() => L('M28 28L19 52L29 44', color, 2)); }
    function crown() { P('M18 22L14 8L25 14L32 3L39 14L50 8L46 22Z', G(A, 3, 20)); J(32, 15, 4, color); }
    function maw(y = 36) { P('M19 ' + y + 'q13 5 26 0q-13 ' + (17 + rush * 4) + ' -26 0Z', B); for (let x of [23, 28, 33, 38])
        P('M' + x + ' ' + (y + 2) + 'l4 0l-2 4Z', W, .3); }
    function feet() { M(k => { let y = k ? s : -s; P('M18 38L27 41L24 ' + (54 + y * 2) + 'L9 55L14 50Z', M1); L('M15 53L18 48M19 54L21 50', W); }); }
    function arms(w = 9) { M(k => { let y = 39 + (k ? 1 : -1) * s * 4 - rush * 9; L('M23 26L12 ' + y, E, 10); L('M23 26L12 ' + y, S, 7); C(12, y, w, G(color, y - w, w * 2)); L('M10 ' + (y - 3) + 'l-2 6m6 -5l-2 6', D, 1.5); }); }
    function tentacles() {
        for (let i = 0; i < 5; i++) {
            let x = 16 + i * 8, v = sin(time + i) * 6;
            let d = 'M' + x + ' 31q' + (v * 2) + ' 10 0 18t' + (v + 3) + ' 8';
            L(d, E, 6);
            L(d, color, 3.5);
        }
    }
    function rays(n = 8, length = 28) { for (let k = 0; k < n; k++) {
        b.save();
        b.translate(32, 32);
        b.rotate(k * tau / n + time);
        P('M-5 -11L0 -' + length + 'L5 -11Z', M1);
        b.restore();
    } }
    function head() { C(32, 28, 14, G(color, 14, 29)); eyes(); }
    function skull() { P('M22 34C2 6 62 6 42 34L41 44L23 44Z', G('#eedfba', 12, 34)); M(() => { C(26, 28, 4, B); C(27, 28, 1.5, fire, 0); }); L('M32 32v3M28 40v4M32 40v4M36 40v4', B, 2); }
    function halo(r = 24) { C(32, 31, r, B); C(32, 31, r - 2, G(A, 7, 46)); C(32, 31, r - 5, E); }
    function staff(top) { L('M9 56L12 14', E, 5); L('M9 56L12 14', A, 2); J(12, 14, 6, top); }
    function beast(style = 0) { feet(); body(); horns(style); head(); P('M24 32L32 28L40 32L36 42H28Z', H); P('M27 34H37L32 39Z', E); M(() => P('M20 32L23 43L25 33Z', W, .5)); }
    function flame() { P('M21 40Q4 29 19 11L23 22L34 3L38 18L47 10Q59 34 39 41Z', G(color, 5, 36)); P('M23 36L27 22L31 27L36 16L43 36Z', W); }
    function flower(n) { for (let j = 0; j < n; j++) {
        b.save();
        b.translate(32, 32);
        b.rotate(j * tau / n + .16 * s);
        P('M0 0Q-15 -14 0 -28Q16 -14 0 0Z', G(color, -26, 25));
        L('M0 -20V-4', H);
        b.restore();
    } J(32, 32, 11); }
    function insect() { M(() => { for (let j = 0; j < 3; j++)
        L('M22 ' + (26 + j * 7) + 'l-12 ' + (j * 5 - 7) + 'l-5 12', H, 3); L('M29 19L22 8L15 6', A, 2); }); body(12); head(); }
    function ringEye() { C(32, 32, 17, G(color, 15, 34)); P('M15 32Q32 12 49 32Q32 52 15 32Z', W); J(32, 32, 8); C(32 + u * 2, 32, 4, E); }
    b.save();
    b.translate(32, 32);
    b.scale(.94 + .025 * u, .94 + .035 * s);
    b.translate(-32, -32);
    switch (f) {
        case 0:
            robe();
            hood();
            skull();
            P('M5 21Q9 0 29 6L45 15Q25 7 5 21Z', steel);
            L('M6 58L14 11', A, 3);
            break;
        case 1:
            feet();
            arms(10);
            body();
            P('M16 21L32 8L48 21L44 37L32 42L20 37Z', steel);
            L('M19 23L32 30L45 23', B, 5);
            J(32, 27, 3);
            break;
        case 2:
            tentacles();
            insect();
            M(() => { J(16, 19, 5); J(22, 13, 3); });
            maw();
            break;
        case 3:
            rays(6);
            P('M32 4L48 26L32 59L16 26Z', M1);
            P('M32 5V56L24 26Z', H);
            J(32, 27, 7);
            break;
        case 4:
            feet();
            arms();
            flame();
            P('M16 30H48L44 52H20Z', steel);
            for (let j = 0; j < 4; j++)
                L('M' + (23 + j * 6) + ' 35v11', color, 3);
            eyes(27);
            break;
        case 5:
            rays(12);
            halo(22);
            M(() => { J(13, 39, 6); J(19, 17, 5); });
            ringEye();
            break;
        case 6:
            wings();
            robe();
            hood();
            C(32, 9, 7, A);
            C(32, 9, 4, B);
            J(32, 44, 4);
            break;
        case 7:
            tentacles();
            hood();
            crown();
            break;
        case 8:
            beast(1);
            J(32, 19, 4);
            break;
        case 9:
            tentacles();
            head();
            P('M6 16L22 18Q32 -5 42 18L58 16L47 26H17Z', G(B, 6, 22));
            J(32, 16, 5, A);
            L('M22 24L42 34', E, 3);
            break;
        case 10:
            robe();
            hood();
            staff(A);
            P('M15 25Q16 2 42 12L49 22L30 18Z', G(A, 10, 17));
            J(32, 17, 4);
            break;
        case 11:
            robe();
            hood();
            P('M6 23L21 18L34 4L49 8L40 11L45 19L58 24Z', M1);
            staff(color);
            break;
        case 12:
            wings();
            feet();
            head();
            P('M26 30L39 29L32 46Z', A);
            horns(2);
            break;
        case 13:
            robe();
            horns(1);
            hood();
            M(() => P('M23 40L4 33L14 53Z', M1));
            J(32, 15, 4);
            break;
        case 14:
            C(32, 52, 7, A);
            P('M6 46Q16 42 16 24C16 4 48 4 48 24Q48 42 58 46Z', M1);
            eyes(25);
            maw(32);
            L('M9 46H55', A, 3);
            break;
        case 15:
            tentacles();
            head();
            P('M7 32L32 38L57 32V50L32 55L7 50Z', G('#e7cf9e', 31, 24));
            L('M32 39V54', D, 2);
            break;
        case 16:
            feet();
            body(12);
            horns();
            head();
            L('M9 54L55 9M10 44L19 53', A, 5);
            J(51, 13, 8, A);
            break;
        case 17:
            arms();
            body(20);
            head();
            crown();
            M(() => J(13, 44, 7, A));
            break;
        case 18:
            wings(1);
            body(8);
            C(32, 24, 8, M1);
            eyes(24, 4);
            M(() => L('M29 18L21 5', H, 2));
            break;
        case 19:
            feet();
            horns();
            skull();
            P('M14 33L23 49L40 49L50 33L48 50L32 59L16 50Z', G('#ecd2ab', 30, 30));
            maw(37);
            break;
        case 20:
            halo();
            M(() => P('M31 12L17 21L21 39L31 50Z', G(H, 10, 43)));
            eyes(26);
            L('M32 14L28 25L35 33L32 45', B, 2);
            break;
        case 21:
            tentacles();
            hood();
            P('M12 45Q-4 10 23 5L20 20L14 27Z', M1);
            L('M6 58L17 15', W, 2);
            break;
        case 22:
            feet();
            arms(11);
            body(17);
            horns();
            head();
            maw();
            L('M17 15L24 18L21 25M42 36L35 41L42 48', A, 2);
            break;
        case 23:
            wings(1);
            insect();
            crown();
            L('M23 41H41M26 47H38', B, 3);
            break;
        case 24:
            robe();
            flame();
            P('M16 22H48L44 48H20Z', G(A, 22, 27));
            P('M22 27H42V42H22Z', B);
            eyes(34);
            L('M13 49H51', A, 4);
            break;
        case 25:
            robe();
            P('M14 9Q32 17 50 9L46 36L32 48L18 36Z', G('#efdbc2', 10, 40));
            eyes(26);
            L('M23 34Q32 45 41 34', B, 2);
            J(32, 16, 3);
            break;
        case 26:
            flower(9);
            hood();
            M(() => P('M24 43L4 53L14 33Z', G('#678749', 32, 24)));
            break;
        case 27:
            feet();
            arms();
            head();
            P('M12 24Q32 -6 52 24Z', steel);
            J(32, 17, 6);
            L('M7 52L18 11M6 6L28 14', A, 4);
            break;
        case 28:
            robe();
            arms(6);
            head();
            P('M11 10H53L46 23H18Z', M1);
            L('M15 22H49', A, 3);
            badgeTrain();
            break;
        case 29:
            P('M48 47L4 25L18 26L6 5L29 18L26 4L55 34Z', M1);
            b.translate(8, 6);
            ringEye();
            break;
        case 30:
            robe();
            hood();
            P('M18 22L19 12L32 2L45 12L46 22Z', G(H, 3, 18));
            staff(color);
            L('M32 7V19M27 13H37', A, 2);
            break;
        case 31:
            for (let j = 0; j < 7; j++) {
                b.save();
                b.translate(32, 46);
                b.rotate((j - 3) * .31);
                P('M0 0Q-16 -46 0 -39Q16 -46 0 0Z', G(color, -38, 39));
                b.restore();
            }
            J(32, 36, 13, W);
            eyes(35);
            P('M6 42Q32 71 58 42Z', M1);
            break;
        case 32:
            feet();
            body();
            arms(10);
            P('M32 6L47 29L32 41L17 29Z', G('#514775', 7, 30));
            eyes();
            break;
        case 33:
            arms(11);
            feet();
            body(19);
            horns(2);
            head();
            maw(31);
            M(() => J(12, 38, 5, A));
            break;
        case 34:
            C(32, 26, 22, H);
            C(38, 22, 19, B);
            beast(2);
            break;
        case 35:
            robe();
            hood();
            P('M7 29Q7 1 45 6Q19 11 7 29Z', steel);
            L('M6 58L14 14', A, 3);
            break;
        case 36:
            P('M4 40L18 20L17 5L36 17L49 29L60 13L56 35L61 46L44 38L29 50L27 42Z', M1);
            C(20, 28, 4, E);
            C(19, 27, 2, W);
            L('M6 39L23 34L13 41', W, 2);
            break;
        case 37:
            flame();
            head();
            maw(30);
            M(() => { P('M30 19Q16 -4 6 25L20 19Z', M1); J(7, 24, 4, A); });
            break;
        case 38:
            flower(7);
            maw(29);
            eyes(24);
            break;
        case 39:
            feet();
            arms(5);
            body(9);
            head();
            for (let x of [11, 32, 53])
                L('M' + x + ' 4v' + (x === 32 ? 11 : 34), W, .8);
            L('M7 4H57', A, 3);
            break;
        case 40:
            head();
            arms(8);
            P('M13 34H51L46 54H18Z', M1);
            L('M14 34L26 52L36 34L45 51M15 34H50', A, 3);
            break;
        case 41:
            skull();
            M(() => { P('M28 55Q1 37 10 8L17 16L18 37L32 50Z', steel); L('M17 13L28 51M21 22L26 46', A, 1); });
            break;
        case 42:
            L('M9 53C49 62 65 27 30 31S20 9 44 15', E, 14);
            L('M9 53C49 62 65 27 30 31S20 9 44 15', color, 10);
            L('M10 51Q33 58 44 43M21 24Q22 13 37 14', H, 2);
            J(45, 16, 9);
            C(48, 15, 3, E);
            break;
        case 43:
            robe();
            hood();
            staff(A);
            J(44, 42, 12, A);
            J(44, 42, 5, color);
            break;
        case 44:
            halo(26);
            robe();
            hood();
            horns();
            L('M13 51L45 17M19 33L30 46', W, 3);
            break;
        case 45:
            rays(5, 31);
            flower(5);
            ringEye();
            break;
        case 46:
            feet();
            arms();
            P('M4 12H60L47 27L39 30V40L51 48H13L25 40V30L14 26Z', steel);
            eyes(21);
            J(32, 38, 6);
            break;
        case 47:
            halo(24);
            b.translate(32, 32);
            b.rotate(time);
            b.translate(-32, -32);
            M(() => P('M31 29L2 19L19 18L31 9Z', M1));
            ringEye();
            break;
        case 48:
            halo();
            for (let j = 0; j < 12; j++)
                C(32 + 17 * cos(j * PI / 6), 31 + 17 * sin(j * PI / 6), 1.6, H, 0);
            L('M32 31L' + (32 + 15 * sin(time)) + ' ' + (31 - 15 * cos(time)), W, 2);
            L('M32 31L20 27', A, 3);
            J(32, 31, 4);
            break;
        case 49:
            wings(2);
            tentacles();
            hood();
            crown();
            J(32, 30, 6);
            break;
    }
    function badgeTrain() { J(32, 15, 4, A); }
    b.restore();
    let art = raster();
    portraitCache.set(key, art);
    return art;
}
function guardian(e, f) {
    const time = clock * (2.3 + (f % 7) * .13) + f, w = sin(time), u = cos(time), wind = e.cd == null ? .5 + .5 * w : clamp(1 - e.cd / .6, 0, 1);
    const size = 54 + wind * 4, art = portrait(f, floor(time * 6 / PI) % 12, wind > .68);
    c.save();
    let shift = pose(f, time, wind);
    c.translate(e.x + shift.x * .62, e.y + shift.y * .62 + 1.2 * w);
    glow(0, 0, 44, atlas[f].col + '55');
    c.rotate((f % 3 - 1) * .07 * u);
    c.drawImage(art, -size / 2, -size / 2, size, size);
    if (e.flash > 0) {
        c.globalAlpha = .42;
        c.globalCompositeOperation = 'lighter';
        c.drawImage(art, -size / 2, -size / 2, size, size);
    }
    c.restore();
}
const hues = ['#ff985e', '#c4cef9', '#93ee61', '#57dafa', '#ff5238', '#e9b543', '#ffeac1', '#cf87ff'];
const slots = ['Barrel', 'Magazine', 'Ammunition', 'Receiver', 'Muzzle', 'Stock', 'Underbarrel', 'Core', 'Helmet', 'Chestplate', 'Leggings', 'Boots'];
const baseNames = [
    'Pistol Minigun Sniper Shotgun Railgun Flamethrower Carbine Cannon Scattergun Needle Blaster Musket Cyclone Repeater Howitzer',
    'Standard Drum Extended Automatic Regenerative Twin Compact Belt Clip Reservoir Speedloader Cassette Bottomless Bandolier Reactor',
    'Lead Explosive Freezing Homing Piercing Electric Ember Venom Shrapnel Siphon Heavy Tracer Phase Silver Meteor',
    'Standard Automatic Burst Charged Rapid Precision Heavy Clockwork Pulse Duplex Rampage Feather Rotary Hammer Overclock',
    'Open Splitter Accelerator Ricochet Suppressor Focus Fan Fork Prism Longshot Diffuser Tornado Crossfire Choke Fractal',
    'Oak Lightweight Stabilized Reinforced Sprint Anchor Birch Carbon Braced Guard Runner Iron Maple Agile Titan',
    'Grip Grenade Laser Cannon Rocket Nova Mine Volley Lance Mortar Pulse Shards Orb Wave Eclipse',
    'Plain Void Celestial Infernal Gravitational Frost Storm Blood Solar Lunar Flux Echo Chaos Halo Singularity'
].map(s => s.split(' '));
// Ten schools of craft. Each has ten named relic lines and its own enamel palette.
const schools = [
    'Brass Ashlar Rivet Bellfound Copper Flint Buckler Bronze Tinfall Ironclad',
    'Ember Cinder Coalheart Sear Wildfire Char Kiln Pyre Torchfall Scorch',
    'Rime Glacier Sleet Floe Winterbite Coldglass Avalanche Hoarfrost Firn Icebound',
    'Briar Moss Alder Nightroot Petal Yew Spore Hemlock Fern Greenheart',
    'Brine Reef Abyssal Narwhal Tidemark Foam Pearl Squallwake Kelp Saltwind',
    'Volt Arc Thunderhead Static Fulmin Stormwire Sparkbolt Tempest Skyhook Surge',
    'Solar Daybreak Halo Suncrest Gilded Auric Beacon Radiant Noonstar Dawn',
    'Gloom Moonveil Starless Dusk Nightfall Lunar Shroud Shade Whisper Umbral',
    'Ruby Heartwood Sanguine Thorn Rose Vesper Crimson Redfang Marrow Garnet',
    'Void Rift Eclipse Eventide Zenith Nebula Quasar Null Starforge Singularity'
].map(s => s.split(' '));
const pigments = ['ffbd65', 'ff643a', '67d6ff', '82df58', '38e5be', 'aba1ff', 'ffe454', 'cb7aff', 'ff4978', '6594ff'];
const styles = ['Foundry', 'Inferno', 'Glacier', 'Grove', 'Ocean', 'Tempest', 'Sun', 'Moon', 'Blood', 'Cosmos'];
const trims = ['ffe3ab', 'ffe259', 'eaffff', 'e8fe8c', 'a9ffec', '74faff', 'fffac8', 'ffc4fc', 'ffbdb0', 'f59aff'];
const armorForms = [
    'Sallet Visor Hood Armet Crown Helm Mask Casque Coif Circlet Kettle Barbute Bascinet Cap Greathelm',
    'Cuirass Brigandine Mantle Hauberk Vest Aegis Harness Carapace Coat Plackart Corselet Plate Jack Mail Panoply',
    'Greaves Faulds Legguards Tassets Cuisses Chausses Spurs Scales Trousers Shins Kneeguards Chaps Skirts Lames Gaiters',
    'Treads Sabatons Striders Walkers Stompers Soles Talons Waders Runners Clogs Hightops Sandals Brogues Marchers Kicks'
].map(x => x.split(' '));
const forms = baseNames.concat(armorForms);
const shape = (i, j) => j < 15 ? j : (j + floor(j / 15) * 4 + i * 2) % 15;
const names = slots.map((_, i) => Array.from({ length: 100 }, (_, j) => {
    let prefix = schools[floor(j / 10)][(j + i * 3) % 10];
    let noun = forms[i][shape(i, j)];
    return prefix + ' ' + noun;
}));
// Avoid shared component names across sockets.
const usedNames = new Set();
names.forEach((row, i) => row.forEach((n, j) => {
    if (usedNames.has(n))
        names[i][j] = n + ' ' + slots[i];
    usedNames.add(names[i][j]);
}));
function part(i, j) {
    if (i === 12)
        return { i, j, id: '12:' + j, name: blades[j].name, family: j, q: j, cut: j, curse: false };
    let q = shape(i, j), family = floor(j / 10), cut = j % 10;
    return { i, j, id: i + ':' + j, name: names[i][j], curse: q === 14, q, family, cut };
}
function describe(p) {
    let g = gear.slice();
    g[p.i] = p;
    let z = stats(g);
    return [Math.round(z.dmg) + ' x ' + z.pellets + ' damage', (1 / z.delay).toFixed(2) + '/s', z.cap + ' rounds', z.speed + ' speed', Math.round((1 - z.armor) * 100) + '% guard'];
}
function property(p) {
    if (p.trophy != null) {
        let a = trophySkill(p.trophy);
        return 'Every 4th shot / ' + elements[a.element] + ' ' + paths[a.form];
    }
    if (p.special)
        return p.i === 7 ? 'Double ultimate damage' : p.i === 9 ? '35% less damage' : 'Half roll cooldown';
    if (p.empty)
        return "Empty socket";
    if (p.i === 7)
        return "ULT / " + ultName(p);
    if (p.i === 6)
        return 'Underbarrel passive';
    if (p.i < 8)
        return traits[p.i][p.q];
    return ['Critical chance', 'Damage reduction', 'Dodge recovery', 'Move speed'][p.i - 8] + ' +' + [p.q + 2 + (p.family % 4), 8 + p.q + p.family, 5 + p.q + p.family, 6 + p.q * 2 + p.family][p.i - 8] + (p.i === 11 ? '' : '%');
}
function restoreGear() {
    for (let i = 0; i < 12; i++)
        if (!gear[i]) {
            gear[i] = part(i, 0);
            bag.push(gear[i]);
        }
    gear = gear.map(restored);
    bag = bag.map(restored);
    for (let t of rooms)
        for (let o of t.loot)
            o.p = restored(o.p);
}
function tint(hex, n) { return '#' + [0, 2, 4].map(i => clamp(floor(parseInt(hex.slice(i, i + 2), 16) * n), 0, 255).toString(16).padStart(2, '0')).join(''); }
const icons = new Map();
const iconsBySchool = [
    ['01110', '11011', '10001', '11011', '01110'],
    ['00100', '01101', '11111', '11011', '01110'],
    ['10101', '01110', '11111', '01110', '10101'],
    ['00111', '01111', '11011', '11110', '10000'],
    ['00011', '00110', '01101', '11011', '01110'],
    ['00111', '01110', '11111', '00110', '01100'],
    ['00100', '10101', '01110', '10101', '00100'],
    ['01100', '11000', '11000', '11001', '01110'],
    ['00100', '01110', '11111', '11011', '01110'],
    ['10001', '01010', '00100', '01010', '10001']
];
const boltMasks = [
    ['000000', '111110', '111111', '111110', '000000'],
    ['011100', '111110', '111111', '111110', '011100'],
    ['001000', '101100', '111111', '101100', '001000'],
    ['100000', '111100', '011111', '111100', '100000'],
    ['000100', '001110', '111111', '001110', '000100'],
    ['000110', '011100', '111111', '001100', '011000'],
    ['010000', '101110', '011111', '101110', '010000'],
    ['001000', '011100', '111110', '011100', '001000'],
    ['110100', '011110', '001111', '011110', '110100'],
    ['011110', '110011', '100001', '110011', '011110'],
    ['010010', '111111', '111111', '111111', '010010'],
    ['000000', '000110', '111111', '000110', '000000'],
    ['110100', '011010', '001111', '011010', '110100'],
    ['001000', '011100', '110111', '011100', '001000'],
    ['100100', '011110', '111111', '011110', '100100']
];
function stamp(p, x, y, w) { c.drawImage(icon(p), Math.round(x), Math.round(y), w, w); }
let sheet = 0, focusItem = null;
function selectSlot(i) { slot = i; sheet = 0; focusItem = null; }
function fitText(str, x, y, w, size = 12, col = white) {
    c.save();
    c.font = '700 ' + size + 'px Vault,Pixel,monospace';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = col;
    c.fillText(str, x, y, w);
    c.restore();
}
function arsenal(book) {
    let list = book ? names[slot].map((_, j) => part(slot, j)) : bag.filter(p => p.i === slot);
    let count = Math.ceil(list.length / 20);
    sheet = clamp(sheet, 0, count - 1);
    let view = list.slice(sheet * 20, sheet * 20 + 20), sel = focusItem?.i === slot ? focusItem : gear[slot];
    slots.forEach((s, i) => btn(s, 16, 54 + i * 24, 101, 21, () => selectSlot(i), i === slot));
    view.forEach((p, k) => {
        let x = 128 + k % 5 * 56, y = 54 + floor(k / 5) * 60, hot = mouse.x >= x && mouse.x < x + 52 && mouse.y >= y && mouse.y < y + 56, eq = !book && gear[slot].id === p.id;
        if (hot) {
            sel = p;
            buttons.push(() => { focusItem = p; if (!book) {
                equip(p);
                tone(645);
            } });
        }
        box(x, y, 52, 56, hot ? '#473452' : eq ? '#3c3028' : '#191728', hot ? white : eq ? gold : p.curse ? red : '#52405c');
        stamp(p, x + 5, y + 1, 42);
        fitText(p.name.split(' ')[0], x + 4, y + 48, 44, 9, eq ? gold : white);
        if (p.curse)
            txt('!', x + 3, y + 8, 10, red);
        if (book && save.seen.includes(p.id))
            rect(x + 44, y + 4, 4, 4, blue);
    });
    function flip(n) { sheet = (sheet + n + count) % count; focusItem = list[sheet * 20]; }
    btn('<', 128, 302, 42, 28, () => flip(-1));
    btn('>', 362, 302, 42, 28, () => flip(1));
    txt('Page ' + (sheet + 1) + ' / ' + count + '    ·    ' + list.length + (list.length === 1 ? ' item' : ' items'), 266, 317, 11, white, 'center');
    let p = sel, a = '#' + pigments[p.family];
    box(414, 54, 210, 284, '#171524', '#624f6a');
    glow(518, 113, 69, a + '44');
    stamp(p, 463, 57, 110);
    fitText(tiers[tier(p)] + '   ' + odds(p) + '   Case ' + odds(p, true), 425, 175, 188, 10, colors[tier(p)]);
    fitText(p.name, 425, 194, 188, 16);
    fitText(property(p), 425, 211, 188, 11, blue);
    let ability = signature(p);
    fitText(ability.disabled ? 'NO PASSIVE' : triggers[ability.event].toUpperCase(), 425, 228, 188, 10, gold);
    if (!ability.disabled)
        fitText(elements[ability.element] + ' ' + paths[ability.form], 425, 241, 188, 13, white);
    let values = describe(p);
    fitText(values[0] + '   ·   ' + values[1] + '   ·   ' + values[4], 425, 256, 188, 11);
    fitText(values[2] + '   ·   ' + values[3], 425, 269, 188, 11);
    if (slot === 2)
        drawBolt({ x: 480 + (clock * 85) % 121, y: 287, vx: 1, vy: 0, ammo: p, path: [] }, true);
    else if (slot >= 8) {
        c.save();
        c.translate(517, 291);
        let g = gear.slice();
        g[slot] = p;
        knightHD(0, 1, 35, g);
        c.restore();
    }
    else {
        let g = gear.slice();
        g[slot] = p;
        gun(508, 289, 0, 2, g);
    }
    fitText(p.curse ? 'Curse   +8% dealt / +35% taken' : book ? (save.seen.includes(p.id) ? 'Discovered' : 'Undiscovered') : gear[slot].id === p.id ? 'Equipped' : 'Click to equip', 425, 319, 190, 11, p.curse ? red : gold);
    txt(book ? save.seen.filter(id => /^([0-9]|1[01]):/.test(id)).length + ' / 1,200 discovered   ·   Blue marks show collected gear' : 'Hover to preview   /   Click to equip   /   TAB to return', 128, 345, 10, muted);
}
const schoolEffects = ['Steady aim', 'Power', 'Velocity', 'Reload', 'Capacity', 'Fire rate', 'Critical', 'Dodge', 'Siphon', 'Strafe'];
function stats(g = gear) {
    let z = basicStats(g), [helm, plate, legs, boots] = g.slice(8);
    let mods = Array(10).fill(0);
    for (let p of g)
        mods[p.family] += p.j === 0 ? 0 : 1 + p.cut * .08;
    let [aim, power, flight, load, capacity, rate, crit, dodge, leech, stride] = mods;
    z.spread *= 1 / (1 + .12 * aim);
    z.dmg *= 1 + min(.07, .012 * power) + g[0].j * .0005 + g[2].j * .0003;
    z.velocity *= 1 + .08 * flight + g[4].j * .001;
    z.reload /= 1 + .08 * load + g[1].j * .002;
    z.cap += Math.ceil(capacity * 2);
    z.delay /= 1 + min(.06, .008 * rate) + g[3].j * .00025;
    z.armor *= 1 - (8 + plate.q + plate.family) * .01;
    z.speed += 6 + 2 * boots.q + boots.family + Math.round(4 * stride) + floor(g[5].j / 10);
    z.dmg *= 1 + g[7].j * .0005;
    if (z.k === 11)
        z.pellets++;
    // Budget multi-shot and burst builds by sustained direct damage.
    z.delay = max(.06, z.delay);
    let interval = z.r === 2 ? (z.delay + .15) / 3 : z.r === 3 ? max(.42, z.delay) : z.delay;
    // Keep per-shot damage independent of magazine size and reload upgrades.
    let sustained = (interval + min(.045, interval * .32)) / z.pellets;
    let raw = z.dmg / sustained;
    let matched = setCount(g);
    if (matched >= 2)
        z.armor *= .9;
    if (plate.special)
        z.armor *= .65;
    z.armor *= 1 - .05 * (run?.plate || 0);
    z.speed += (matched >= 3 ? 14 : 0) + (run?.speed || 0);
    if (rooms[room]?.weather === 'Blizzard' && !rooms[room].clear)
        z.speed *= .83;
    z.cap += run?.capacity || 0;
    z.dmg = basePower() * (1 + (run?.power || 0)) * (matched === 4 ? 1.25 : 1) * sustained * clamp(raw, 56, 145 + 45 * (1 - Math.exp(-max(0, raw - 145) / 200)));
    z.velocity *= 1 + companionBuff('Scout');
    z.speed *= 1 + companionBuff('Runner');
    z.armor *= 1 - companionBuff('Warden');
    z.dmg *= 1 + companionBuff('Striker');
    z.reload /= 1 + companionBuff('Artificer');
    return { ...z, crit: min(.65, companionBuff('Hexer') + .01 * (helm.q + 2 + helm.family % 4 + crit * 3)), roll: (boots.special ? .5 : 1) / (1 + (5 + legs.q + legs.family) * .01 + dodge * .08), leech: min(2, leech) };
}
function drawBolt(s, preview = false) {
    if (s.blade)
        return spinBlade(s);
    const p = s.ammo || part(2, s.bad ? 81 : 55), f = p.family, q = p.q, a = s.tint || '#' + pigments[f], h = s.tint ? white : '#' + trims[f], trail = s.path || [];
    c.save();
    c.translate(Math.round(s.x), Math.round(s.y));
    c.rotate(atan2(s.vy, s.vx));
    if (preview)
        c.scale(1.6, 1.6);
    let n = preview ? 22 : s.bad ? 5 : min(14 + p.cut, trail.length);
    for (let i = 1; i <= n; i++) {
        let point = trail[trail.length - i], phase = i * .73 + clock * 15;
        let dx = -i * 1.6 - 3, dy = 0;
        if (point) {
            let t = atan2(s.vy, s.vx);
            dx = (point.x - s.x) * cos(t) + (point.y - s.y) * sin(t);
            dy = (point.y - s.y) * cos(t) - (point.x - s.x) * sin(t);
        }
        c.globalAlpha = (1 - i / (n + 1)) * .9;
        if (f === 5 || q === 5)
            dy += Math.round(sin(i * 2 + floor(clock * 16)) * 2);
        if (f === 4 || f === 9 || f === 7)
            dy += sin(phase) * 2;
        if (f === 1 || f === 3 || f === 8)
            dy += sin(i * 7 + clock * 24) * i * .17;
        rect(dx, dy - 1, preview ? 3 : 5, f === 1 ? 4 : 2, i % 3 ? h : a);
        if (q === 6 || q === 1 || q === 14)
            rect(dx, dy + sin(i * 3 + clock * 9) * 3, 4, 2, i % 2 ? gold : red);
        if (q === 4 || q === 12)
            rect(dx, dy, 5, 1, white);
        if (q === 7 || q === 9)
            rect(dx, dy + sin(phase) * 4, 2, 3, q === 7 ? '#90fb41' : red);
        if (q === 3 || q === 8)
            rect(dx, dy + cos(phase) * 3, 2, 2, h);
        if ((f === 2 || q === 2) && i % 5 === 0) {
            rect(dx, dy - 3, 1, 7, h);
            rect(dx - 2, dy, 5, 1, h);
        }
        if (f === 6 || q === 11)
            rect(dx, dy + 3, 3, 1, a);
        if (f === 9 || q === 5)
            rect(dx, -dy - 2, 3, 1, a);
        if (f === 3 && i % 4 === 0)
            rect(dx, dy + 3, 3, 2, a);
    }
    c.globalAlpha = 1;
    glow(0, 0, 12, s.bad ? '#ff225599' : a + '77');
    let rows = boltMasks[q];
    if (s.bad) {
        rect(-7, -2, 14, 4, '#ff3056');
        rect(-3, -6, 6, 12, '#ff3056');
    }
    for (let j = 0; j < 5; j++)
        for (let i = 0; i < 6; i++)
            if (rows[j][i] === '1')
                rect(-6 + i * 2, -5 + j * 2, 2, 2, j === 2 ? white : j < 2 ? h : a);
    c.fillStyle = white;
    c.fillRect(-4, -.5, 8, 1);
    c.fillStyle = h;
    c.fillRect(-8, -.5, 4, .5);
    for (let k = 0; k < p.cut % 4; k++)
        rect(-4 + k * 2, -2, 1, 4, a);
    c.restore();
}
// Read the same build as combat, including effects shared by multiple sockets.
function swapMetrics(loadout) {
    const z = stats(loadout);
    return [
        ['Damage / pellet', z.dmg],
        ['Pellets', z.pellets],
        ['Fire rate', 1 / z.delay, '/s'],
        ['Magazine', z.cap],
        ['Reload time', z.reload, 's', true],
        ['Critical chance', 100 * (z.crit + (z.a === 13 ? .24 : 0)), '%'],
        ['Move speed', z.speed],
        ['Damage taken', 100 * z.armor * (1 + .35 * z.curse), '%', true],
        ['Dodge cooldown', z.roll, 's', true],
        ['Spread angle', ((z.pellets - 1) * .118 + .05) * z.spread * 180 / PI, '°', true],
        ['Bullet speed', z.velocity * (z.a === 11 || z.b === 2 ? 1.4 : 1)],
        ['Siphon / proc', .12 * (([2, 7, 13].includes(z.k) || z.a === 9 ? .85 : 0) + z.leech * .06)],
        ['Ult base damage', loadout[7].empty ? 0 : ultDamage(loadout[7])]
    ];
}
function swapRows(p) {
    const next = gear.slice();
    next[p.i] = p;
    const before = swapMetrics(gear), after = swapMetrics(next);
    const primary = [0, 3, 0, 2, 1, 6, 0, 12, 5, 7, 8, 6][p.i];
    return before.map(([name, old, unit = '', lower = false], i) => {
        let value = after[i][1], delta = value - old, changed = Math.abs(delta) > 1e-7;
        let digits = 2;
        while (changed && old.toFixed(digits) === value.toFixed(digits) && digits < 6)
            digits++;
        const fmt = n => String(Number(n.toFixed(digits))) + unit;
        return { name, before: fmt(old), after: fmt(value), changed, better: lower ? delta < 0 : delta > 0, primary: i === primary };
    }).filter(row => row.changed || row.primary);
}
function compareLoot(o) {
    if (o.p.i === 12 || run.blade && o.p.i < 8)
        return bladeComparison(o);
    const p = o.p, old = gear[p.i], same = !old.empty && old.id === p.id, rows = swapRows(p);
    const green = '#76efa5', loss = '#ff8189', w = 245, h = (same ? 101 : 153) + rows.length * 14;
    const x = o.x < 320 ? 384 : 11, y = clamp(Math.round(hero.y - h / 2), 39, 325 - h);
    c.save();
    c.translate(x, y);
    box(0, 0, w, h, '#100f1ef7', '#766383');
    gild(0, 0, w, h, gold);
    function item(entry, top, tag, col) {
        rect(4, top, w - 8, 48, col + '0c');
        if (entry.empty) {
            txt("EMPTY SOCKET", 12, top + 24, 11, muted);
            return;
        }
        stamp(entry, 7, top + 3, 41);
        fitText(tag + "   /   " + tiers[tier(entry)], 53, top + 8, 170, 9, col);
        fitText(label(entry), 53, top + 21, 182, 13, white);
        fitText(property(entry) + (entry.j && entry.trophy == null && !entry.special ? '   /   ' + schoolEffects[entry.family] : ''), 53, top + 32, 182, 10, col);
        fitText(signature(entry).text, 53, top + 42, 182, 10, col);
    }
    item(p, 4, (same ? 'EQUIPPED' : '+  GAIN') + '    /    ' + slots[p.i].toUpperCase(), same ? muted : green);
    if (!same)
        item(old, 56, '−  GIVE UP', loss);
    let line = same ? 61 : 113;
    txt('BUILD STATS', 10, line, 9, muted);
    txt('NOW', 156, line, 9, muted, 'right');
    txt('AFTER', 234, line, 9, muted, 'right');
    for (let r of rows) {
        line += 14;
        let color = !r.changed ? muted : r.better ? green : loss;
        txt(r.name, 10, line, 10, white);
        txt(r.before, 156, line, 10, muted, 'right');
        txt(r.changed ? '>' : '=', 172, line, 11, color, 'center', 700);
        txt(r.after, 234, line, 11, color, 'right', 700);
    }
    rect(9, h - 25, w - 18, 1, '#44394f');
    const poor = run.gold < o.price;
    let action = same ? 'Already equipped' : poor ? 'Need ' + (o.price - run.gold) + ' more gold' : o.price ? '[E] Buy & swap' : '[E] Swap equipment';
    txt(action, 10, h - 13, 11, poor ? loss : gold, 'left', 700);
    txt(o.price ? o.price + ' G' : 'FREE', w - 11, h - 13, 11, poor ? loss : gold, 'right', 700);
    c.restore();
}
// Base values at the first gate. All direct hits scale with the current room.
const blades = [
    { name: 'Daybreak', damage: 205, out: 610, back: 820, time: .46, flight: 'Accelerating lance', passive: 'Return strikes deal +75%', ult: 'Dawn fracture', effect: 'Splits the sky and shatters armor', power: 960, waves: 2 },
    { name: 'Cinderhook', damage: 164, out: 525, back: 665, time: .58, flight: 'Flaming crescent', passive: 'Hits ignite nearby enemies', ult: 'Phoenix descent', effect: 'A firebird burns the entire room', power: 840, waves: 4 },
    { name: 'Rimefang', damage: 112, out: 475, back: 620, time: .55, flight: 'Three-way fan', passive: 'Chill, then shatter for +60%', ult: 'Absolute winter', effect: 'Ice spires freeze the room', power: 780, waves: 3 },
    { name: 'Adder', damage: 151, out: 545, back: 735, time: .56, flight: 'Serpentine weave', passive: 'Stack venom up to three times', ult: 'Hydra bloom', effect: 'Floods the room with venom', power: 820, waves: 5 },
    { name: 'Tidebinder', damage: 182, out: 490, back: 660, time: .82, flight: 'Whirlpool at cursor', passive: 'Drag enemies into the blade', ult: 'Crushing depth', effect: 'Pulls enemies into a maelstrom', power: 900, waves: 3 },
    { name: 'Stormcall', damage: 148, out: 740, back: 880, time: .49, flight: 'Chain ricochet', passive: 'Arc to the nearest foe for 65%', ult: 'Thunderhead', effect: 'Lightning stuns all enemies', power: 920, waves: 4 },
    { name: 'Sunwheel', damage: 193, out: 560, back: 690, time: .86, flight: 'Expanding orbit', passive: 'Deflect shots on contact', ult: 'Solar crown', effect: 'Burns foes and shields for 2s', power: 760, waves: 2 },
    { name: 'Nightveil', damage: 127, out: 575, back: 775, time: .51, flight: 'Twin helix', passive: 'Hits delay the next attack', ult: 'Eclipse lattice', effect: 'Shadow cuts silence all foes', power: 880, waves: 4 },
    { name: 'Bloodletter', damage: 174, out: 505, back: 715, time: .62, flight: 'Hunting curve', passive: 'Double damage below 35% HP', ult: 'Crimson pact', effect: 'Drain foes and heal one heart', power: 810, waves: 3 },
    { name: 'Starfall', damage: 232, out: 450, back: 590, time: .69, flight: 'Meteor arc', passive: 'Detonate at the turning point', ult: 'Heavenfall', effect: 'Two waves of meteor impacts', power: 1100, waves: 2 }
];
let storm = null, linksFX = [];
function throwKnife(a) {
    if (hero.cd > 0 || shots.some(s => s.blade))
        return;
    let blade = run.blade, j = blade.j, b = blades[j];
    recordShot(blade);
    hero.cd = .32;
    hero.kick = .09;
    for (let lane of j === 2 ? [-1, 0, 1] : j === 7 ? [-1, 1] : [0]) {
        let dir = a + (j === 2 ? lane * .23 : 0);
        projectile(hero, dir, b.out, b.damage * powerAt() * (1 + companionBuff('Striker')) * (random() < companionBuff('Hexer') ? 2 : 1), { blade, pierce: true, t: 4, age: 0, dir, lane,
            reach: clamp(dist(hero, mouse), 55, b.out * .47), originX: hero.x, originY: hero.y });
    }
    tone(330 + j * 38, .18, 'triangle', .05, 110 + j * 22);
}
function returnKnife(s) {
    let j = s.blade.j;
    if (!s.returning) {
        s.returning = true;
        s.used.clear();
        if (j === 9) {
            burst(s, '#b496ff', 24, 142);
            for (let e of foes)
                if (dist(s, e) < 86)
                    hit(e, s.d * .85);
            linksFX.push({ x: s.x, y: s.y, age: 0, shock: true });
        }
    }
    let a = angle(s, hero), speed = blades[j].back;
    s.vx = cos(a) * speed;
    s.vy = sin(a) * speed;
    if (dist(s, hero) < 12)
        s.t = 0;
}
function steerKnife(s, dt) {
    let j = s.blade.j, b = blades[j], t = s.age += dt, f = t / b.time, a = s.dir;
    if (s.returning || f >= 1)
        return returnKnife(s);
    if (j === 5 || j === 8) {
        let target = foes.filter(e => e.hp > 0 && !s.used.has(e)).sort((a, b) => dist(s, a) - dist(s, b))[0];
        if (target && (j === 8 || s.used.size)) {
            let turn = angle(s, target) - atan2(s.vy, s.vx), cap = j === 5 ? PI : dt * 8;
            a = atan2(s.vy, s.vx) + clamp(atan2(sin(turn), cos(turn)), -cap, cap);
        }
        else
            a = atan2(s.vy, s.vx);
        s.vx = b.out * cos(a);
        s.vy = b.out * sin(a);
        return;
    }
    // Follow an analytic path, with collision checks along every step.
    let x = t * b.out, y = 0;
    switch (j) {
        case 0:
            x *= .65 + .65 * f;
            break;
        case 1:
            y = -47 * sin(PI * f);
            break;
        case 3:
            y = 19 * sin(f * tau * 2);
            break;
        case 4: {
            let r = clamp((x - s.reach) / 36, 0, 1), theta = (t - s.reach / b.out) * tau * 2.6;
            x = min(s.reach, x) + r * 36 * cos(theta);
            y = r * 36 * sin(theta);
            break;
        }
        case 6: {
            let r = 24 + 76 * f;
            x = r * cos(tau * f);
            y = r * sin(tau * f);
            s.originX = hero.x;
            s.originY = hero.y;
            break;
        }
        case 7:
            y = s.lane * 27 * sin(f * PI * 3);
            break;
        case 9:
            x *= .68 + .32 * f;
            y = -64 * 4 * f * (1 - f);
            break;
    }
    let X = s.originX + cos(a) * x - sin(a) * y, Y = s.originY + sin(a) * x + cos(a) * y;
    // Follow the room boundary instead of cancelling a close-range orbit.
    if (j === 6) {
        X = clamp(X, 38, 602);
        Y = clamp(Y, 50, 316);
    }
    s.vx = (X - s.x) / dt;
    s.vy = (Y - s.y) / dt;
}
function bladeAura(s) {
    if (s.blade.j === 4 && !training)
        for (let e of foes) {
            let d = dist(e, s);
            if (d < 105 && d > 8) {
                let pull = min(.9, (run.time - (s.lastPull ?? run.time)) * (e.boss ? 1 : 5));
                e.x = clamp(e.x + (s.x - e.x) * pull, 50, 590);
                e.y = clamp(e.y + (s.y - e.y) * pull, 62, 304);
            }
        }
    s.lastPull = run.time;
    if (s.blade.j === 6)
        for (let q of shots)
            if (q.bad && q.t > 0 && dist(s, q) < 24) {
                q.bad = false;
                q.vx *= -1.6;
                q.vy *= -1.6;
                q.d = s.d * .65;
                q.t = 1.2;
                q.used.clear();
                burst(q, gold);
            }
}
function knifeHit(s, e) {
    let j = s.blade.j, bonus = j === 0 && s.returning ? 1.75 : j === 2 && e.slow > 0 ? 1.6 : j === 8 && e.hp < e.max * .35 ? 2 : 1;
    hit(e, s.d * bonus);
    if (j === 1)
        for (let u of foes)
            if (dist(u, e) < 76) {
                u.burn = 3;
                u.burnOwner = null;
                u.scorch = 3;
                burst(u, '#ff7247', 5);
            }
    if (j === 2)
        e.slow = 2;
    if (j === 3) {
        e.venom = min(3, (e.venom || 0) + 1);
        e.poisonOwner = null;
        e.poison = 3;
    }
    if (j === 5) {
        let u = foes.filter(o => o.hp > 0 && o !== e).sort((a, b) => dist(e, a) - dist(e, b))[0];
        if (u) {
            hit(u, s.d * .65);
            linksFX.push({ x: e.x, y: e.y, toX: u.x, toY: u.y, age: 0 });
        }
    }
    if (j === 7)
        e.cd = max(e.cd, e.boss ? .48 : 1.45);
}
function unleash(p) {
    let j = p.j, b = blades[j];
    storm = { j, age: 0, wave: 0, scale: powerAt(), x: clamp(mouse.x, 100, 540), y: clamp(mouse.y, 88, 276), marks: [], origin: { x: hero.x, y: hero.y } };
    hero.inv = max(hero.inv, j === 6 ? 2 : .36);
    tone(110 + j * 14, .6, 'triangle', .09, 840);
}
function bladeMagic(dt) {
    for (let l of linksFX)
        l.age += dt;
    linksFX = linksFX.filter(l => l.age < .32);
    for (let s of shots)
        if (s.blade && (s.blade.j === 4 || s.blade.j === 6))
            bladeAura(s);
    if (!storm)
        return;
    let u = storm, j = u.j, b = blades[j];
    u.age += dt;
    if (u.age >= 2.15) {
        storm = null;
        return;
    }
    if (u.wave >= b.waves || u.age < .42 + u.wave * 1.05 / (b.waves - 1))
        return;
    u.wave++;
    shake = max(shake, 2.8);
    tone(150 + u.wave * 55 + j * 13, .26, 'triangle', .1, 48);
    if (j === 8 && u.wave === 1 && foes.some(e => e.hp > 0))
        changeHealth(10);
    for (let e of foes) {
        if (e.hp <= 0 || e.lock > 0)
            continue;
        u.marks.push({ x: e.x, y: e.y, born: u.age });
        hit(e, b.power * u.scale / b.waves);
        if (e.hp <= 0 || e.lock > 0)
            continue;
        if (j === 0)
            e.fracture = 3;
        if (j === 1) {
            e.scorch = 4;
            e.burnOwner = null;
            e.burn = 4;
        }
        if (j === 2) {
            e.frozen = e.boss ? .48 : 2.6;
            e.slow = 4;
        }
        if (j === 3) {
            e.poisonOwner = null;
            e.poison = 5;
            e.venom = 3;
        }
        if (j === 4) {
            let a = angle(e, u), d = dist(e, u) * .52;
            e.x = clamp(e.x + d * cos(a), 50, 590);
            e.y = clamp(e.y + d * sin(a), 62, 304);
        }
        if (j === 5)
            e.frozen = e.boss ? .18 : .8;
        if (j === 7)
            e.cd = max(e.cd, e.boss ? 1.15 : 3);
    }
}
// Particle positions depend on elapsed game time, never on the loot RNG.
function beam(x, y, X, Y, col, w = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
}
function halo(x, y, r, col, w = 1, ratio = 1, start = 0, end = tau) {
    c.beginPath();
    c.ellipse(x, y, max(.1, r), max(.1, r * ratio), 0, start, end);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
}
function facet(x, y, a, length, width, col) {
    let dx = cos(a), dy = sin(a);
    c.beginPath();
    c.moveTo(x + dx * length, y + dy * length);
    c.lineTo(x - dy * width, y + dx * width);
    c.lineTo(x - dx * length * .33, y - dy * length * .33);
    c.lineTo(x + dy * width, y - dx * width);
    c.closePath();
    c.fillStyle = col;
    c.fill();
}
function flare(x, y, r, col) {
    facet(x, y, 0, r, r * .09, col);
    facet(x, y, PI, r, r * .09, col);
    facet(x, y, PI / 2, r * 1.4, r * .1, white);
    facet(x, y, -PI / 2, r * 1.4, r * .1, white);
}
function fork(x, y, X, Y, n, col) {
    let prevX = x, prevY = y;
    for (let k = 1; k <= 14; k++) {
        let f = k / 14, s = sin(f * PI) * sin(n + k * 42) * 18;
        let dx = x + (X - x) * f + s, dy = y + (Y - y) * f + s * .53;
        beam(prevX, prevY, dx, dy, col + '66', 6);
        beam(prevX, prevY, dx, dy, white, 1.4);
        if (k % 4 === 1)
            beam(dx, dy, dx + s * 2, dy + 19, col, 1);
        prevX = dx;
        prevY = dy;
    }
}
function spinBlade(s) {
    let j = s.blade.j, col = '#' + pigments[j], light = '#' + trims[j], path = s.path;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 1; i < path.length; i++) {
        let p = path[i], o = path[i - 1], f = i / path.length, a = atan2(p.y - o.y, p.x - o.x), v = (1 - f) * 9, t = clock * 13 + i;
        c.globalAlpha = f * .66;
        beam(o.x, o.y, p.x, p.y, col, 1 + f * 4);
        switch (j) {
            case 0:
                for (let k of [-1, 1])
                    beam(o.x - k * sin(a) * 5, o.y + k * cos(a) * 5, p.x - k * sin(a) * 5, p.y + k * cos(a) * 5, light);
                break;
            case 1:
                facet(p.x, p.y - v, -1.5 + sin(t) * .5, 5 + v, 2.5, i % 3 ? col : gold);
                break;
            case 2:
                if (i % 4 === 0)
                    facet(p.x, p.y, a + i, 8, 3, light);
                break;
            case 3:
                disk(p.x + sin(t) * 4, p.y - v, 1 + i % 3, col);
                break;
            case 4:
                if (i % 5 === 0)
                    halo(p.x, p.y, 3 + v, col, 1, .4);
                break;
            case 5:
                beam(o.x, o.y + sin(i * 7) * 7, p.x, p.y + sin(i * 7 + 7) * 7, light, 2);
                break;
            case 6:
                facet(p.x, p.y, a + PI / 2, 7, 1.5, gold);
                break;
            case 7:
                if (i % 6 === 0)
                    stamp(s.blade, p.x - 9, p.y - 9, 18);
                break;
            case 8:
                facet(p.x, p.y + v * 1.3, PI / 2, 2 + v, 2, '#f71f58');
                break;
            case 9:
                if (i % 5 === 0)
                    flare(p.x, p.y - v, 4 + sin(t) * 2, light);
                break;
        }
    }
    c.globalAlpha = .85;
    glow(s.x, s.y, 22, col + '88');
    c.globalCompositeOperation = 'source-over';
    c.translate(s.x, s.y);
    c.rotate(clock * (21 + j) * (s.returning ? -1 : 1));
    stamp(s.blade, -14, -14, 28);
    c.restore();
}
function spectacle() {
    c.save();
    c.beginPath();
    c.rect(0, 31, W, 301);
    c.clip();
    for (let l of linksFX) {
        c.globalAlpha = 1 - l.age / .32;
        if (l.shock) {
            halo(l.x, l.y, 86 * Math.sqrt(l.age / .32), '#b3acff', 3);
            glow(l.x, l.y, 80, '#a177ff88');
        }
        else
            fork(l.x, l.y, l.toX, l.toY, floor(l.age * 18), blue);
    }
    if (!storm) {
        c.restore();
        return;
    }
    let { j, age: t, x: X, y: Y } = storm, b = blades[j], col = '#' + pigments[j], ice = '#' + trims[j];
    let fade = clamp(min(t * 6, (2.15 - t) * 2.2), 0, 1), charge = clamp(t / .42, 0, 1);
    let pulse = 0;
    for (let k = 0; k < b.waves; k++)
        pulse += max(0, 1 - Math.abs(t - .42 - k * 1.05 / (b.waves - 1)) * 6);
    c.globalAlpha = fade;
    rect(0, 31, W, 301, '#070419b5');
    c.globalCompositeOperation = 'lighter';
    glow(X, Y, 255, col + '51');
    // A rotating seal winds up, then expands past the edges of the playfield.
    let radius = 32 + 48 * charge + max(0, t - .42) * 360;
    c.save();
    c.translate(X, Y);
    c.rotate(t * .8);
    for (let k = 0; k < 3; k++)
        halo(0, 0, radius + k * 6, col + '90', k === 1 ? 2 : .8);
    for (let i = 0; i < 36; i++) {
        c.rotate(tau / 36);
        facet(radius + 9, 0, 0, i % 3 ? 5 : 17, i % 3 ? 1 : 4, ice);
        if (i % 3 === 0)
            beam(radius, 0, radius * .5, radius * .866, col + '61');
    }
    c.restore();
    // Each spell has its own motion, geometry and silhouette.
    let tick = floor(t * 14);
    switch (j) {
        case 0: {
            c.save();
            c.translate(X, Y);
            c.rotate(-.24);
            for (let i = 0; i < 52; i++) {
                let a = tau * i / 52 + .13 * t, r = 65 + sin(i * 15) * 34;
                facet(cos(a) * r, sin(a) * r, a, 120 + i % 7 * 46, 1 + i % 4, col + '87');
            }
            for (let sign of [-1, 1]) {
                for (let k = 0; k < 22; k++) {
                    let x = sign * k * 26, y = sin(k * 2.3 + t) * 7;
                    facet(x, y, sign > 0 ? 0 : PI, 69, 10 + 16 * pulse, '#ff9b304c');
                    if (k % 2 === 0)
                        facet(x, y, k * 5 + t, 30 + 60 * pulse, 4, ice);
                }
            }
            beam(-650, 0, 650, 0, col + '70', 24 + 26 * pulse);
            beam(-650, 0, 650, 0, white, 3 + 5 * pulse);
            flare(0, 0, 67 + 45 * pulse, white);
            c.restore();
            break;
        }
        case 1: {
            // Phoenix feathers sweep out from the spine.
            let y = 190 - 36 * sin(3 * t);
            for (let side of [-1, 1]) {
                for (let k = 0; k < 34; k++) {
                    let f = k / 34, x = 320 + side * (18 + f * 263), h = y - 88 * Math.sin(f * 2.1) + 34 * sin(f * 5 + t * 5);
                    facet(x, h, -PI / 2 + side * (.25 + f), 76 + 24 * sin(k + t * 6), 9, '#ff421696');
                    facet(x, h, 1.57 + side * .4, 43 + 32 * (1 - f), 6, '#ff941b9c');
                    beam(x, h, x + side * 14, h - 29, gold, 2);
                }
                for (let k = 0; k < 6; k++)
                    facet(320 + side * 8, y + 12, PI / 2 + side * (k * .11 + .18), 132 - k * 9, 9, col + '88');
            }
            facet(320, y - 7, -PI / 2, 91, 20, gold);
            flare(320, y - 54, 30, white);
            for (let i = 0; i < 74; i++)
                facet(i * 9, 318 + 13 * sin(t * 7 + i), -1.5 + .3 * cos(i + t), 20 + 52 * (sin(t * 7 + i * 12) + 1), 9, '#ff4d2585');
            break;
        }
        case 2: {
            for (let i = 0; i < 32; i++) {
                let x = (i * 137) % 665, h = (55 + 115 * (.5 + .5 * sin(i * 4))) * clamp(t * 3 - i % 4 * .25, 0, 1);
                let a = -1.56 + sin(i * 13) * .42;
                facet(x, 312, a, h, 13, '#38c7ff83');
                facet(x - 3, 312, a, h * .93, 4, '#b1edffb3');
                beam(x, 312, x + h * cos(a), 312 + h * sin(a), ice);
            }
            for (let i = 0; i < 9; i++) {
                c.save();
                c.translate(44 + i * 71, 62 + (i * 71) % 134);
                c.rotate(t * .5 + i);
                for (let k = 0; k < 6; k++) {
                    c.rotate(PI / 3);
                    beam(0, 0, 30, 0, ice, 1.4);
                    beam(16, 0, 24, 8, col);
                    beam(16, 0, 24, -8, col);
                }
                c.restore();
            }
            break;
        }
        case 3: {
            for (let k = 0; k < 5; k++) {
                let side = k % 2 ? 1 : -1;
                for (let i = 0; i <= 70; i++) {
                    let f = i / 70, x = 320 + side * (330 - f * (285 + 45 * sin(k + t * 4))), y = 70 + k * 54 + sin(t * 5 + f * 9 + k) * 35;
                    let r = 4 + f * 8;
                    disk(x, y, floor(r), '#4fe5222a');
                    if (i % 3 === 0)
                        facet(x, y, t + i * .13, r, 4, '#bbff5799');
                    if (i === 70) {
                        facet(x, y, side > 0 ? PI : 0, 37, 17, '#7dcf37');
                        for (let m of [-1, 1]) {
                            disk(x - side * 7, y + m * 7, 3, white);
                            facet(x - side * 18, y + m * 7, PI / 2, 12, 3, ice);
                        }
                    }
                }
            }
            break;
        }
        case 4: {
            for (let i = 0; i < 12; i++) {
                c.beginPath();
                for (let k = 0; k < 108; k++) {
                    let a = i * tau / 12 + k * .044 - t * 4, r = 18 + k * 5.3;
                    c.lineTo(X + cos(a) * r, Y + sin(a) * r * .55);
                }
                c.strokeStyle = i % 2 ? '#219abc54' : '#1cffdd8c';
                c.lineWidth = i % 2 ? 15 : 2;
                c.stroke();
            }
            glow(X, Y, 100, '#33faffbd');
            halo(X, Y, 60 + 20 * pulse, ice, 3, .55);
            c.globalCompositeOperation = 'source-over';
            c.fillStyle = '#040e21';
            c.beginPath();
            c.ellipse(X, Y, 44, 21, 0, 0, tau);
            c.fill();
            c.globalCompositeOperation = 'lighter';
            break;
        }
        case 5: {
            for (let i = 0; i < 6; i++) {
                let x = i * 119 + 25 + sin(i + t * 4) * 27;
                glow(x, 55, 109, '#606cff8c');
                fork(x, 35, x + 50 * cos(i + t * 3), 295, i * 37 + floor(t * 8), '#8264ff');
                halo(x + 50 * cos(i + t * 3), 295, 24 + 27 * pulse, ice, 2, .27);
            }
            break;
        }
        case 6: {
            c.save();
            c.translate(320, 180);
            c.rotate(t * .9);
            for (let k = 0; k < 32; k++) {
                c.rotate(tau / 32);
                facet(93, 0, .36, k % 2 ? 76 : 228, 8 + 6 * pulse, k % 2 ? '#ffad3877' : '#ffcc3d60');
                facet(95, 0, .09, 47, 6, ice);
                beam(120, 0, 344, 0, gold);
            }
            for (let r of [72, 82, 90, 150, 160])
                halo(0, 0, r, gold, 2);
            glow(0, 0, 116, '#ffba51bb');
            flare(0, 0, 36 + 22 * pulse, white);
            c.restore();
            halo(hero.x, hero.y, 28, ice, 2);
            break;
        }
        case 7: {
            for (let i = 0; i < 18; i++) {
                let x = i * 51 - 110 + sin(i * 56) * 27, d = i % 2 ? 202 : -202;
                let y = 30 + ((t * 450 + i * 73) % 300);
                beam(x, 30, x + d, 332, '#bc47ff40', 12);
                beam(x, 30, x + d, 332, '#f1a7ffaf', 2);
                flare(x + d * (y - 30) / 302, y, 9, ice);
            }
            glow(X, Y, 106, '#ad4affed');
            c.globalCompositeOperation = 'source-over';
            disk(X, Y, 49, '#150e29');
            halo(X, Y, 50, ice, 2);
            c.globalCompositeOperation = 'lighter';
            halo(X, Y, 57, col, 4, 1, t * 4, t * 4 + 4);
            break;
        }
        case 8: {
            for (let k = 0; k < 7; k++) {
                c.beginPath();
                for (let x = 0; x <= 644; x += 4) {
                    let f = (x + 720 - t * 250 + k * 40) % 180;
                    let y = 52 + 42 * k + sin(x * .03 + t * 5) * 10 + (f < 24 ? sin(f * PI / 12) * 31 : 0);
                    c.lineTo(x, y);
                }
                c.strokeStyle = k % 2 ? '#ff144ea0' : '#ff6c91a0';
                c.lineWidth = k % 2 ? 4 : 1.3;
                c.stroke();
            }
            for (let k = 0; k < 18; k++) {
                let a = k * tau / 18 + t * .55, r = 38 + ((k * 71 + 640 - t * 230) % 320);
                facet(hero.x + r * cos(a), hero.y + r * sin(a), a + PI, 49, 6, '#ff174eaa');
            }
            glow(hero.x, hero.y, 72, '#ff2058cb');
            break;
        }
        case 9: {
            for (let k = 0; k < 27; k++) {
                let x = k * 67 % 825 - 110, y = (k * 177 + t * 375) % 490 - 70, r = k % 4 ? 3 : 9;
                facet(x, y, -.95, r * 23, r * 1.4, '#7959ff99');
                facet(x, y, -.95, r * 14, r * .8, '#8ad4ffbd');
                glow(x, y, r * 4, '#c477ffba');
                flare(x, y, r * 1.5, ice);
            }
            let h = clamp((1.47 - t) * 250, 0, 360);
            facet(X + h * .68, Y - h, -.97, 380, 28, '#928cffcc');
            flare(X + h * .68, Y - h, 33 + pulse * 38, white);
            halo(X, Y, 45 + 130 * pulse, col, 3, .29);
            break;
        }
    }
    // Trails of debris and impacts track the actual wave targets.
    for (let i = 0; i < 102; i++) {
        let a = i * 2.39 + t * .28, r = (i * 37 + t * (78 + i % 6 * 19)) % 480;
        let x = X + cos(a) * r, y = Y + sin(a) * r * .58;
        if (i % 8 === 0)
            flare(x, y, 2 + 3 * Math.abs(sin(t * 4 + i)), ice);
        else
            facet(x, y, a, 3 + i % 7, 1, col);
    }
    for (let mark of storm.marks) {
        let q = (t - mark.born) / .56;
        if (q > 1)
            continue;
        let { x, y } = mark;
        c.globalAlpha = fade * (1 - q);
        halo(x, y, 11 + q * 53, ice, 2, .65);
        flare(x, y, 32 * (1 - q), col);
        if (j === 5)
            fork(x - 35, 32, x, y, tick, ice);
        if (j === 8)
            beam(x, y, hero.x, hero.y, col, 2);
        if (j === 9 || j === 2)
            facet(x, y, -1.42, 180 * (1 - q), 8, ice);
        for (let k = 0; k < 10; k++)
            facet(x + cos(k * 2.4) * q * 68, y + sin(k * 2.4) * q * 68, k * 2.4, 16, 2, col);
    }
    c.restore();
}
function spellTitle() {
    if (!storm)
        return;
    let { j, age } = storm, b = blades[j], col = '#' + pigments[j];
    c.save();
    c.globalAlpha = clamp(min(age * 8, (2.1 - age) * 3), 0, 1);
    let y = 317;
    let g = c.createLinearGradient(145, 0, 495, 0);
    g.addColorStop(0, 'transparent');
    g.addColorStop(.3, '#09081bf5');
    g.addColorStop(.7, '#09081bf5');
    g.addColorStop(1, 'transparent');
    rect(145, y - 12, 350, 24, g);
    for (let sign of [-1, 1]) {
        let x = 320 + sign * (97 + 12 * Math.min(age * 3, 1));
        facet(x, y, sign === 1 ? 0 : PI, 62, 1.6, col);
        flare(x, y, 5, col);
    }
    mid(b.ult.toUpperCase(), y, 15, white);
    c.restore();
}
// Floating numbers are transient and never become part of a saved actor.
function healthTick(target, delta, periodic = false) {
    if (!delta)
        return;
    const player = target === hero, kind = player ? (delta > 0 ? 'heal' : 'hurt') : periodic ? 'dot' : 'hit';
    const life = player ? 1 : .83, group = periodic ? .42 : player ? .18 : .14;
    let tick = fx.findLast(p => p.target === target && p.kind === kind && p.t > life - group);
    if (tick) {
        tick.amount += delta;
        return;
    }
    let x = clamp(target.x, 34, 606), y = target.y - (target.boss ? 45 : player ? 29 : 39);
    if (player)
        x = clamp(x + (delta > 0 ? 33 : -33), 31, 609);
    // At the north wall, float down instead of passing over meters.
    let dir = y < (room === BOSS_ROOM ? 121 : 76) ? 1 : -1;
    if (dir > 0)
        y = target.y + (target.boss ? 38 : 26);
    for (let i = 0; i < 5 && fx.some(p => p.target && p.t > .14 && Math.abs(p.x - x) < 36 && Math.abs(p.y - y) < 15); i++)
        y += dir * 16;
    fx.push({ target, kind, amount: delta, x, y, vx: 0, vy: dir * (player ? 27 : 34), t: life });
}
function changeHealth(delta) {
    let before = hero.hp;
    hero.hp = clamp(before + delta, 0, maxLife());
    if (hero.hp < before && !training && rooms[room] && !rooms[room].clear) {
        rooms[room].wounded = true;
        run.streak = 0;
    }
    healthTick(hero, hero.hp - before);
}
function drawFeedback() {
    c.save();
    c.lineJoin = 'round';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let p of fx) {
        if (!p.target && !p.caption)
            continue;
        let player = p.kind === 'heal' || p.kind === 'hurt', value = Math.abs(p.amount || 0) / (player ? 10 : 1);
        let digits = value < 1 ? Math.max(.1, Math.round(value * 10) / 10) : player ? value : Math.round(value);
        let text = p.caption || ((p.amount > 0 ? '+' : '−') + digits);
        let color = p.caption ? gold : p.kind === 'heal' ? '#79ff9f' : player ? '#ff726c' : p.kind === 'dot' ? '#ddabff' : '#fff4d8';
        let size = p.caption ? 11 : player ? 14 : p.kind === 'dot' ? 10 : value >= 1000 ? 15 : 12;
        let x = Math.round(p.x), y = clamp(Math.round(p.y), 41, 322);
        c.globalAlpha = clamp(p.t / .23, 0, 1);
        c.font = '700 ' + size + 'px Vault,Pixel,monospace';
        c.lineWidth = 3;
        c.strokeStyle = '#100d20';
        c.fillStyle = color;
        if (player)
            text += ' ♥';
        c.strokeText(text, x, y, 58);
        c.fillText(text, x, y, 58);
    }
    c.restore();
}
// Bounds in logical pixels, measured from each sprite's anchor.
const knightBox = { left: 18, right: 18, top: 20, bottom: 17 };
// The plume and fluttering cape extend past the knight's solid body.
const crateBody = { left: 14, right: 14, top: 16, bottom: 15 };
function containerBox(o) {
    const keg = o.barrel && !o.golden;
    return { x: o.x, y: o.y - 1, w: keg ? 10 : 12, h: keg ? 11 : 12, container: true };
}
function contactBox(b, o) { return o.container && b === knightBox ? crateBody : b; }
const caseBlock = { x: 428, y: 184, w: 17, h: 12 };
function intersects(x, y, o, pad = 0) {
    return Math.abs(x - o.x) < o.w + pad && Math.abs(y - o.y) < o.h + pad;
}
function roomGeometry(t, i) {
    fortify(t, i);
}
function obstacles() {
    const solids = rooms[room].walls.slice();
    for (let o of props)
        if (o.hp > 0)
            solids.push(containerBox(o));
    if (caseReady())
        solids.push(caseBlock);
    return solids;
}
function blockedBody(x, y, b = knightBox, blocks = obstacles()) {
    return x - b.left < 40 || x + b.right > 600 || y - b.top < 48 || y + b.bottom > 320 ||
        blocks.some(o => { let a = contactBox(b, o); return x + a.right > o.x - o.w && x - a.left < o.x + o.w && y + a.bottom > o.y - o.h && y - a.top < o.y + o.h; });
}
function freePoint(p, b = knightBox, blocks = obstacles()) {
    if (!blockedBody(p.x, p.y, b, blocks))
        return;
    // Covers older saves and objects materializing under a character.
    for (let r = 2; r < 650; r += 2)
        for (let k = 0; k < 16; k++) {
            let x = p.x + Math.round(r * cos(k * tau / 16)), y = p.y + Math.round(r * sin(k * tau / 16));
            if (!blockedBody(x, y, b, blocks)) {
                p.x = x;
                p.y = y;
                return;
            }
        }
}
// Sweep one axis to the nearest solid face. A glancing approach can spend
// the unused movement rounding a crate corner, but never cross a second solid.
function moveAxis(p, axis, delta, b, blocks, assist) {
    if (!delta)
        return;
    const horizontal = axis === 'x', other = horizontal ? 'y' : 'x';
    const start = p[axis], sign = Math.sign(delta);
    let end = horizontal ? clamp(start + delta, 40 + b.left, 600 - b.right) : clamp(start + delta, 48 + b.top, 320 - b.bottom);
    let edge = null;
    for (let o of blocks) {
        const a = contactBox(b, o);
        const lo = horizontal ? o.y - o.h - a.bottom : o.x - o.w - a.right;
        const hi = horizontal ? o.y + o.h + a.top : o.x + o.w + a.left;
        if (p[other] <= lo || p[other] >= hi)
            continue;
        const face = horizontal ? o.x + (sign > 0 ? -o.w - a.right : o.w + a.left) : o.y + (sign > 0 ? -o.h - a.bottom : o.h + a.top);
        if ((face - start) * sign < 0 || (end - face) * sign <= 0)
            continue;
        end = face;
        edge = o.container ? (p[other] - lo < hi - p[other] ? lo : hi) : null;
    }
    p[axis] = end;
    if (!assist || edge == null)
        return;
    const gap = edge - p[other], remaining = Math.abs(delta) - Math.abs(end - start);
    if (Math.abs(gap) > 6 || remaining <= 0)
        return;
    // Only steer if there is room to get all the way around this corner.
    const x = horizontal ? end + sign : edge, y = horizontal ? edge : end + sign;
    if (blockedBody(x, y, b, blocks))
        return;
    moveAxis(p, other, clamp(gap, -remaining, remaining), b, blocks, false);
    if (p[other] === edge && remaining > Math.abs(gap))
        moveAxis(p, axis, sign * (remaining - Math.abs(gap)), b, blocks, false);
}
function travel(p, dx, dy, b = knightBox, blocks = obstacles()) {
    freePoint(p, b, blocks);
    const player = p === hero && b === knightBox;
    // Small diagonal steps prevent a fast roll from cutting a corner.
    const steps = player && dx && dy ? Math.ceil(max(Math.abs(dx), Math.abs(dy)) / 2) : 1;
    for (let i = 0; i < steps; i++) {
        moveAxis(p, 'x', dx / steps, b, blocks, player && !dy);
        moveAxis(p, 'y', dy / steps, b, blocks, player && !dx);
    }
}
function enemyBox(e) {
    let r = e.boss ? 18 : 10;
    return { left: r, right: r, top: r, bottom: r };
}
function safeLoot(p) {
    freePoint(p, knightBox, obstacles());
    return p;
}
function drawCover(o, col) {
    let x = o.x - o.w, y = o.y - o.h, w = o.w * 2, h = o.h * 2;
    let style = o.style || 0;
    let stone = ['#696379', '#53647c', '#85634f', '#5e537a'][style], shine = ['#afa5af', '#a8cfda', '#e0ad72', '#c9a0ef'][style];
    rect(x + 2, y + 6, w, h, '#09081980');
    box(x, y, w, h, '#352e41', '#0c0a18');
    for (let a = 0; a < w - 3; a += 14) {
        let width = min(13, w - a - 3);
        rect(x + 2 + a, y + h - 10, width, 8, '#504659');
        rect(x + 2 + a, y + h - 4, width, 2, '#292335');
    }
    let rows = Math.max(1, Math.round((h - 10) / 17));
    for (let j = 0; j < rows; j++) {
        let n = Math.max(1, Math.round(w / 19));
        for (let k = 0; k < n; k++) {
            let l = x + 1 + floor(k * (w - 2) / n), top = y + 1 + j * (h - 11) / rows;
            let size = floor((k + 1) * (w - 2) / n) - floor(k * (w - 2) / n), depth = (h - 11) / rows;
            box(l, top, size, depth, stone, '#251f34');
            rect(l + 1, top + 1, size - 2, 2, shine);
            rect(l + 2, top + 4, 2, depth - 7, '#837c8c');
            rect(l + size - 4, top + 4, 3, depth - 5, '#4b455a');
            if (style === 1 && size > 11) {
                rect(l + 3, top + 4, size - 6, 1, col);
                rect(l + 3, top + 5, size - 6, 1, ink);
            }
            else if (style === 2 && depth > 9) {
                rect(l + 4, top + 5, 3, 3, ink);
                rect(l + 4, top + 5, 2, 2, gold);
            }
            else if (style === 3 && depth > 9) {
                rect(l + size / 2 - 2, top + 3, 4, 5, ink);
                rect(l + size / 2 - 1, top + 4, 2, 3, col);
            }
            else if (depth > 8)
                rect(l + 5, top + 5, 3, 2, '#494557');
        }
    }
    for (let a of [x + 3, x + w - 8]) {
        box(a, y + h - 13, 6, 12, '#302b3b', ink);
        rect(a + 2, y + h - 11, 2, 3, col);
        rect(a + 2, y + h - 5, 2, 2, '#928793');
    }
}
function laserEnd(d) {
    let end = d.fromTop ? 320 : 48;
    for (let o of obstacles())
        if (Math.abs(d.x - o.x) <= o.w)
            end = d.fromTop ? min(end, o.y - o.h) : max(end, o.y + o.h);
    return end;
}
function trapPhase(d) {
    let cycle = (d.kind === 'laser' ? 4.8 : 3.9) - min(.8, stage * .02);
    return (run.time + d.offset) % cycle - cycle;
}
function updateDevices(dt = 1 / 60) {
    for (let d of rooms[room].devices) {
        let phase = trapPhase(d);
        if (!["spikes", "laser", "plate"].includes(d.kind)) {
            deviceDanger(d, dt);
            continue;
        }
        if (d.kind === 'plate') {
            if (d.fireAt != null && run.time >= d.fireAt) {
                projectile({ x: d.left ? 42 : 598, y: d.y }, d.left ? 0 : PI, 405, 22, { arrow: true, bad: true, t: 1.9 });
                d.fireAt = null;
                tone(440, .15, 'triangle', .06, 120);
            }
            const onPlate = p => Math.abs(p.x - d.x) < 19 && Math.abs(p.y + 11 - d.y) < 13;
            if (run.time >= d.ready && (onPlate(hero) || !training && foes.some(e => e.hp > 0 && onPlate(e)))) {
                d.fireAt = run.time + .52;
                d.ready = run.time + 3.4;
                tone(840, .11);
            }
        }
        else if (d.kind === 'spikes') {
            if (phase > -.76) {
                if (Math.abs(hero.x - d.x) < 21 && Math.abs(hero.y + 11 - d.y) < 14)
                    hurt(21, 'Spike bed');
                dangerZone(e => Math.abs(e.x - d.x) < 21 && Math.abs(e.y + 7 - d.y) < 14, 65);
            }
        }
        else if (phase > -.82) {
            const end = laserEnd(d);
            if (Math.abs(hero.x - d.x) < 13 && (d.fromTop ? hero.y - 13 < end : hero.y + 14 > end))
                hurt(21, 'Laser gate');
            dangerZone(e => Math.abs(e.x - d.x) < e.r + 2 && (d.fromTop ? e.y - e.r < end : e.y + e.r > end), 60);
        }
    }
}
function drawDevices() {
    for (let d of rooms[room].devices) {
        let { x, y } = d, phase = trapPhase(d);
        if (!["spikes", "laser", "plate"].includes(d.kind)) {
            deviceArt(d);
            continue;
        }
        if (d.kind === 'spikes') {
            let warn = phase > -1.65, up = clamp(min((phase + .91) * 8, -phase * 12), 0, 1);
            box(x - 16, y - 9, 32, 18, '#372e3c', warn ? red : '#807380');
            if (warn)
                glow(x, y, 26, '#ff473755');
            for (let i = 0; i < 8; i++) {
                let a = x - 12 + (i % 4) * 8, b = y - 3 + floor(i / 4) * 7;
                rect(a - 3, b - 2, 6, 4, ink);
                rect(a - 2, b, 4, 1, warn ? red : '#877789');
                for (let k = 0; k < up * 13; k++) {
                    let w = 3 - floor(k / 4);
                    rect(a - w, b - k, w + 1, 1, '#b8c1dd');
                    rect(a + 1, b - k, w, 1, '#59597c');
                    rect(a - w, b - k, 1, 1, white);
                }
            }
        }
        else if (d.kind === 'plate') {
            let firing = d.fireAt != null, ready = d.ready <= run.time, col = firing ? red : ready ? gold : muted;
            box(x - 15, y - 8, 30, 16, '#272332', ink);
            box(x - 13, y - 6, 26, 12, '#55404a', col);
            for (let k = -1; k <= 1; k++)
                for (let n = -3; n <= 3; n++)
                    rect(x + k * 7 + (d.left ? 1 : -1) * (2 - Math.abs(n)), y + n, 2, 1, col);
            let wall = d.left ? 34 : 606;
            box(wall - 6, y - 8, 12, 16, '#615267', ink);
            rect(wall - 3, y - 5, 6, 10, ink);
            rect(wall - 2, y - 1, 4, 2, col);
            if (firing)
                for (let a = 41; a < 600; a += 9)
                    rect(a, y - 1, 5, 2, red);
        }
        else {
            let warn = phase > -1.9, hot = phase > -.82, end = laserEnd(d), start = d.fromTop ? 48 : 320;
            let col = hot ? '#ff366b' : warn ? gold : '#967ca1';
            box(x - 9, start - 5, 18, 10, '#51475e', ink);
            rect(x - 4, start - 3, 8, 6, col);
            if (hot) {
                let y0 = min(end, start), h = Math.abs(start - end);
                rect(x - 6, y0, 12, h, '#ff195847');
                rect(x - 2, y0, 5, h, col);
                rect(x, y0, 1, h, white);
                glow(x, end, 27, '#ff3f7faa');
                flare(x, end, 6 + sin(clock * 17) * 2, col);
            }
            else if (warn)
                for (let a = min(end, start); a < max(end, start); a += 8)
                    rect(x - 1, a, 2, 4, gold);
        }
    }
}
function drawArrow(s) {
    c.save();
    c.translate(s.x, s.y);
    c.rotate(atan2(s.vy, s.vx));
    rect(-18, -2, 21, 4, ink);
    rect(-17, -1, 19, 2, '#efa65c');
    for (let k = 0; k < 5; k++) {
        rect(-17 + k, -4 + k, 4, 1, red);
        rect(-17 + k, 4 - k, 4, 1, red);
    }
    facet(0, 0, 0, 9, 5, red);
    facet(0, 0, 0, 6, 3, white);
    c.restore();
}
// Ranges share a single probability table with the codex and case reel.
const tiers = ['Starter', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', '???'];
const colors = [muted, '#efe8d9', '#85ed98', '#61caff', '#d796ff', gold, '#ff669e'];
const first = [0, 1, 45, 70, 85, 95, 100];
const rates = [[0, 52, 28, 13, 6, 1, 0], [0, 15, 30, 32, 18, 4.9, .1]];
function tier(p) { return p.i === 12 || p.trophy != null || p.special ? 6 : first.findLastIndex(j => p.j >= j); }
function odds(p, crypt = false) {
    if (p.trophy != null || p.special)
        return "0%";
    let k = tier(p);
    return Number((rates[+crypt][k] / (k === 6 ? 10 : 12 * (first[k + 1] - first[k]))).toFixed(5)) + '%';
}
function rollItem(crypt = false) {
    let roll = rand() * 100;
    for (let k = 1; k <= 5; k++) {
        roll -= rates[+crypt][k];
        if (roll < 0)
            return part(pick(12), first[k] + pick(first[k + 1] - first[k]));
    }
    return crypt ? part(12, pick(10)) : part(0, 99);
}
function progressAt(i = room) { return stage + (rooms[i]?.main || 0) / 50; }
function basePower(i = room) { return 1 + .115 * progressAt(i); }
function powerAt(i = room) { return basePower(i) * (1 + (run?.power || 0)) * (setCount() === 4 ? 1.25 : 1); }
function bossHealth() { return Math.round(4000 * basePower() * (1 + .004 * stage) * (1 + min(.4, stage * .008))); }
function bossMeter(e, f, col) {
    const frac = clamp(e.hp / e.max, 0, 1);
    box(162, 45, 316, 34, ink, e.rage ? red : col);
    fitText((e.secret ? e.secret === 1 ? "Hollow Oracle" : "Glass Regent" : bosses[f]) + (e.attack ? '   /   ' + e.attack.toUpperCase() : ''), 169, 53, 193, 10, white);
    txt(Math.ceil(max(0, e.hp)) + ' / ' + e.max + ' HP', 470, 53, 10, gold, 'right');
    for (let j = 0; j < 2; j++) {
        let y = 60 + j * 9, color = j ? red : blue, amount = j ? (e.rage ? frac : 1) : (e.rage ? 0 : frac);
        txt(j ? 'RAGE' : 'HP', 169, y + 3, 8, color);
        rect(199, y, 271, 6, '#362035');
        rect(199, y, 271 * amount, 6, color);
        rect(199, y, 271 * amount, 1, white);
    }
}
function ragePhase(e) {
    e.firstBar = e.max;
    e.rage = true;
    e.hp = e.max = Math.ceil(e.max * .65);
    e.lock = .85;
    e.cd = .9;
    e.fracture = e.frozen = e.scorch = e.venom = e.slow = e.burn = e.poison = 0;
    e.attack = 'RAGE';
    burst(e, red, 36, 145);
    tone(95, .65, 'sawtooth', .06, 370);
    msg('RAGE   /   Watch the extra volley');
}
let knightName = 'Knight', caseStart = 0, reel = [];
function ultimate(p) {
    return { form: (p.cut + p.family * 3) % 12, element: p.family };
}
function ultName(p) {
    if (p.i === 12)
        return blades[p.j].ult;
    if (p.empty)
        return 'No core equipped';
    let a = ultimate(p);
    return elements[a.element] + ' ' + paths[a.form];
}
function ultDamage(p, scale = powerAt()) {
    if (p.i === 12)
        return blades[p.j].power * scale;
    let { form } = ultimate(p);
    return [145, 71, 144, 160, 94, 96, 82, 92, 40, 96, 48, 60][form] * scale * (p.special ? 2 : 1);
}
function bladeIcon(p) {
    let color = '#' + pigments[p.j], { path: P, line: L, circle: C, metal: G, gem: J, raster } = workshop(color, white);
    let spine = ['Q24 0 55 12', 'L18 15 18 7 25 10 31 3 36 8 57 10', 'L24 5 52 6 45 13 60 19', 'Q17 2 35 8 T60 8', 'C19 7 25 16 29 5 Q31 14 55 12', 'L17 11 25 12 24 4 38 10 44 5 56 14', 'Q30 -3 50 10 L57 21', 'L26 11 35 3 58 13 35 11 45 16', 'C19 2 57 -1 57 29 L48 16', 'L22 8 31 10 39 2 41 9 59 11'][p.j];
    P('M9 39 ' + spine + ' Q31 13 27 36 L20 44Z', G(color, 5, 38));
    L('M14 36 Q19 12 42 13', white, 2);
    L('M19 35 Q20 22 30 17', color, 2);
    P('M6 40L11 29 29 33 36 29 34 38 51 44 44 55 26 43 20 48Z', G('#78839f', 29, 24));
    for (let i = 0; i < 4; i++)
        L('M' + (27 + i * 4) + ' ' + (42 + i * 2) + 'l4 -6', color, 2);
    C(50, 49, 10, G(color, 39, 20));
    C(50, 49, 5, ink);
    J(19, 37, 5, color);
    let img = raster();
    icons.set(p.id, img);
    return img;
}
function scatter(p, index) {
    for (let k = 0; k < 96; k++) {
        let a = index * tau / 8 + k * 2.4, r = 52 + floor(k / 12) * 16;
        let x = hero.x + cos(a) * r, y = hero.y + sin(a) * r, pos = { x, y };
        if (blockedBody(x, y) || loot.some(o => dist(o, pos) < 34) || props.some(o => o.hp > 0 && dist(o, pos) < 30))
            continue;
        loot.push({ x, y, p, price: 0 });
        burst(pos, gold, 4);
        return;
    }
    loot.push({ x: hero.x, y: hero.y, p, price: 0 });
}
function wield(p) {
    if (run.blade)
        scatter(run.blade, 0);
    gear.slice(0, 8).forEach((item, i) => {
        if (!item.empty)
            scatter(item, i);
        gear[i] = { ...part(i, 0), empty: true };
    });
    bag = bag.filter(o => o.i >= 8 && o.i < 12);
    run.blade = p;
    hero.burst = hero.charge = hero.reload = 0;
    if (!save.seen.includes(p.id))
        save.seen.push(p.id);
    selectSlot(7);
    msg(p.name + '   /   ' + ultName(p));
    checkpoint();
}
function cryptDoor(main, id) {
    let side = pick(4), vertical = side < 2, offset = (pick(2) ? 1 : -1) * (62 + pick(vertical ? 42 : 182));
    rooms[main].portal = { side, x: doors[side].x + (vertical ? 0 : offset), y: doors[side].y + (vertical ? offset : 0) };
    rooms[main].exits[4] = id;
    rooms[id].exits[side ^ 1] = main;
    rooms[id].main = main;
}
function doorPoint(i) { return i === 4 ? rooms[room].portal : doors[i]; }
function doorSide(i) { return i === 4 ? rooms[room].portal.side : i; }
const casePos = { x: 428, y: 183 };
function caseReady() { let t = rooms[room]; return t.type === 'Crypt' && t.clear && !t.opened && !training; }
function drawCase() {
    let { x, y } = casePos;
    glow(x, y, 38, '#bb65ff88');
    box(x - 17, y - 10, 34, 23, '#543365', gold);
    for (let i of [-12, 10])
        rect(x + i, y - 9, 3, 21, gold);
    rect(x - 16, y - 2, 32, 3, ink);
    box(x - 5, y - 5, 10, 10, '#ff67af', white);
    txt(dist(hero, casePos) < 43 ? '[E] OPEN CASE' : 'CRYPT CASE', x, y - 21, 10, white, 'center');
}
function openCase() {
    if (!caseReady())
        return;
    let t = rooms[room];
    t.prize ?? (t.prize = rollItem(true));
    reel = Array.from({ length: 28 }, (_, j) => j === 23 ? t.prize : part((j * 7 + stage) % 12, 1 + (j * 31 + room) % 99));
    caseStart = clock;
    held = false;
    mode = 'case';
    tone(400, .4);
}
function caseScreen() {
    backdrop();
    let t = clamp((clock - caseStart) / 2.5, 0, 1), position = 23 - 21 * (1 - t) ** 3, p = reel[23];
    mid('C R Y P T   /   R E L I Q U A R Y', 67, 16, gold);
    box(32, 105, 576, 123, ink, '#755875');
    c.save();
    c.beginPath();
    c.rect(34, 107, 572, 119);
    c.clip();
    reel.forEach((item, j) => {
        let x = 320 + (j - position) * 100, color = colors[tier(item)];
        if (x < -20 || x > 660)
            return;
        box(x - 48, 111, 96, 111, panel, color);
        glow(x, 155, 48, color + '44');
        stamp(item, x - 34, 116, 68);
        fitText(item.name, x - 43, 195, 86, 10);
        txt(tiers[tier(item)], x, 211, 9, color, 'center');
    });
    c.restore();
    for (let i = 0; i < 9; i++) {
        rect(312 + i, 99 + i, 17 - 2 * i, 1, gold);
        rect(312 + i, 233 - i, 17 - 2 * i, 1, gold);
    }
    mid(t === 1 ? p.name : 'Unsealing…', 266, 19, t === 1 ? colors[tier(p)] : white);
    mid(t === 1 ? 'Collect your reward with E' : '???   /   1 in 1,000', 295, 11, muted);
}
function finishCase() {
    if (mode !== "case" || !caseReady())
        return;
    let t = rooms[room];
    t.opened = true;
    loot.push({ ...casePos, p: t.prize, price: 0 });
    mode = 'play';
    let guest = stations()[0];
    if (guest) {
        burst(guest, guest.color, 26);
        msg(guest.id + ' arrived   /   Press E nearby');
    }
    burst(casePos, colors[tier(t.prize)], 28);
    tone(680, .3);
    checkpoint();
}
function loadout() {
    let selected = slot;
    gear.forEach((p, i) => {
        if (i === 7 && run.blade)
            p = run.blade;
        let x = 20 + (i % 4) * 103, y = 58 + floor(i / 4) * 94;
        let hot = mouse.x >= x && mouse.x < x + 99 && mouse.y >= y && mouse.y < y + 90;
        if (hot) {
            selected = i;
            buttons.push(() => selectSlot(i));
        }
        let col = p.empty ? '#554762' : colors[tier(p)];
        box(x, y, 99, 90, hot ? '#3a304b' : '#191728', hot ? white : i === slot ? gold : '#51445d');
        txt(p.i === 12 ? 'KARAMBIT' : slots[i].toUpperCase(), x + 50, y + 11, 10, hot ? white : muted, 'center');
        if (!p.empty) {
            glow(x + 50, y + 39, 33, col + '30');
            stamp(p, x + 26, y + 16, 48);
            fitText(p.name, x + 6, y + 69, 87, 10, white);
            txt(tiers[tier(p)], x + 50, y + 81, 9, col, 'center');
        }
        else
            txt('EMPTY', x + 50, y + 46, 11, muted, 'center');
    });
    let p = gear[selected], weapon = run.blade || gear[7], z = stats();
    if (selected === 7 && run.blade)
        p = run.blade;
    box(440, 58, 181, 278, '#151426', '#694d69');
    fitText((run.name || 'Knight') + '   /   F' + (stage + 1) + ' R' + (rooms[room].main + 1), 450, 73, 160, 13, gold);
    rect(450, 86, 161, 1, '#57465e');
    if (!p.empty) {
        stamp(p, 504, 89, 52);
        fitText(label(p), 450, 150, 161, 14, colors[tier(p)]);
        fitText(p.i === 12 ? blades[p.j].flight : property(p) + (p.special || p.trophy != null ? '' : '  /  ' + (p.j ? styles[p.family] + ' ' + schoolEffects[p.family] : 'Starter')), 450, 166, 160, 10, blue);
        fitText(p.i === 12 ? blades[p.j].passive : signature(p).text, 450, 180, 160, 10);
        fitText(p.trophy != null ? 'Guardian reward   /   F' + (p.trophy + 1) : p.special ? 'Black market   /   1 max heart' : 'Drop ' + odds(p) + '   Case ' + odds(p, true), 450, 195, 160, 10, muted);
    }
    else
        txt('Empty socket', 450, 142, 12, muted);
    rect(450, 207, 161, 1, '#57465e');
    fitText('ULT   /   ' + (weapon.empty ? 'EMPTY' : weapon.name), 450, 223, 161, 11, gold);
    fitText(ultName(weapon), 450, 239, 161, 13, white);
    fitText('Right click   /   5 stamina', 450, 254, 161, 10, muted);
    fitText(run.blade ? Math.round(blades[run.blade.j].damage * powerAt()) + ' per hit  /  ' + Math.round(ultDamage(run.blade)) + ' ult' : Math.round(z.dmg) + ' × ' + z.pellets + ' DMG    ' + (1 / z.delay).toFixed(2) + '/s', 450, 276, 161, 12);
    fitText(Math.round(z.speed) + ' speed', 450, 291, 161, 11, blue);
    if (training)
        btn('EQUIP PARTS', 450, 302, 161, 25, () => { selectSlot(selected); mode = 'catalog'; });
    else {
        let armor = gear.slice(8).filter(o => o.j);
        let family = armor.sort((a, b) => armor.filter(o => o.family === b.family).length - armor.filter(o => o.family === a.family).length)[0]?.family;
        fitText((family == null ? 'No set' : styles[family] + ' ' + setCount() + '/4') + '   /   ' + (run.pet >= 0 ? pets[run.pet][0] : 'Solo'), 450, 317, 161, 10, muted);
    }
}
function bladeComparison(o) {
    let p = o.p, taking = p.i === 12, x = hero.x < 320 ? 374 : 12, y = 109;
    box(x, y, 254, 130, ink, colors[tier(p)]);
    stamp(p, x + 8, y + 5, 48);
    fitText('+ ' + p.name + '   /   ' + tiers[tier(p)], x + 60, y + 19, 184, 13, '#76efa5');
    fitText(taking ? ultName(p) : property(p), x + 60, y + 36, 182, 11, white);
    fitText(taking ? blades[p.j].flight + '   /   ' + Math.round(blades[p.j].damage * powerAt()) + ' per hit' : signature(p).text, x + 12, y + 62, 230, 11, blue);
    fitText(run.blade ? 'Drop ' + run.blade.name + '   /   ' + ultName(run.blade) : 'Drop all gun parts including the core', x + 12, y + 81, 230, 11, red);
    fitText(taking ? blades[p.j].passive : 'Rebuild gun from empty sockets', x + 12, y + 96, 230, 10, muted);
    txt('[E] Equip' + (o.price ? '   /   ' + o.price + ' G' : ''), x + 12, y + 115, 11, gold);
}
// Keep native caret, selection, clipboard and IME support above Phaser's scaled canvas.
let setupPanel, nameField, seedField;
let pendingBlade = -1, previewBlade = 0;
function createSetupFields() {
    setupPanel = document.createElement('div');
    setupPanel.style.cssText = 'position:fixed;z-index:2;transform-origin:top left;width:318px';
    setupPanel.hidden = true;
    document.body.appendChild(setupPanel);
    function field(label, placeholder, limit) {
        let row = document.createElement('label'), input = document.createElement('input');
        row.style.cssText = 'display:flex;align-items:center;box-sizing:border-box;height:27px;padding:0 10px;margin-bottom:5px;background:#141324;border:1px solid #68536c;color:#ffbf55;font:700 11px Vault,Pixel,monospace;cursor:text';
        row.textContent = label;
        input.placeholder = placeholder;
        input.maxLength = limit;
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.style.cssText = 'margin-left:14px;background:transparent;border:none;outline:none;color:#fff1cb;caret-color:#72ebe6;font:500 13px Vault,Pixel,monospace;min-width:0;flex:1';
        input.onfocus = () => { row.style.borderColor = blue; row.style.background = '#27233e'; input.select(); };
        input.onblur = () => { row.style.borderColor = '#68536c'; row.style.background = '#141324'; };
        input.onkeydown = e => {
            e.stopPropagation();
            if (e.isComposing)
                return;
            if (e.key === 'Escape' || e.key === 'Enter') {
                e.preventDefault();
                input.blur();
            }
            if (e.key === 'Tab') {
                e.preventDefault();
                (input === nameField ? seedField : nameField).focus();
            }
        };
        row.appendChild(input);
        setupPanel.appendChild(row);
        return input;
    }
    nameField = field('NAME', 'Knight', 15);
    seedField = field('SEED', 'Random', 24);
    nameField.oninput = e => {
        if (!e.isComposing)
            checkSecret();
    };
    nameField.oncompositionend = checkSecret;
    setupPanel.onpointerenter = () => { mouse = { x: -20, y: -20 }; };
}
function checkSecret() {
    if (mode === 'setup' && nameField.value.trim().toLowerCase() === '2wunnei') {
        nameField.value = knightName === 'Knight' ? '' : knightName;
        openKnives();
    }
}
function openKnives() {
    previewBlade = max(0, pendingBlade);
    mode = 'knives';
    setupPanel.hidden = true;
    tone(720, .25, 'triangle', .07, 1050);
}
function newRun() {
    pendingBlade = -1;
    arenaChoice = false;
    mode = 'setup';
    nameField.value = knightName === 'Knight' ? '' : knightName;
    seedField.value = seed;
}
function positionSetup() {
    if (mode !== 'setup') {
        if (!setupPanel.hidden)
            setupPanel.hidden = true;
        return;
    }
    let r = canvas.getBoundingClientRect();
    setupPanel.style.transform = 'translate(' + (r.left + 161 * r.width / W) + 'px,' + (r.top + 181 * r.height / H) + 'px) scale(' + r.width / W + ',' + r.height / H + ')';
    setupPanel.style.top = setupPanel.style.left = '0';
    setupPanel.hidden = false;
}
function beginDescent() {
    knightName = nameField.value.trim() || 'Knight';
    seed = seedField.value.trim();
    setupPanel.hidden = true;
    save.checkpoint = null;
    persist();
    start();
}
function bladePicker() {
    mid('Choose a karambit', 69, 19);
    mid('Hover to inspect   /   Click to equip for this run', 91, 11, muted);
    blades.forEach(({ name }, j) => {
        let x = 23 + (j % 5) * 74, y = 108 + floor(j / 5) * 91;
        let hot = mouse.x >= x && mouse.x < x + 69 && mouse.y >= y && mouse.y < y + 85;
        if (hot) {
            previewBlade = j;
            buttons.push(() => { pendingBlade = j; mode = 'setup'; });
        }
        let col = '#' + pigments[j];
        box(x, y, 69, 85, hot ? '#3a304b' : '#171526', hot ? white : pendingBlade === j ? gold : '#564460');
        glow(x + 34, y + 35, 31, col + '44');
        stamp(part(12, j), x + 6, y + 5, 57);
        txt(name, x + 34, y + 72, 10, hot ? white : col, 'center');
        if (j === pendingBlade)
            gild(x, y, 69, 85, gold);
    });
    let p = part(12, previewBlade), col = '#' + pigments[p.j];
    box(407, 106, 210, 215, '#161426', '#705574');
    glow(440, 137, 32, col + '55');
    stamp(p, 414, 111, 52);
    txt(p.name, 472, 130, 16, col);
    txt('???   /   Karambit', 472, 148, 10, muted);
    rect(419, 167, 186, 1, '#53445e');
    let b = blades[p.j];
    fitText(b.flight.toUpperCase(), 419, 179, 186, 11, gold);
    fitText(b.damage + ' DMG   /   ' + b.out + ' out   /   ' + b.back + ' back', 419, 194, 186, 11);
    fitText('Passive   /   ' + b.passive, 419, 211, 186, 11, col);
    rect(419, 224, 186, 1, '#53445e');
    fitText('ULT   /   ' + b.ult.toUpperCase(), 419, 239, 185, 12, blue);
    fitText(b.effect, 419, 256, 186, 11);
    fitText(b.power + ' base DMG   /   ' + b.waves + ' waves', 419, 276, 186, 11, col);
    txt('5 stamina   /   4.5s cooldown', 419, 302, 10, muted);
    btn('USE STARTER GUN', 103, 300, 205, 24, () => { pendingBlade = -1; mode = 'setup'; });
    mid('A blade drops all eight gun parts at spawn. Armor stays equipped.', 343, 10, muted);
}
// Thin existing rooms in place on load, without rebuilding broken crates or rolling loot.
function spaceTraps(t, i) {
    let n = t.type === 'Crypt' ? 4 : ['Shop', 'Boss', 'Secret', 'Gate'].includes(t.type) ? 2 : 3;
    let options = t.devices, chosen = [], key = stage * 31 + i * 17 + (t.pattern || 0) * 7;
    // One device per type. Use the midpoint of a laser's lane for spacing.
    let point = d => d.kind === 'laser' ? { x: d.x, y: d.fromTop ? 105 : 267 } : d;
    while (chosen.length < n && options.length) {
        let d = options[key % options.length];
        if (chosen.length) {
            const gap = a => min(...chosen.map(b => dist(point(a), point(b))));
            for (let other of options)
                if (gap(other) > gap(d))
                    d = other;
        }
        chosen.push(d);
        options = options.filter(o => o.kind !== d.kind);
    }
    t.devices = chosen;
    t.layout = 71;
}
function fortify(t, i) {
    const shape = (i + stage * 3 + t.pattern) % 8, flip = shape % 2;
    buildCover(t, i);
    t.props.forEach((p, j) => {
        let row = floor(j / 3);
        p.x = [110, (row + shape) % 2 ? 286 : 354, 530][j % 3];
        p.y = row ? 245 : 120;
    });
    const left = flip ? 464 : 176, high = !!(shape & 2);
    t.devices = [
        { kind: 'spikes', x: left, y: 248, offset: (i * 1.13) % 3.1 },
        { kind: 'spikes', x: 640 - left, y: 118, offset: (i * .7 + 1.75) % 3.1 },
        { kind: 'plate', x: flip ? 130 : 510, y: flip ? 153 : 205, left: !!flip, ready: 0 },
        { kind: 'laser', x: left, fromTop: false, offset: (i * .81) % 3.4 },
        { kind: 'laser', x: 640 - left, fromTop: true, offset: (i * .81 + 2.2) % 3.4 },
        { kind: 'saw', x: 320, y: flip ? 226 : 143, offset: shape },
        { kind: 'vent', x: high ? 358 : 280, y: high ? 210 : 157, offset: shape * .41 },
        { kind: 'crusher', x: flip ? 534 : 105, y: flip ? 157 : 160, offset: shape * .32 },
        { kind: 'crack', x: flip ? 234 : 392, y: 165 },
    ];
    if (i % 4 === 1 && t.type === 'Hall' && t.props.length === 6) {
        // A volatile pair makes the blast radius and chain reaction visible.
        t.props[3].barrel = !t.props[3].golden;
        t.props.push({ x: 110, y: 209, barrel: true, hp: 22 });
    }
    if ((i % 3 === 1 || stage > 3) && i < 50)
        t.devices.push({ kind: 'vent', x: 320, y: flip ? 113 : 253, offset: 1.4 });
    if (i % 7 === 3)
        t.weather = ['Thunder', 'Blizzard', 'Blackout'][(stage + floor(i / 7)) % 3];
    spaceTraps(t, i);
    seatDevices(t);
    t.fires ?? (t.fires = []);
}
function sawX(d) { return d.x + sin(run.time * 2.4 + d.offset) * 64; }
// Sustained hazards share a cooldown per target so overlapping fire tiles
// and high refresh rates cannot multiply the damage. Arrows hit once.
function hazardStrike(e, amount, interval = .78) {
    if (training || e.hp <= 0 || e.lock > 0 || interval && run.time < e.hazardReady)
        return;
    if (interval)
        e.hazardReady = run.time + interval;
    hit(e, amount * basePower(), false, true);
}
function dangerZone(test, amount) {
    if (!training)
        for (const e of foes)
            if (e.hp > 0 && test(e))
                hazardStrike(e, amount);
}
function triggered(d, r) {
    return dist(hero, d) < r || !training && foes.some(e => e.hp > 0 && dist(e, d) < r);
}
function deviceDanger(d, dt) {
    const p = trapPhase(d);
    switch (d.kind) {
        case 'saw': {
            const blade = { x: sawX(d), y: d.y };
            if (dist(blade, hero) < 21)
                hurt(20, 'Saw blade');
            dangerZone(e => dist(blade, e) < 12 + e.r, 55);
            break;
        }
        case 'vent':
            if (p > -1.42) {
                if (dist(hero, d) < 32) {
                    hero.stamina = max(0, hero.stamina - dt * 1.4);
                    hurt(17, 'Poison vent');
                }
                dangerZone(e => dist(e, d) < 32, 38);
            }
            break;
        case 'crusher':
            if (p > -.6) {
                const inside = e => Math.abs(e.x - d.x) < 25 && Math.abs(e.y - d.y) < 24;
                if (inside(hero))
                    hurt(29, 'Crusher');
                dangerZone(inside, 115);
            }
            break;
        case 'crack':
            if ((!d.at || run.time > d.at + 4) && triggered(d, 21)) {
                d.at = run.time + .72;
                tone(175, .25);
            }
            if (d.at && run.time >= d.at && run.time < d.at + 2.6) {
                dangerZone(e => dist(e, d) < 24, 68);
                if (dist(hero, d) < 24) {
                    hurt(23, 'Collapsing floor');
                    hero.stamina = max(0, hero.stamina - 1.5);
                    d.at -= 2.6;
                }
            }
    }
}
function deviceArt(d) {
    let { x, y } = d, p = trapPhase(d);
    if (d.kind === 'saw') {
        rect(x - 68, y - 2, 136, 5, ink);
        rect(x - 66, y, 132, 1, '#786478');
        x = sawX(d);
        c.save();
        c.translate(x, y);
        c.rotate(clock * 7);
        for (let j = 0; j < 10; j++) {
            c.rotate(tau / 10);
            facet(10, 0, .8, 6, 4, '#c8bed2');
        }
        disk(0, 0, 10, '#505269');
        halo(0, 0, 9, white);
        disk(0, 0, 5, ink);
        disk(0, 0, 3, red);
        c.restore();
    }
    else if (d.kind === 'vent') {
        box(x - 12, y - 8, 24, 16, ink, '#68855a');
        for (let k = -8; k <= 8; k += 4)
            rect(x + k, y - 5, 2, 10, '#80a06c');
        if (p > -2.25)
            halo(x, y, 31, '#c7f366', 1, .85);
        if (p > -1.42) {
            glow(x, y, 38, '#95ff2599');
            for (let i = 0; i < 12; i++)
                disk(x + sin(i * 31 + clock) * 22, y + 10 - (clock * 23 + i * 13) % 37, 4 + i % 4, '#a2ff564d');
        }
    }
    else if (d.kind === 'crusher') {
        for (let a of [-1, 1])
            for (let b of [-1, 1]) {
                rect(x + a * 18 - 2, y + b * 16, 5, 2, gold);
                rect(x + a * 18, y + b * 16 - 3, 2, 6, gold);
            }
        if (p > -1.65)
            box(x - 18, y - 16, 36, 32, '#ff493241', red);
        if (p > -.8) {
            let h = clamp((-p - .6) * 5, 0, 1) * 74;
            box(x - 19, y - 19 - h, 38, 35, '#535268', ink);
            box(x - 16, y - 17 - h, 32, 25, '#9994a3', '#363443');
            for (let k = 0; k < 6; k++)
                rect(x - 16 + k * 6, y + 10 - h, 3, 4, gold);
        }
    }
    else if (d.kind === 'crack') {
        let age = run.time - d.at;
        if (age >= 0 && age < 2.6) {
            disk(x, y, 19, ink);
            halo(x, y, 19, red, 1, .92);
            glow(x, y, 17, '#eb472686');
        }
        else
            for (let k = 0; k < 7; k++) {
                let a = k * 2.4, col = age < 0 ? red : '#171426';
                beam(x, y, x + cos(a) * 10, y + sin(a) * 10, col, 2);
                beam(x + cos(a) * 10, y + sin(a) * 10, x + cos(a + .33) * 17, y + sin(a + .33) * 17, col);
            }
    }
}
function ignite(pos, travel = 2) {
    let t = rooms[room];
    if (t.fires.some(p => dist(pos, p) < 15) || t.fires.length >= 26)
        return;
    t.fires.push({ x: pos.x, y: pos.y, born: run.time, travel });
}
function destruction(o) {
    if (o.broken)
        return;
    o.hp = 0;
    breakCrate(o);
    if (!o.barrel)
        return;
    blast(o, 64 * powerAt(), 60, true);
    ignite(o);
    for (let other of props)
        if (other.hp > 0 && dist(o, other) < 77)
            destruction(other);
}
function environment(dt) {
    let t = rooms[room];
    if (t.weather === 'Thunder' && !t.clear) {
        if (!t.bolt || run.time > t.bolt.at + 2.6)
            t.bolt = { x: hero.x, y: hero.y, at: run.time + 1.25 };
        let b = t.bolt;
        if (run.time >= b.at && !b.struck) {
            b.struck = true;
            if (dist(hero, b) < 34)
                hurt(25, 'Lightning');
            dangerZone(e => dist(e, b) < 34, 95);
            burst(b, blue, 16);
        }
    }
    for (let p of t.fires.slice()) {
        let age = run.time - p.born;
        if (age > 3.2)
            continue;
        if (age > .38) {
            if (dist(hero, p) < 19)
                hurt(15, 'Barrel fire');
            dangerZone(e => dist(e, p) < 19, 35);
        }
        if (age > .5)
            for (let o of props)
                if (o.hp > 0 && dist(o, p) < 30)
                    destruction(o);
        if (age > .58 && p.travel && !p.spread) {
            p.spread = true;
            for (let a of [0, PI / 2, PI, PI * 1.5]) {
                let n = { x: p.x + cos(a) * 24, y: p.y + sin(a) * 24 };
                if (n.x > 49 && n.x < 590 && n.y > 58 && n.y < 310 && !t.walls.some(w => intersects(n.x, n.y, w)))
                    ignite(n, p.travel - 1);
            }
        }
    }
    t.fires = t.fires.filter(p => run.time - p.born < 3.2);
}
function atmosphere(t) {
    for (let p of t.fires) {
        glow(p.x, p.y, 24, '#ff511b88');
        for (let j = -2; j <= 2; j++)
            facet(p.x + j * 4, p.y, -1.5 + sin(clock * 7 + j) * .3, 10 + 7 * sin(j * 7 + clock * 10), 4, j % 2 ? gold : red);
    }
    if (!t.weather || t.clear)
        return;
    if (t.weather === 'Blizzard')
        for (let i = 0; i < 86; i++) {
            let x = 40 + (i * 91 + clock * 138) % 550, y = 50 + (i * 47 + clock * 76) % 255;
            beam(x, y, x + 8, y + 4, '#c4edff9e');
        }
    if (t.weather === 'Blackout') {
        let g = c.createRadialGradient(hero.x, hero.y, 51, hero.x, hero.y, 188);
        g.addColorStop(0, 'transparent');
        g.addColorStop(1, '#07061ad8');
        rect(0, 32, 640, 299, g);
    }
    if (t.bolt) {
        let b = t.bolt, d = run.time - b.at;
        if (d < 0) {
            halo(b.x, b.y, 34, blue, 2);
            halo(b.x, b.y, -27 * d, white);
        }
        if (d >= 0 && d < .27)
            fork(b.x - 50, 40, b.x, b.y, floor(clock * 10), blue);
    }
    txt(t.weather.toUpperCase(), 54, 59, 10, white);
}
// Local rectangles in a flank. Mirroring and pairing preserves the centre
// crossing and the two perimeter routes, even with all crates intact.
const stonePlans = [
    [[164, 100, 188, 198], [188, 100, 252, 124]],
    [[142, 145, 252, 169], [186, 169, 210, 232]],
    [[142, 102, 166, 162], [166, 138, 226, 162], [226, 138, 250, 214]],
    [[144, 108, 214, 132], [190, 132, 214, 180], [144, 222, 248, 246]],
    [[142, 120, 254, 144], [142, 144, 166, 196], [230, 144, 254, 196]],
    [[145, 110, 169, 148], [169, 124, 198, 148], [198, 124, 222, 182], [222, 158, 254, 182]],
    [[160, 108, 188, 136], [160, 198, 188, 226], [188, 198, 252, 226]],
    [[140, 171, 252, 195], [182, 112, 210, 171], [182, 195, 210, 251]],
    [[142, 113, 166, 216], [166, 192, 213, 216], [230, 104, 254, 145]],
    [[145, 111, 249, 135], [187, 135, 211, 210], [151, 210, 247, 234]],
    [[152, 108, 176, 159], [176, 135, 237, 159], [213, 159, 237, 203], [161, 203, 213, 227]],
    [[144, 104, 176, 136], [218, 161, 250, 193], [144, 218, 176, 250]],
    [[142, 107, 166, 248], [166, 107, 224, 131], [166, 224, 224, 248]],
    [[142, 131, 205, 155], [181, 155, 205, 201], [181, 201, 252, 225]],
    [[144, 109, 168, 212], [224, 162, 248, 262]],
    [[142, 109, 242, 133], [218, 133, 242, 175], [142, 221, 242, 245], [142, 179, 166, 221]]
];
function buildCover(t, i) {
    const id = i + stage * 61, flip = (id + t.pattern) % 2;
    const calm = t.host != null || training || ['Shop', 'Boss', 'Secret'].includes(t.type);
    t.walls = [];
    for (let side = 0; side < 2; side++) {
        let index = (id * (side ? 11 : 7) + t.pattern * (side ? 4 : 2) + side * 5 + floor(id / 16)) % stonePlans.length;
        let plan = stonePlans[index], reverse = (side === flip);
        if (t.type === 'Crypt' && side)
            plan = [[[148, 103, 248, 127]], [[155, 103, 180, 151], [180, 103, 247, 127]]][flip];
        if (calm)
            plan = [[[144, 105, 250, 129]], [[144, 108, 204, 132], [204, 108, 230, 149]], [[149, 100, 179, 133], [221, 100, 251, 133]], [[151, 112, 244, 137], [182, 100, 212, 112]]][(index + side) % 4];
        if (t.type === 'Gate' && i === 0 && stage === 0 && !training)
            plan = stonePlans[0];
        for (let [x, y, X, Y] of plan) {
            y = max(102, y);
            Y = min(264, Y);
            let u = (x + X) / 2, v = (y + Y) / 2;
            t.walls.push({ x: side ? 640 - u : u, y: reverse ? 366 - v : v, w: (X - x) / 2, h: (Y - y) / 2, style: (stage + index) % 4 });
        }
    }
}
function seatDevices(t) {
    const blocked = (x, y) => t.walls.some(w => intersects(x, y, w, 11)) || t.props.some(p => p.hp > 0 && Math.abs(x - p.x) < 23 && Math.abs(y - p.y) < 24);
    for (let d of t.devices) {
        if (d.kind === 'laser' || d.kind === 'saw' || !blocked(d.x, d.y))
            continue;
        let best = Infinity, spot;
        for (let x = 129; x <= 515; x += 12)
            for (let y = 104; y <= 263; y += 12) {
                if (Math.abs(x - 320) < 38 || blocked(x, y) || t.devices.some(o => o !== d && dist(o, { x, y }) < 40))
                    continue;
                let cost = hypot(x - d.x, y - d.y);
                if (cost < best) {
                    best = cost;
                    spot = { x, y };
                }
            }
        if (spot)
            Object.assign(d, spot);
    }
}
let arenaChoice = false, friend = null, ritual = [], deal = '', dealNote = '', arenaCards = [];
const pets = [
    ['Pip', 'A brass owl fires a seeking dart every 1.4 seconds.', 'Available from the start.'],
    ['Thistle', 'A forest slug restores half a heart every third combat clear.', 'Find in a dungeon room and press E.'],
    ['Flint', 'A young drake fires a burning spread every 2.5 seconds.', 'Find in a dungeon room and press E.'],
    ['Nacre', 'A pearl jelly restores one stamina every four combat seconds.', 'Find in a dungeon room and press E.'],
    ['Wisp', 'A lantern spirit erases one nearby hostile shot every two seconds.', 'Find in a dungeon room and press E.'],
    ['Mica', 'A cave bat collects gold within 90 pixels.', 'Find in a dungeon room and press E.']
];
const petColors = ['#ffbe62', '#9ced68', '#ff7249', '#7ae7ff', '#da9aff', '#ed9ab8'];
function updateFriend(dt) { companionTick(dt); }
function maxLife() { return hero?.limit ?? 100; }
function setCount(g = gear) {
    let counts = Array(10).fill(0);
    for (let p of g.slice(8))
        if (p.j)
            counts[p.family]++;
    return Math.max(...counts);
}
function trophy(i) {
    let p = part(0, 1 + (i * 17) % 98);
    return { ...p, id: 'guardian:' + i, trophy: i, curse: false, name: bosses[i] + ' Fang' };
}
function trophySkill(i) { return { form: floor(i / 10) + 1, element: i % 10 }; }
function trophyArt(p) {
    const img = document.createElement('canvas');
    img.width = img.height = 64;
    const ctx = img.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(icon(part(0, p.j)), 0, 0, 64, 64);
    ctx.fillStyle = ink;
    ctx.fillRect(33, 31, 31, 32);
    ctx.strokeStyle = atlas[p.trophy].col;
    ctx.strokeRect(34.5, 32.5, 28, 29);
    ctx.drawImage(portrait(p.trophy, 0, false), 35, 33, 27, 27);
    icons.set(p.id, img);
    return img;
}
function restored(p) { return p.empty || p.special ? p : p.trophy != null ? trophy(p.trophy) : part(p.i, p.j); }
function specialGear(j) {
    let p = part([7, 9, 11][j], [92, 96, 97][j]);
    return { ...p, special: true, id: 'market:' + j, name: ['Hollow Star', 'Graveplate', 'Silent Step'][j], curse: false };
}
function bonusShot() {
    let g = gear[0];
    if (g.trophy != null && !g.empty) {
        hero.fang = (hero.fang || 0) + 1;
        if (hero.fang % 4 === 0)
            cast(trophySkill(g.trophy), hero, mouse, g, 35 * powerAt());
    }
}
function modifyEncounter() {
    let t = rooms[room];
    friend = { x: hero.x, y: hero.y, cd: 1 };
    if (training || t.clear)
        return;
    for (let e of foes) {
        if (!e.boss && rand() < .07 + min(.14, stage * .003)) {
            e.elite = 1 + pick(3);
            e.max = e.hp = Math.ceil(e.max * 1.75);
        }
        if (run.trial?.mods & 1)
            e.hp = e.max = Math.ceil(e.max * 1.5);
        if (run.arena) {
            e.max = e.hp = Math.ceil(e.max * (1 + .035 * run.wave));
        }
        freePoint(e, enemyBox(e));
    }
    if (t.awakened) {
        let e = foes[0], id = t.awakened;
        Object.assign(e, { secret: id, boss: true, r: 18, kind: id === 1 ? 1 : 4, x: 405, y: 180, hp: bossHealth() * 1.25, max: bossHealth() * 1.25, elite: 0 });
        foes = [e];
    }
}
function extraKills(e) {
    if (e.elite) {
        supply(e, 'coins', 15);
        if (rand() < .32)
            loot.push(safeLoot({ x: e.x, y: e.y, p: part(pick(12), 70 + pick(30)), price: 0 }));
    }
    if (e.boss) {
        if (e.secret)
            loot.push(safeLoot({ x: 270, y: 140, p: part(pick(12), 95 + pick(5)), price: 0 }));
        else
            loot.push(safeLoot({ x: 252, y: 181, p: trophy(stage % 50), price: 0 }));
    }
}
function rareAttack(e) {
    if (!e.secret)
        return false;
    let q = e.volley = (e.volley || 0) + 1;
    e.attack = e.secret === 1 ? 'Eclipse spiral' : 'Falling glass';
    for (let n = 0; n < 12; n++) {
        let spiral = e.secret === 1;
        projectile(spiral ? e : { x: 60 + n * 46, y: q % 2 ? 55 : 310 }, spiral ? n * tau / 12 + q * .35 : q % 2 ? PI / 2 : -PI / 2, 155, 14, { bad: true, t: 4, turn: spiral ? .65 : 0, bounce: spiral ? 0 : 1 });
    }
    e.cd = 1.62;
    return true;
}
function drawRare(e) {
    if (e.elite) {
        let col = [null, red, blue, gold][e.elite];
        halo(e.x, e.y, 17 + sin(clock * 5), col, 1.5, .8);
        glow(e.x, e.y, 25, col + '55');
    }
}
function decorateSecret(e) {
    let col = e.secret === 1 ? '#ed83ff' : '#70faff';
    for (let j = 0; j < 8; j++) {
        let a = clock + j * PI / 4;
        facet(e.x + cos(a) * 31, e.y + sin(a) * 31, a + PI / 2, 10, 4, col);
    }
}
function arenaSetup() {
    let t = rooms[0];
    t.exits = [-1, -1, -1, -1];
    t.type = run.wave % 5 ? 'Arena' : 'Boss';
    t.main = 0;
    t.weather = run.wave % 3 === 0 ? ['Thunder', 'Blizzard', 'Blackout'][floor(run.wave / 3) % 3] : null;
    fortify(t, 0);
}
function startDraft() {
    if (shots.some(s => s.resolving)) {
        msg('Dodge the last volley');
        return;
    }
    arenaCards = rooms[0].draft;
    held = false;
    mode = 'draft';
}
function draftScreen() {
    mid('WAVE ' + run.wave + ' CLEARED', 70, 17, gold);
    mid('Choose a boost for the rest of this run', 101, 12);
    arenaCards.forEach((j, k) => {
        let x = 55 + k * 181;
        box(x, 134, 167, 125, ink, blue);
        stamp(part([0, 11, 9, 1, 3][j], 85 + j), x + 55, 142, 56);
        btn(['+8% power', '+6 speed', 'Heal 3 hearts', '+3 magazine', '+10% stamina regen'][j], x + 6, 210, 155, 36, () => {
            if (j === 0)
                run.power += .08;
            if (j === 1)
                run.speed += 6;
            if (j === 2)
                changeHealth(30);
            if (j === 3)
                run.capacity += 3;
            if (j === 4)
                run.recovery += .1;
            run.wave++;
            stage++;
            buildFloor();
            arenaSetup();
            enter(0);
        });
    });
    mid('Collect any loot you want before choosing.', 288, 10, muted);
}
function stations() {
    let t = rooms[room];
    if (!t.clear || training || run.arena)
        return [];
    const j = t.host ?? (t.type === 'Crypt' && t.opened ? t.visitor : null);
    if (j == null || t.awakened || t.paid)
        return [];
    // Choose the end of the crossing away from saw tracks and gas vents.
    const risk = y => t.devices.reduce((v, d) => v + (d.kind === 'saw' && Math.abs(y - d.y) < 55 ? 5 : d.kind === 'vent' && hypot(320 - d.x, y - d.y) < 52 ? 3 : 0), 0);
    const y = t.host != null ? 145 : risk(125) + (t.exits[2] >= 0 ? 1 : 0) > risk(244) ? 244 : 125;
    return [{ x: 320, y, id: residents[j], color: livery[j] }];
}
function closeStation() { return stations().find(o => dist(hero, o) < 33); }
function drawStations() {
    for (let o of stations()) {
        let { x, y, color } = o;
        let active = dist(hero, o) < 48, success = lastTrade === o.id && clock < tradeUntil;
        residentSprite(o.id, x, y + 2, rooms[room].host != null ? 1.9 : 1.4, active, success);
        if (o.id === 'Fortune dealer' || o.id === 'Black market') {
            box(x - 23, y - 4, 47, 14, '#502c3c', ink);
            rect(x - 22, y - 3, 45, 2, color);
            rect(x - 21, y, 43, 2, '#9e5b40');
            for (let dx of [-17, 0, 17])
                disk(x + dx, y + 5, 2, color);
        }
        let w = o.id.length * 6 + 9;
        box(x - w / 2, y + 12, w, 15, ink, color);
        txt(o.id, x, y + 20, 10, color, 'center');
    }
}
function offer(id) { deal = id; dealNote = ''; ritual = []; mode = 'deal'; held = false; }
function buyDeal(j) {
    var _a;
    if (mode !== 'deal')
        return;
    let t = rooms[room], dealer = deal === 'Fortune dealer', altar = deal === 'Cursed altar';
    if (dealer) {
        if (run.gold < 30) {
            dealNote = 'Need 30 gold';
            return;
        }
        run.gold -= 30;
        let r = rand(), index = r < .12 ? 95 + pick(5) : r < .45 ? 85 + pick(10) : 1 + pick(84);
        let p = part(pick(12), index);
        scatter(p, 0);
        checkpoint();
        spinFortune(p);
        return;
    }
    else {
        if (maxLife() <= 10) {
            dealNote = 'Keep at least one heart';
            return;
        }
        if (!altar && rooms[SECRET_ROOM].bought?.includes(j)) {
            dealNote = 'Already purchased';
            return;
        }
        hero.limit = maxLife() - 10;
        changeHealth(0);
        if (altar) {
            t.paid = true;
            if (j === 0)
                run.power += .18;
            else
                run.recovery += .3;
        }
        else {
            ((_a = rooms[SECRET_ROOM]).bought ?? (_a.bought = [])).push(j);
            scatter(specialGear(j), 0);
        }
    }
    lastTrade = deal;
    tradeUntil = clock + 1.6;
    mode = 'play';
    checkpoint();
}
function dealScreen() {
    let col = livery[residents.indexOf(deal)];
    if (deal === 'Fortune dealer') {
        fortuneScreen();
        return;
    }
    if (deal === 'Black market') {
        marketScreen();
        return;
    }
    if (deal === 'Keeper' || deal === 'Smith') {
        residentTalk();
        return;
    }
    box(10, 80, 119, 202, ink, col);
    gild(10, 80, 119, 202, col);
    residentSprite(deal, 69, 236, 2.6, true);
    txt(['Rook', 'Vesper', '', '', 'Cinder', 'Iris'][residents.indexOf(deal)], 69, 263, 12, col, 'center');
    mid(deal, 78, 22, col);
    if (deal === 'Sealed dial') {
        let code = stage % 2 ? [2, 0, 1] : [1, 2, 0], names = ['Moon', 'Sun', 'Star'];
        mid('Read the inscription from right to left', 121, 12);
        mid(code.slice().reverse().map(i => names[i]).join('   /   '), 152, 16, blue);
        names.forEach((name, j) => btn(name, 136 + j * 126, 192, 115, 36, () => {
            if (code[ritual.length] !== j) {
                ritual = [];
                dealNote = 'The seals reset';
                return;
            }
            ritual.push(j);
            dealNote = ritual.map(i => names[i]).join(' / ');
            if (ritual.length === 3) {
                let t = rooms[room];
                t.awakened = stage % 2 + 1;
                t.clear = false;
                enter(room, 3);
                checkpoint(true);
            }
        }));
    }
    else {
        let altar = deal === 'Cursed altar';
        mid('Each choice costs one MAX heart for this run.', 115, 12, red);
        mid('Current maximum   ' + maxLife() / 10 + ' hearts', 139, 11);
        let opts = ['+18% damage', '+30% stamina recovery'];
        opts.forEach((s, i) => btn(s, 155, 162 + i * 38, 330, 30, () => buyDeal(i)));
    }
    mid(dealNote || 'Esc   /   Leave without buying', 300, 11, muted);
}
// Commit payment and scatter the prize together before showing the reveal.
// Reel decoration never consumes the gameplay RNG.
let fortune = null;
function spinFortune(prize) {
    const items = Array.from({ length: 29 }, (_, i) => i === 24 ? prize : part((i * 5 + room + prize.i) % 12, 1 + (i * 37 + stage * 3 + prize.j) % 99));
    fortune = { items, start: clock, last: 2 };
    held = false;
    mode = 'fortune';
    tone(260, .24, 'triangle', .07, 540);
}
function reelPosition(t) { return 24 - 22 * (1 - clamp(t / 2.85, 0, 1)) ** 2.65; }
function advanceFortune() {
    if (mode !== 'fortune')
        return;
    let elapsed = clock - fortune.start, n = Math.round(reelPosition(elapsed));
    if (n !== fortune.last) {
        tone(480 + n * 12, .043, 'triangle', .065, 320);
        fortune.last = n;
    }
    if (elapsed >= 2.85 && !fortune.bell) {
        fortune.bell = true;
        for (let f of [440, 554, 660])
            tone(f, .55, 'triangle', .045, f * 2);
    }
    if (elapsed >= 4.1) {
        lastTrade = 'Fortune dealer';
        tradeUntil = clock + 1.5;
        mode = 'play';
        msg('Won ' + fortune.items[24].name + '   /   E to equip');
        fortune = null;
    }
}
function fortuneScreen() {
    backdrop();
    let rolling = mode === 'fortune', t = rolling ? clock - fortune.start : 0, won = t >= 2.85;
    let prize = rolling ? fortune.items[24] : null, col = won ? colors[tier(prize)] : gold;
    mid('FORTUNE DEALER', 39, 22, gold);
    mid('One roll   /   30 G', 65, 12, white);
    box(18, 86, 604, 218, '#130f20', '#845436');
    gild(18, 86, 604, 218, gold);
    for (let i = 0; i < 18; i++)
        for (let y of [92, 297])
            disk(32 + i * 34, y, 2, (i + floor(clock * 8)) % 4 ? '#80502d' : col);
    glow(115, 190, 93, '#af294960');
    residentSprite('Fortune dealer', 115, 256, 3.48, true, won);
    txt('ROOK', 115, 274, 14, gold, 'center');
    let x = 409;
    if (rolling) {
        let pos = reelPosition(t);
        box(211, 116, 396, 113, ink, col);
        c.save();
        c.beginPath();
        c.rect(214, 119, 390, 107);
        c.clip();
        fortune.items.forEach((p, i) => {
            let u = Math.round(x + (i - pos) * 88);
            if (u < 170 || u > 650)
                return;
            let color = colors[tier(p)];
            box(u - 42, 121, 84, 103, panel, color);
            glow(u, 164, 42, color + '77');
            stamp(p, u - 31, 127, 62);
            fitText(p.name, u - 38, 199, 76, 10);
            txt(tiers[tier(p)], u, 214, 9, color, 'center');
        });
        for (let k = 0; k < 2; k++) {
            let x0 = k ? 605 : 213, g = c.createLinearGradient(x0, 0, x0 + (k ? -64 : 64), 0);
            g.addColorStop(0, ink);
            g.addColorStop(1, 'transparent');
            rect(k ? 541 : 213, 119, 64, 107, g);
        }
        c.restore();
        for (let i = 0; i < 10; i++) {
            rect(x - 10 + i, 109 + i, 21 - 2 * i, 1, gold);
            rect(x - 10 + i, 236 - i, 21 - 2 * i, 1, gold);
        }
        if (won) {
            gild(x - 43, 120, 86, 105, col);
            for (let i = 0; i < 28; i++) {
                let a = i * 2.4, r = 54 + ((t - 2.85) * 78 + i * 13) % 114;
                flare(x + r * cos(a), 172 + .44 * r * sin(a), 2 + i % 3, col);
            }
        }
        txt(won ? prize.name : 'Rolling...', x, 254, 16, col, 'center');
        txt(won ? 'Press E at the prize to equip it' : 'Watch the gold pointer', x, 277, 11, muted, 'center');
    }
    else {
        ;
        [[0, '55%', 'Common to Rare', blue], [1, '33%', 'Epic', '#cf95ff'], [2, '12%', 'Legendary', gold]].forEach(([i, odds, label, col]) => {
            let u = 282 + 127 * i;
            box(u - 57, 110, 114, 105, panel, col);
            glow(u, 148, 41, col + '44');
            stamp(part([0, 7, 8][i], [60, 88, 98][i]), u - 26, 116 + sin(clock * 3 + i) * 2, 52);
            txt(odds, u, 182, 14, col, 'center');
            txt(label, u, 201, 10, white, 'center');
        });
        btn('ROLL   /   30 G', 298, 231, 222, 33, () => buyDeal(0), run.gold >= 30);
        txt(dealNote || 'Every roll awards one item', x, 280, 11, dealNote ? red : muted, 'center');
    }
    mid('Purse   ' + run.gold + ' G' + (rolling ? '' : '      /      Esc to leave'), 328, 12, gold);
}
function marketScreen() {
    const violet = '#c496ff';
    mid('BLACK MARKET', 39, 22, violet);
    mid('Each trade reduces maximum health by one heart this run.', 65, 12, white);
    box(18, 86, 604, 218, '#140f25', '#735292');
    gild(18, 86, 604, 218, violet);
    glow(113, 187, 95, '#822cd962');
    for (let j = 0; j < 3; j++)
        halo(113, 181, 69 + j * 8, '#493068', 1, .95, clock * .3 + j * 2, clock * .3 + j * 2 + 4);
    residentSprite('Black market', 113, 254, 3.5, true);
    txt('VESPER', 113, 275, 14, violet, 'center');
    txt('Maximum health    ' + maxLife() / 10 + ' hearts', 410, 105, 12, red, 'center');
    for (let j = 0; j < 3; j++) {
        let p = specialGear(j), y = 122 + j * 56, sold = rooms[SECRET_ROOM].bought?.includes(j), hot = mouse.x >= 225 && mouse.x < 597 && mouse.y >= y && mouse.y < y + 50;
        let col = sold ? muted : hot ? gold : violet;
        box(225, y, 372, 50, hot ? '#332541' : panel, col);
        glow(255, y + 25, 23, col + '77');
        stamp(p, 234, y + 4, 42);
        txt(p.name, 285, y + 15, 13, col);
        txt(['Double ultimate damage', '35% less damage taken', 'Halve roll cooldown'][j], 285, y + 35, 11, white);
        if (sold)
            txt('SOLD', 582, y + 25, 10, muted, 'right');
        else {
            txt('−1', 556, y + 25, 11, red, 'right');
            lifeIcon(561, y + 18, 2, 2);
        }
        if (hot)
            buttons.push(() => buyDeal(j));
    }
    mid(dealNote || 'Esc to leave', 329, 12, dealNote ? red : muted);
}
// Base name | awakened name | species | role | element | attack | flight | awakened flight | interval | accent | regalia
const companionRows = `Pip|Skywatch|Brass owl|Scout|Gale|Sightline|seek|twins|1.4|ffbe62|plume
Thistle|Briarheart|Forest slug|Tender|Venom|Seed pod|lob|bloom|3|9ced68|bloom
Flint|Wildfire|Drake|Striker|Ember|Kindle|fan|spread|2.5|ff7249|horns
Nacre|Moonpool|Pearl jelly|Mystic|Frost|Undertow|wave|weave|4|7ae7ff|halo
Wisp|Aurora|Lantern|Warden|Dusk|Night watch|orb|orbit|2|da9aff|wisp
Mica|Gildwing|Cave bat|Runner|Crystal|Coin toss|bank|prism|2.6|ed9ab8|wings
Rime|Snowdrift|Snow hare|Runner|Frost|Snowball|bank|twins|1.8|9feaff|halo
Bolt|Thunderclaw|Lynx|Scout|Spark|Static pounce|lance|fork|2.2|ffd950|horns
Pollen|Honeyguard|Bumblebee|Tender|Venom|Royal sting|seek|drill|2|fdb94f|bloom
Kelp|Riptide|Axolotl|Mystic|Tide|Gill rush|wave|tide|2.4|ff95af|fins
Tuff|Bastion|Tortoise|Warden|Crystal|Shell skip|bank|pinball|2.8|aacf65|plate
Cinder|Kilnheart|Salamander|Striker|Ember|Coal spit|lob|meteor|2.6|ff8859|wisp
Ink|Blackwater|Squid|Hexer|Dusk|Ink cloud|fan|bloom|3.1|c097ff|fins
Gust|Monsoon|Kite bird|Scout|Gale|Wind shear|fork|weave|2.1|ace5ca|plume
Nettle|Mandrake|Root imp|Tender|Venom|Burrow|orb|briar|2.9|b6ed7f|bloom
Vex|Nightfall|Horned moth|Hexer|Void|Silk trap|twins|cage|3.2|e499ff|wings
Chime|Cathedral|Bell spirit|Artificer|Spark|Peal|ring|nova|3.4|ffda89|halo
Scoria|Caldera|Lava crab|Warden|Ember|Hot claws|fork|meteor|2.9|ff735c|plate
Dew|Cloudburst|Rain frog|Tender|Tide|Rain call|rain|storm|3.2|66dfbd|fins
Tusk|Avalanche|Woolly boar|Striker|Frost|Icicle rush|lance|drill|2.5|b6c5ff|horns
Rune|Runebinder|Stone golem|Artificer|Crystal|Rune cut|lance|prism|2.7|8edfd3|plate
Echo|Vesper|Fennec fox|Scout|Dusk|Whisper|back|twins|2.3|f4b693|wisp
Skiff|Stormsail|Manta|Runner|Spark|Slipstream|wave|fork|1.9|72d5ff|fins
Basil|Kingsbane|Cobra|Hexer|Venom|Fang pair|fork|briar|2.4|98ee88|halo
Lumen|Sunflare|Firefly|Mystic|Ember|Glow trail|seek|orbit|2.1|ffda68|wings
Quill|Needlestorm|Hedgehog|Warden|Gale|Spine volley|fan|nova|3.1|e79777|plume
Soot|Smokestack|Chimney cat|Artificer|Dusk|Ash ball|lob|pinball|2.2|ad9fce|wisp
Cove|Breakwater|Hermit crab|Warden|Tide|Claw wave|back|tide|2.8|ff987e|plate
Vela|Polaris|Starfish|Mystic|Void|Star chart|ring|cage|3.3|c98fff|halo
Glint|Diamondback|Gecko|Runner|Crystal|Wall runner|bank|drill|2.2|a7f3ce|fins
Rowan|Elderbloom|Stag|Tender|Gale|Leaf fall|rain|weave|2.7|c8e689|bloom
Fuze|Overdrive|Clockwork beetle|Artificer|Spark|Arc coil|orb|prism|2.6|ffcb6c|plate
Shale|Obelisk|Armadillo|Warden|Void|Gravity roll|back|cage|3|ab9fea|horns
Lyric|Siren|Songbird|Mystic|Tide|Sea shanty|fan|weave|2.6|7cd8eb|plume
Hush|Whiteout|Arctic wolf|Hexer|Frost|Cold snap|rain|nova|3.1|aad9ff|wisp
Talon|Redshift|Falcon|Striker|Gale|Dive bomb|seek|meteor|2.9|f3aa7c|wings
Morel|Sporelord|Mushroom|Hexer|Venom|Spore ring|ring|bloom|3.2|f592af|bloom
Brass|Foundry|Automaton|Artificer|Ember|Rivet gun|lance|spread|2.4|edbd83|plate
Opal|Kaleidoscope|Peacock|Scout|Crystal|Tail fan|fan|prism|2.5|6ae5dc|plume
Omen|Corvid King|Raven|Hexer|Dusk|Black feather|wave|cage|2.8|b997ff|wings
Dash|Afterimage|Jackrabbit|Runner|Void|Blink strike|back|orbit|2|e99aff|wisp
Pike|Trident|Swordfish|Striker|Tide|Harpoon|lance|tide|2.2|84bfff|fins
Mallow|Permafrost|Polar bear|Tender|Frost|Snow flurry|lob|storm|3.2|b0e8ed|halo
Jolt|Ball lightning|Thunder ram|Striker|Spark|Headbutt|fork|pinball|2.5|ffdc75|horns
Fern|Orchid Queen|Mantis|Runner|Venom|Sickle|back|briar|2.3|93e678|bloom
Sable|Eclipse|Panther|Scout|Void|Shadowstep|twins|weave|2.5|bc9cfa|horns
Pearl|Alabaster|Swan|Mystic|Crystal|Glass rain|rain|prism|3|f3c0dc|plume
Gale|Hurricane|Cloud serpent|Runner|Gale|Whirlwind|orb|nova|2.8|82ebcd|wings
Ash|Firebrand|Phoenix|Striker|Ember|Sun shower|rain|meteor|3|ff9659|wisp
Nyx|Eventide|Star dragon|Mystic|Void|Event horizon|seek|cage|3.1|b794ff|halo`;
const companionRoster = companionRows.split('\n').map((row, j) => {
    const [name, form, species, role, element, attack, path, ascended, delay, color, crown] = row.split('|');
    return { name, form, species, role, element, attack, path, ascended, delay: +delay, color: '#' + color, crown };
});
const affinity = {
    Frost: [0, 'Slows', '#9eeaff'], Ember: [1, 'Burns', '#ff9053'], Tide: [2, 'Siphons', '#67f6ed'],
    Spark: [3, 'Chains', '#ffe476'], Void: [4, 'Pulls', '#cc8bff'], Gale: [5, 'Wind burst', '#b5fccc'],
    Venom: [6, 'Poisons', '#a1ee56'], Dusk: [7, 'Delays attacks', '#f2a5ff'], Crystal: [8, 'Splinters', '#ffb4d6']
};
const roleBuffs = {
    Scout: ['bullet speed', 12, 22], Runner: ['move speed', 5, 9], Tender: ['stamina regen', 10, 18],
    Striker: ['damage', 4, 7], Warden: ['damage reduction', 5, 9], Mystic: ['ult recharge', 8, 15],
    Hexer: ['crit chance', 3, 6], Artificer: ['reload speed', 10, 18]
};
function companionBuff(role) {
    if (!run || run.pet < 0 || companionRoster[run.pet]?.role !== role)
        return 0;
    return roleBuffs[role][evolved(run.pet) ? 2 : 1] / 100;
}
const flights = {
    seek: 'Homing dart', twins: 'Twin homing darts', lance: 'Piercing spear', drill: 'Triple piercing spears',
    fork: 'Split shot', fan: 'Three-shot fan', spread: 'Five-shot fan', wave: 'Winding shot', weave: 'Twin weaving shots',
    lob: 'Burst seed', bloom: 'Three burst seeds', orb: 'Orbiting shard', orbit: 'Three orbiting shards',
    bank: 'Ricochet', pinball: 'Twin ricochets', prism: 'Rebounding fan', back: 'Returning blade',
    ring: 'Eight-way ring', nova: 'Twelve-way spiral', rain: 'Three falling shots', storm: 'Five falling shots',
    meteor: 'Explosive rain', briar: 'Returning fan', cage: 'Converging ring', tide: 'Piercing wave'
};
for (let j = 6; j < companionRoster.length; j++) {
    const r = companionRoster[j];
    pets.push([r.name, r.species + ' / ' + r.attack, 'Find in a dungeon room and press E.']);
    petColors.push(r.color);
}
function companionAttack(j, up, target, preview = null) {
    const r = companionRoster[j], kind = up ? r.ascended : r.path, a = preview ? 0 : angle(friend, target);
    const [element, , tint] = affinity[r.element], d = (preview ? 1 : powerAt()) * (j === 0 ? 17 : j === 2 ? 14 : r.delay * (up ? 17 : 10));
    const send = (dir, weight = 1, opts = {}, from = preview ? { x: 0, y: 0 } : friend, speed = 270) => (preview || projectile)(from, dir, speed, d * weight, {
        ammo: part(2, 1 + (j * 17) % 98), tint, relic: true, element, companion: j, ...opts
    });
    function fan(n, step, weight, opts = {}) {
        for (let k = 0; k < n; k++)
            send(a + step * (k - (n - 1) / 2), weight, opts);
    }
    switch (kind) {
        case 'seek':
            send(a, 1, { home: true });
            break;
        case 'twins':
            fan(2, .24, j === 0 ? 1 : .58, { home: true });
            break;
        case 'lance':
            send(a, 1, { pierce: true }, friend, 385);
            break;
        case 'drill':
            fan(3, .12, .45, { pierce: true });
            break;
        case 'fork':
            fan(2, .18, .67);
            break;
        case 'fan':
            fan(3, .22, j === 2 ? 1 : .52);
            break;
        case 'spread':
            fan(5, .2, j === 2 ? 1 : .38);
            break;
        case 'wave':
        case 'weave':
            for (const wave of kind === 'wave' ? [1] : [-1, 1])
                send(a, kind === 'wave' ? 1 : .61, { wave, base: a, pierce: true });
            break;
        case 'lob':
        case 'bloom':
            fan(kind === 'lob' ? 1 : 3, .26, kind === 'lob' ? .74 : .36, { blast: true, t: clamp((preview ? 90 : dist(friend, target)) / 270, .15, 1.6) });
            break;
        case 'orb':
        case 'orbit': {
            const n = kind === 'orb' ? 1 : 3;
            for (let k = 0; k < n; k++)
                send(a, n === 1 ? 1 : .52, { orbit: a + k * tau / n, t: 1.75, pierce: true });
            break;
        }
        case 'bank':
        case 'pinball':
        case 'prism': {
            const n = kind === 'bank' ? 1 : kind === 'pinball' ? 2 : 3;
            fan(n, .34, n === 1 ? 1 : n === 2 ? .66 : .48, { bounce: n === 2 ? 5 : 3, pierce: true });
            break;
        }
        case 'back':
        case 'briar':
            fan(kind === 'back' ? 1 : 3, .4, kind === 'back' ? 1 : .49, { t: 1.14, back: true, pierce: true });
            break;
        case 'ring':
        case 'nova': {
            const n = kind === 'ring' ? 8 : 12;
            for (let k = 0; k < n; k++)
                send(a + k * tau / n, .51, { turn: n === 8 ? 0 : .7, pierce: true, t: 1.3 });
            break;
        }
        case 'rain':
        case 'storm':
        case 'meteor': {
            const n = kind === 'storm' ? 5 : 3;
            for (let k = 0; k < n; k++) {
                const p = { x: clamp(target.x + 26 * (k - (n - 1) / 2), 45, 594), y: max(53, target.y - 82) };
                send(PI / 2, kind === 'meteor' ? .34 : .53, { blast: kind === 'meteor', t: (target.y - p.y + 22) / 270 }, p);
            }
            break;
        }
        case 'cage':
            for (let k = 0; k < 6; k++) {
                const p = { x: clamp(target.x + cos(k * tau / 6) * 78, 46, 594), y: clamp(target.y + sin(k * tau / 6) * 78, 55, 312) };
                send(angle(p, target), .23, { t: .6 }, p, 215);
            }
            break;
        case 'tide':
            fan(5, .29, .4, { pierce: true });
            break;
    }
    if (!preview)
        friend.flash = .16;
}
function companionTick(dt) {
    if (!friend || run.pet < 0)
        return;
    const j = run.pet, r = companionRoster[j], up = evolved(j);
    friend.x += (hero.x - 23 + cos(clock) * 6 - friend.x) * dt * 7;
    friend.y += (hero.y - 15 + 4 * sin(clock * 3) - friend.y) * dt * 7;
    friend.flash = max(0, (friend.flash || 0) - dt);
    if (!foes.length)
        return;
    if (j === 4 && (friend.shield = (friend.shield ?? 1) - dt) <= 0) {
        let n = 0;
        for (const s of shots)
            if (s.t > 0 && s.bad && dist(hero, s) < 95) {
                s.t = 0;
                burst(s, r.color);
                if (++n === (up ? 2 : 1))
                    break;
            }
        friend.shield = n ? 2 : .12;
    }
    if ((friend.cd -= dt) > 0)
        return;
    const target = foes.filter(e => e.hp > 0).sort((a, b) => dist(a, hero) - dist(b, hero))[0];
    if (!target)
        return;
    friend.cd = r.delay;
    if (j === 3)
        hero.stamina = min(10, hero.stamina + (up ? 2 : 1));
    companionAttack(j, up, target);
}
function companionDemo(j, up, x, y, t, w = 82) {
    const r = companionRoster[j], path = up ? r.ascended : r.path, col = affinity[r.element][2];
    const target = { x: 200, y: 150 };
    let count = 0, amount = 0;
    const u = t % 1;
    companionAttack(j, up, target, (p, a, speed, d, o) => {
        count++;
        amount = d;
        let dx = w * u, dy = sin(a) * u * 46, heading = a;
        if (o.orbit != null) {
            heading = o.orbit + tau * u + PI / 2;
            dx = 38 + 30 * cos(o.orbit + tau * u);
            dy = 22 * sin(o.orbit + tau * u);
        }
        else if (path === 'ring' || path === 'nova') {
            heading = a + (o.turn || 0) * u;
            dx = 38 + 32 * u * cos(heading);
            dy = 30 * u * sin(heading);
        }
        else if (path === 'cage') {
            dx = 40 + (p.x - target.x) * .4 * (1 - u);
            dy = (p.y - target.y) * .38 * (1 - u);
        }
        else if (['rain', 'storm', 'meteor'].includes(path)) {
            dx = 40 + (p.x - target.x) * .62;
            dy = 60 * u - 30;
        }
        else if (o.wave) {
            dy = 12 * o.wave * sin(tau * u);
            heading = .7 * o.wave * cos(tau * u);
        }
        else if (o.back) {
            dx = sin(PI * u) * w;
            dy += 6 * sin(tau * u);
            if (u > .5)
                heading = PI - a;
        }
        else if (o.home) {
            dy = sin(PI * u) * a * 68;
            heading = a * cos(PI * u);
        }
        else if (o.bounce) {
            dy = (1 - Math.abs(4 * u % 2 - 1)) * 14 * (a < 0 ? -1 : 1) + sin(a) * u * 30;
        }
        const X = x + dx, Y = y + dy;
        for (let n = 0; n < 4; n++)
            rect(X - n * 2 * cos(heading), Y - n * 2 * sin(heading), 2, 2, n < 2 ? col : col + '88');
        facet(X, Y, heading, 4, 2, col);
        rect(X - 1, Y - 1, 2, 2, white);
    });
    return count + ' x ' + Number(amount.toFixed(1)) + ' base damage';
}
function originalPerk(j, up) {
    return [up ? 'Twin homing darts' : 'Homing dart', up ? '½ heart / 2 clears' : '½ heart / 3 clears', up ? 'Five burning shots' : 'Three burning shots', up ? '+2 stamina / 4s' : '+1 stamina / 4s', up ? 'Block 2 shots / 2s' : 'Block 1 shot / 2s', up ? '170px coin reach' : '90px coin reach'][j];
}
function companionGoal(j) {
    return '3% per dungeon room   /   Press E to befriend.';
}
function companionPage(dir) {
    buddy = (floor(buddy / 10) * 10 + dir * 10 + pets.length) % pets.length;
}
function bondPage() {
    const j = buddy, r = companionRoster[j], up = mature(j), owned = save.pets.includes(j);
    const first = floor(j / 10) * 10, color = r.color, b = bonds[j], buff = roleBuffs[r.role];
    btn('<', 25, 56, 32, 24, () => companionPage(-1));
    txt('Roster   ' + (1 + first / 10) + ' / 5', 129, 68, 11, gold, 'center');
    btn('>', 199, 56, 32, 24, () => companionPage(1));
    for (let i = first; i < first + 10; i++) {
        const x = 25 + i % 2 * 105, y = 87 + floor((i - first) / 2) * 50;
        const known = save.pets.includes(i), active = i === j;
        const hot = mouse.x >= x && mouse.x < x + 101 && mouse.y >= y && mouse.y < y + 46;
        box(x, y, 101, 46, active ? '#3e3042' : hot ? '#322940' : '#1a192d', active ? color : hot ? white : '#514461');
        if (hot)
            buttons.push(() => buddy = i);
        showBuddy(i, x + 19, y + 22, 3, mature(i));
        fitText(pets[i][0], x + 37, y + 16, 61, 11, known ? white : muted);
        fitText((save.favorite ?? 0) === i ? 'STARTER' : !known ? 'LOCKED' : mature(i) ? 'AWAKE' : companionRoster[i].role, x + 37, y + 31, 59, 8, known ? petColors[i] : muted);
    }
    fitText(r.species + '   /   ' + r.role, 244, 67, 213, 13, white);
    txt(r.element + '   /   ' + affinity[r.element][1], 613, 67, 11, affinity[r.element][2], 'right');
    for (let i = 0; i < 2; i++) {
        const x = 244 + i * 189, tint = i ? color : muted;
        box(x, 87, 181, 146, ink, i ? color : '#655070');
        fitText(i ? 'AWAKE   ' + r.form : 'BASE   ' + r.name, x + 9, 101, 164, 11, i ? color : white);
        glow(x + 43, 144, 35, color + '44');
        shadow(x + 43, 172, 24);
        showBuddy(j, x + 43, 143 + sin(clock * 3) * 2, 6, !!i);
        const damage = companionDemo(j, !!i, x + 83, 145, clock * .87, 78);
        fitText(flights[i ? r.ascended : r.path], x + 8, 187, 165, 10, white);
        fitText('+' + buff[i + 1] + '% ' + buff[0], x + 8, 204, 165, 10, tint);
        fitText([1, 3, 4, 5].includes(j) ? originalPerk(j, !!i) : damage, x + 8, 221, 165, 10, tint);
    }
    fitText(r.attack + '   /   Every ' + r.delay + 's', 244, 249, 275, 11, white);
    txt(!owned ? 'LOCKED' : up ? 'AWAKENED' : 'BOND', 613, 249, 10, gold, 'right');
    fitText(owned ? bondText(j) : companionGoal(j), 244, 269, 369, 11, color);
    const pct = up ? 1 : owned && save.checkpoint?.run?.starter === j ? (save.checkpoint.run.assists || 0) / assistGoal : 0;
    rect(244, 282, 370, 4, panel);
    rect(244, 282, 370 * clamp(pct, 0, 1), 4, color);
    if (owned)
        btn((save.favorite ?? 0) === j ? 'Starting companion' : 'Set as starting companion', 244, 301, 370, 31, () => { save.favorite = j; persist(); }, (save.favorite ?? 0) === j);
    else
        txt('Campaign and Endless   /   Halls and crypts', 428, 316, 10, muted, 'center');
}
// Version 9.0 saves measured each bond in different units. Only completed
// awakenings carry over. The partial shared-kill counter lives on the run.
const assistGoal = 10;
function migrateRoster() {
    save.pets ?? (save.pets = [0]);
    if (!save.pets.includes(0))
        save.pets.unshift(0);
    if (!save.awakened) {
        const old = [5, 8, 4, 12, 5, 100];
        save.awakened = save.pets.filter(j => (save.bond?.[j] || 0) >= (old[j] ?? [12, 5, 8, 8, 50][(j - 6) % 5]));
        delete save.bond;
        delete save.combatRooms;
    }
}
function mature(j) { return !!save.awakened?.includes(j); }
function evolved(j) { return !run.trial && mature(j); }
function bondText(j) {
    if (mature(j))
        return 'Awakened   /   ' + companionRoster[j].form;
    if (mode === 'hall' && save.checkpoint?.run?.starter === j && save.checkpoint.run.assists)
        return 'Saved dungeon   /   ' + save.checkpoint.run.assists + ' of 10 shared kills';
    if (mode === 'guide' && bookOrigin !== 'title' && run?.starter === j)
        return (run.pet === j ? 'Shared kills' : 'Bring back ' + pets[j][0]) + '   ' + run.assists + ' / 10 this run';
    return 'Start with ' + pets[j][0] + ' and share 10 kills in one run.';
}
function beginBond() {
    run.starter = training || run.arena || run.trial || mature(run.pet) ? -1 : run.pet;
    run.assists = 0;
}
// Identity keys keep summoned copies from inheriting their parent's hits.
const contributors = new WeakMap();
function recordContribution(e, companion) {
    const j = run.starter;
    if (!(j >= 0) || mature(j) || training || run.trial || run.arena)
        return;
    let mask = contributors.get(e) || 0;
    if (companion == null)
        mask |= 1;
    else if (companion === j && run.pet === j)
        mask |= 2;
    contributors.set(e, mask);
}
function sharedKill(e) {
    const j = run.starter;
    if (!(j >= 0) || run.pet !== j || mature(j) || contributors.get(e) !== 3)
        return;
    contributors.delete(e);
    run.assists++;
    const awake = run.assists === assistGoal;
    if (awake) {
        save.awakened.push(j);
        friend.awoke = run.time;
        burst(friend, petColors[j], 26);
        tone(370, .54, 'triangle', .08, 980);
        persist();
    }
    // Independent of room-clear and loot messages, including on the last kill.
    friend.bondUntil = run.time + (awake ? 3 : 1.4);
    friend.bondNotice = awake ? pets[j][0] + ' awakened as ' + bonds[j][0] : pets[j][0] + '   /   ' + run.assists + ' of 10 shared kills';
}
function showBondNotice() {
    if (friend?.bondUntil > run.time) {
        const w = min(290, friend.bondNotice.length * 6.5 + 18);
        box(320 - w / 2, 86, w, 18, ink, gold);
        mid(friend.bondNotice, 95, 10, gold);
    }
}
// Keep companion encounters independent of weapon, loot and monster rolls.
function encounterSeed() {
    let key = 2166136261;
    for (const ch of run.seed + '|friend|' + stage + '|' + room)
        key = Math.imul(key ^ ch.charCodeAt(0), 16777619);
    key = Math.imul(key ^ (key >>> 16), 0x7feb352d);
    key = Math.imul(key ^ (key >>> 15), 0x846ca68b);
    return (key ^ (key >>> 16)) >>> 0;
}
function placeStray() {
    const t = rooms[room];
    if (training || run.trial || run.arena || !['Gate', 'Hall', 'Crypt'].includes(t.type))
        return;
    if (t.stray && save.pets.includes(t.stray.id))
        delete t.stray;
    if (t.strayChecked || t.clear)
        return;
    t.strayChecked = true;
    const key = encounterSeed();
    if (key / 4294967296 >= .03)
        return;
    const waiting = new Set(rooms.map(o => o.stray?.id));
    const choices = pets.map((_, i) => i).filter(i => !save.pets.includes(i) && !waiting.has(i));
    if (!choices.length)
        return;
    const blocks = obstacles();
    // Flood the walkable floor from the actual entrance, then pick a quiet spot.
    const queue = [{ x: Math.round(hero.x), y: Math.round(hero.y) }], visited = new Set();
    let best = null, score = -Infinity;
    for (let i = 0; i < queue.length; i++) {
        const p = queue[i], { x, y } = p, id = y * 640 + x;
        if (visited.has(id))
            continue;
        visited.add(id);
        if (blockedBody(x, y, knightBox, blocks))
            continue;
        queue.push({ x: x + 10, y }, { x: x - 10, y }, { x, y: y + 10 }, { x, y: y - 10 });
        if (x < 104 || x > 536 || y < 96 || y > 274 || Math.abs(x - 320) < 60 || dist(p, hero) < 64)
            continue;
        if (t.type === 'Crypt' && dist(p, casePos) < 90 || t.ghost && dist(p, t.ghost) < 88)
            continue;
        const gap = min(100, ...t.devices.map(d => d.kind === 'laser' ? Math.abs(x - d.x) : d.kind === 'saw' ? hypot(max(0, Math.abs(x - d.x) - 64), y - d.y) : d.kind === 'plate' ? Math.abs(y - d.y) : dist(p, d)));
        const value = gap + min(50, ...props.filter(o => o.hp > 0).map(o => dist(p, o))) + ((Math.imul(id ^ key, 2654435761) >>> 0) % 20);
        if (value > score) {
            best = p;
            score = value;
        }
    }
    if (best)
        t.stray = { ...best, id: choices[key % choices.length] };
}
function nearStray() {
    const p = rooms[room].stray;
    return !!p && dist(hero, p) < 38;
}
function showStray() {
    const p = rooms[room].stray;
    if (!p)
        return;
    const { id, x, y } = p, col = petColors[id], near = nearStray();
    shadow(x, y + 10, 14);
    glow(x, y, 30, col + '66');
    for (let k = 0; k < 7; k++) {
        const a = k * 2.4 + clock * .8;
        rect(x + cos(a) * 16, y + 12 - (clock * 12 + k * 6) % 31, 2, 2, k % 2 ? white : col);
    }
    showBuddy(id, x, y, 3, false);
    const label = pets[id][0], w = label.length * 6.4 + 14;
    if (!near || dist(hero, p) > 24) {
        box(x - w / 2, y - 37, w, 16, ink, col);
        txt(label, x, y - 29, 10, near ? white : col, 'center');
    }
}
function befriend() {
    const t = rooms[room], p = t.stray;
    if (!nearStray())
        return;
    delete t.stray;
    if (!save.pets.includes(p.id))
        save.pets.push(p.id);
    // Preserve the last safe checkpoint if the player is still fighting.
    const last = save.checkpoint;
    if (last && last.stage === stage && last.run.seed === run.seed && last.rooms[room]) {
        last.rooms[room].strayChecked = true;
        delete last.rooms[room].stray;
    }
    burst(p, petColors[p.id], 28);
    tone(520, .42, 'triangle', .08, 1040);
    msg(pets[p.id][0] + ' unlocked!' + (run.pet >= 0 ? '   /   ' + pets[run.pet][0] + ' stays with you' : ''));
    if (t.clear)
        checkpoint();
    else
        persist();
}
// Right halves from the center seam out. Each animal has a separate pixel mask.
// b body, d shade, h highlight, w ivory, k pupil, a accent, g gold, m muzzle.
const familiarMasks = [
    // snow hare, lynx, bee, axolotl
    '..h/..wh/..wa/..wa/..bb/.hhb/hhhh/bbwb/bbkb/mam/ww/bbhb/db.b',
    '....h/...hb/..had/.hbbd/hbhb/bbgkb/bbkkba/mawbd/mwbd/gbd/bb.b',
    '.a/.d/bbb..ww/bwkb.wh/bkkb.hh/babb.ww/gggd/dddd/ggg/ddd/d',
    '.....a/....a/..hhhba/hhhhh..a/bbbwbba/bbbkbhhha/mbbbbd/maabd/bbbd/d..b',
    // tortoise, salamander, squid, kite
    'hhb/hahhd/bbbbb/ggdgg/bbddbb/bbbhhh/mbkwbb/mmmdbb/ddd.bg/..dd',
    '...g/..ab/.hbb/hbhhb/bbwwba/bbkbd/maam/mbbd/bagbd/d..db',
    'h/hb/hhb/hbhb/hbbbd/bbbbbb/awwkbb/wkkwbd/mbbbd/bdbbd/b.b.d/..d..b',
    '...h/..hh/..hb..w/hhhb.whh/bbkbhhh/ggbdbbb/gbwdbd/wwbdd/bba/dda/d',
    // root imp, moth, bell, lava crab
    '..hh/.hbbh/hhbdd/bd/ggg/hbwh/bbkb/bamm/mbbdb/dbb/d.d',
    '...g...w/..g..hhh/.b..haab/ahbhagab/bwkbhab/babbdbd/ggdhahb/bd.hbb/..d..g',
    'g/gd/ahh/gggg/hdhbb/bbwkb/bbkkb/bbbbbd/ggggggg/aa/gg/a',
    '.....g/..h..hb.h/..b..hbhb/.ww..bbbd/hwkbb.dd/bbbbahbb/dggdbd/babdbb/d.d..d',
    // frog, boar, golem, fox
    '..hh/.hwwb/.bwkb/hbbbbh/bhhbb/maamb/wwwdbb/mbmbbb/dd.bdh/..bb',
    '...h/..hb/hhbbh/abhbb/bbbbd/bbgkd.w/aaabdw/akmbww/mbbbd/ddd/b.db',
    '..g/.ggg/hhbbh/babba/bwwgb.hh/bdddb.bbd/ggggd.ggd/hhabbbbdb/bbgbd.dd/ddd..d/.bb',
    '....w/...hw/..hab/..abc/hhhbd/bbbwb/mbbkd/mawbd/mwwd/ghw/bbd/d.b',
    // manta, cobra, firefly, hedgehog
    '.h/.b/hhb....h/bbbhhhhh/bwkbabb/bbbhbbd/mawbd/abd/gb/d/d/d',
    '..hh/.hagb/ahbbb/hbbwg/bbkka/mbbbg/maadd/ggb/hbb/dbbhb/hhbbbd/ddd',
    '.a/.b/hbb/bwkh..w/bkkb.wh/bbb.whh/ggg.whb/ghhg.bd/hwwh/ghhg/gg',
    '...h/.hbh/hbbab.h/bhahbbh/hbbbhd/bwkbab/mawbbbd/mmbbd/bbd/.b',
    // chimney cat, hermit, starfish, gecko
    '.gg/gggg/dddd/ggggg/.hhb/ahbbd/bwwkb/bbkkb/mawdd/agg/bbd/d.b',
    '.hh/hhbb/hbaab/hbghb/bbbbd...h/.wwb..hah/hwkbbb.bbb/bbabbdbd/mbmbbd/d.d.d',
    'h/hb/hab/hbb...h/hbbhhhhb/bwkbbb/bambd/hbbbd/hb.db/h...b',
    '.h./hhbb/hbwh/bbwk.bb/bbbbhbb/mamb.d/mbbd/habdbb/bbb..b/ab/d',
    // stag, beetle, armadillo, songbird
    '...g.g/..gagg/..bg/..g/ahhbhh/hbbbd/bbwk/bbkb/mam/mbd/ab/db',
    'h/hb/ggd/bbbh/bwwb/bkab.h/gggbbd/ahbbgbd/ahbbbd/abbd/abd/d',
    '.hh/hhbb/haggb/bbddgb/bbhbbbd/mbwkgdb/mbbabdb/mdbddbd/..bb',
    '...a/..ha/.hbh/hhhh/bbkwb/ggbbbh/gmwhbb/mwwbbd/bbbd/gb/.d',
    // wolf, falcon, mushroom, robot
    '....w/...ww/..hbd/ahhbd/hbbbh/bggkb/maaab/mkmbd/mwwbbd/wwbd/wd/d',
    '.hhh/hhbbh..h/babbb.hh/bbkwbhhb/ggdbbbb/gbwhbd/bbwwbd/abd/dd',
    'hh/hhhb/hwwbh/hbbbhhb/abbwwbb/ggggggg/.ddd/mmmm/mkmm/mbmd/mbd/d.d',
    'g/.d/.d/gggg/hbbbh/bdddbb/bwggbd/bdkdb/gggg/abbd.bb/bggbbd/d..b',
    // peacock, raven, hare, swordfish
    '.h.h.h/.bhahhb/ggbbhag/hhbhbbb/bwkbahg/gbbhabb/babdhad/bgbdd/abdbd/d.b',
    '...a/..bb/.hbbh/hbbbd/bbgkb.h/ggbdbbb/dbbdhbd/bbbbd/abbd/dbd/d',
    '....h/...hb/...hb/..ha/..ba/hhhb/bbhbb/awkb/mbbd/mwdbb/db..b',
    'h/h/hb/hb..h/gbbbhh/bwkbbbh/babbbd/mwwbd/bbd/d.hh/dbb',
    // polar bear, ram, mantis, panther
    '...hh/..hwa/hhhhbh/hhbhb/bbwkb/mamm/mkkm/wwwwb/abgbbb/mbbbbd/b.bb',
    '...hhh/.hhabgh/hhhgbab/hbhgbdg/bbwkbg/bbmbb/mamb/mbbd/ghg/b.b',
    '...g/..b/...b/hhhhh/bbwwa/bbkkd..h/agd...hb/bab..gb/abbdbb/db..d/.d',
    '...h/..hb/hhhb/abbhb/bbwkb/bggkd/maabb/mbbdd/ggg/bbdb/d.b',
    // swan, cloud serpent, phoenix, star dragon
    'g/gg/hhh/hwk/gg/w...h/w..hh/wwhhhb/hhhbhb/abbbd/ddd',
    '...g/..gg/.hhb/ahhbbh/bbwkbhh/gmbbbd/mam.bb/gg.hhb/bb.bbd/bbbd/ab/d',
    '.g..h/.ghh/.hhb...h/hbgh..hg/bbwkbhha/ggbbhggb/gabbabd/hhabd/bgbd/gb.a/ab/g',
    '..g...h/..hg..hg/hhhb..ba/hbab.hhbb/bbwkbbbda/bbkgbbad/mawbbdbd/mambd/ggbd/ahbd/d..b'
].map(mask => mask.split('/'));
function familiarFrame(j, up, frame) {
    if (up)
        return ascendantFrame(j, frame);
    return cached('familiar/' + j + '/' + Number(up) + '/' + frame, () => {
        const r = companionRoster[j], rows = familiarMasks[j - 6], art = document.createElement('canvas');
        art.width = art.height = 26;
        const ctx = art.getContext('2d'), pixels = Array.from({ length: 26 }, () => Array(26).fill(''));
        const a = frame * PI / 8, w = sin(a), wave = Math.round(w * 2), y0 = 14 - floor(rows.length / 2);
        const accent = affinity[r.element][2];
        const shade = (hex, ratio) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * ratio).toString(16).padStart(2, '0')).join('');
        const pal = { k: '#130e24', b: r.color, d: shade(r.color, .49), h: '#ffeace', a: accent, c: accent, g: '#ffc052', m: '#ffe3be', w: '#ffffff', l: shade(accent, .58), s: '#724051' };
        function pixel(x, y, key) {
            x = Math.round(x);
            y = Math.round(y);
            if (x >= 0 && x < 26 && y >= 0 && y < 26)
                pixels[y][x] = key;
        }
        function pair(x, y, key) { pixel(13 + x, y, key); pixel(12 - x, y, key); }
        function sparkle(x, y) { pixel(x, y, 'w'); pixel(x - 1, y, 'a'); pixel(x + 1, y, 'a'); pixel(x, y - 1, 'a'); pixel(x, y + 1, 'a'); }
        // Juvenile markings, tails and flight feathers sit behind the face.
        function patch(X, Y, mask) { mask.split('/').forEach((row, y) => [...row].forEach((key, x) => { if (key !== '.')
            pixel(X + x, Y + y, key); })); }
        switch (j) {
            case 6:
                patch(15, 16 + Math.round(w), 'ww/www/ww');
                break;
            case 7:
                patch(4, 13, 'g..g/.aga/..ag');
                patch(18, 12 + wave, '..g/.gg/gg.');
                break;
            case 11:
                patch(14, 12, '......g/.....ba/....b.a/...bb.a/..bbbb./bbb');
                break;
            case 14:
                patch(10, 17, 'ba.ba/ab..ba/b....b');
                break;
            case 19:
                patch(4, 15, 'w....../ww...ww/.wwwww');
                break;
            case 21:
                patch(15, 10 + Math.round(w), '......w/....www/...bbw/..bbb/..bbb/.bbbd/bbbd/bbd');
                break;
            case 23:
                patch(9, 17, 'd....bba/bbbbbbbb/dbabdbdd');
                break;
            case 25:
                patch(6, 9, 'h..b..h..b..h/bhbbhbbhbbhbb/.bbbbbbbbbbb');
                break;
            case 26:
                patch(16, 13 + Math.round(w), '...ba/...b./...d./.bbd/bbd');
                break;
            case 28:
                if (frame < 6)
                    sparkle(6, 9, 'a');
                break;
            case 29:
                patch(15, 17, 'bb....b/.bb..bb/..bbbb');
                break;
            case 32:
                patch(8, 12, 'dh..dh..dh/db..db..db/db..db..db');
                break;
            case 33:
                patch(18, 8 + wave, 'ag/aa/a/aa');
                break;
            case 34:
                patch(8, 15, '..wwwwww/wwwbbwwww/.wwwwwww/..wwww/....ww');
                break;
            case 35:
                patch(10, 17, 'bggbbb/.ggbg/b.g.g');
                break;
            case 39:
                patch(17, 14, 'gg./.gg/..g');
                break;
            case 40:
                patch(2, 13 + Math.round(w), 'aaa...../..bbbbb/..aaaa../.....bbb');
                break;
            case 41:
                patch(14, 12 + Math.round(w), '.......b/......bb/bbbbbbb/..bbbb/.....bb/.......b');
                break;
            case 45:
                patch(16, 11, '...ba/..b.b/....b/....b/....b/..bbd/bbd');
                break;
            case 47:
                for (let i = 0; i < 8; i++)
                    patch(11 + Math.round(3 * sin(a + i * .7)), 15 + i, 'bab');
                break;
            case 48:
                for (let i = 0; i < 5; i++)
                    patch(10 + i, 16 + Math.round(sin(a + i)), 'g/a/b/g');
                break;
            case 49:
                sparkle(19, 9 + wave);
                break;
        }
        const flier = ['wings', 'plume', 'fins'].includes(r.crown);
        for (let y = 0; y < rows.length; y++) {
            let row = rows[y];
            for (let x = 0; x < row.length; x++) {
                let key = row[x];
                if (key === '.')
                    continue;
                const eye = key === 'k' || key === 'w' && row.includes('k') && x < 5;
                if (eye && frame === 13)
                    key = 'd';
                let dy = x >= 5 && flier ? Math.round(w * (x - 4) * .65) : y === rows.length - 1 && x > 0 && w > .6 ? -1 : 0;
                pair(x, y0 + y + dy, key);
                if (key === 'b' && y > 1 && rows[y - 1][x] === '.' && x > 3)
                    pair(x, y0 + y + dy, 'h');
            }
        }
        for (let y = 0; y < 26; y++)
            for (let x = 0; x < 26; x++) {
                const key = pixels[y][x];
                if (!key && !pixels[y][x - 1] && !pixels[y][x + 1] && !pixels[y - 1]?.[x] && !pixels[y + 1]?.[x])
                    continue;
                ctx.fillStyle = pal[key] || '#100d20';
                ctx.fillRect(x, y, 1, 1);
            }
        return art;
    });
}
// Match visible sprite area across the roster. Keep each scale fixed throughout
// the animation so blinking, particles and moving wings never change its size.
const originalScale = [[1.05, 1.08, 1.05, 1.07, 1.15, 1.06], [1.08, 1.07, 1.05, 1.07, 1.2, 1.09]];
function showBuddy(j, x, y, s, up) {
    const standard = up ? (s >= 6 ? 64 : s >= 4 ? 48 : s >= 3 ? 32 : s >= 2 ? 26 : 20) : (s >= 6 ? 78 : s >= 4 ? 52 : s >= 3 ? 39 : s >= 2 ? 26 : 20);
    const original = j < 6;
    const size = Math.round(standard * (original ? originalScale[up ? 1 : 0][j] : 1));
    const rate = original ? (up ? [12, 8, 14, 9, 11, 13][j] : j === 3 ? 13 : 20) : 12;
    const frame = floor(clock * rate) % 16;
    const pic = original ? (up ? awakeningFrame(j, frame) : originalPetFrame(j, frame)) : familiarFrame(j, up, frame);
    const offset = original && up ? [1, 2, 2, 1, -1, 3][j] * size / 32 : 0;
    if (up)
        glow(x, y, size * .65, (original ? petColors[j] : affinity[companionRoster[j].element][2]) + '55');
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(pic, Math.round(x - size / 2), Math.round(y - size / 2 + offset + sin(clock * 4)), size, size);
    c.restore();
}
// Native pixel drawing primitives. Each ascendant is animated in its own local
// coordinates. No resampling, canvas strokes or antialiasing inside a frame.
function ascendantFrame(j, frame) {
    return cached('ascendant/' + j + '/' + frame, () => {
        const art = document.createElement('canvas');
        art.width = art.height = 32;
        const b = art.getContext('2d'), pix = Array(1024).fill(null);
        const pal = {
            k: '110e23', d: '27223f', v: '46315f', m: '843958', r: 'd14b63', p: 'ff8999', P: 'ffd6cc',
            B: '663327', b: 'aa5530', o: 'f38629', g: 'ffcb46', h: 'fff19b', W: 'fffef5',
            F: 'a42630', f: 'ff512d', s: '273c61', S: '4866a3', i: '8eb9ec', I: 'd9f6ff',
            t: '144557', u: '16828c', c: '38ddd9', C: 'a4ffef', l: '19483e', n: '29975c', e: '8ad64a', E: 'e0ff80',
            q: '49289a', Q: '8046d5', z: 'bd86ff', Z: 'eed0ff', a: '965328', w: 'f1c191'
        };
        let flip = false;
        function dot(x, y, k) {
            x = Math.round(x);
            y = Math.round(y);
            if (x >= 0 && x < 32 && y >= 0 && y < 32)
                pix[y * 32 + (flip ? 31 - x : x)] = k;
        }
        function both(fn) { fn(); flip = true; fn(); flip = false; }
        function R(k, x, y, w, h) { for (let i = 0; i < w; i++)
            for (let n = 0; n < h; n++)
                dot(x + i, y + n, k); }
        function L(k, ...p) {
            for (let i = 2; i < p.length; i += 2) {
                const x = p[i - 2], y = p[i - 1], dx = p[i] - x, dy = p[i + 1] - y, N = max(1, Math.ceil(max(Math.abs(dx), Math.abs(dy))));
                for (let n = 0; n <= N; n++)
                    dot(x + dx * n / N, y + dy * n / N, k);
            }
        }
        function P(k, ...p) {
            for (let y = max(0, Math.ceil(min(...p.filter((_, i) => i % 2)))); y <= min(31, max(...p.filter((_, i) => i % 2))); y++) {
                const xs = [];
                for (let i = 0; i < p.length; i += 2) {
                    const n = (i + 2) % p.length;
                    if ((p[i + 1] > y) !== (p[n + 1] > y))
                        xs.push(p[i] + (y - p[i + 1]) * (p[n] - p[i]) / (p[n + 1] - p[i + 1]));
                }
                xs.sort((x, y) => x - y);
                for (let i = 0; i + 1 < xs.length; i += 2)
                    for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++)
                        dot(x, y, k);
            }
            L(k, ...p, p[0], p[1]);
        }
        function E(k, x, y, rx, ry = rx) {
            for (let v = -ry; v <= ry; v++)
                for (let u = -rx; u <= rx; u++)
                    if (u * u / (rx * rx) + v * v / (ry * ry) <= 1.04)
                        dot(x + u, y + v, k.length === 1 ? k : v > ry * .48 ? k[0] : k.length === 3 && v < -.38 * ry && u < rx * .38 ? k[2] : k[1]);
        }
        function eye(x, y, col = 'C') {
            if (frame === 13) {
                R('k', x - 1, y, 4, 1);
                return;
            }
            R('k', x - 1, y - 1, 3, 4);
            R(col, x, y + 1, 2, 1);
            dot(x - 1, y - 1, 'W');
        }
        function star(x, y, k = 'g') { L(k, x - 1, y, x + 1, y); L(k, x, y - 1, x, y + 1); dot(x, y, 'W'); }
        function gem(x, y, k = 'c') { P('k', x, y - 3, x + 3, y, x, y + 3, x - 3, y); P(k, x, y - 2, x + 2, y, x, y + 2, x - 2, y); dot(x, y - 1, 'W'); }
        const a = frame * PI / 8, w = sin(a), u = cos(a), v = Math.round(2 * w), t = Math.round(3 * u), h = Math.round(w);
        switch (j) {
            case 6: { // Snowdrift: leaping snow hare with swept ears and a trailing scarf.
                E('SiW', 26, 19 + v, 4);
                P('i', 10, 12, 13, 6, 24, 2 + h, 21, 6, 15, 12);
                P('W', 7, 13, 7, 3, 9, 1, 12, 5, 11, 13);
                L('c', 9, 4, 10, 9);
                L('I', 14, 8, 21, 4 + h);
                E('SiI', 18, 19, 9, 6);
                E('iIW', 21, 21, 5, 5);
                E('iW', 23 + t, 26, 4, 2);
                E('iW', 10 - t, 24, 4, 2);
                P('u', 11, 17, 21, 12, 29, 11 + v, 25, 15 + v, 30, 16 + v, 19, 17, 13, 20);
                L('c', 14, 17, 22, 13, 28, 12 + v);
                E('iIW', 9, 14, 7, 6);
                E('W', 5, 16, 4, 2);
                eye(7, 13, 'S');
                R('p', 2, 15, 2, 1);
                L('S', 12, 13, 14, 12);
                R('c', 6, 19, 10, 2);
                gem(12, 20);
                star(28, 5 + v, 'C');
                break;
            }
            case 7: { // Thunderclaw: crouched lynx, capacitors at the shoulders.
                P('b', 6, 18, 3, 6, 10, 10, 15, 9, 22, 10, 28, 6, 25, 19, 20, 23, 11, 23);
                both(() => {
                    P('d', 6, 12, 2, 2 + h, 8, 6, 11, 11);
                    P('g', 6, 10, 5, 6, 9, 10);
                    P('o', 16, 9, 10, 8, 5, 13, 1, 14, 6, 16, 3, 19, 9, 18, 7, 22, 16, 20);
                    L('B', 5, 13, 10, 14, 6, 16);
                    L('B', 7, 18, 10, 17);
                    P('k', 8, 12, 14, 14, 13, 16, 10, 15);
                    L('C', 10, 14, 12, 15);
                    E('bog', 10, 24 - h, 5, 3);
                    for (let x = 7; x < 14; x += 3)
                        R('h', x, 25 - h, 1, 3);
                    L('c', 2, 21 + v, 5, 20 + v, 3, 24 + v, 5, 24 + v);
                });
                P('h', 17, 6, 12, 11, 16, 11, 14, 14, 20, 9, 16, 9);
                E('wW', 15, 18, 4, 2);
                R('k', 14, 17, 4, 2);
                gem(16, 23);
                break;
            }
            case 8: { // Honeyguard: crowned queen carrying a honey lance.
                both(() => {
                    E('uCI', 6, 12 + v, 5, 4);
                    E('ucC', 6, 18 - v, 4, 3);
                    L('S', 2, 10 + v, 10, 15, 4, 18 - v);
                    L('b', 12, 9, 9, 5, 6, 5);
                    E('ogh', 6, 5, 1);
                });
                E('Bgo', 16, 20, 6, 8);
                R('d', 10, 18, 13, 3);
                R('d', 11, 24, 11, 2);
                P('g', 14, 27, 18, 27, 16, 30);
                E('bog', 15, 13, 8, 6);
                E('h', 15, 14, 6, 4);
                eye(12, 13);
                eye(19, 13);
                P('g', 10, 8, 9, 3, 13, 6, 15, 1, 18, 6, 22, 3, 21, 8);
                R('b', 10, 8, 12, 1);
                gem(15, 7, 'p');
                L('B', 4, 26, 26, 16 + h);
                L('g', 4, 25, 26, 15 + h);
                P('o', 22, 14 + h, 30, 13 + h, 25, 18 + h);
                L('W', 23, 15 + h, 29, 13 + h);
                E('d', 9, 22, 2);
                E('d', 21, 18, 2);
                break;
            }
            case 9: { // Riptide: swimming axolotl, frilled gills and a curling wave.
                E('uC', 15, 24, 8, 4);
                E('pP', 15, 22, 5, 4);
                L('P', 18, 25, 25, 26, 29, 22 + v, 26, 19 + v);
                L('c', 16, 28, 25, 28, 30, 23 + v, 29, 19 + v);
                both(() => {
                    for (let i = 0; i < 3; i++) {
                        const Y = 5 + i * 6 + v;
                        P('r', 8, 12 + i, 2, Y, 1, Y + 2, 4, Y + 4, 9, 16 + i);
                        L('p', 8, 13 + i, 3, Y + 2);
                        R('P', 1, Y, 2, 2);
                    }
                    E('rpP', 9, 22 + h, 3, 2);
                });
                E('mpP', 15, 14, 10, 7);
                E('P', 15, 15, 8, 4);
                eye(9, 13);
                eye(22, 13);
                L('m', 13, 16, 14, 17, 17, 17, 18, 16);
                R('r', 7, 16, 3, 1);
                R('r', 21, 16, 3, 1);
                P('u', 11, 9, 16, 3, 20, 9);
                gem(16, 7);
                for (let i = 0; i < 3; i++)
                    E('cW', 4 + i * 6, 28 - (frame + i * 3) % 6, 1);
                break;
            }
            case 10: { // Bastion: fortress carried on a walking tortoise.
                E('lnE', 18, 18, 11, 7);
                E('lne', 9, 24 + h, 3, 4);
                E('lne', 24, 24 - h, 3, 4);
                for (let x of [10, 17, 24]) {
                    let y = x === 17 ? 3 : 7;
                    R('s', x - 3, y + 2, 7, 12);
                    R('S', x - 2, y + 2, 4, 10);
                    for (let k = -3; k <= 3; k += 3)
                        R('i', x + k, y, 2, 3);
                    R('k', x - 1, y + 5, 2, 4);
                    R('g', x - 1, y + 6, 1, 2);
                }
                P('l', 7, 18, 14, 13, 23, 13, 29, 18, 28, 21, 8, 21);
                for (let x = 13; x < 28; x += 5)
                    P('n', x, 14, x + 3, 17, x + 1, 20, x - 2, 18);
                R('g', 9, 20, 20, 2);
                E('lnE', 6, 19, 5, 4);
                eye(5, 18, 'g');
                R('E', 2, 21, 6, 1);
                L('b', 24, 7, 24, 1);
                P('r', 25, 1, 30, 2 + h, 25, 4);
                break;
            }
            case 11: { // Kilnheart: fire newt on a coil of magma.
                E('Bfo', 17, 23, 12, 6);
                E('d', 16, 22, 9, 3);
                P('F', 21, 25, 28, 19, 25, 13, 29, 8 + v, 30, 20, 26, 26);
                L('g', 22, 25, 28, 20, 28, 14, 29, 12 + v);
                E('dv', 14, 19, 6, 7);
                E('Fog', 14, 19, 3, 6);
                for (let i = 0; i < 3; i++)
                    R('B', 11, 16 + i * 3, 7, 1);
                for (let i = 0; i < 4; i++) {
                    let x = 5 + i * 4, Y = 2 + (frame + i * 3) % 5;
                    P('f', x, 11, x + 2, Y, x + 4, 10);
                    L('g', x + 1, 10, x + 2, Y + 2);
                }
                E('Bfo', 11, 12, 9, 5);
                R('d', 3, 12, 16, 2);
                eye(6, 12, 'g');
                eye(16, 12, 'g');
                R('g', 8, 15, 6, 1);
                E('d', 6, 22 - h, 3, 2);
                E('d', 21, 21 + h, 3, 2);
                break;
            }
            case 12: { // Blackwater: ink squid in a tall pointed mantle.
                for (let i = 0; i < 8; i++) {
                    const X = 5 + i * 3;
                    for (let y = 0; y < 10; y++) {
                        const x = X + Math.round(sin(a + y * .6 + i) * y * .42);
                        R(i % 2 ? 'q' : 'v', x, 17 + y, 2, 2);
                        dot(x, 17 + y, y === 9 ? 'W' : i % 2 ? 'z' : 'Q');
                    }
                }
                P('q', 4, 15, 10, 8, 15, 1, 21, 7, 27, 15, 21, 20, 10, 20);
                P('Q', 8, 15, 15, 2, 23, 15, 18, 19, 12, 19);
                L('z', 11, 11, 15, 4, 19, 10);
                gem(15, 9, 'p');
                E('d', 15, 16, 9, 4);
                eye(11, 15);
                eye(20, 15);
                R('z', 12, 20, 7, 1);
                star(27, 6 + h, 'p');
                break;
            }
            case 13: { // Monsoon: kite, four streaming ribbon tails.
                for (let i = 0; i < 4; i++)
                    for (let n = 0; n < 11; n++) {
                        R(i % 2 ? 'c' : 'h', 11 + i * 3 + Math.round(sin(a + n * .6 + i) * n * .35), 19 + n, 2, 1);
                    }
                both(() => {
                    P('t', 15, 12, 2, 3 + v, 1, 10 + v, 7, 18, 13, 20);
                    P('C', 14, 13, 2, 4 + v, 4, 10 + v, 10, 17);
                    L('u', 2, 8 + v, 8, 11, 12, 16);
                    L('g', 4, 14 + v, 12, 19);
                });
                P('u', 15, 6, 21, 14, 15, 24, 10, 14);
                E('tCW', 15, 11, 6, 5);
                L('k', 10, 11, 13, 12, 17, 12, 20, 11);
                P('g', 13, 13, 17, 13, 15, 16);
                gem(15, 19, 'g');
                L('C', 13, 7, 18, 3, 24, 3 + h);
                break;
            }
            case 14: { // Mandrake: root elder with a spreading canopy.
                for (let i = 0; i < 5; i++) {
                    const x = 10 + i * 3;
                    L('b', x, 20, x, 25, x + v, 28);
                    L('w', x + 1, 22, x + 1, 25, x + v + 1, 27);
                }
                P('b', 8, 12, 24, 12, 20, 22, 16, 26, 11, 22);
                E('aw', 16, 16, 8, 6);
                eye(11, 16, 'l');
                eye(20, 16, 'l');
                E('B', 16, 19, 2, 1);
                both(() => { L('b', 10, 19, 5, 21, 2, 17 + h); L('w', 10, 18, 6, 20, 3, 17 + h); E('ne', 3, 16 + h, 2); });
                for (let i = 0; i < 5; i++) {
                    const x = 5 + i * 5, y = 5 + Math.abs(i - 2) * 2 + h;
                    E('lne', x, y, 5, 4);
                    E('rp', x - 2, y, 1);
                }
                star(16, 8 + h);
                break;
            }
            case 15: { // Nightfall: four eyespot moth wings, curled antennae.
                both(() => {
                    P('q', 14, 14, 8, 6 + v, 1, 4 + v, 2, 15, 9, 20);
                    P('z', 12, 15, 6, 8 + v, 2, 7 + v, 4, 15);
                    E('Qz', 7, 21 - h, 5, 5);
                    E('d', 7, 21 - h, 3);
                    E('cW', 7, 21 - h, 1);
                    L('p', 6, 24 - h, 5, 29 - h, 8, 27 - h);
                    E('v', 6, 12 + v, 3);
                    E('gW', 6, 12 + v, 1);
                    L('z', 14, 10, 11, 4, 8, 3, 8, 5);
                });
                E('qQz', 15, 18, 3, 8);
                E('ZW', 15, 12, 4, 4);
                eye(13, 12, 'p');
                eye(18, 12, 'p');
                gem(15, 20, 'c');
                break;
            }
            case 16: { // Cathedral: swinging cathedral bell.
                L('g', 15, 2, 15, 7);
                E('bog', 15, 5, 3);
                E('d', 15, 5, 1);
                both(() => { L('g', 8, 7, 4, 11, 4, 18); E('ogh', 4, 19 + v, 2, 3); R('b', 2, 20 + v, 5, 1); });
                E('bog', 15 + t, 25, 3);
                E('bog', 15, 14, 8, 8);
                P('o', 8, 14, 6, 20, 3, 23, 27, 23, 24, 20, 22, 14);
                R('g', 5, 20, 21, 2);
                R('h', 6, 22, 19, 1);
                L('h', 9, 17, 10, 11, 13, 9);
                eye(12, 15);
                eye(19, 15);
                gem(16, 10, 'p');
                star(25, 5 - v);
                break;
            }
            case 17: { // Caldera: lava crab with smoking volcanic chimney.
                for (let i = 0; i < 3; i++)
                    E('vs', 15 + sin(a + i) * 3, 8 - i * 3, 3 - i);
                P('d', 6, 17, 12, 6, 20, 6, 25, 17);
                L('f', 9, 14, 13, 7, 15, 11, 18, 7, 22, 14);
                R('g', 12, 6, 8, 2);
                E('BFf', 15, 19, 9, 6);
                both(() => {
                    for (let n = 0; n < 3; n++)
                        L('o', 10, 19 + n * 2, 5, 22 + n * 2, 3, 24 + n * 2);
                    L('b', 9, 19, 4, 16 + v);
                    E('Ffo', 4, 13 + v, 3, 4);
                    P('f', 1, 13 + v, 2, 6 + v, 5, 13 + v);
                    L('g', 6, 12 + v, 7, 8 + v);
                    eye(11, 16, 'h');
                });
                L('k', 10, 20, 14, 22, 20, 20);
                break;
            }
            case 18: { // Cloudburst: frog riding a rain cloud.
                for (let x = 6; x < 29; x += 5)
                    L('c', x, 24 + (frame + x) % 5, x - 1, 26 + (frame + x) % 5);
                for (let i = 0; i < 5; i++)
                    E('SiI', 5 + 5 * i, 20 + Math.abs(i - 2), 4, 3);
                E('unE', 15, 15, 9, 7);
                E('E', 15, 17, 6, 4);
                both(() => { E('lnE', 9, 8 + h, 5); E('W', 9, 8 + h, 3); eye(9, 8 + h, 'g'); E('n', 7, 17, 4, 3); R('e', 7, 19, 6, 2); });
                L('l', 9, 13, 13, 15, 18, 15, 22, 13);
                R('p', 12, 15, 7, 2);
                P('c', 15, 2, 17, 6, 13, 6);
                break;
            }
            case 19: { // Avalanche: shaggy charging boar, side view.
                E('sSi', 19, 15, 11, 9);
                for (let x of [13, 24]) {
                    R('s', x, 19, 4, 8);
                    R('k', x, 25 + (x === 13 ? h : -h), 5, 3);
                }
                P('I', 6, 12, 11, 4, 13, 7, 20, 2, 19, 7, 27, 4, 24, 10, 29, 11, 14, 16);
                E('sSi', 10, 16, 8, 7);
                P('s', 12, 11, 17, 7, 16, 15);
                L('k', 5, 12, 10, 15);
                R('h', 7, 15, 2, 1);
                E('mp', 5, 19, 4, 3);
                R('v', 3, 18, 1, 2);
                R('v', 6, 18, 1, 2);
                P('W', 15, 19, 8, 23, 2, 22, 1, 16, 4, 20, 10, 20);
                L('c', 18, 11, 20, 15, 19, 20);
                L('S', 14, 23, 18, 23, 19, 26);
                R('i', 23, 24, 5, 1);
                star(25, 9 + v, 'C');
                break;
            }
            case 20: { // Runebinder: floating carved stone slabs.
                for (let x of [2, 23]) {
                    const y = 12 + (x === 2 ? v : -v);
                    R('s', x, y, 7, 10);
                    R('S', x, y, 6, 7);
                    R('i', x, y, 6, 2);
                    L('c', x + 3, y + 2, x + 1, y + 5, x + 4, y + 5, x + 3, y + 8);
                }
                R('s', 10, 4, 12, 10);
                R('S', 10, 4, 11, 8);
                R('i', 11, 3, 9, 2);
                R('d', 11, 8, 10, 3);
                R('C', 12, 9, 8, 1);
                P('s', 10, 16, 21, 16, 20, 23, 15, 29, 11, 23);
                gem(15, 20 + h);
                L('i', 11, 17, 11, 22, 15, 26);
                star(16, 2);
                break;
            }
            case 21: { // Vesper: curled fox with three brush tails.
                for (let n = 0; n < 3; n++) {
                    const y = 5 + n * 6 + Math.round(2 * sin(a + n * 1.4));
                    P('b', 13, 26, 20, y + 3, 29, y - 1, 26, y + 7, 19, 26);
                    P('w', 15, 25, 22, y + 3, 29, y - 1, 24, y + 6);
                    P('W', 23, y + 3, 29, y - 1, 27, y + 4);
                }
                E('boh', 14, 22, 8, 5);
                E('W', 10, 24, 5, 2);
                P('b', 3, 15, 2, 4, 10, 11, 17, 3, 16, 16);
                P('p', 4, 11, 4, 7, 8, 12);
                P('p', 12, 11, 16, 6, 15, 13);
                E('bow', 9, 15, 8, 5);
                E('W', 8, 18, 6, 2);
                eye(5, 14, 'Q');
                eye(13, 14, 'Q');
                R('k', 8, 17, 2, 1);
                gem(10, 21, 'z');
                break;
            }
            case 22: { // Stormsail: manta, split lightning tail.
                L('S', 15, 16, 17 + t, 23, 12 + t, 26, 15 + t, 30);
                both(() => {
                    P('s', 15, 6, 10, 10, 1, 8 + v, 4, 17 + v, 12, 22, 15, 19);
                    P('i', 14, 7, 9, 12, 2, 9 + v, 6, 16 + v, 14, 20);
                    L('h', 3, 11 + v, 8, 15, 7, 12, 13, 17);
                    P('S', 10, 10, 11, 4, 13, 9);
                });
                E('suc', 15, 14, 4, 7);
                eye(12, 12);
                eye(19, 12);
                gem(15, 17, 'g');
                break;
            }
            case 23: { // Kingsbane: hooded cobra and forked tongue.
                E('lnE', 16, 25, 11, 4);
                E('l', 16, 24, 6, 1);
                E('ln', 15, 12, 11, 9);
                E('g', 15, 12, 9, 8);
                E('l', 15, 12, 8, 7);
                R('b', 12, 12, 7, 13);
                R('g', 13, 13, 5, 12);
                for (let y of [17, 20, 23])
                    R('b', 13, y, 5, 1);
                E('lnE', 15, 11 + h, 6, 5);
                both(() => { L('g', 6, 9, 9, 12, 6, 14); eye(12, 11 + h, 'g'); });
                R('k', 13, 14 + h, 5, 1);
                L('r', 15, 15 + h, 15, 17 + v, 13, 19 + v);
                L('r', 15, 17 + v, 17, 19 + v);
                gem(15, 6 + h, 'p');
                break;
            }
            case 24: { // Sunflare: side-on firefly and a glowing abdomen.
                E('ogh', 21, 21, 7 + h);
                E('W', 22, 21, 3 + h);
                L('b', 13, 18, 16, 24, 19, 26);
                P('u', 12, 15, 16, 4 + v, 24, 2 + v, 19, 12);
                P('C', 13, 15, 22, 7 - v, 29, 7 - v, 25, 13, 18, 16);
                L('W', 15, 14, 26, 9 - v);
                E('v', 10, 16, 6, 5);
                L('o', 7, 13, 4, 8, 2, 8);
                L('o', 11, 12, 10, 7, 13, 5);
                E('gW', 2, 8, 1);
                eye(7, 15, 'h');
                R('g', 9, 19, 3, 1);
                star(27, 17 + v);
                star(16, 28 - h);
                break;
            }
            case 25: { // Needlestorm: hedgehog with a radial quill fan.
                for (let i = 0; i < 12; i++) {
                    const A = 3.2 + i * .275, r = 13 + sin(a + i);
                    P(i % 2 ? 'b' : 'm', 15 + 8 * cos(A - .34), 18 + 8 * sin(A - .34), 15 + r * cos(A), 18 + r * sin(A), 15 + 8 * cos(A + .34), 18 + 8 * sin(A + .34));
                    L('h', 15 + r * cos(A), 18 + r * sin(A), 15 + 10 * cos(A), 18 + 10 * sin(A));
                }
                E('Bb', 16, 18, 11, 7);
                E('bwP', 15, 19, 8, 5);
                eye(11, 18, 'g');
                eye(19, 18, 'g');
                E('k', 15, 21, 2, 1);
                E('b', 10, 25, 3, 1);
                E('b', 21, 25, 3, 1);
                break;
            }
            case 26: { // Smokestack: chimney cat in a stovepipe hat.
                for (let i = 0; i < 4; i++)
                    E('vS', 11 + sin(a + i) * 4, 7 - i * 2, 4 - i, 2);
                L('d', 19, 24, 27, 24, 29, 15, 27, 13 + v, 25, 14 + v);
                L('z', 27, 23, 28, 15, 26, 14 + v);
                E('dv', 14, 22, 7, 6);
                R('z', 10, 26, 3, 2);
                R('z', 16, 26, 3, 2);
                P('v', 5, 17, 5, 8, 10, 13, 17, 12, 23, 8, 22, 18, 16, 21, 10, 20);
                L('z', 9, 23, 10, 25, 16, 25);
                R('s', 9, 5, 10, 8);
                R('Q', 10, 5, 2, 6);
                R('g', 9, 10, 10, 2);
                R('d', 6, 12, 16, 2);
                eye(10, 16, 'g');
                eye(18, 16, 'g');
                R('p', 13, 18, 2, 1);
                gem(14, 22, 'g');
                break;
            }
            case 27: { // Breakwater: scallop shell hermit with a pearly spiral.
                E('bop', 18, 14, 11, 11);
                for (let i = 0; i < 56; i++) {
                    const A = i * .27;
                    E('B', 18 + i * .18 * cos(A), 14 + i * .18 * sin(A), 1);
                    dot(18 + i * .18 * cos(A), 13 + i * .18 * sin(A), 'h');
                }
                E('W', 18, 14, 2);
                for (let x = 10; x < 25; x += 4)
                    L('r', x, 22, x + 2, 27 + h);
                E('mrp', 10, 22, 7, 4);
                for (let x of [6, 13]) {
                    R('r', x, 15, 2, 6);
                    E('P', x, 15, 2);
                    eye(x, 15);
                }
                E('r', 24, 23 + v, 5, 3);
                P('p', 20, 23 + v, 19, 17 + v, 26, 22 + v);
                break;
            }
            case 28: { // Polaris: spinning five-pointed star with a glass core.
                for (let i = 0; i < 5; i++) {
                    const A = i * tau / 5 + a - PI / 2;
                    const X = 15.5 + 14 * cos(A), Y = 15.5 + 14 * sin(A);
                    P('Q', 15, 15, 16 + 7 * cos(A - .64), 16 + 7 * sin(A - .64), X, Y, 16 + 7 * cos(A + .64), 16 + 7 * sin(A + .64));
                    L('Z', 15, 15, X, Y);
                    E('g', X, Y, 1);
                }
                E('qzZ', 16, 16, 6);
                eye(13, 16, 'c');
                eye(19, 16, 'c');
                star(16, 20);
                break;
            }
            case 29: { // Diamondback: climbing lizard with a crystal ridge.
                L('n', 8, 16, 4, 22, 6, 27, 13, 28, 16, 25 + v);
                L('C', 5, 22, 7, 26, 13, 27, 15, 25 + v);
                for (let i = 0; i < 4; i++)
                    P('c', 5 + i * 4, 16 - i, 5 + i * 4, 9 - i, 10 + i * 4, 15 - i);
                E('lnE', 14, 16, 9, 5);
                E('neC', 22, 11, 7, 6);
                eye(23, 10);
                L('l', 23, 13, 28, 12);
                L('u', 11, 18, 9, 21, 12, 23 + h);
                L('u', 21, 14, 24, 19, 28, 18 - h);
                gem(14, 15);
                star(10, 8 + h, 'C');
                break;
            }
            case 30: { // Elderbloom: flowering antlers and leaf mane.
                both(() => {
                    L('b', 12, 12, 6, 7, 5, 1);
                    L('w', 12, 11, 7, 6, 7, 3);
                    L('b', 7, 7, 2, 6, 1, 3);
                    L('b', 9, 8, 11, 6, 11, 2);
                    E('ne', 3, 4, 2, 1);
                    E('rp', 9, 4 + h, 2);
                    dot(9, 4 + h, 'W');
                    P('b', 12, 13, 3, 10, 5, 15, 12, 17);
                    L('p', 6, 12, 10, 15);
                    P('l', 15, 17, 5, 21, 10, 22, 7, 25, 13, 24, 15, 29);
                    L('e', 7, 21, 12, 20, 10, 24, 14, 22);
                });
                E('bow', 15, 16, 6, 8);
                E('wP', 15, 21, 4, 3);
                R('B', 14, 20, 3, 2);
                eye(12, 16, 'e');
                eye(19, 16, 'e');
                gem(15, 12, 'e');
                break;
            }
            case 31: { // Overdrive: exposed flywheels and ticking scarab shell.
                for (let x of [7, 24]) {
                    E('bo', x, 17, 6);
                    for (let i = 0; i < 6; i++) {
                        let A = a + i * PI / 3;
                        E('g', x + 5 * cos(A), 17 + 5 * sin(A), 1);
                    }
                    E('s', x, 17, 3);
                    E('c', x, 17, 1);
                }
                E('d', 15, 17, 7, 11);
                E('bog', 15, 19, 6, 8);
                R('B', 15, 14, 2, 13);
                P('b', 14, 11, 12, 4, 15, 1, 16, 6, 20, 4, 18, 11);
                R('g', 10, 10, 12, 5);
                R('s', 10, 11, 12, 3);
                R('C', 12, 12, 8, 1);
                gem(16, 20);
                break;
            }
            case 32: { // Obelisk: granite armadillo, levitating black monoliths.
                for (let i = 0; i < 3; i++) {
                    const x = 7 + i * 8, y = 3 + Math.round(sin(a + i) * 2);
                    P('d', x - 2, 13, x - 2, y + 2, x, y, x + 2, y + 2, x + 2, 13);
                    L('z', x, y + 2, x, y + 7);
                }
                E('vq', 17, 17, 12, 8);
                for (let x = 9; x < 24; x += 5) {
                    L('S', x, 12, x + 3, 16, x + 3, 21, x + 1, 24);
                    L('Z', x + 1, 12, x + 4, 16);
                }
                P('S', 1, 22, 8, 13, 12, 16, 11, 24, 4, 24);
                eye(7, 20, 'z');
                R('d', 1, 22, 3, 2);
                R('v', 11, 24, 4, 3);
                R('v', 22, 24, 4, 3);
                star(27, 7 + h, 'z');
                break;
            }
            case 33: { // Siren: turquoise songbird singing on a lyre.
                both(() => { L('b', 15, 28, 5, 23, 2, 11, 5, 7, 7, 9); L('g', 15, 27, 6, 22, 3, 11, 5, 8); R('h', 7, 12, 1, 11); });
                R('g', 5, 12, 22, 1);
                E('tuC', 15, 18, 6, 7);
                E('C', 17, 19, 4, 5);
                P('u', 14, 9, 8, 3, 14, 5, 16, 1, 19, 8);
                E('ucW', 16, 10, 6, 5);
                eye(18, 9, 'p');
                P('o', 20, 10, 25, 11, 21, 12 + h);
                P('g', 10, 16, 7, 18 + v, 12, 22, 14, 17);
                R('p', 25, 2 - v, 1, 5);
                R('p', 25, 2 - v, 3, 2);
                E('p', 24, 7 - v, 1);
                break;
            }
            case 34: { // Whiteout: wolf in profile howling at a crescent.
                E('SiI', 20, 11, 10);
                E('d', 23, 9, 8);
                star(25, 7 + v, 'I');
                P('S', 7, 29, 11, 18, 2, 10, 4, 8, 12, 12, 11, 4, 18, 12, 22, 9, 21, 17, 27, 22, 22, 22, 24, 28, 16, 25);
                P('I', 7, 28, 12, 18, 3, 11, 13, 15, 15, 19, 13, 23, 15, 26);
                L('s', 3, 11, 10, 14, 13, 17);
                R('k', 2, 8, 3, 3);
                L('k', 11, 13, 15, 14);
                dot(14, 14, 'C');
                P('i', 15, 10, 20, 13, 17, 15);
                gem(18, 22, 'c');
                for (let i = 0; i < 4; i++)
                    dot(3 + i * 7, 2 + ((frame + i * 5) % 25), 'W');
                break;
            }
            case 35: { // Redshift: falcon in a banking dive.
                P('b', 12, 17, 2, 2 + v, 10, 4 + v, 19, 14);
                L('g', 5, 4 + v, 13, 10, 9, 9, 16, 16);
                P('F', 12, 18, 26, 14, 30, 4 - h, 22, 7, 16, 9);
                L('o', 16, 13, 28, 7 - h, 24, 12, 29, 10);
                P('b', 16, 15, 29, 21, 25, 23, 28, 27, 12, 22);
                L('h', 16, 19, 25, 24);
                E('bow', 12, 18, 7, 5);
                E('wW', 8, 19, 5, 4);
                L('k', 5, 17, 10, 20);
                R('F', 6, 19, 2, 1);
                P('g', 7, 21, 1, 22, 3, 25, 4, 23);
                L('o', 20, 11, 28, 2);
                star(22, 5 + h);
                break;
            }
            case 36: { // Sporelord: mushroom colony.
                for (let x of [5, 26]) {
                    R('w', x - 1, 20, 3, 7);
                    E('mqz', x, 20, 4, 3);
                    R('h', x, 19, 2, 1);
                }
                E('wP', 15, 19, 7, 9);
                eye(12, 20, 'g');
                eye(19, 20, 'g');
                R('m', 14, 23, 3, 1);
                E('m', 15, 14, 13, 3);
                E('rpP', 15, 12, 11, 7);
                R('r', 3, 12, 25, 3);
                for (let [x, y] of [[8, 12], [13, 8], [21, 10], [17, 13]])
                    E('W', x, y, 2, 1);
                R('w', 16, 3, 2, 4);
                E('rp', 17, 3, 4, 2);
                star(3, 8 + v, 'E');
                star(28, 14 - v, 'E');
                break;
            }
            case 37: { // Foundry: walking boiler, twin exhaust pipes.
                R('s', 6, 8, 20, 17);
                R('b', 8, 10, 16, 13);
                R('g', 7, 8, 18, 2);
                both(() => {
                    R('b', 7, 4, 4, 6);
                    R('g', 6, 4, 6, 2);
                    E('S', 9 + h, 2, 2, 1);
                    R('S', 2, 13, 5, 8);
                    R('g', 1, 14, 7, 2);
                    R('d', 2, 20, 6, 4);
                    R('S', 9, 25, 4, 4);
                    R('s', 7, 28, 7, 2);
                });
                R('d', 10, 11, 12, 4);
                R('C', 12, 12, 8, 2);
                R('B', 10, 16, 12, 7);
                for (let i = 0; i < 4; i++) {
                    let x = 11 + i * 3;
                    R('f', x, 18, 2, 4);
                    R('h', x, 19 + Math.round(sin(a + i)), 2, 2);
                }
                break;
            }
            case 38: { // Kaleidoscope: individual peacock eyespots.
                for (let i = 0; i < 9; i++) {
                    const A = -PI + i * PI / 8, x = 15.5 + 12 * cos(A), y = 17 + 12 * sin(A) + h;
                    L('u', 16, 22, x, y);
                    E('lu', x, y, 3, 4);
                    E('g', x, y, 2);
                    E('q', x, y, 1);
                    dot(x, y, 'C');
                }
                E('tsc', 16, 22, 6, 6);
                R('u', 14, 11, 4, 10);
                E('ucC', 16, 13, 4);
                eye(17, 13);
                P('g', 20, 13, 23, 15, 19, 15);
                L('h', 12, 21, 16, 24, 20, 21);
                gem(16, 21, 'z');
                R('g', 12, 28, 3, 1);
                R('g', 18, 28, 3, 1);
                break;
            }
            case 39: { // Corvid King: crow holding an antique key.
                P('d', 11, 14, 3, 26, 8, 25, 4, 30, 16, 25, 21, 19);
                E('dvS', 15, 18, 7, 8);
                P('s', 14, 14, 1, 8 + v, 4, 14 + v, 2, 16 + v, 11, 21);
                L('z', 3, 11 + v, 8, 16, 6, 16, 10, 19);
                L('Q', 3, 26, 10, 20, 14, 21, 11, 24);
                L('S', 8, 29, 16, 24, 20, 20);
                E('dsS', 18, 11, 6, 5);
                eye(20, 11, 'r');
                P('k', 22, 11, 29, 14, 21, 14);
                P('g', 13, 7, 12, 2, 16, 5, 18, 1, 20, 5, 24, 2, 23, 7);
                R('b', 13, 7, 11, 1);
                R('p', 17, 6, 2, 2);
                E('g', 25, 16, 2);
                dot(25, 16, 'd');
                L('g', 25, 18, 25 + v, 25, 28 + v, 25);
                R('g', 26 + v, 22, 2, 1);
                break;
            }
            case 40: { // Afterimage: sprinter with trailing spectral copies.
                for (let i = 0; i < 3; i++) {
                    const x = 16 - i * 5, y = 15 + i * 2;
                    P(['q', 'Q', 'z'][i], x, y, x + 4, y - 10 + v, x + 12, y - 13 + v, x + 4, y - 5 + v, x + 11, y - 6 + v, x + 3, y);
                    E(['q', 'Q', 'z'][i], x + 2, y, 6, 4);
                }
                E('qQz', 17, 21, 8, 5);
                E('Z', 23, 18, 3);
                E('zZ', 8, 19, 6, 4);
                eye(6, 18, 'p');
                R('p', 2, 20, 2, 1);
                E('Z', 17 + t, 27, 5, 1);
                L('p', 10, 22, 21, 22, 29, 20 + h);
                L('c', 19, 16, 29, 15);
                L('z', 22, 24, 28, 24);
                break;
            }
            case 41: { // Trident: swordfish with gold spear and forked sail.
                P('S', 9, 16, 16, 4 + h, 24, 8, 22, 16);
                L('I', 12, 13, 16, 5 + h, 20, 12);
                P('s', 22, 16, 30, 8 + v, 28, 16 + v, 30, 24 + v);
                E('sSi', 16, 16, 9, 5);
                P('I', 8, 17, 14, 21, 24, 18);
                eye(11, 15, 'g');
                P('g', 1, 17, 8, 15, 9, 17);
                L('g', 2, 14, 5, 15, 8, 16, 4, 19, 2, 20);
                P('u', 15, 17, 22, 23, 14, 20);
                gem(18, 14, 'c');
                break;
            }
            case 42: { // Permafrost: bear cub hugging a snowball.
                both(() => { E('SiI', 8, 7 + h, 4); E('S', 8, 7 + h, 2); });
                E('SiW', 15, 13 + h, 10, 8);
                E('W', 15, 15 + h, 5, 3);
                R('s', 14, 13 + h, 4, 2);
                eye(10, 12 + h);
                eye(21, 12 + h);
                E('uc', 15, 20, 10, 3);
                R('c', 7, 21, 3, 7);
                R('I', 7, 24, 3, 1);
                E('iIW', 16, 24, 6);
                star(16, 23, 'c');
                both(() => { E('iW', 8, 22, 4, 3); E('Si', 8, 28, 4, 2); R('s', 7, 28, 3, 1); });
                break;
            }
            case 43: { // Ball lightning: ram with spiral horns.
                both(() => {
                    E('bo', 7, 12, 6, 8);
                    E('B', 7, 12, 4, 6);
                    E('g', 7, 13, 3, 4);
                    L('b', 7, 10, 5, 13, 8, 15, 8, 12);
                    L('h', 2, 10, 4, 6, 8, 5, 11, 7);
                    L('C', 2, 21 + h, 6, 19, 4, 24, 9, 22 + h);
                });
                E('sS', 15, 16, 6, 9);
                E('gh', 15, 8, 5, 3);
                eye(12, 16, 'g');
                eye(19, 16, 'g');
                E('bw', 15, 21, 4, 3);
                R('B', 14, 21, 3, 1);
                P('g', 17, 2, 12, 11, 16, 11, 14, 15, 20, 7, 16, 7);
                star(15, 27 + v, 'c');
                break;
            }
            case 44: { // Orchid Queen: praying mantis with paired scythes.
                both(() => {
                    P('n', 11, 15, 2, 9, 4, 18, 11, 24);
                    L('e', 4, 12, 8, 17, 10, 22);
                    P('p', 12, 22, 5, 28, 1, 20, 3, 14 + v, 5, 22, 9, 20);
                    L('W', 2, 19, 5, 25, 8, 22);
                    L('n', 12, 9, 8, 2, 5, 2);
                });
                E('neE', 16, 19, 3, 9);
                R('l', 13, 22, 7, 1);
                R('l', 14, 25, 5, 1);
                P('e', 7, 9, 15, 6, 24, 9, 16, 16);
                E('rp', 15, 6, 4, 3);
                star(15, 6);
                eye(9, 10, 'p');
                eye(22, 10, 'p');
                R('l', 14, 13, 4, 1);
                break;
            }
            case 45: { // Eclipse: low stalking panther, sun behind its head.
                E('g', 11, 10, 9);
                E('d', 12, 10, 8);
                L('Q', 21, 22, 28, 18, 30, 8 + v, 25, 6 + v, 24, 9 + v);
                L('d', 21, 21, 27, 17, 29, 9 + v, 26, 7 + v);
                E('dvS', 19, 20, 9, 6);
                E('d', 24, 26, 4, 2);
                P('v', 3, 22, 2, 11, 9, 15, 17, 11, 16, 22, 10, 25);
                L('Q', 2, 12, 3, 22, 7, 24);
                L('z', 19, 17, 24, 18, 27, 22);
                L('z', 3, 12, 6, 15, 12, 15, 16, 12);
                L('h', 4, 18, 8, 19);
                L('h', 11, 19, 14, 18);
                R('c', 9, 15, 1, 2);
                R('p', 8, 21, 3, 1);
                R('W', 6, 22, 1, 3);
                R('W', 12, 22, 1, 3);
                E('v', 8 + t, 26, 4, 2);
                star(6, 4 + h);
                break;
            }
            case 46: { // Alabaster: long swan neck and individual glass feathers.
                for (let i = 0; i < 6; i++) {
                    const x = 15 + i * 3, y = 4 + i * 2 + v;
                    P('i', 12, 22, x, y, x + 2, y + 6, 22, 24);
                    L('W', x, y, 15 + i, 21);
                }
                E('SiI', 17, 23, 11, 5);
                L('C', 5, 28, 24, 28, 30, 26);
                for (let i = 0; i < 14; i++)
                    E('iW', 8 + sin(i * .39) * 3, 22 - i, 2);
                E('IW', 8, 9, 4, 3);
                eye(7, 9, 'S');
                P('o', 6, 9, 1, 12, 6, 11);
                P('g', 5, 6, 4, 3, 7, 5, 9, 2, 10, 6);
                gem(16, 23, 'p');
                break;
            }
            case 47: { // Hurricane: sky serpent tracing a moving S.
                for (let i = 21; i >= 0; i--) {
                    const X = 15 + 8 * sin(a + i * .32), Y = 6 + i;
                    E('u', X + 1, Y - 1, 2);
                    E('tcC', X, Y, i > 15 ? 1 : 3);
                    dot(X, Y + 1, 'W');
                }
                const x = 15 + 8 * w;
                P('g', x - 3, 6, x - 6, 1, x - 1, 5, x + 6, 1, x + 3, 7);
                E('ucC', x, 8, 6, 4);
                eye(x - 3, 8, 'g');
                eye(x + 3, 8, 'g');
                E('W', x, 11, 3, 1);
                L('h', x - 2, 10, x - 6, 12, x - 7, 9);
                E('iW', 6, 23, 4, 2);
                E('iW', 9, 21, 3);
                E('iW', 25, 17, 4, 2);
                break;
            }
            case 48: { // Firebrand: phoenix and rising tongues of flame.
                both(() => {
                    for (let i = 0; i < 5; i++) {
                        let x = 1 + i * 2, y = 2 + i * 2 + v;
                        P(i % 2 ? 'f' : 'F', x, y, x + 6, y + 7, 15, 22, x + 2, 16);
                        L('g', x, y, x + 2, y + 7, x + 6, y + 10);
                    }
                    for (let i = 0; i < 3; i++)
                        L('o', 15, 19, 10 + i * 2, 25, 7 + i * 3 + h, 28 - i);
                });
                E('Fog', 15, 16, 4, 7);
                P('f', 11, 10, 18, 2, 17, 7, 22, 5, 18, 12);
                E('ogW', 15, 10, 4);
                eye(13, 10, 'F');
                P('o', 12, 11, 8, 12, 12, 13);
                gem(15, 17, 'f');
                star(16, 26 + h);
                break;
            }
            case 49: { // Eventide: dragon encircling a miniature singularity.
                E('q', 16, 17, 11);
                E('z', 16, 17, 8);
                E('k', 16, 17, 7);
                for (let i = 0; i < 28; i++) {
                    const A = a + i * .12, x = 16 + 10 * cos(A), y = 17 + 4 * sin(A);
                    dot(x, y, 'C');
                    if (i % 9 === 0)
                        star(x, y, 'z');
                }
                P('v', 19, 14, 29, 3 + v, 28, 12, 30, 19, 23, 15);
                L('Q', 20, 13, 28, 6 + v, 25, 13, 29, 17);
                for (let i = 0; i < 15; i++) {
                    const A = i * .162 - 1.05;
                    E('qQz', 16 + 12 * cos(A), 17 + 12 * sin(A), i > 10 ? 1 : 2);
                }
                P('z', 18, 10, 17, 2, 21, 7, 26, 2, 24, 11);
                E('vQ', 16, 9, 7, 4);
                eye(13, 9, 'C');
                L('Z', 10, 10, 6, 12, 11, 12);
                L('z', 23, 12, 28, 6 + v, 26, 13, 29, 17);
                L('Q', 13, 25, 9, 22, 8, 18);
                star(16, 17 + h, 'Q');
                gem(18, 7, 'p');
                star(4, 5 + h, 'Z');
                star(10, 28 - h, 'c');
                break;
            }
        }
        for (let i = 0; i < 1024; i++) {
            const x = i % 32, y = floor(i / 32), key = pix[i];
            if (!key && !(x && pix[i - 1]) && !(x < 31 && pix[i + 1]) && !pix[i - 32] && !pix[i + 32])
                continue;
            b.fillStyle = '#' + (pal[key] || pal.k);
            b.fillRect(x, y, 1, 1);
        }
        return art;
    });
}
let chapter = 0, leaf = 0, bookOrigin = 'title';
const chapters = [
    ['Journey', [
            ['Controls', 'Move with WASD. Aim with the mouse and hold left click to fire. R reloads. Space rolls. Right click fires your ultimate.', 'E buys or swaps nearby equipment. Walk into open gates. Tab shows equipment and B opens this book. Esc pauses or goes back.'],
            ['Side gates', 'Read the labels at each gate. Fortune, Black market, Library, Forge, Altar and Sealed dial lead to individual NPC rooms. Walk through RETURN to go back.', 'Gates unlock when enemies fall. The arrow shows the travel direction. The east gate of the guardian room takes you to the next floor.'],
            ['Campaign', 'Fight through 49 regular rooms and a guardian on each of 50 floors. Side rooms include five shops, five crypts, six NPCs and a hidden cache.', 'Go east to advance or west to return. Shops open north. Crypt doors can appear on any wall. Shoot a cracked south wall to reveal the secret room.'],
            ['Seeds & saves', 'Enter a name and optional seed. A seed repeats floor generation when actions match. Campaign, Endless and Arena share one checkpoint.', 'Floor entry and cleared rooms save automatically. Starting over replaces that save. Training lets you try equipment without spending your run.'],
            ['Endless', 'Beat floor 50 in Endless and the biomes repeat with stronger enemies. Your loadout and run bonuses carry over.', 'Death ends your run. See Sanctuary history for your last 30 results. Keep the same browser profile and game location to retain saves.'],
            ['Arena', 'One room per wave. Each fifth wave has a guardian. Monsters gain 3.5% extra health per wave on top of floor scaling.', 'After collecting loot, press N to draft one of three rewards and start the next wave. Bonuses last until death. No shops or exits.'],
            ['Sanctuary', 'The Sanctuary holds personal bests, history and the trophy hall. Clear a crypt to rescue the Keeper. Defeat a guardian to rescue the Smith.', 'Pick a pet from the main menu under Companions. Press E near a companion to unlock it. Start with it and share 10 kills in one run to awaken it. Both of you must deal damage.'],
            ['Boss rematches', 'Defeat a guardian in Campaign or Endless to unlock its duel. Add extra health, faster attacks or a five-heart limit. Each combination has a separate personal best.', 'Start with the base kit. Dodge the last volley and exit east to finish. Rematches and dailies preserve your normal checkpoint.'],
            ['Daily Descent', 'Nine fights lead to a guardian. Bring the loot you find to the next room. The local date sets the floor and seed at the start. Retry until midnight.', 'The clock counts active play. Leave through the east gate after the boss. Your best time and depth are saved locally.'],
            ['Training', 'Training targets recover instantly. You cannot die. Press Tab and choose Equip Parts to test any standard item.', 'Click to equip. Press Tab to return to combat and T to trigger the selected passive. Training does not replace a checkpoint.']
        ]],
    ['Survival', [
            ['Health', 'Ten hearts. Red numbers show hearts lost and green numbers show healing. White numbers show direct damage to enemies. Purple tracks ongoing damage.', 'Walk over hearts. A crypt or guardian restores one heart or leaves it on the ground at full health. Armor reduces damage, with a minimum half heart per hit.'],
            ['Coin bags', 'Each loose coin gives exactly 1 gold. Walk over a marked bag for the amount shown. Elites drop a 15 gold bag. Guardians drop a 30 gold bag and five coins.', 'Perfect clears pay a separate streak bonus. Coin-triggered equipment has half normal passive damage and a 12-second cooldown.'],
            ['Stamina', 'Roll for 3 stamina and brief protection. Ultimate costs 5. You have 10 units. Recovery begins after a 0.75 second delay.', 'Recover 1.5 stamina per second. Altars and Arena drafts can increase recovery.'],
            ['Gold & crates', 'Walk over loose coins and bags to collect gold. Gold stays in each room until descent. Lure enemies into traps and barrel blasts for kills and loot.', 'Normal and elite enemies have an 8% heart chance. Regular crates and barrels have a 1 in 30 heart chance and a 12% coin chance.'],
            ['Golden crates', 'Golden crates have a 4.5% chance to appear in regular rooms and a 16% chance in crypts. Shoot the gold box to release a reward.', '24% gun part, 24% armor, 34% heart, 18% coin bag. Coin bags hold 25 to 50 gold.'],
            ['Perfect clear', 'Clear a fight without losing health to earn 2 gold. Each consecutive perfect clear adds another 2 gold to the payout, up to 20 per room.', 'Damage during combat breaks the streak even if you heal. Shops and revisits do not count. Check the Sanctuary for your regular run record.'],
            ['Siphon', 'Siphon builds healing until it pays out half a heart. It requires missing health. The effect can trigger once every 0.24 seconds.', 'Bloodletter has a separate heal on its ultimate. Healing can never restore a heart sacrificed at an altar or the market.']
        ]],
    ['Armory', [
            ['Part codex', 'Browse every standard part, school, drop chance and passive. The blue mark indicates a discovered item.', 'Compare ground loot by standing near it. E replaces the item in its socket and drops your old part for free. Green shows gains and red shows losses.'],
            ['Gun parts', 'Barrel controls firing style. Magazine sets ammo and reload. Ammunition adds hit effects. Receiver changes cadence or burst behavior.', 'Muzzle changes shots and spread. Stock adjusts movement and handling. Underbarrel provides a passive. The core determines the right-click ultimate.'],
            ['Passives', 'The starter receiver has no passive. Other parts combine an event, a projectile pattern and an effect. Events include rolls, hits, kills, reloading and entering combat.', 'Coin powers check every fifth pickup event with a 12-second cooldown. Power and fire-rate school bonuses cap at 7% and 6%.'],
            ['Core ultimates', 'Each core has its own delivery and element. Aim and right click with 5 stamina. Cooldown is 4.5 seconds. Check Tab to see the active ability.', 'Effects include burning, chilling, shock, pulling, wind bursts, poison, silence, siphon, shattering and a short ward.'],
            ['Guardian weapons', 'Each floor guardian drops an exclusive Fang barrel. Equip it to keep your other attachments. Every fourth shot releases a signature spell.', 'There are 50 combinations. The element follows the guardian and the pattern changes every ten floors. Retrieve the drop before descending.'],
            ['Karambits', 'Only crypt cases and the secret name code grant blades. Equip one to drop all gun parts. Armor stays. Take a gun part to rebuild.', 'Each blade has its own path, trail, passive and ultimate. One hit per pass per blade. Press right click to strike the whole room.'],
            ['Schools', 'The ten schools are Foundry, Inferno, Glacier, Grove, Ocean, Tempest, Sun, Moon, Blood and Cosmos. Each offers a secondary stat bonus.', 'Hover a slot in Tab for the school and bonus. Your most complete armor set and active companion appear below the build summary.'],
            ['Armor sets', 'Helmet improves critical chance, chestplate reduces damage, leggings improve rolls and boots add speed. Match armor from one school.', 'Two pieces grant 10% guard. Three also add 14 speed. Four also grant 25% damage. Starter pieces do not count. Check Tab for your strongest set.'],
            ['Cursed gear', 'Cursed pieces raise gun damage by 8% and damage taken by 35% per item. Check the red warning before equipping.', 'Your weapon naturally scales with room and floor. Magazines improve sustained fire without decreasing damage per shot.']
        ]],
    ['Trade', [
            ['Shops', 'Find the north door marked SHOP. Stand by an item to inspect its price. Press E to purchase. The replaced part is free to pick back up.', 'Shops display three items. Look for the Fortune gate to visit Rook. Visit the Library or Forge for upgrades.'],
            ['Fortune dealer', 'Spend 30 gold per roll. Odds are 12% Legendary, 33% Epic and 55% Common through Rare. Every roll gives an item.', 'Watch the reel stop under the gold pointer. Press E at the winning item to equip it. You can roll again as long as you have gold.'],
            ['Rarities', 'Standard rolls give 52% Common, 28% Uncommon, 13% Rare, 6% Epic and 1% Legendary. Starter gear comes from your starting loadout.', 'Each item in a tier is equally likely. Special weapons have separate sources. Check the part codex for individual probabilities.'],
            ['Crypt cases', 'Clear the crypt and press E beside the purple chest. One visitor appears after the roll. Press E at the drop to equip it or at the visitor to talk.', '15% Common, 30% Uncommon, 32% Rare, 18% Epic, 4.9% Legendary and 0.1% for a ??? karambit. Each individual blade has a 0.01% chance.'],
            ['Cursed altars', 'Visit Cinder in the Altar room or after a crypt roll. Press E. Pay one maximum heart for 18% damage or 30% stamina recovery.', 'Each altar works once. The bonus and heart loss persist for this run only. You must keep at least one heart.'],
            ['Equipment swaps', 'Stand by a drop and inspect both the incoming and outgoing item. Press E to buy or equip. The difference in each stat appears in green or red.', 'A free swap leaves the old part in the room. Your equipment persists between floors but uncollected gear stays behind.'],
            ['Black market', 'Find Vesper at the Black market gate or in a crypt to exchange a maximum heart for forbidden gear. Each item sells once per floor.', 'Hollow Star doubles core damage. Graveplate reduces incoming damage by 35%. Silent Step halves roll cooldown. Equip purchases from the floor.'],
            ['The Smith', 'Choose one service per floor, including crypt visits. Temper adds 10% base damage for 32 gold. Reinforce reduces incoming damage by 5% for 26 gold.', 'Temper stacks five times and reinforcement four. Both last through gear swaps this run. Repairs restore up to three hearts for 15 gold.'],
            ['The Keeper', 'The free atlas opens the hidden door and tells you its room. Choose one paid service per floor, including crypt visits.', 'Study adds 15% base stamina recovery for 24 gold, up to four times. Last chapter costs 50 gold and saves you once with up to three hearts.']
        ]],
    ['Enemies', [
            ['Bestiary', 'Each floor has three native enemy species. The number above a mob reflects floor and room danger. Crypt mobs have extra health.', 'Open the boss atlas to inspect the 50 guardians and their attack patterns. Watch their windups before rolling.'],
            ['Elites', 'Elite monsters have a colored aura and 75% more health. Red Rush moves faster. Blue Volley shoots faster. Gold Bulwark takes reduced damage.', 'Each elite drops an extra 15 gold and has a 32% chance to drop Rare or better equipment.'],
            ['Combat levels', 'Enemy level rises by five per floor, with increments along the main route. Crypt foes add another five levels. Watch the number above the health bar.', 'Base weapon power gains 11.5% per floor in small steps. Mobs gain additional health as you advance. Crypt enemies have a further 25% health bonus.'],
            ['Guardian rage', 'Empty the first bar to trigger a short shield. Rage restores 65% of the first bar and increases movement and attack speed.', 'Rage volleys alternate between eight and six shots. Shots persist after the kill. Wait for the final volley to expire before advancing.'],
            ['Secret bosses', 'Find Iris in the Sealed dial room or a crypt. Press E. Read the three signs from right to left and select them in that order.', 'A mistake resets the dial. Success seals the room and summons a two-phase guardian. Odd floors summon the spiral caster, even floors the glass caster.'],
            ['Death echoes', 'Fall during a campaign or Endless run and a ghost of that build returns in room three of the next descent. Look for its violet glow.', 'Press E to talk to the ghost. It leaves one gun part or armor piece. Press E at the drop to equip it. Ghosts never give blades.']
        ]],
    ['Hazards', [
            ['Stone cover', 'Long walls stop walking, rolling, bullets and outbound blades. Use the outer lanes or switch sides through the center.', 'Returning blades pass through cover. Crates can be destroyed. Traps stay active after the last enemy falls.'],
            ['Arrow plates', 'The chevrons show the direction of fire. You or an enemy can start a short delay and a dashed red warning.', 'Leave the marked lane immediately. A fast arrow launches from the wall. The plate rearms after a short cooldown.'],
            ['Spike beds', 'Vents glow red before metal spikes rise. A raised bed can damage you until the spikes sink.', 'Watch their cycle from outside the grate. A roll only protects part of the way, so plan the landing.'],
            ['Laser gates', 'A dashed gold line previews a laser. The solid pink beam damages anyone in its path.', 'Stone cover and intact containers interrupt a beam. Breaking a crate can expose a longer beam path.'],
            ['Saw rails', 'Spinning saws move along narrow tracks. They deal contact damage throughout the sweep.', 'Wait until the saw passes, then cross behind it. Look for the return swing at the rail ends.'],
            ['Poison vents', 'Green grates show a warning ring before the cloud rises. Gas damages health and drains stamina.', 'Keep outside the ring and save a roll for other traps. Smoke fades when the vent goes idle.'],
            ['Crushers', 'Gold corners mark an impact zone. When the square turns red, a heavy press is about to drop.', 'Move beyond the marked square. Crushers hit harder than the other mechanical hazards.'],
            ['Weak floors', 'Fault lines turn red when stepped on. The floor gives way after a brief warning. Falling costs health and stamina.', 'Keep moving until the gap closes. A broken tile repairs itself, so a gate is never permanently cut off.'],
            ['Explosions & fire', 'Barrels blast nearby targets and ignite the floor. Nearby crates break, and other barrels can chain into more explosions.', 'Fire spreads twice in four directions, then burns out. Leave the burning tiles and wait before collecting loot.'],
            ['Weather', 'Thunder marks a strike at your position. Blizzard reduces movement speed. Blackout darkens the room beyond your light radius.', 'Weather ends when combat clears. The weather name appears at the upper left. Watch for circular boss attack warnings too.']
        ]],
    ['Companions', pets.map(([name, skill, unlock]) => [name, skill, unlock])]
];
function openGuide(from) {
    bookOrigin = from;
    held = false;
    mode = 'guide';
    if (from === 'title')
        gear = slots.map((_, i) => part(i, 0));
}
function bookTab(x, y, w, h, s, active, action) {
    let hot = mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
    let line = active ? '#d9a255' : '#8d5743';
    box(x, y, w, h, active ? '#872f31' : hot ? '#67444a' : '#38293a', line);
    txt(s, x + w / 2, y + h / 2, 10, active ? white : '#ffe5ab', 'center');
    if (hot)
        buttons.push(action);
}
function paragraph(str, x, y, width, size, color) {
    c.font = size + 'px Vault,Pixel,monospace';
    let line = '';
    for (let word of str.split(' ')) {
        if (c.measureText(line + word).width > width) {
            txt(line, x, y, size, color);
            line = '';
            y += size + 4;
        }
        line += word + ' ';
    }
    txt(line, x, y, size, color);
}
function guide() {
    let [title, entries] = chapters[chapter], entry = entries[leaf], brown = '#452a32', wine = '#862f30';
    txt('FIELD INDEX', 23, 19, 16, gold);
    bookTab(530, 7, 86, 23, 'Esc  Close', false, back);
    chapters.forEach(([name], i) => bookTab(19 + i * 86, 38, 85, 24, name, i === chapter, () => { chapter = i; leaf = 0; }));
    box(14, 60, 612, 283, '#582e32', '#c3895b');
    gild(14, 60, 612, 283, gold);
    for (let j = 0; j < 2; j++) {
        let x = 25 + j * 295;
        for (let k = 4; k > 0; k--)
            box(x - k + 2 * j * k, 67 + k * 2, 295, 259, '#cda370', '#8a573e');
        let g = c.createLinearGradient(x, 0, x + 295, 0);
        g.addColorStop(0, j ? '#a66c45' : '#dbb67e');
        g.addColorStop(.12, '#f1d39c');
        g.addColorStop(.78, '#ffe7af');
        g.addColorStop(1, j ? '#ddba82' : '#9e6a49');
        rect(x, 66, 295, 260, g);
        for (let k = 0; k < 130; k++)
            rect(x + k * 37 % 290, 70 + k * 53 % 250, 2 + k % 4, 1, '#915a3020');
        gild(x + 7, 73, 281, 245, '#9a613f');
    }
    rect(316, 65, 8, 262, '#66382f');
    for (let y of [84, 126, 168, 210, 252, 294])
        box(311, y, 18, 6, gold, brown);
    txt(title.toUpperCase(), 48, 88, 14, wine);
    rect(47, 100, 247, 1, '#bc8156');
    indexFilm(entry[0]);
    const first = chapter === 6 ? floor(leaf / 6) * 6 : 0;
    if (chapter === 6) {
        bookTab(198, 79, 22, 18, '<', false, () => leaf = first === 0 ? 48 : first - 6);
        bookTab(270, 79, 22, 18, '>', false, () => leaf = first === 48 ? 0 : first + 6);
        txt(1 + first / 6 + ' / 9', 246, 88, 9, wine, 'center');
    }
    entries.forEach(([name], i) => {
        if (chapter === 6 && (i < first || i >= first + 6))
            return;
        let step = chapter === 6 ? 22 : entries.length > 8 ? 14 : 17, y = 174 + (i - first) * step, hot = mouse.x >= 45 && mouse.x < 292 && mouse.y >= y && mouse.y < y + step;
        if (hot)
            buttons.push(() => leaf = i);
        if (i === leaf || hot)
            rect(44, y, 248, step - 1, i === leaf ? wine : '#dbb178');
        let color = i === leaf ? white : brown;
        txt(String(i + 1).padStart(2, '0'), 51, y + step / 2, 10, color);
        txt(name, 82, y + step / 2, 10, color);
        if (chapter === 6)
            showBuddy(i, 275, y + step / 2, 1.5, guideAwake(i));
    });
    fitText(entry[0], 345, 92, 213, 15, wine);
    indexBadge(580, 91);
    rect(345, 107, 246, 1, '#bb8554');
    if (chapter === 6) {
        let owned = (save.pets || [0]).includes(leaf), live = bookOrigin !== 'title', fixed = live && !!run.trial;
        disk(466, 146, 32, '#ba8956');
        disk(466, 146, 30, '#483446');
        showBuddy(leaf, 466, 146, 6, !fixed && mature(leaf));
        const r = companionRoster[leaf], up = !fixed && mature(leaf), buff = roleBuffs[r.role];
        fitText((up ? r.form : r.species) + ' / ' + r.role + ' / ' + r.element, 345, 187, 246, 10, wine);
        fitText(flights[up ? r.ascended : r.path] + ' / ' + r.delay + 's / ' + affinity[r.element][1], 345, 202, 246, 10, brown);
        fitText('+' + buff[up ? 2 : 1] + '% ' + buff[0] + (leaf < 6 && leaf !== 0 && leaf !== 2 ? ' / ' + originalPerk(leaf, up) : ''), 345, 217, 246, 10, brown);
        fitText(fixed ? 'Challenge kit fixed to base Pip.' : owned ? bondText(leaf) : companionGoal(leaf), 345, 237, 246, 10, wine);
        if (!fixed && !mature(leaf))
            fitText(owned ? 'Both must deal damage. Starter only.' : '3% in Campaign and Endless halls or crypts.', 345, 252, 246, 10, brown);
        bookTab(359, 270, 216, 26, fixed ? 'Fixed kit' : !owned ? 'Locked' : !live ? 'Unlocked' : run.pet === leaf ? 'Rest companion' : 'Bring companion', false, () => {
            if (!fixed && live && owned) {
                run.pet = run.pet === leaf ? -1 : leaf;
                friend.cd = 1;
                friend.shield = 1;
                friend.flash = 0;
                delete friend.awoke;
                checkpoint();
            }
        });
    }
    else {
        paragraph(entry[1], 345, 127, 246, 11, brown);
        paragraph(entry[2], 345, 205, 246, 11, brown);
        if ((chapter === 2 || chapter === 4) && leaf === 0)
            bookTab(357, 273, 218, 24, chapter === 2 ? 'Browse 1,200 parts' : 'Open boss atlas', false, () => {
                selectSlot(0);
                origin = 'guide';
                mode = chapter === 2 ? 'codex' : 'atlas';
            });
    }
    txt('Page ' + (leaf + 1) + ' of ' + entries.length, 588, 309, 9, brown, 'right');
    txt('Arrow keys   /   Browse', 345, 309, 8, brown);
}
// The guide uses a private canvas. Simulated scenes never call live combat or loot logic.
const film = document.createElement('canvas');
film.width = 496;
film.height = 128;
let filmPage = '', filmTime = 0, filmPaused = false, filmFrame = -1, filmLast = 0;
function guideAwake(j) { return mature(j) && (bookOrigin === 'title' || !run?.trial); }
function indexBadge(x, y) {
    if (chapter === 5) {
        c.save();
        c.translate(x, y);
        if (leaf === 0)
            drawCover({ x: 0, y: 0, w: 12, h: 13 }, gold);
        if (leaf === 1)
            drawArrow({ x: 4, y: 0, vx: 1, vy: 0 });
        if (leaf === 2) {
            rect(-12, 6, 24, 4, ink);
            for (let dx of [-8, 0, 8])
                facet(dx, 4, -PI / 2, 15, 4, '#49425d');
        }
        if (leaf === 3) {
            box(-10, -11, 20, 7, ink, muted);
            rect(-2, -5, 4, 16, red);
            flare(0, 9, 5, white);
        }
        if (leaf === 4) {
            for (let i = 0; i < 10; i++) {
                c.rotate(tau / 10);
                facet(9, 0, .75, 6, 3, '#554e61');
            }
            disk(0, 0, 9, muted);
            disk(0, 0, 5, ink);
            disk(0, 0, 3, red);
        }
        if (leaf === 5) {
            box(-11, -4, 22, 12, ink, '#456835');
            for (let i = -1; i <= 1; i++)
                disk(i * 6, -4 + i * 2, 5, '#75aa39');
        }
        if (leaf === 6) {
            box(-10, -11, 20, 21, '#60546a', ink);
            box(-7, -8, 14, 11, muted, ink);
            rect(-6, 5, 12, 2, gold);
        }
        if (leaf === 7) {
            disk(0, 0, 10, ink);
            halo(0, 0, 11, red);
        }
        if (leaf === 8)
            storage({ x: 0, y: 0, barrel: true });
        if (leaf === 9) {
            for (let i = -1; i <= 1; i++)
                disk(i * 6, -4, 6, '#45405c');
            facet(0, 2, 1.9, 12, 4, '#ff9534');
        }
        c.restore();
        return;
    }
    if (chapter === 1 && leaf === 1) {
        coin(x, y, 6);
        return;
    }
    if (chapter === 1 && [3, 4].includes(leaf)) {
        storage({ x, y, golden: leaf === 4 });
        return;
    }
    if (chapter === 3 && leaf === 1) {
        coin(x, y, 7);
        return;
    }
    if (chapter === 6) {
        showBuddy(leaf, x, y, 1.5, guideAwake(leaf));
        return;
    }
    if (chapter === 4) {
        c.drawImage(portrait([0, 6, 11, 19, 24, 32][leaf], 0, false), x - 14, y - 14, 28, 28);
        return;
    }
    if (chapter === 2 && leaf === 5) {
        stamp(part(12, 4), x - 14, y - 14, 28);
        return;
    }
    if (chapter === 1 && leaf === 0) {
        lifeIcon(x - 8, y - 7, 2, 2);
        return;
    }
    let slot = [[5, 11, 8, 1, 7, 0, 9, 0, 11, 3], [9, 5, 11, 1, 8, 7, 2], [4, 0, 6, 7, 0, 2, 3, 9, 10], [1, 3, 4, 7, 7, 5, 9, 0, 7], [], [9, 2, 6, 7, 4, 2, 10, 11, 2, 7]][chapter][leaf];
    stamp(chapter === 2 && leaf === 4 ? trophy(4) : part(slot, 1 + (chapter * 21 + leaf * 13) % 99), x - 14, y - 14, 28);
}
function indexFilm(name) {
    let x = 44, y = 104, hot = mouse.x >= x && mouse.x < x + 248 && mouse.y >= y && mouse.y < y + 64;
    if (name !== filmPage) {
        filmTime = 0;
        filmPaused = false;
        filmFrame = -1;
        filmPage = name;
    }
    else if (!filmPaused)
        filmTime += min(.06, clock - filmLast);
    filmLast = clock;
    let frame = floor(filmTime * 24);
    if (frame !== filmFrame) {
        let screen = c;
        try {
            c = film.getContext('2d');
            c.setTransform(2, 0, 0, 2, 0, 0);
            c.imageSmoothingEnabled = false;
            c.save();
            filmScene(name, (filmTime % 4) / 4);
            filmFrame = frame;
        }
        finally {
            c.restore();
            c = screen;
        }
    }
    box(x - 2, y - 2, 252, 68, '#643943', hot ? white : '#8e592f');
    c.drawImage(film, x, y, 248, 64);
    rect(x, y + 62, 248, 2, '#543c50');
    rect(x, y + 62, 248 * (filmTime % 4) / 4, 2, gold);
    box(x + 3, y + 3, 13, 13, ink, hot ? white : '#856d73');
    if (filmPaused)
        facet(x + 8, y + 9, 0, 5, 4, white);
    else
        for (let i of [7, 11])
            rect(x + i, y + 6, 2, 7, white);
    if (hot)
        buttons.push(() => filmPaused = !filmPaused);
}
function filmScene(name, t) {
    let a = t * tau, step = floor(t * 5), bob = sin(a * 2) * 3, accent = [gold, '#a2ed84', blue, '#ffd773', red, '#ff9149', petColors[leaf]][chapter];
    rect(0, 0, 248, 64, '#151223');
    for (let row = 0; row < 4; row++)
        for (let k = -1; k < 12; k++)
            rect(k * 22 + row % 2 * 11, row * 15, 21, 14, ['#242037', '#201e30', '#2d2639'][(k + row * 5 + 3) % 3]);
    rect(0, 49, 248, 13, '#393046');
    rect(0, 49, 248, 2, '#68526a');
    glow(124, 34, 83, accent + '34');
    for (let j = 0; j < 18; j++)
        rect((j * 47 + filmTime * 4) % 248, 48 - (j * 13 + filmTime * 9) % 48, 1, 1, accent + '8f');
    let outfit = slots.map((_, i) => part(i, 0));
    function knight(x = 51, y = 34, roll = false) {
        shadow(x, y + 14, 15);
        c.save();
        c.translate(x, y);
        if (roll)
            c.rotate(a * 2);
        knightHD(0, 0, 31, outfit, false, { walking: true, stride: a * 5, time: filmTime, aim: 0, rolling: roll });
        if (!roll)
            gun(9, 2, 0, .84, outfit);
        c.restore();
    }
    function mob(x = 197, id = 0, f = 4) { wildlife({ x, y: 36, phase: id, cd: 1, species: id }, f); }
    function item(p, x, y = 30, w = 34) { glow(x, y, 24, '#' + pigments[p.family] + '66'); stamp(p, x - w / 2, y - w / 2, w); }
    function shot(x, y, col = gold) { beam(x - 20, y, x, y, col + '77', 4); beam(x - 8, y, x, y, white, 2); flare(x, y, 4, col); }
    function ring(x, y, r, col = accent) { halo(x, y, r, col, 1.5); for (let i = 0; i < 7; i++) {
        let u = a + i * tau / 7;
        facet(x + cos(u) * r, y + sin(u) * r, u, 4, 2, col);
    } }
    function label(s, x, y = 12, col = white) { txt(s, x, y, 9, col, 'center'); }
    function rack(parts) {
        parts.forEach((p, i) => {
            let x = 124 + (i - (parts.length - 1) / 2) * 44, y = 31 + sin(a + i) * 3;
            if (i === floor(t * parts.length))
                box(x - 19, 10, 38, 42, '#513545', gold);
            item(p, x, y, 30);
        });
    }
    let phase = t * 3 % 1;
    if (chapter === 6) {
        const awake = guideAwake(leaf);
        knight(47);
        showBuddy(leaf, 102, 29 + bob, 4, awake);
        companionDemo(leaf, awake, 126, 32, t * 4, 86);
        mob(222);
        return;
    }
    switch (name) {
        case 'Controls':
            knight(42 + t * 145, 33, t > .26 && t < .72);
            label(t < .26 ? 'WASD' : t < .72 ? 'SPACE' : 'FIRE', 123);
            if (t > .72)
                shot(184 + (t - .72) * 186, 35);
            break;
        case 'Side gates':
        case 'Campaign':
        case 'Endless': {
            let loop = name === 'Endless';
            for (let k = 0; k < 5; k++) {
                let x = 34 + k * 44, y = loop ? 31 + sin(k * 1.6) * 11 : 34;
                if (k < 4)
                    beam(x, y, x + 44, loop ? 31 + sin((k + 1) * 1.6) * 11 : 34, muted, 2);
                box(x - 10, y - 10, 20, 20, k === step ? gold : ink, blue);
                label(name === 'Side gates' ? ['1', 'S', 'C', '?', '5'][k] : '' + (k + (loop ? 49 : 46)), x, y, k === step ? ink : white);
                if (k === step)
                    flare(x, y - 15, 4, white);
            }
            break;
        }
        case 'Seeds & saves':
            label('SEED', 53, 30, gold);
            label('VAULT'.slice(0, step + 1), 118, 30);
            item(part(7, 74), 190);
            ring(190, 30, 19 + 2 * sin(a));
            break;
        case 'Arena':
            knight(47);
            label('WAVE ' + (step + 1), 104, 14);
            for (let k = 0; k <= step; k++)
                mob(144 + k * 21, k % 3);
            shot(71 + phase * 68, 36);
            break;
        case 'Sanctuary':
            residentSprite('Keeper', 35, 52, 1, true);
            residentSprite('Smith', 214, 52, 1, true);
            item(part(0, 12), 78);
            showBuddy(0, 168, 32 + bob, 4, true);
            c.drawImage(portrait(0, floor(t * 12)), 101, 8, 46, 46);
            break;
        case 'Boss rematches':
            knight(46);
            shot(75 + phase * 100, 33);
            c.drawImage(portrait(4, floor(t * 12), t > .5), 163, 4, 55, 55);
            label(t > .5 ? 'RAGE' : 'DUEL', 115, 12, red);
            break;
        case 'Daily Descent':
            for (let k = 0; k < 10; k++) {
                let x = 23 + k * 22;
                box(x - 9, 22, 19, 18, k <= floor(10 * t) ? gold : ink, k === 9 ? red : blue);
                label(k + 1, x, 31, k <= floor(t * 10) ? ink : white);
            }
            break;
        case 'Perfect clear':
            knight(56);
            ring(56, 32, 21 + bob, gold);
            coin(119, 32 + bob, 6);
            label('+' + 2 * (step + 1) + ' GOLD', 168, 32, gold);
            break;
        case 'Training':
            knight();
            mob();
            shot(71 + phase * 128, 36);
            label('+' + floor(t * 420) + ' DMG', 146);
            break;
        case 'Coin bags':
            coin(43, 31 + bob, 5);
            label('1 G', 70, 31, gold);
            drawSupply({ x: 157, y: 37, bag: true, value: 15, kind: 'coins' });
            label('15 G', 193, 31, gold);
            break;
        case 'Health':
        case 'Stamina': {
            knight(45, 34, name === 'Stamina' && t < .5);
            for (let k = 0; k < 6; k++) {
                let x = 86 + k * 24;
                if (name === 'Health')
                    lifeIcon(x, 26, k < 3 + Math.round(3 * t) ? 2 : 0, 2);
                else if (name === 'Stamina')
                    rect(x, 28, 20, 9, k <= step ? blue : '#60516a');
            }
            break;
        }
        case 'Golden crates':
        case 'Gold & crates': {
            storage({ x: 72, y: 35, golden: name === 'Golden crates' });
            for (let k = 0; k < 4; k++) {
                let f = (t + k * .25) % 1;
                coin(97 + 114 * f, 45 - 27 * sin(f * PI), floor(2 + 3 * Math.abs(sin(9 * f))));
            }
            if (name === 'Golden crates')
                item(part(8, 96), 209, 23 + bob, 29);
            break;
        }
        case 'Siphon':
            knight();
            mob();
            beam(70, 34, 190, 34, '#b53268', 2);
            lifeIcon(178 - 104 * phase, 25 + bob, 2, 2);
            break;
        case 'Part codex':
        case 'Gun parts':
        case 'Schools':
        case 'Armor sets':
        case 'Cursed gear':
        case 'Rarities': {
            let ids = [2, 48, 74, 89, 97];
            rack(ids.map((id, i) => name === 'Armor sets' ? part(8 + i % 4, 32 + i) : name === 'Schools' ? part(7, 10 * i + 2) : name === 'Cursed gear' ? part(i, 14) : part(i, id)));
            if (name === 'Cursed gear')
                label('!', 36 + 44 * step, 10, red);
            break;
        }
        case 'Passives':
        case 'Core ultimates':
        case 'Guardian weapons': {
            knight();
            item(name === 'Guardian weapons' ? trophy(3) : part(7, 23), 99, 32, 32);
            let f = t * 2 % 1;
            for (let k = 0; k < 8; k++) {
                let d = a + k * tau / 8;
                shot(172 + cos(d) * f * 43, 31 + sin(d) * f * 27, blue);
            }
            break;
        }
        case 'Karambits': {
            knight(39);
            let x = 55 + 155 * sin(t * PI), y = 31 - 12 * sin(a);
            for (let i = 0; i < 10; i++)
                rect(55 + 155 * sin((t - i * .01) * PI), 31 - 12 * sin(a - i * .063), 3, 3, '#85f2ff80');
            c.save();
            c.translate(x, y);
            c.rotate(7 * a);
            stamp(part(12, 2), -16, -16, 32);
            c.restore();
            break;
        }
        case 'The Smith':
            residentSprite('Smith', 45, 54, 1, true);
            coin(103, 30 + bob, 5);
            item(part(0, 15), 157, 31, 34);
            label('+10%', 207, 30, gold);
            break;
        case 'The Keeper':
            residentSprite('Keeper', 45, 54, 1, true);
            ring(149, 32, 23 + bob, blue);
            for (let k = 0; k < 3; k++)
                lifeIcon(118 + 21 * k, 25, step >= k ? 2 : 0, 2);
            break;
        case 'Shops':
            rack([part(0, 36), part(9, 73), part(4, 84)]);
            coin(36, 30 + bob, 5);
            break;
        case 'Fortune dealer':
        case 'Black market':
            residentSprite(name === 'Black market' ? name : 'Fortune dealer', 40, 53, 1, true);
            if (name === 'Black market')
                lifeIcon(70 + t * 58, 26, 2, 2);
            else
                coin(72 + t * 56, 32, 5);
            item(name === 'Black market' ? specialGear(step % 3) : part(3, 60 + (name === 'Shops' ? 2 : step * 9)), 175, 30 + bob);
            label(name === 'Black market' ? '1 HEART' : name === 'Fortune dealer' ? '30 G' : 'SHOP', 122, 12, gold);
            break;
        case 'Crypt cases':
            if (t > .72) {
                residentSprite('Fortune dealer', 66, 56, 1, true);
                item(part(4, 83), 166, 33 + bob);
                break;
            }
            for (let i = 0; i < 9; i++)
                item(part(i % 8, 71 + i), i * 43 + 38 - 172 * (1 - (1 - t) ** 3), 32, 30);
            rect(122, 3, 4, 9, gold);
            rect(122, 50, 4, 9, gold);
            break;
        case 'Cursed altars':
            residentSprite('Cursed altar', 48, 51, 1, true);
            facet(122, 34, -PI / 2, 20, 12, red);
            ring(122, 32, 14 + 8 * t, red);
            label('+18%', 194, 32 + bob, white);
            break;
        case 'Equipment swaps':
            item(part(1, 8), 124 + 76 * cos(a), 30 + 12 * sin(a));
            item(part(1, 97), 124 - 76 * cos(a), 30 - 12 * sin(a));
            break;
        case 'Bestiary':
        case 'Combat levels':
        case 'Elites':
            for (let i = 0; i < 3; i++) {
                let x = 57 + i * 67;
                mob(x, i, 12);
                if (name === 'Elites')
                    ring(x, 35, 17 + sin(a + i) * 2, [red, blue, gold][i]);
                else
                    label(name === 'Bestiary' ? ['I', 'II', 'III'][i] : 'Lv ' + (step + 1 + i * 5), x, 12);
            }
            break;
        case 'Guardian rage':
            guardian({ x: 57, y: 32, cd: 1 - t, flash: 0 }, 4);
            label(t < .5 ? 'GUARDIAN' : 'RAGE', 162, 14, t < .5 ? blue : red);
            for (let j = 0; j < 2; j++) {
                rect(102, 24 + 12 * j, 112, 8, ink);
                rect(102, 24 + 12 * j, 112 * clamp(1 + j - 2 * t, 0, 1), 8, j ? red : blue);
            }
            break;
        case 'Secret bosses':
            hiddenArt({ x: 65, y: 32, secret: 1 });
            hiddenArt({ x: 182, y: 32, secret: 2 });
            break;
        case 'Death echoes':
            knight(42 + min(1, t * 2) * 49);
            drawSpirit(142, 34, outfit);
            if (t > .48) {
                label('[E]', 114, 11);
                item(part(9, 43), 194, 32 + bob, 27);
            }
            break;
        default: hazardFilm(name, t);
    }
}
function hazardFilm(name, t) {
    let a = t * tau, hot = t > .48 && t < .85, x = 123, y = 36;
    switch (name) {
        case 'Stone cover':
            drawCover({ x, y: 31, w: 14, h: 22 }, gold);
            for (let k = 0; k < 3; k++) {
                let f = (k / 3 + t * 2) % 1;
                rect(19 + 84 * f, 20 + k * 12, 8, 3, gold);
                if (f > .8)
                    flare(106, 20 + k * 12, 5, white);
            }
            break;
        case 'Arrow plates':
            box(107, 30, 35, 15, panel, hot ? red : gold);
            txt('>>>', 124, 37, 10, white, 'center');
            if (t < .48)
                for (let i = 0; i < 22; i++)
                    rect(i * 12, 22, 6, 1, red);
            else
                drawArrow({ x: 20 + 430 * (t - .48), y: 22, vx: 1, vy: 0 });
            break;
        case 'Spike beds':
            box(65, 37, 120, 12, ink, t > .22 ? red : muted);
            for (let i = 0; i < 7; i++) {
                let h = clamp(min(t - .38, .91 - t) * 8, 0, 1);
                rect(71 + 16 * i, 41, 11, 4, t > .22 ? red : panel);
                if (h)
                    facet(76 + i * 16, 40, -PI / 2, 28 * h, 6, white);
            }
            break;
        case 'Laser gates':
            for (let i of [33, 209])
                box(i, 18, 11, 27, panel, muted);
            if (hot) {
                rect(44, 26, 165, 10, '#d93167');
                rect(44, 30, 165, 2, white);
                flare(207, 31, 12, red);
            }
            else
                for (let i = 0; i < 14; i++)
                    rect(44 + i * 12, 30, 6, 2, gold);
            break;
        case 'Saw rails':
            rect(32, 32, 184, 5, ink);
            rect(32, 34, 184, 1, muted);
            c.save();
            c.translate(124 + 80 * cos(a), 34);
            c.rotate(a * 6);
            for (let i = 0; i < 10; i++) {
                c.rotate(PI / 5);
                facet(14, 0, .78, 8, 5, white);
            }
            disk(0, 0, 14, muted);
            disk(0, 0, 7, ink);
            disk(0, 0, 4, red);
            c.restore();
            break;
        case 'Poison vents':
        case 'Crushers':
            deviceArt({ x, y: 33, kind: name === 'Crushers' ? 'crusher' : 'vent' }, -3.3 * (1 - t));
            break;
        case 'Weak floors':
            if (hot) {
                disk(x, 32, 21, ink);
                halo(x, 32, 21, red);
            }
            else
                for (let k = 0; k < 8; k++) {
                    let d = k * 2.4;
                    beam(x, 32, x + cos(d) * (10 + 18 * t), 32 + sin(d) * (10 + 18 * t), t < .26 ? ink : red, 2);
                }
            break;
        case 'Explosions & fire':
            for (let k = 0; k < 4; k++) {
                let u = t - k * .15, xx = 59 + k * 44;
                if (u < .12)
                    storage({ x: xx, y: 35, barrel: true });
                else {
                    glow(xx, 34, 32, '#fd7c34aa');
                    for (let j = -2; j <= 2; j++)
                        facet(xx + j * 4, 44, -1.57 + .3 * sin(j + a * 5), 20 + 9 * cos(j + a * 4), 5, j % 2 ? gold : red);
                }
            }
            break;
        case 'Weather':
            halo(51, 46, 21, blue, 2, .3);
            if (t > .25 && t < .6)
                fork(40, 0, 51, 46, floor(t * 20), blue);
            for (let i = 0; i < 36; i++) {
                let dx = 84 + (i * 11 + t * 180) % 70, dy = (i * 17 + t * 170) % 55;
                beam(dx, dy, dx + 6, dy + 3, white);
            }
            rect(161, 0, 87, 62, '#080616ef');
            glow(205 + 14 * sin(a), 30, 26, '#ffd775cc');
            torch(205 + 14 * sin(a), 31, gold);
            break;
    }
}
function placeGhost() {
    const t = rooms[room];
    if (!training && !run.arena && stage === 0 && room === 2 && run.echo && !t.visitedGhost) {
        // Keep the ghost out of the central loot pile and the moving saw's path.
        const saw = t.devices.find(d => d.kind === 'saw');
        t.ghost ?? (t.ghost = { x: 320, y: saw && saw.y < 183 ? 246 : 121 });
        freePoint(t.ghost);
    }
}
function nearGhost() {
    let ghost = rooms[room].ghost;
    return ghost && run.echo && dist(hero, ghost) < 40;
}
function drawSpirit(x, y, kit, blade = null) {
    let bob = sin(clock * 3) * 3;
    shadow(x, y + 15, 14);
    glow(x, y, 36, '#a898ff97');
    c.save();
    c.globalAlpha = .78;
    knightHD(x, y - 4 + bob, 34, kit);
    if (blade)
        stamp(blade, x + 6, y - 9 + bob, 20);
    else
        gun(x + 9, y - 1 + bob, -.15, .8, kit);
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 11; k++) {
        let h = 5 + sin(k + clock * 4) * 3;
        rect(x - 11 + 2 * k, y + 4 + bob, 2, h, '#a6a4ff92');
        rect(x + sin(k * 7) * 16, y + 12 - (k * 19 + clock * 14) % 39, 2, 2, '#bfadffb0');
    }
    c.restore();
}
function showGhost() {
    const g = rooms[room].ghost;
    if (!g || !run.echo)
        return;
    drawSpirit(g.x, g.y, run.echo.gear, run.echo.blade);
    let near = nearGhost(), w = near ? 120 : 78;
    box(g.x - w / 2, g.y - 44, w, 17, ink, '#c9a4ff');
    txt(near ? '[E] Talk to ghost' : 'Lost spirit', g.x, g.y - 35, 10, '#dfc5ff', 'center');
}
function talkGhost() {
    if (!nearGhost())
        return;
    let t = rooms[room], g = t.ghost;
    let p = run.echo.gear.filter(item => !item.empty && item.i >= 0 && item.i < 12).sort((a, b) => b.j - a.j)[0] || rollItem();
    let reward = safeLoot({ x: g.x + 55, y: g.y < 183 ? 144 : 218, p, price: 0 });
    if (loot.some(o => dist(o, reward) < 32) || dist(hero, reward) < 28)
        scatter(p, 0);
    else
        loot.push(reward);
    burst(g, '#c9a4ff', 24);
    tone(440, .6, 'triangle', .08, 880);
    t.visitedGhost = true;
    delete t.ghost;
    run.echo = null;
    save.echo = null;
    msg('Ghost left ' + p.name);
    if (t.clear)
        checkpoint();
}
// Indexed pixel masks for field-guide portraits and their in-world sprites.
const companionArt = [
    ['..3.......3..', '..33..1..33..', '..133333331..', '..322313223..', '.13202120231.', '1132224222311', '1333144413331', '1313232323131', '.11332323311.', '...1333331...', '....44144....'],
    ['..2....2.....', '..3....3.....', '...3333......', '..332033.111.', '..33203313331', '..33333132231', '...3433133131', '...1333133311', '..33333311331', '.12222222221.'],
    ['....4...4....', '...43...34...', '3..1333331..3', '13.3223323.31', '1433203303341', '1331333331331', '.11332223311.', '...1324431...', '...1334331..4', '..33133313331', '..11.111.111.'],
    ['.....22......', '...233332....', '..23333332...', '.3333333332..', '.3320332033..', '.3320332033..', '133333333331.', '112211221121.', '.13..33..13..', '..3.31.3.3...', '.2..2....2...'],
    ['......2......', '.....23......', '.....33..3...', '...3333333...', '..332223331..', '.1322222231..', '.1320020231..', '..332222331..', '...1333331...', '....11311....', '.....13......', '.....3.......'],
    ['....3...3....', '1...31.13...1', '13..33333..31', '1331323231331', '1333203023331', '1311333331131', '11..12221..11', '1...13231...1', '.....131.....', '.....1.1.....']
];
// Use the same 26-pixel base canvas and one-pixel outline as the newer pets.
function originalPetFrame(j, frame) {
    return cached('original/' + j + '/' + frame, () => {
        const art = document.createElement('canvas');
        art.width = art.height = 26;
        const b = art.getContext('2d'), rows = companionArt[j], pal = [ink, '#67466a', white, petColors[j], gold];
        const flap = frame < 8 ? 1 : 0;
        for (const border of [1, 0])
            rows.forEach((row, r) => {
                for (let i = 0; i < row.length; i++) {
                    const v = row[i];
                    if (v === '.')
                        continue;
                    const dy = ([0, 2, 5].includes(j) && (i < 3 || i > 9)) ? -flap : 0;
                    const dx = j === 3 && r >= 8 ? Math.round(sin(frame * PI / 8 + r)) : 0;
                    const x = 6 + i + dx, y = 14 - floor(rows.length / 2) + r + dy;
                    b.fillStyle = border ? ink : pal[+v];
                    if (border) {
                        b.fillRect(x - 1, y, 3, 1);
                        b.fillRect(x, y - 1, 1, 3);
                    }
                    else
                        b.fillRect(x, y, 1, 1);
                }
            });
        return art;
    });
}
function hiddenArt(e) {
    let x = e.x, y = e.y + sin(clock * 4) * 3, a = clock * 1.2;
    let oracle = e.secret === 1, col = oracle ? '#df85ff' : '#89f9ff';
    c.save();
    c.translate(x, y);
    glow(0, 0, 50, col + '79');
    if (oracle) {
        for (let k = 0; k < 3; k++) {
            c.save();
            c.rotate(a + k * PI / 3);
            halo(0, 0, 28, col, 1.4, .33);
            halo(0, 0, 25, white, .5, .33);
            c.restore();
        }
        disk(0, 0, 17, ink);
        halo(0, 0, 17, col, 2);
        halo(0, 0, 14, '#7c51af', 2);
        for (let i = -11; i <= 11; i++) {
            let h = Math.round((1 - (i / 12) ** 2) * (5 + 2 * sin(clock * 3)));
            rect(i, -h, 1, 2 * h + 1, white);
        }
        disk(0, 0, 6, col);
        disk(0, 0, 4, ink);
        disk(-2, -2, 1, white);
    }
    else {
        for (let sign of [-1, 1]) {
            for (let k = 0; k < 4; k++) {
                let v = sign * (8 + 5 * k), h = 6 * sin(k + clock * 3);
                facet(v, h, -PI / 2 + sign * (.16 + .12 * k), 26 - 2 * k, 6, '#54839e');
                facet(v, h, -PI / 2 + sign * (.16 + .12 * k), 20 - k, 3, col);
                facet(v, h, PI / 2 - sign * .27, 24 - 3 * k, 4, '#578cc3');
            }
        }
        facet(0, -4, -PI / 2, 29, 8, col);
        facet(0, 0, PI / 2, 25, 11, '#29578d');
        box(-12, -5, 24, 12, ink, col);
        for (let k of [-8, 3])
            rect(k, 0, 5, 2, white);
        flare(0, 13, 6, col);
    }
    if (e.flash > 0)
        glow(0, 0, 32, '#ffffffac');
    c.restore();
    decorateSecret(e);
}
const bonds = companionRoster.map(r => [r.form, assistGoal, flights[r.ascended], 'Shared kills in one dungeon']);
function honorClear(t) {
    if (training)
        return;
    let perfect = !t.wounded, notes = [];
    if (perfect) {
        let n = run.streak = (run.streak || 0) + 1, bonus = min(20, n * 2);
        run.best = max(run.best || 0, n);
        run.gold += bonus;
        notes.push('Perfect x' + n + '   +' + bonus + ' G');
        burst(hero, gold, 14);
    }
    else
        run.streak = 0;
    if (!run.trial) {
        save.perfect = max(save.perfect || 0, run.best || 0);
        if (!run.arena && t.type === 'Crypt' && !save.keeper) {
            save.keeper = true;
            notes.push('Keeper rescued');
        }
        if (!run.arena && t.type === 'Boss' && !save.smith) {
            save.smith = true;
            notes.push('Smith rescued');
        }
    }
    if (notes.length)
        msg(notes.join('   /   '));
}
let hallTab = 0, buddy = 0, challenger = 0, rules = 0, resident = 0;
const themes = [['Ember', '#c65947'], ['Tide', '#398997'], ['Iris', '#8857bc'], ['Moss', '#578453']];
function openHall(tab) {
    if (tab === 0) {
        initArchive();
        hallView = logIndex = 0;
        recordMode = runType(save.history[0] || {});
    }
    mode = 'hall';
    hallTab = tab;
    buddy = save.favorite ?? 0;
    challenger = min(save.unlocks - 1, save.mount || 0);
    challenger = max(0, challenger);
}
function daily() {
    let d = new Date(), day = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    return { kind: 'Daily', key: day, floor: (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 * 17) % 50, mods: 0 };
}
function rematch() { return { kind: 'Rematch', floor: challenger, key: 'Duel-' + (challenger + 1) + '-' + rules, mods: rules }; }
function launchTrial(a) {
    if (a.kind === 'Rematch' && a.floor >= save.unlocks)
        return;
    pendingBlade = -1;
    endless = false;
    arenaChoice = false;
    start(false, a);
}
function trialRoute() {
    let duel = run.trial.kind === 'Rematch';
    for (let i = 0; i < 9; i++)
        rooms[i].exits = [i - 1, i === 8 ? 49 : i + 1, -1, -1];
    rooms[49].exits = [duel ? -1 : 8, -2, -1, -1];
    if (run.trial.mods & 4)
        hero.hp = hero.limit = 50;
}
function recordTrial(win) {
    var _a, _b;
    save.records ?? (save.records = {});
    let rec = (_a = save.records)[_b = run.trial.key] ?? (_a[_b] = { wins: 0, attempts: 0, depth: 0 });
    rec.attempts++;
    rec.depth = max(rec.depth, run.clears || 0);
    if (win) {
        rec.wins++;
        rec.best = min(rec.best ?? Infinity, run.time);
    }
}
function hallScreen() {
    txt(['THE SANCTUARY', 'COMPANIONS', 'BOSS REMATCHES', 'DAILY DESCENT'][hallTab], 26, 24, 18, gold, 'left', 700);
    txt(hallTab === 1 ? save.pets.length + ' / 50 found    ' + save.awakened.length + ' awake' : 'Best perfect streak   ' + (save.perfect || 0), 504, 25, 11, blue, 'right');
    btn('ESC  Back', 522, 12, 92, 25, back);
    rect(26, 45, 588, 1, '#67516b');
    if (!hallTab) {
        ;
        ['Personal bests', 'Run history', 'Trophy hall'].forEach((s, i) => btn(s, 26 + i * 198, 54, 191, 24, () => hallView = i, hallView === i));
        if (hallView === 0)
            recordPage();
        else if (hallView === 1)
            historyPage();
        else
            homeScene();
        return;
    }
    if (hallTab !== 1)
        txt(['', 'EVOLUTION   /   Select a companion to see its goal.', 'GUARDIANS   /   Choose a defeated boss and set the difficulty.', 'DAILY ROUTE   /   Race your personal best.'][hallTab], 27, 65, 12, white);
    if (hallTab === 1)
        bondPage();
    else
        challengePage(hallTab === 3);
}
function homeScene() {
    let [name, col] = themes[save.theme || 0], m = save.mount || 0, j = save.favorite ?? 0;
    let weapons = save.seen.filter(k => /^[0-7]:[0-9]+$/.test(k)), idx = max(0, weapons.indexOf(save.display));
    let item = part(...weapons[idx].split(':').map(Number));
    box(26, 85, 587, 142, ink, '#826375');
    for (let r = 0; r < 10; r++)
        for (let i = 0; i < 16; i++) {
            let x = 28 + i * 38 - (r % 2) * 19;
            rect(max(x, 28), 87 + r * 12, min(36, 611 - x, x < 28 ? 17 : 36), 10, (i + r) % 3 ? '#252239' : '#302942');
        }
    rect(28, 201, 583, 23, '#483440');
    rect(28, 201, 583, 2, '#b27d57');
    for (let x of [49, 225, 411, 567]) {
        box(x, 87, 23, 68, col, gold);
        rune(m, x + 4, 103, 2, white);
        for (let k = 0; k < 11; k++)
            rect(x + k, 154, 23 - k * 2, 11 - k, col);
        torch(x + 11, 177, col);
    }
    for (let x of [144, 320, 496]) {
        glow(x, 146, 68, col + '80');
        box(x - 48, 177, 96, 24, panel, gold);
        rect(x - 52, 174, 104, 5, gold);
    }
    stamp(item, 115, 111 + sin(clock * 2) * 3, 58);
    fitText(item.name, 100, 190, 88, 10);
    if (save.unlocks)
        c.drawImage(portrait(m, floor(clock * 7) % 12), 275, 87, 90, 90);
    else
        rune(0, 300, 115, 5, muted);
    fitText(save.unlocks ? bosses[m] : 'No trophies', 275, 190, 90, 10, gold);
    showBuddy(j, 496, 142 + 3 * sin(clock * 3), 7, mature(j));
    txt(mature(j) ? bonds[j][0] : pets[j][0], 496, 190, 10, petColors[j], 'center');
    if (save.keeper || save.smith) {
        if (save.keeper)
            residentSprite('Keeper', 218, 210, 1.25, resident === 1);
        if (save.smith)
            residentSprite('Smith', 422, 210, 1.25, resident === 2);
    }
    for (let n = 0; n < 32; n++)
        rect(38 + (n * 107) % 562, 210 - (clock * 13 + n * 19) % 116, 1, 2, gold);
    btn('Next weapon', 27, 234, 191, 24, () => { save.display = weapons[(idx + 1) % weapons.length]; persist(); });
    btn(save.unlocks ? 'Next trophy' : 'Beat a guardian', 224, 234, 191, 24, () => { if (save.unlocks) {
        save.mount = (m + 1) % save.unlocks;
        persist();
    } });
    btn('Banners  /  ' + name, 421, 234, 192, 24, () => { save.theme = ((save.theme || 0) + 1) % themes.length; persist(); });
    btn(save.keeper ? 'Talk to Keeper' : 'Keeper  /  Crypt', 27, 272, 137, 23, () => resident = 1);
    btn(save.smith ? 'Talk to Smith' : 'Smith  /  Boss', 27, 300, 137, 23, () => resident = 2);
    let lines = resident === 2 ? save.smith ? ['Smith   /   The Forge', 'Visit my forge to temper a weapon or reinforce your armor.', 'If you are wounded, I can repair up to three hearts.'] : ['Rescue the Smith', 'Defeat a campaign or Endless guardian.', 'A rematch does not count.'] : resident === 1 ? save.keeper ? ['Keeper   /   The Library', 'Visit my library to open the hidden passage for free.', 'I also teach stamina recovery and sell a revival ward.'] : ['Rescue the Keeper', 'Clear a crypt in Campaign or Endless.', 'Look for purple gates along the walls.'] : ['Perfect clear', 'Finish combat unharmed for +2 gold per streak level, up to +20.', 'A hit during combat breaks the streak. Healing cannot undo it.'];
    lines.forEach((s, i) => fitText(s, 180, 279 + i * 18, 428, 11, i ? white : gold));
}
function challengePage(isDaily) {
    let a = isDaily ? daily() : rematch(), f = a.floor, col = atlas[f].col, rec = save.records?.[a.key];
    box(26, 90, 235, 232, ink, col);
    glow(143, 181, 105, col + '66');
    for (let k = 0; k < 12; k++) {
        let t = clock * .25 + k * PI / 6;
        rect(143 + cos(t) * 83, 182 + sin(t) * 79, 3, 3, col);
    }
    c.drawImage(portrait(f, floor(clock * 8) % 12, clock % 4 > 3), 68, 104, 150, 150);
    txt(bosses[f], 143, 266, 13, gold, 'center');
    txt(floors[f], 143, 288, 11, col, 'center');
    txt('Floor ' + (f + 1), 143, 308, 10, muted, 'center');
    if (isDaily) {
        txt(a.key, 282, 107, 19, gold);
        txt('Nine fights and a guardian', 282, 139, 14, blue);
        ['The route changes at local midnight.', 'Start with a pistol and base Pip. Keep room loot', 'for this attempt. Exit east to stop the clock.', 'Retry as often as you like.'].forEach((s, i) => fitText(s, 282, 166 + i * 18, 325, 11));
        txt('Best depth   ' + (rec?.depth || 0) + ' / 10', 282, 246, 11, blue);
    }
    else {
        btn('<', 282, 92, 40, 26, () => challenger = (challenger + 49) % 50);
        btn('>', 569, 92, 40, 26, () => challenger = (challenger + 1) % 50);
        txt('Guardian ' + (f + 1) + ' / 50', 445, 105, 13, white, 'center');
        ['Iron hide   /   +50% boss health', 'Frenzy   /   +40% attack timer speed', 'Fragile   /   5 maximum hearts'].forEach((v, i) => btn(v, 282, 130 + i * 31, 327, 26, () => rules ^= 1 << i, !!(rules & 1 << i)));
        fitText('Starter gun and base Pip. Exit east to finish.', 282, 241, 326, 11, muted);
    }
    fitText('Wins   ' + (rec?.wins || 0) + '   /   Attempts   ' + (rec?.attempts || 0) + '   /   Best   ' + (rec?.best != null ? rec.best.toFixed(2) + 's' : '--'), 282, 267, 328, 12, gold);
    if (isDaily || f < save.unlocks)
        btn(isDaily ? 'START DAILY DESCENT' : 'START REMATCH', 282, 288, 327, 33, () => launchTrial(a), true);
    else
        fitText('Locked   /   Defeat this guardian in a regular run.', 282, 304, 328, 11, red);
    mid('Challenges leave your saved run intact. Leaving a challenge ends the attempt.', 342, 10, muted);
}
let hallView = 0, logIndex = 0, recordMode = 'Campaign';
const runModes = ['Campaign', 'Endless', 'Arena', 'Daily', 'Rematch'];
function runType(h) { return h.trial?.kind || (h.arena ? 'Arena' : h.endless ? 'Endless' : 'Campaign'); }
function initArchive() {
    if (save.archive)
        return;
    save.archive = {};
    for (let h of save.history.slice().reverse())
        rememberRun(h);
}
function rememberRun(h) {
    var _a, _b;
    const a = (_a = save.archive)[_b = runType(h)] ?? (_a[_b] = {}), p = a.top;
    for (let k of ['kills', 'damage', 'gold', 'best', 'clears'])
        a[k] = max(a[k] || 0, h[k] || 0);
    const depth = r => r.trial ? r.clears || 0 : r.arena ? r.wave || 1 : r.floor || 1;
    const rank = r => [+!!r.win, ...(r.win ? [-r.time] : [depth(r), r.roomNumber ?? r.clears ?? 0, r.clears || 0, r.kills || 0])];
    if (!p) {
        a.top = h;
        return;
    }
    let next = rank(h), prev = rank(p), k = next.findIndex((v, i) => v !== prev[i]);
    if (k >= 0 && next[k] > prev[k])
        a.top = h;
}
function duration(t = 0) {
    return floor(t / 60) + ':' + String(floor(t) % 60).padStart(2, '0') + '.' + String(floor(t * 100) % 100).padStart(2, '0');
}
function resultText(h) {
    if (h.trial)
        return h.trial.kind === 'Daily' ? 'Daily   ' + (h.clears || 0) + '/10' : 'Rematch   F' + h.floor;
    if (h.arena)
        return 'Arena   W' + h.wave;
    return runType(h) + '   F' + h.floor + (h.roomNumber ? ' R' + h.roomNumber : '');
}
function recordPage() {
    runModes.forEach((m, i) => btn(m, 26 + i * 119, 88, 113, 23, () => recordMode = m, recordMode === m));
    let a = save.archive[recordMode], h = a?.top;
    if (!h) {
        mid('No ' + recordMode + ' results yet', 188, 17, gold);
        mid('Finish a run to set your first record.', 222, 12, muted);
    }
    else {
        let f = ((h.floor || 1) - 1) % 50, col = atlas[f].col;
        box(26, 122, 282, 184, ink, col);
        glow(83, 189, 57, col + '55');
        c.drawImage(portrait(f, floor(clock * 7) % 12), 37, 139, 90, 90);
        fitText(h.win ? 'FASTEST WIN' : 'DEEPEST RUN', 132, 145, 157, 11, gold);
        fitText(h.name || 'Knight', 132, 169, 161, 16, white);
        fitText(resultText(h), 132, 191, 160, 11, col);
        fitText(duration(h.time), 132, 211, 160, 11, white);
        rect(42, 232, 249, 1, '#574761');
        fitText('Seed   ' + h.seed, 42, 249, 250, 11, muted);
        fitText(h.kills + ' kills    /    ' + floor(h.damage) + ' damage', 42, 270, 250, 11);
        fitText(h.gold + ' gold    /    ' + (h.best || 0) + ' perfect streak', 42, 290, 250, 11);
        txt('SINGLE-RUN RECORDS', 327, 135, 11, gold);
        [['Enemies defeated', a.kills], ['Damage dealt', a.damage], ['Rooms cleared', a.clears], ['Gold held at finish', a.gold], ['Perfect streak', a.best]].forEach(([s, v], i) => {
            let y = 151 + i * 31;
            box(324, y, 289, 28, i % 2 ? ink : panel, '#43354e');
            txt(s, 335, y + 14, 11);
            txt(floor(v).toLocaleString('en-US'), 602, y + 14, 12, blue, 'right');
        });
    }
    mid('Campaign wins   ' + save.wins + '      /      Guardians defeated   ' + save.unlocks + ' of 50', 330, 12, gold);
}
function historyPage() {
    let list = save.history, h = list[logIndex];
    if (!h) {
        mid('No finished runs yet', 196, 16, gold);
        return;
    }
    let first = floor(logIndex / 7) * 7;
    txt('RECENT RUNS', 26, 99, 11, gold);
    txt(list.length + ' / 30', 228, 99, 10, muted, 'right');
    list.slice(first, first + 7).forEach((r, k) => {
        let y = 113 + k * 28;
        btn((r.win ? 'Win   ' : '') + resultText(r), 26, y, 202, 25, () => logIndex = first + k, first + k === logIndex);
    });
    btn('<', 26, 315, 45, 23, () => logIndex = max(0, first - 7));
    txt((first + 1) + ' - ' + min(first + 7, list.length), 127, 327, 11, white, 'center');
    btn('>', 183, 315, 45, 23, () => { if (first + 7 < list.length)
        logIndex = first + 7; });
    box(241, 90, 372, 248, ink, '#876681');
    fitText(h.name || 'Knight', 254, 109, 225, 16, gold);
    if (!h.win && h.lastHit)
        btn('Death recap', 493, 98, 106, 22, () => mode = 'recap');
    else
        txt(h.win ? 'VICTORY' : 'FALLEN', 598, 110, 11, h.win ? blue : red, 'right');
    fitText(resultText(h) + '    /    ' + duration(h.time), 254, 133, 340, 12);
    fitText('Seed   ' + h.seed, 254, 154, 343, 11, muted);
    fitText(h.kills + ' kills   /   ' + floor(h.damage) + ' damage   /   ' + h.gold + ' gold', 254, 177, 342, 11, blue);
    fitText((h.clears || 0) + ' clears   /   Streak ' + (h.best || 0) + '   /   ' + (pets[h.pet]?.[0] || 'Solo'), 254, 197, 342, 11);
    rect(254, 211, 345, 1, '#665065');
    txt('FINAL LOADOUT', 254, 226, 10, gold);
    (h.build || '').split(' / ').forEach((s, i) => fitText(s, 254 + i % 2 * 175, 243 + floor(i / 2) * 16, 168, 10));
}
// Pixel actors share a local grid. Their props and poses use display time only.
const residents = ['Fortune dealer', 'Black market', 'Keeper', 'Smith', 'Cursed altar', 'Sealed dial'];
const livery = ['#f05260', '#b685ff', '#78e9bc', '#ff924e', '#fc534c', '#67f6ff'];
let lastTrade = '', tradeUntil = 0;
// Pose at 256px and cache hard-edged, palette-reduced pixel sprites.
function residentSprite(id, x, y, scale = 1, active = false, success = false) {
    const j = residents.indexOf(id), tone = livery[j], n = floor(clock * (active ? 16 : 11) + j * 4) % 24;
    let sprite = cached('guest/' + j + '/' + n + '/' + (+active) + '/' + (+success), () => residentArt(j, n, active, success));
    let size = scale >= 3.4 ? 160 : scale >= 2.6 ? 120 : scale >= 1.8 ? 80 : scale >= 1.2 ? 60 : 40;
    shadow(x, y, scale * 14);
    glow(x, y - size * .48, size * .64, tone + (success ? '9f' : active ? '54' : '30'));
    c.save();
    c.imageSmoothingEnabled = false;
    c.drawImage(sprite, Math.round(x - size / 2), Math.round(y - size * .95), size, size);
    c.restore();
    for (let k = 0; k < (success ? 18 : 5); k++) {
        let u = (clock * (success ? 1.4 : .53) + k * .39) % 1, a = k * 2.4 + clock;
        let px = x + size * (.32 + .09 * sin(k)) * cos(a), py = y - size * (.04 + .79 * u);
        if (u > .12 && u < .92)
            flare(px, py, scale * (.27 + sin(PI * u) * .5), k % 2 ? gold : tone);
    }
}
function residentArt(j, n, active, won) {
    const col = livery[j], a = n * PI / 12, s = sin(a), f = cos(a), blink = n === 20 || n === 21;
    const { b, path: P, line: L, mirror: M, metal: G, plate: R, circle: C, gem: J, edge: E, light: W, black: B, brass: A, mix } = workshop(col, gold);
    const dark = mix(col, E, .61), bright = mix(col, W, .38), bronze = '#93512d', pearl = '#f5d6a0';
    const metal = (v, y, h) => G(v, y, h);
    function fabric(color, x = 13, w = 38) {
        let g = b.createLinearGradient(x, 0, x + w, 0);
        for (let [u, k] of [[0, -.66], [.15, -.3], [.26, .14], [.36, -.42], [.55, .04], [.67, -.5], [.84, -.12], [1, -.78]])
            g.addColorStop(u, mix(color, k < 0 ? E : W, Math.abs(k)));
        return g;
    }
    function shard(x, y, r, v) {
        b.save();
        b.translate(x, y);
        b.scale(r / 5, r / 5);
        P('M0 -8L5 0L0 8L-5 0Z', dark, .8);
        P('M0 -8L5 0L0 -1L-5 0Z', v, 0);
        P('M-5 0L0 8V-1Z', mix(v, W, .52), 0);
        L('M-4 0L0 -7L1 -3', W, 1);
        b.restore();
    }
    function eye(x, y, v) {
        if (blink) {
            L('M' + (x - 2.2) + ' ' + y + 'q2 1 4.5 0', v, 1);
            return;
        }
        C(x, y, 2.5, E, 0);
        C(x + .2, y, 1.72, v, 0);
        C(x + .6, y - .8, .82, W, 0);
    }
    function gearRing(r, turn) {
        b.save();
        b.translate(32, 32);
        b.rotate(turn);
        for (let i = 0; i < 12; i++) {
            b.rotate(PI / 6);
            R(-2, r - 2, 4, 5, A, .65);
        }
        C(0, 0, r, G(A, -r, 2 * r));
        C(0, 0, r - 2, E);
        C(0, 0, r - 3.6, G(col, -r, 2 * r));
        C(0, 0, r - 5, E);
        for (let i = 0; i < 8; i++) {
            b.rotate(PI / 4);
            C(0, r - 2.6, .72, W, 0);
        }
        b.restore();
    }
    function cuff(x, y) {
        C(x, y, 4.2, G(bronze, y - 4, 8));
        C(x, y, 3.25, G(j === 3 ? '#d9895e' : pearl, y - 3, 6), .85);
        L('M' + (x - 2) + ' ' + (y + .7) + 'l2 1.2 2 -1.2', bronze, .7);
    }
    if (j === 5) {
        b.translate(0, s * 2);
        gearRing(23, a);
        gearRing(15, -a);
        M(() => { P('M27 25L12 13L16 25L5 28L15 33L9 40L22 40L28 37Z', G(A, 13, 27)); L('M14 21L20 30L11 28M14 37L22 34', pearl, 1); });
        P('M14 32Q32 ' + (blink ? 33 : 9) + ' 50 32Q32 ' + (blink ? 34 : 55) + ' 14 32Z', W);
        if (!blink) {
            J(32 + 4 * f, 32, 8, col);
            C(32 + 4 * f, 32, 4, E);
            C(34 + 4 * f, 30, 1.6, W, 0);
        }
        for (let k of [-1, 1])
            shard(32, 32 + k * 23, 4, col);
    }
    else {
        // Boots and layered coat.
        if (j < 4)
            M(() => { P('M21 49L29 48L30 60L16 60Q14 56 21 54Z', G('#654052', 49, 12)); L('M17 58H29M22 53L28 52', A, 1.2); });
        b.translate(0, s * (j === 4 ? 2.2 : .85) - (won ? 1 : 0));
        if (j === 4) {
            for (let k = 0; k < 10; k++) {
                let x = 13 + k * 4;
                b.save();
                b.translate(x, 53 + 3 * sin(a + k));
                b.rotate(sin(a + k) * .35);
                P('M0 8Q-7 3 0 -16Q0 -7 5 -6Q6 4 0 8Z', G('#ff4631', -10, 18), 0);
                L('M0 4Q-3 1 0 -6', '#ffd568', 2);
                b.restore();
            }
        }
        P('M23 30Q12 31 12 43L6 54Q19 60 32 55Q47 60 58 54L52 41Q50 29 41 30Z', fabric(dark));
        P('M22 29H42L47 53L32 57L17 53Z', fabric(col));
        M(() => {
            P('M19 32L30 36L25 52L10 55L17 41Z', fabric(j === 0 ? '#4d335d' : dark, 10, 20));
            L('M13 53L24 51L29 37L20 34', A, .95);
            L('M18 49L23 39L22 47', col, .85);
            C(21, 49, 1.1, A, .5);
        });
        R(23, 47, 18, 4, bronze, 1);
        R(29, 46, 6, 6, A, 1);
        C(32, 49, 1.15, dark, .4);
        if (j === 0) {
            P('M26 32H38L32 49Z', pearl);
            M(() => { P('M31 37L24 33L23 41Z', G(col, 33, 8), .8); L('M18 40Q24 48 28 43', A, .75); C(20, 43, 1, A, 0); });
            J(32, 37, 1.9, A);
        }
        else if (j === 1) {
            M(() => { P('M29 36L9 25L14 37L8 36L20 47L25 42L23 48L32 40Z', fabric('#633b8e', 10, 21)); L('M12 29L20 39L14 38M19 43L25 41', bright, .8); });
            J(32, 42, 3.2, col);
        }
        else if (j === 3) {
            P('M23 33L40 34L44 54L31 57L19 54Z', fabric('#975334'));
            L('M22 36L32 46L42 36M21 51L31 54L43 51', A, 1);
            M(() => J(23, 39, 1.5, A));
        }
        else if (j === 4) {
            M(() => { P('M31 38L12 29L18 42L27 50L28 43Z', G('#6a3643', 29, 20)); L('M15 33L22 41L26 42', gold, 1.4); });
            shard(32, 43, 4, gold);
        }
        // Separate head tilt and eye poses.
        b.save();
        b.translate(32, 31);
        b.rotate((active ? .07 : .04) * f);
        b.translate(-32, -31);
        if (j === 0) {
            // Rook, a fox cardsharp with a plumed silk topper.
            M(() => { P('M25 20L11 9L15 25L24 29Z', G('#df703c', 9, 20)); P('M15 14L18 23L22 21Z', '#552238', .6); });
            P('M17 19Q32 11 47 19L49 30L40 33L32 37L23 33L15 30Z', fabric('#eb7f43'));
            M(() => {
                P('M32 32L25 27L15 24L18 29L13 30L22 34L24 33L32 37Z', pearl, .7);
                P('M19 22L31 25L28 30L22 29Z', E, .6);
                eye(25, 26, gold);
                L('M20 23L27 24', W, .85);
            });
            P('M28 30Q32 28 36 30L32 33Z', E, .5);
            L('M32 33L35 34L38 32', bronze, .9);
            P('M19 19L17 4Q30 1 45 4L44 18Z', fabric('#493359', 16, 31));
            P('M18 12L45 10L45 16L19 19Z', G(col, 10, 9), .7);
            P('M9 20Q22 18 50 15L54 17Q24 25 9 20Z', G('#503058', 15, 8));
            L('M12 20Q29 21 52 16', gold, 1);
            P('M41 15Q47 0 58 2L54 7L51 7L52 9Z', col, .9);
            L('M42 15L55 4', pearl, .65);
            J(42, 15, 3, A);
            C(42, 15, 1, col, 0);
        }
        else if (j === 1) {
            // Vesper, layered raven cowl, chain and articulated gilt beak.
            P('M10 35Q18 28 17 19Q20 7 32 3L44 9L51 29L55 36L43 33L32 37L18 33Z', fabric('#814aba'));
            P('M17 32L21 18L32 11L43 18L47 32L32 37Z', E);
            M(() => {
                L('M14 33L20 17L32 9', A, 1.2);
                L('M17 31L22 19L29 15', bright, .75);
                P('M19 20L30 23L26 27L22 26Z', col, .4);
                eye(25, 24, '#d5ffff');
                L('M17 27L14 35L20 37', gold, .8);
                J(17, 32, 1.8, col);
            });
            P('M25 27L32 21L39 27L32 40Z', G(A, 21, 19));
            P('M32 22V38L27 27Z', W, 0);
            L('M37 27L33 33', bronze, .8);
            shard(32, 13, 4, col);
            C(32, 6, 1.4, gold, .6);
        }
        else if (j === 2) {
            // Keeper's feathered ears, eyebrows and reading glasses.
            P('M14 9L25 15Q32 11 39 15L50 9L46 26Q46 36 32 38Q17 36 18 26Z', fabric('#57b293'));
            M(() => {
                P('M15 11L19 25L31 20Z', dark);
                L('M17 14L26 20', bright, 1);
                C(24, 25, 8, G(pearl, 17, 15));
                C(24, 25, 6, G(A, 19, 12));
                C(24, 25, 4.8, B, .4);
                eye(24, 25, col);
                L('M20 23L23 21', W, 1.1);
                L('M18 17L28 21', W, 1.7);
            });
            P('M28 29L32 26L36 29L32 35Z', gold);
            P('M21 14L32 4L43 14L32 18Z', G(dark, 4, 14));
            J(32, 12, 3, A);
        }
        else if (j === 3) {
            C(32, 23, 15, '#c67548');
            M(() => { C(18, 26, 3.5, '#e3955d'); J(17, 29, 1.5, A); eye(25, 24, blue); });
            P('M17 25L24 31L32 27L42 31L47 25L44 38L40 37L37 43L32 47L26 41L24 37L20 39Z', fabric('#db5424'));
            M(() => { L('M21 30L25 36L29 35L31 42', col, 1.7); L('M19 21L28 22', bronze, 2.4); P('M32 29Q26 26 19 34Q27 36 32 32Z', col, .9); });
            R(28, 25, 8, 6, '#f5aa70', 2);
            R(29, 40, 6, 3, A, 1);
            P('M15 20Q16 4 32 5Q48 4 49 20Z', G('#647496', 4, 16));
            R(13, 15, 38, 5, bronze, 2);
            M(() => { J(24, 15, 6, A); J(24, 15, 4, '#42aebf'); });
        }
        else {
            M(() => { P('M24 20Q6 17 14 3Q15 12 26 11Z', G(A, 3, 17)); L('M14 12L19 9M18 16L22 11', bronze, 1); });
            P('M16 19L24 9L41 9L48 19L43 31L32 38L21 31Z', G('#7a3441', 9, 28));
            P('M20 20L32 14L44 20L41 30L32 35L23 30Z', E);
            M(() => { L('M21 21L29 25', col, 3); eye(26, 24, gold); L('M21 30L26 28L29 32', bronze, 1); });
            shard(32, 13, 4, '#ffda59');
            for (let k = -1; k <= 1; k++)
                L('M' + (32 + k * 3) + ' 29v4', gold, .85);
        }
        b.restore();
        if (j === 2) {
            P('M32 45Q26 39 15 41L17 53Q25 52 32 56Q40 52 47 53L49 41Q38 39 32 45Z', G(pearl, 41, 16));
            M(() => { L('M31 46L31 54M18 44L27 46M19 47L27 49M20 50L24 51', bronze, .9); });
        }
        M(k => {
            let v = sin(a + k * PI), y = 43 + v * (active ? 3 : 1) - (won ? 6 : 0);
            P('M17 34Q10 33 8 ' + y + 'L14 ' + (y + 4) + 'L20 40Z', G(dark, 33, 14));
            R(9, y - 1, 7, 5, A, 1);
            if (j === 0) {
                let u = ((n + 12 * k) % 24) / 24;
                b.save();
                b.translate(9 + cos(a) * 2, y - 6 - sin(u * PI) * (active ? 17 : 8));
                b.rotate((k ? -1 : 1) * u * tau);
                P('M-4 -6H4V6H-4Z', W, 1);
                P('M0 -4L2.5 0L0 4L-2.5 0Z', k ? E : col, 0);
                C(-2.4, -4, .6, col, 0);
                C(2.4, 4, .6, col, 0);
                b.restore();
            }
            if (j === 1 || j === 4) {
                shard(9, y - 10 + 2 * f, 4, k ? A : col);
                for (let i = 0; i < 4; i++)
                    C(9 + cos(a + i) * 5, y - 10 + sin(a + i) * 6, .75, W, 0);
            }
            if (j === 2 && !k) {
                L('M9 56L9 20', E, 4);
                L('M9 56L9 20', A, 2);
                C(9, 18, 6, G(A, 12, 12));
                J(9, 18, 4, col);
            }
            if (j === 3 && k) {
                b.save();
                b.translate(10, y);
                b.rotate(-.2 + .4 * v);
                R(-1.7, -16, 3.4, 20, bronze, 1);
                R(-7, -20, 14, 10, '#92acbf', 2);
                R(-2, -21, 4, 12, A, 1);
                b.restore();
            }
            if (j === 3 && !k) {
                R(5, 41, 14, 6, '#8294a8', 1);
                R(9, 47, 7, 8, '#504762', 1);
                R(6, 54, 13, 4, '#8294a8', 1);
            }
            cuff(11, y);
        });
    }
    const out = document.createElement('canvas');
    out.width = out.height = 80;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(b.canvas, 0, 0, 80, 80);
    const image = ctx.getImageData(0, 0, 80, 80), data = image.data;
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 135) {
            data[i + 3] = 0;
            continue;
        }
        data[i + 3] = 255;
        for (let k = i; k < i + 3; k++)
            data[k] = Math.round(data[k] / 24) * 24;
    }
    ctx.putImageData(image, 0, 0);
    return out;
}
// Furniture footprints are the bases of the drawings. Tall objects rise north.
const roomFittings = [
    [['slots', 172, 129, 63, 19], ['slots', 468, 129, 63, 19], ['wheel', 183, 236, 52, 29], ['poker', 450, 234, 68, 27]],
    [['stall', 171, 128, 68, 18], ['stall', 469, 128, 68, 18], ['relics', 166, 239, 50, 21], ['potions', 464, 249, 58, 17]],
    [['stacks', 175, 129, 78, 16], ['stacks', 465, 129, 78, 16], ['desk', 175, 235, 65, 20], ['stacks', 473, 248, 61, 15]],
    [['furnace', 169, 129, 63, 17], ['rack', 467, 120, 62, 17], ['anvil', 197, 234, 45, 19], ['quench', 466, 246, 49, 19]],
    [['effigy', 173, 122, 32, 19], ['effigy', 467, 122, 32, 19], ['brazier', 221, 236, 27, 23], ['brazier', 419, 236, 27, 23]],
    [['planet', 177, 128, 43, 15], ['planet', 463, 128, 43, 15], ['obelisk', 157, 241, 19, 16], ['obelisk', 483, 241, 19, 16]]
];
function furnish(t) {
    if (t.walls?.[0]?.piece || t.host == null)
        return;
    t.walls = roomFittings[t.host].map(([piece, x, y, w, h]) => ({ piece, x, y, w, h, style: 0 }));
}
const trades = [
    [['Temper weapon', 'Add 10% of base damage for this run.', 32, 'temper', 5], ['Reinforce armor', 'Reduce damage taken by 5% for this run.', 26, 'plate', 4], ['Repair armor', 'Restore up to 3 hearts now.', 15]],
    [['Vault atlas', 'Open the hidden passage and reveal its room.', 0], ['Stamina study', 'Add 15% of base stamina recovery this run.', 24, 'study', 4], ['Last chapter', 'Survive one lethal hit with up to 3 hearts.', 50]]
];
function useWard() {
    if (!run.ward)
        return false;
    run.ward = false;
    changeHealth(30);
    hero.inv = 2.5;
    burst(hero, blue, 44);
    msg('Last chapter   /   Ward consumed');
    tone(300, .6, 'triangle', .1, 1100);
    checkpoint();
    return true;
}
function tradeReason(book, i) {
    let [name, desc, cost, key, cap] = trades[+book][i];
    if (!cost)
        return rooms[SECRET_ROOM].hidden ? '' : 'Open';
    if (rooms[book ? 63 : 64].served)
        return 'Used';
    if (key && (run[key] || 0) >= cap)
        return 'Max';
    if (!book && i === 2 && hero.hp >= maxLife())
        return 'Full';
    if (book && i === 2 && run.ward)
        return 'Ready';
    return '';
}
function trade(i) {
    if (mode !== 'deal' || !['Smith', 'Keeper'].includes(deal))
        return;
    let book = deal === 'Keeper', counter = rooms[book ? 63 : 64];
    let [name, desc, cost, key] = trades[+book][i], reason = tradeReason(book, i);
    if (reason) {
        dealNote = reason === 'Used' ? 'One paid service per floor.' : name + '   /   ' + reason;
        return;
    }
    if (run.gold < cost) {
        dealNote = 'Need ' + (cost - run.gold) + ' more gold';
        return;
    }
    if (!cost) {
        rooms[SECRET_ROOM].hidden = false;
        dealNote = 'South gate open in room ' + (rooms[SECRET_ROOM].main + 1);
    }
    else {
        run.gold -= cost;
        counter.served = name;
        if (key)
            run[key] = (run[key] || 0) + 1;
        if (book) {
            if (i === 1)
                run.recovery += .15;
            else
                run.ward = true;
        }
        else if (i === 0)
            run.power += .1;
        else if (i === 2)
            changeHealth(30);
        dealNote = name + '   /   ' + (key ? 'Level ' + run[key] : book ? 'Ward ready' : 'Health restored');
    }
    lastTrade = deal;
    tradeUntil = clock + 2;
    tone(book ? 440 : 185, .34, 'triangle', .1, book ? 990 : 490);
    checkpoint();
}
function residentTalk() {
    const book = deal === 'Keeper', col = book ? livery[2] : livery[3], counter = rooms[book ? 63 : 64];
    mid(book ? 'THE KEEPER' : 'THE SMITH', 34, 21, col);
    mid('One paid service per floor    /    ' + run.gold + ' gold', 61, 12, gold);
    box(18, 80, 604, 218, ink, col);
    gild(18, 80, 604, 218, col);
    glow(116, 181, 95, col + '47');
    residentSprite(deal, 116, 250, 3.5, true, lastTrade === deal && clock < tradeUntil);
    txt(book ? 'LIBRARY' : 'FORGE', 116, 274, 14, col, 'center');
    trades[+book].forEach(([name, desc, cost, key, cap], i) => {
        let y = 95 + i * 65, hot = mouse.x >= 214 && mouse.x < 605 && mouse.y >= y && mouse.y < y + 58;
        let reason = tradeReason(book, i), accent = reason ? muted : hot ? gold : col;
        box(214, y, 391, 58, hot ? '#3e3049' : panel, accent);
        stamp(part((book ? [7, 11, 9] : [0, 9, 8])[i], (book ? [71, 41, 89] : [15, 54, 84])[i]), 220, y + 8, 42);
        txt(name + (key ? '   ' + (run[key] || 0) + '/' + cap : ''), 271, y + 18, 13, accent);
        fitText(!cost && reason ? 'South gate in room ' + (rooms[SECRET_ROOM].main + 1) : desc, 271, y + 40, 321, 11, white);
        txt(reason || (cost ? cost + ' G' : 'Free'), 591, y + 18, 11, reason ? muted : cost > run.gold ? red : gold, 'right');
        if (hot)
            buttons.push(() => trade(i));
    });
    mid(dealNote || (counter.served ? 'Purchased   /   ' + counter.served : 'Select a service'), 316, 12, col);
    mid('Esc to leave', 340, 10, muted);
}
const decorPalette = [
    ['#41132a', '#75233c', '#dfa944'], ['#180f2d', '#3c245e', '#cd95ff'], ['#33202a', '#563436', '#91dbb0'],
    ['#211c25', '#493039', '#ed7639'], ['#240f1b', '#481426', '#fc544b'], ['#0b1630', '#192b48', '#69def8']
];
function chamberDecor(t) {
    const j = t.host, [base, midTone, accent] = decorPalette[j];
    const wood = j === 2, brick = j === 3;
    c.save();
    c.beginPath();
    c.rect(40, 48, 560, 272);
    c.clip();
    rect(40, 48, 560, 272, base);
    for (let r = 0; r < 23; r++)
        for (let k = -1; k < 27; k++) {
            let w = wood ? 66 : brick ? 32 : 24, h = wood ? 13 : brick ? 17 : 24, x = 40 + k * w + (wood || brick ? r % 2 * w / 2 : 0), y = 48 + r * h;
            if (x > 600 || y >= 320)
                continue;
            rect(x, y, w - 1, h - 1, (k + r) % 2 ? midTone : base);
            rect(x, y, w - 1, 1, '#ffffff12');
            if (wood)
                rect(x + 5, y + 3 + (r * 3 + k * 5) % 8, 32, 1, '#e1a87721');
            else if (brick) {
                rect(x + 3, y + 3, 2, 2, '#a29992');
                rect(x + w - 6, y + h - 6, 2, 2, '#251829');
            }
            else if (j === 0 || j === 1)
                facet(x, y, PI / 2, 4, 3, accent + '55');
        }
    if (j < 3) {
        box(252, 51, 136, 257, j === 0 ? '#11504a' : j === 1 ? '#372049' : '#174142', gold);
        box(257, 55, 126, 249, j === 0 ? '#103936' : j === 1 ? '#30173f' : '#183b38', accent);
        for (let k = 0; k < 14; k++)
            for (let x of [264, 376])
                facet(x, 63 + k * 17, PI / 2, 6, 3, gold);
        for (let i = 0; i < 5; i++)
            for (let x of [70, 570])
                rect(x, 60 + i * 55, 2, 28, accent + '66');
        if (j === 0) {
            for (let k = 0; k < 42; k++)
                for (let y of [53, 311])
                    disk(52 + k * 13, y, 2, (k + floor(clock * 7)) % 5 ? bronzeColor : white);
            for (let i = 0; i < 4; i++)
                cardSuit(290 + i * 20, 218, i, 6);
        }
    }
    else if (j === 3) {
        for (let x of [76, 278, 354, 556]) {
            box(x, 48, 9, 272, '#521a13', ink);
            for (let k = 0; k < 27; k++)
                rect(x + 2, 49 + 10 * k, 5, 8, sin(k + clock * 3) > .23 ? '#ffbd52' : '#fa5625');
            for (let y of [72, 155, 211, 286])
                box(x - 4, y, 17, 9, '#736060', ink);
        }
        for (let k = 0; k < 5; k++)
            rect(167 + k * 5, 135, 2, 95, '#cb563442');
    }
    else {
        glow(320, 181, 175, accent + '44');
        for (let r of [60, 67, 101, 109])
            halo(320, 180, r, accent + 'a0', 1, .85);
        for (let k = 0; k < 16; k++) {
            let a = k * PI / 8 + (j === 5 ? clock * .16 : 0);
            facet(320 + cos(a) * 85, 180 + sin(a) * 71, a, 10, 4, accent);
            if (j === 5)
                disk(50 + (k * 137) % 526, 61 + (k * 89) % 235, 1, white);
            if (j === 4 && k % 2 === 0)
                beam(320 + 101 * cos(a), 180 + 86 * sin(a), 320 + 101 * cos(a + PI * .75), 180 + 86 * sin(a + PI * .75), '#ee495947', 2);
        }
        if (j === 5)
            for (let k = 0; k < 105; k++)
                rect(40 + k * 157 % 554, 50 + k * k * 11 % 263, 1, 1, sin(clock * 3 + k) > .5 ? white : '#4990b9');
    }
    for (let x of [42, 595])
        rect(x, 48, 3, 272, accent + 'aa');
    c.restore();
}
const bronzeColor = '#ae6d36';
function cardSuit(x, y, k, r) {
    const v = k % 2 ? '#fc4852' : '#f7df94';
    if (k === 1 || k === 2) {
        const dir = k === 1 ? 1 : -1;
        disk(x - r * .42, y - dir * 2, 3, v);
        disk(x + r * .42, y - dir * 2, 3, v);
        for (let i = 0; i < 6; i++)
            rect(x - 5 + i, y + i * dir, 11 - 2 * i, 1, v);
        if (k === 2)
            rect(x - 1, y, 3, 7, v);
    }
    else if (!k) {
        for (let a = 0; a < 3; a++)
            disk(x + 4 * sin(a * tau / 3), y - 3 * cos(a * tau / 3), 3, v);
        rect(x - 1, y, 3, 7, v);
    }
    else
        for (let i = -6; i <= 6; i++) {
            let w = 5 - floor(Math.abs(i) * .8);
            rect(x - w, y + i, w * 2, 1, v);
        }
}
function chamberFurniture(t) {
    const iron = '#55536a', lit = '#b3c0d0', wood = '#72402c', dark = '#361d25', oak = '#b46b39', teal = '#155449';
    function band(x, y, w, h, fill, edge) {
        box(x, y, w, h, fill, ink);
        rect(x + 2, y + 1, w - 4, 2, edge);
        rect(x + 1, y + h - 3, w - 2, 2, '#0000004d');
    }
    function book(x, y, tilt) {
        c.save();
        c.translate(x, y);
        c.rotate(tilt);
        box(-18, -10, 36, 24, wood, ink);
        rect(-16, -10, 32, 21, white);
        rect(-1, -10, 2, 21, '#b58152');
        for (let i = 0; i < 5; i++)
            for (let k of [-13, 3])
                rect(k, -6 + i * 3, 8 + i % 3, 1, wood);
        c.restore();
    }
    function sparks(x, y) {
        for (let i = 0; i < 17; i++) {
            let d = (clock * 24 + i * 19) % 51;
            rect(x + sin(i * 32 + d * .08) * 22, y - d, 1 + i % 2, 2, d > 32 ? '#da4727' : gold);
        }
    }
    function fire(x, y, w) {
        glow(x, y - 14, w * 1.6, '#ff55128f');
        for (let i = -w; i <= w; i += 2) {
            let h = floor((1 - Math.abs(i) / (w + 2)) * (23 + sin(clock * 9 + i * .4) * 7 + cos(clock * 15 + i) * 5) + 4);
            rect(x + i, y - h, 2, h, '#fa451c');
            rect(x + i, y - h * .61, 2, h * .61, gold);
            rect(x + i, y - h * .3, 2, h * .3, '#fff0ae');
        }
        sparks(x, y);
    }
    function chips(x, y, n) {
        for (let k = 0; k < n; k++) {
            let v = [red, blue, gold][n % 3];
            box(x, y - k * 3, 11, 5, v, ink);
            rect(x + 2, y + 1 - k * 3, 2, 2, white);
            rect(x + 7, y + 1 - k * 3, 2, 2, white);
        }
    }
    function vial(x, y, k) {
        let col = [red, blue, '#cb7eff', '#8fd954'][k % 4];
        box(x - 3, y - 13, 7, 8, '#9296b7', ink);
        disk(x, y - 4, 7, ink);
        disk(x, y - 4, 6, col);
        rect(x - 3, y - 7, 2, 4, white);
        rect(x - 2, y - 14, 5, 3, oak);
        glow(x, y - 5, 13, col + '55');
    }
    for (let o of t.walls) {
        let { x, y, w, h, piece } = o, l = x - w, v = y + h, bw = w * 2;
        shadow(x, v - 1, w * .86);
        switch (piece) {
            case 'slots':
                for (let k = -1; k <= 1; k++) {
                    let u = x + k * 41;
                    band(u - 19, v - 64, 38, 64, '#72233d', gold);
                    box(u - 16, v - 56, 32, 12, ink, bronzeColor);
                    txt('777', u, v - 50, 10, gold, 'center');
                    box(u - 17, v - 42, 34, 20, ink, gold);
                    for (let r = -1; r <= 1; r++) {
                        let i = (k + r + 4 + floor(clock * 3 + r * .23)) % 4;
                        cardSuit(u + r * 10, v - 32, i, 4);
                    }
                    for (let q = 0; q < 6; q++)
                        rect(u - 15 + q * 6, v - 61, 2, 2, (floor(clock * 5) + q) % 2 ? gold : white);
                    band(u - 16, v - 20, 32, 10, iron, lit);
                    rect(u - 7, v - 17, 14, 2, ink);
                    disk(u + 11, v - 15, 2, red);
                    box(u - 9, v - 8, 18, 7, ink, bronzeColor);
                }
                break;
            case 'wheel':
                band(l, v - 44, bw, 44, wood, gold);
                for (let i = -42; i <= 42; i++) {
                    let a = floor(Math.sqrt(42 * 42 - i * i) * .75);
                    rect(x + i, v - 36 - a, 1, 2 * a + 1, ink);
                }
                for (let i = 0; i < 24; i++) {
                    let a = i * PI / 12 + clock * .46;
                    beam(x + 10 * cos(a), v - 36 + 8 * sin(a), x + 36 * cos(a), v - 36 + 26 * sin(a), i === 0 ? teal : i % 2 ? red : iron, 6);
                }
                halo(x, v - 36, 40, gold, 3, .75);
                halo(x, v - 36, 32, bronzeColor, 2, .75);
                disk(x, v - 36, 11, bronzeColor);
                disk(x, v - 38, 7, gold);
                disk(x + 35 * cos(clock * 2), v - 36 - 26 * sin(clock * 2), 3, white);
                chips(l + 3, v - 8, 4);
                chips(l + bw - 15, v - 10, 3);
                break;
            case 'poker':
                band(l, v - 54, bw, 54, wood, oak);
                box(l + 4, v - 51, bw - 8, 40, teal, gold);
                for (let i = 0; i < 5; i++) {
                    let u = x - 41 + i * 17;
                    box(u, v - 41, 16, 22, white, ink);
                    txt(['A', 'K', 'Q', 'J', '10'][i], u + 8, v - 30, 10, red, 'center');
                }
                chips(l + 7, v - 21, 5);
                chips(x + w - 19, v - 16, 4);
                chips(x + 8, v - 7, 2);
                break;
            case 'stacks':
                band(l, v - 76, bw, 76, dark, oak);
                for (let i = 0; i < 3; i++) {
                    let base = v - 8 - i * 22;
                    for (let a = l + 7; a < x + w - 9;) {
                        let k = (a * 17 + i * 79 + y * 3) % 43, width = 4 + k % 4, height = 11 + k % 8;
                        let col = ['#7d3435', '#d18c40', '#397975', '#4f5a97', '#876483', '#b25f45', '#77a583'][k % 7];
                        rect(a, base - height, width - 1, height, col);
                        rect(a, base - height + 2, width - 1, 1, gold);
                        rect(a, base - 3, width - 1, 1, pearlInk);
                        rect(a, base - height, 1, height, '#ffffff40');
                        a += width;
                    }
                    band(l + 3, base, bw - 6, 6, wood, oak);
                }
                for (let u of [l + 2, x - 3, x + w - 9])
                    band(u, v - 74, 7, 71, wood, oak);
                band(l - 2, v - 80, bw + 4, 8, wood, gold);
                if (y < 180)
                    for (let k = 0; k < 2; k++) {
                        let u = x + (x < 320 ? 29 : -29);
                        beam(u - 10 + k * 20, v - 61, u + 4 + k * 20, v, oak, 4);
                        for (let z = 0; z < 5; z++)
                            rect(u - 10 + z * 3, v - 57 + z * 12, 21, 3, oak);
                    }
                break;
            case 'desk':
                band(l, v - 40, bw, 40, wood, oak);
                band(l + 2, v - 42, bw - 4, 29, oak, gold);
                book(x, v - 30, -.1);
                torch(x + 46, v - 32, gold);
                for (let k = 0; k < 5; k++)
                    band(l + 10 + k % 2 * 4, v - 24 - k * 5, 25, 6, k % 2 ? teal : dark, white);
                for (let k of [-1, 1]) {
                    box(x + 31 * k - 22, v - 12, 44, 10, dark, oak);
                    disk(x + 31 * k, v - 7, 2, gold);
                }
                break;
            case 'furnace':
                glow(x, v - 39, 98, '#ff59166e');
                band(l, v - 64, bw, 64, '#4a3541', iron);
                for (let i = 0; i < 5; i++)
                    for (let k = 0; k < 6; k++)
                        band(l + 2 + k * 20, v - 61 + i * 11, 20, 11, i % 2 ? '#6e4140' : '#815049', '#ad6a4b');
                for (let size of [43, 38, 32]) {
                    let color = size === 43 ? ink : size === 38 ? iron : '#48191b';
                    disk(x, v - 37, size, color);
                    rect(x - size, v - 37, 2 * size, 30, color);
                }
                fire(x, v - 13, 29);
                for (let i = -3; i <= 3; i++)
                    rect(x + 8 * i, v - 32, 3, 22, '#37232b');
                band(l - 2, v - 11, bw + 4, 11, iron, lit);
                for (let k = -3; k <= 3; k++)
                    rect(x + k * 14 - 4, v - 8, 8, 4, '#fc7528');
                for (let u of [l + 4, x + w - 18]) {
                    band(u, v - 87, 14, 72, iron, lit);
                    band(u - 2, v - 91, 18, 8, iron, lit);
                }
                break;
            case 'rack':
                band(l, v - 64, bw, 64, dark, oak);
                for (let k = 0; k < 8; k++)
                    rect(l + 4 + k * 15, v - 60, 13, 57, wood);
                for (let k = -2; k <= 2; k++) {
                    let u = x + k * 22;
                    band(u - 2, v - 54, 5, 22, oak, gold);
                    if (k % 2) {
                        band(u - 9, v - 59, 19, 12, iron, lit);
                        rect(u - 1, v - 58, 3, 10, gold);
                    }
                    else {
                        band(u - 4, v - 44, 9, 27, iron, lit);
                        rect(u - 1, v - 42, 2, 22, lit);
                        facet(u, v - 16, PI / 2, 9, 4, lit);
                        rect(u - 8, v - 46, 17, 4, gold);
                    }
                }
                band(l, v - 6, bw, 6, iron, lit);
                break;
            case 'anvil':
                band(x - 29, v - 24, 58, 24, wood, oak);
                for (let i = -2; i <= 2; i++)
                    rect(x + i * 10, v - 24, 2, 23, dark);
                for (let dy of [5, 21])
                    band(x - 31, v - dy, 62, 5, iron, lit);
                band(x - 24, v - 32, 48, 8, iron, lit);
                for (let i = 0; i < 15; i++) {
                    let a = 10 + floor((i - 8) ** 2 * .21);
                    rect(x - a, v - 46 + i, 2 * a, 1, iron);
                    rect(x - a, v - 46 + i, 4, 1, lit);
                }
                for (let i = 0; i < 12; i++)
                    rect(x - 46 + i * 2, v - 56 + i, 84 - 2 * i, 1, i < 3 ? white : lit);
                band(x - 23, v - 56, 61, 13, iron, lit);
                rect(x - 12, v - 59, 32, 5, '#ff963a');
                glow(x + 4, v - 60, 26, '#ff6b2277');
                sparks(x + 4, v - 57);
                break;
            case 'quench':
                band(l, v - 40, bw, 40, iron, lit);
                box(l + 5, v - 35, bw - 10, 22, '#205276', ink);
                for (let k = 0; k < 7; k++) {
                    let u = x - 35 + k * 10;
                    rect(u, v - 25 + sin(clock * 3 + k) * 4, 8, 2, blue);
                    let p = (clock * .6 + k * .31) % 1;
                    c.globalAlpha = .4 * (1 - p);
                    disk(u + sin(k + p * 6) * 6, v - 31 - 46 * p, 4 + floor(6 * p), white);
                    c.globalAlpha = 1;
                }
                for (let u of [l + 5, x + w - 13])
                    band(u, v - 38, 8, 36, wood, gold);
                break;
            case 'stall':
                band(l, v - 64, bw, 64, dark, oak);
                for (let k = 0; k < 9; k++) {
                    let u = l + k * 15;
                    let color = k % 2 ? '#aa60b4' : '#4c285d';
                    rect(u, v - 72, 15, 21, color);
                    disk(u + 7, v - 51, 7, color);
                    rect(u, v - 72, 15, 2, gold);
                }
                band(l, v - 12, bw, 12, wood, gold);
                for (let k = -2; k <= 2; k++)
                    vial(x + 22 * k, v - 15, (k + 2 + x) % 4);
                break;
            case 'potions':
            case 'relics':
                band(l, v - 33, bw, 33, wood, gold);
                for (let k = 0; k < 3; k++) {
                    let u = x + (k - 1) * 30;
                    if (piece === 'potions') {
                        vial(u, v - 22, k);
                        vial(u + 10, v - 12, k + 1);
                    }
                    else
                        stamp(specialGear(k), u - 14, v - 41 + sin(clock * 3 + k) * 3, 28);
                }
                break;
            case 'brazier':
            case 'effigy':
                band(l, v - 10, bw, 10, iron, lit);
                band(l + 6, v - 33, bw - 12, 23, '#482133', red);
                if (piece === 'brazier') {
                    band(l, v - 42, bw, 10, bronzeColor, gold);
                    fire(x, v - 41, 21);
                }
                else {
                    glow(x, v - 53, 45, '#f3213366');
                    for (let k of [-1, 1]) {
                        beam(x + k * 9, v - 50, x + k * 28, v - 71, bronzeColor, 8);
                        facet(x + k * 28, v - 70, -PI / 2, 13, 5, gold);
                    }
                    disk(x, v - 52, 21, ink);
                    disk(x, v - 53, 19, '#d3ae91');
                    rect(x - 12, v - 45, 24, 16, pearlInk);
                    for (let k of [-1, 1]) {
                        disk(x + k * 9, v - 52, 6, ink);
                        disk(x + k * 9, v - 52, 3 + floor(1.2 * sin(clock * 4)), red);
                    }
                    for (let k = -2; k <= 2; k++)
                        rect(x + k * 5, v - 37, 2, 9, ink);
                }
                break;
            case 'planet':
            case 'obelisk':
                band(l, v - 10, bw, 10, iron, lit);
                band(l + 6, v - 27, bw - 12, 17, bronzeColor, gold);
                if (piece === 'planet') {
                    let z = v - 50;
                    glow(x, z, 53, '#37beff88');
                    for (let k = 0; k < 3; k++) {
                        c.save();
                        c.translate(x, z);
                        c.rotate(clock * .44 + k * PI / 3);
                        halo(0, 0, 33, gold, 2, .42);
                        disk(33, 0, 4, k ? white : blue);
                        c.restore();
                    }
                    disk(x, z, 12, blue);
                    disk(x - 3, z - 3, 7, white);
                }
                else {
                    for (let k = 0; k < 6; k++)
                        rect(x - 10, v - 31 - k * 7, 20, 6, k % 2 ? iron : '#353e5a');
                    facet(x, v - 72, -PI / 2, 16, 10, blue);
                    rect(x - 1, v - 69, 3, 40, blue);
                    glow(x, v - 66, 26, '#54e7ff88');
                }
                break;
        }
    }
}
const pearlInk = '#f8d698';
// Room-local artwork. None of these particles enter checkpoints or use the seed.
let brass = [], prints = [], stepDistance = 0, bootSide = 1, shatter = null;
let beatTime = 0, secondBeat = false, heartPulse = 0;
function resetRoomArt() {
    brass = [];
    prints = [];
    stepDistance = 0;
    bootSide = 1;
    shatter = null;
    beatTime = heartPulse = 0;
    secondBeat = false;
}
function ejectRound(a) {
    const side = cos(a) < 0 ? -1 : 1;
    brass.push({ x: hero.x + cos(a) * 4, y: hero.y + 10, z: 10, vz: 85 + random() * 35,
        vx: -side * (32 + random() * 34), vy: random() * 44 - 22, spin: side * (12 + random() * 13), a, bounces: 0 });
    if (brass.length > 96)
        brass.shift();
}
function trackBoots(dx, dy) {
    const distance = hypot(dx, dy);
    if (!distance || hero.dash || distance > 18)
        return;
    stepDistance += distance;
    if (stepDistance < 12)
        return;
    stepDistance -= 12;
    const a = atan2(dy, dx);
    bootSide *= -1;
    prints.push({ x: hero.x - sin(a) * 3 * bootSide, y: hero.y + 12 + cos(a) * 3 * bootSide, a, born: run.time });
    if (prints.length > 48)
        prints.shift();
}
function tickRoomArt(dt) {
    for (const p of brass) {
        if (p.bounces >= 3)
            continue;
        p.vz -= 495 * dt;
        p.z += p.vz * dt;
        p.a += p.spin * dt;
        p.x = clamp(p.x + p.vx * dt, 43, 597);
        p.y = clamp(p.y + p.vy * dt, 51, 317);
        if (p.z <= 0) {
            p.z = 0;
            p.bounces++;
            p.vz *= -.41;
            p.vx *= .5;
            p.vy *= .5;
            p.spin *= .55;
        }
    }
    while (prints.length && run.time - prints[0].born >= 4)
        prints.shift();
    if (shatter && run.time - shatter.start > 1.24)
        shatter = null;
    const life = hero.hp / maxLife();
    if (training || life > .3 || life <= 0) {
        beatTime = heartPulse = 0;
        secondBeat = false;
        return;
    }
    beatTime -= dt;
    heartPulse = max(0, heartPulse - dt * 3.6);
    if (beatTime <= 0) {
        const echo = secondBeat;
        heartPulse = echo ? .62 : 1;
        tone(echo ? 88 : 108, .21, 'sine', echo ? .068 : .11, echo ? 44 : 50);
        tone(echo ? 145 : 175, .085, 'sine', .025, 75);
        beatTime += echo ? .32 + life * 1.6 : .155;
        secondBeat = !echo;
    }
}
function drawHeartbeat() {
    if (!heartPulse)
        return;
    c.save();
    c.globalAlpha = heartPulse;
    const shade = c.createRadialGradient(320, 180, 80, 320, 180, 330);
    shade.addColorStop(0, '#940a1800');
    shade.addColorStop(1, '#e3103355');
    rect(0, 32, 640, 299, shade);
    for (const y of [32, 331]) {
        const edge = c.createLinearGradient(0, y, 0, y + (y === 32 ? 36 : -36));
        edge.addColorStop(0, '#ff183040');
        edge.addColorStop(1, '#ff183000');
        rect(0, y === 32 ? 32 : 295, 640, 36, edge);
    }
    c.restore();
}
function groundDetails(f) {
    const wet = [2, 11, 15, 21, 24, 30, 31, 36].includes(f), snow = f === 13 || f === 45 || rooms[room].weather === 'Blizzard';
    const tint = snow ? '#c0ebff' : wet ? '#78dfed' : [4, 22, 37, 38, 46].includes(f) ? '#f99652' : f === 10 ? '#edc876' : '#b69b85';
    c.save();
    c.beginPath();
    c.rect(40, 48, 560, 272);
    c.clip();
    for (const p of prints) {
        const age = run.time - p.born;
        c.save();
        c.translate(Math.round(p.x), Math.round(p.y));
        c.rotate(p.a);
        c.globalAlpha = .78 * min(1, (4 - age) / 2.5);
        rect(-3, -1, 2, 3, '#100e1c');
        rect(0, -2, 3, 4, '#141325');
        rect(-3, -1, 1, 2, tint);
        rect(1, -2, 2, 1, tint);
        rect(2, -1, 1, 2, tint);
        if (wet && age < .48) {
            c.globalAlpha = .55 - age;
            halo(0, 0, 3 + age * 16, tint, 1, .52);
        }
        c.restore();
    }
    for (const p of brass) {
        shadow(p.x, p.y, 3);
        if (!p.z)
            drawBrass(p);
    }
    c.restore();
}
function drawBrass(p) {
    c.save();
    c.translate(Math.round(p.x), Math.round(p.y - p.z));
    c.rotate(p.a);
    rect(-3, -1, 6, 3, '#321e20');
    rect(-2, -1, 4, 2, '#be762d');
    rect(-2, -1, 4, 1, '#ffe79c');
    rect(-3, -1, 1, 3, '#f3b54e');
    rect(2, -1, 1, 2, '#855125');
    c.restore();
}
function rarityLight(o) {
    const k = tier(o.p), col = colors[k], x = o.x, y = o.y + 11;
    const t = run.time + x * .04 + y * .01, h = min(y - 40, 43 + k * 9 + 4 * sin(3 * t)), w = 4 + k;
    if (h < 6)
        return;
    c.save();
    const g = c.createLinearGradient(x, y, x, y - h);
    g.addColorStop(0, col + 'bb');
    g.addColorStop(.55, col + '45');
    g.addColorStop(1, col + '00');
    c.globalAlpha = .52 + k * .067;
    rect(x - w, y - h, w * 2, h, g);
    rect(x - 1, y - h, 2, h, g);
    halo(x, y, 14 + sin(4 * t) * 2, col, 1, .33);
    for (let i = 0; i < k + 3; i++) {
        const u = (t * .65 + i * .382) % 1, px = x + sin(i * 31 + t * 2) * (w + 2), py = y - h * u;
        c.globalAlpha = sin(PI * u);
        rect(px, py, 1, 2 + k * .45, col);
        if (k >= 4 && i % 2 === 0) {
            rect(px - 1, py, 3, 1, white);
            rect(px, py - 1, 1, 3, white);
        }
    }
    c.restore();
}
// Capture the actual guardian pose once, then separate it into pixel fragments.
function guardianFall(e) {
    const art = document.createElement('canvas'), main = c, f = stage % 50;
    art.width = art.height = 80;
    try {
        c = art.getContext('2d');
        c.imageSmoothingEnabled = false;
        const pose = { ...e, x: 40, y: 40, flash: 0 };
        if (e.secret)
            hiddenArt(pose);
        else
            guardian(pose, f);
    }
    finally {
        c = main;
    }
    shatter = { art, x: e.x, y: e.y, start: run.time, style: (e.secret || f) % 3,
        col: e.secret === 1 ? '#df85ff' : e.secret === 2 ? '#89f9ff' : atlas[f].col };
    shake = max(shake, 5);
    tone(185, .74, 'triangle', .09, 32);
}
function fallingGuardian() {
    if (!shatter)
        return;
    const { art, x, y, start, col, style } = shatter, t = run.time - start;
    c.save();
    c.translate(x, y);
    if (t < .35) {
        const u = t / .35;
        c.translate(Math.round(2 * sin(t * 115)), 0);
        c.drawImage(art, -40, -40);
        glow(0, 0, 24 + u * 22, col + '99');
        for (let i = 0; i < 7; i++) {
            const a = i * tau / 7 + style;
            beam(0, 0, cos(a) * u * 35, sin(a) * u * 35, white, 1);
        }
        halo(0, 0, 44 - 30 * u, col, 1.5);
    }
    else {
        const u = clamp((t - .35) / .89, 0, 1), spread = 1 - (1 - u) ** 3;
        c.globalAlpha = (1 - u) ** 2;
        halo(0, 0, 16 + spread * 67, col, 3, .68);
        halo(0, 0, 13 + spread * 58, white, 1, .68);
        glow(0, 0, 66, col + 'aa');
        for (let i = 0; i < 100; i++) {
            const sx = i % 10 * 8, sy = floor(i / 10) * 8, dx = sx - 36, dy = sy - 36;
            const a = atan2(dy, dx) + sin(i * 23) * .28 + (style === 1 ? u * 3 : 0);
            const reach = (12 + i * 37 % 44) * spread, size = max(1, Math.round(8 * (1 - u * u)));
            const X = Math.round(dx * (style === 1 ? 1 - u : 1) + cos(a) * reach);
            const Y = Math.round(dy + sin(a) * reach + (style === 0 ? 62 * u * u : style === 2 ? -70 * u : 0));
            c.globalAlpha = 1 - u * u;
            c.drawImage(art, sx, sy, 8, 8, X - size / 2, Y - size / 2, size, size);
            if (i % 5 === 0)
                rect(X, Y, 2, 2, i % 2 ? white : col);
        }
    }
    c.restore();
}
function drawDeployable(f) {
    c.save();
    c.translate(Math.round(f.x), Math.round(f.y));
    shadow(0, 4, 8);
    if (f.mine) {
        // Low iron pressure cap with a blinking fuse.
        for (let i = 0; i < 8; i++) {
            const a = i * PI / 4;
            rect(6 * cos(a) - 1, 4 * sin(a), 2, 2, '#998381');
        }
        rect(-6, -1, 13, 5, ink);
        rect(-4, -3, 9, 8, ink);
        rect(-5, 0, 11, 3, '#665259');
        rect(-4, -2, 9, 3, '#b39282');
        const lit = sin(f.life * 26) > 0;
        if (lit)
            glow(0, -2, 9, '#ff4d2688');
        rect(-2, -3, 5, 3, '#692e37');
        rect(-1, -3, 3, 2, lit ? '#fff3cb' : red);
    }
    else {
        // Splayed feet and a recoiling barrel on a bronze pivot.
        for (const side of [-1, 1]) {
            for (let i = 0; i < 4; i++)
                rect(side * (i + 2) - 1, i, 3, 3, ink);
            rect(side * 5 - 1, 4, 3, 1, '#b48b69');
        }
        rect(-1, 1, 3, 5, '#645062');
        c.translate(0, -2);
        disk(0, 0, 5, ink);
        disk(0, 0, 4, '#74515a');
        disk(0, -1, 3, '#cd9364');
        c.rotate(f.aim ?? -.4);
        const recoil = f.cd > .68 ? 2 : 0;
        rect(1, -2, 10 - recoil, 5, ink);
        rect(2, -1, 8 - recoil, 3, '#776878');
        rect(3, -1, 6 - recoil, 1, '#e2cfbc');
        rect(8 - recoil, -2, 2, 5, '#a26d4b');
        disk(0, 0, 2, '#452f40');
        rect(-1, -1, 2, 1, '#fff2c2');
        if (f.cd > .73)
            facet(10, 0, 0, 6, 2, gold);
    }
    c.restore();
}
// Six hand-pixeled awakening cycles. Draw once at native resolution, then
// scale with nearest-neighbor sampling for the book and companion previews.
function awakeningFrame(j, frame) {
    return cached('awakening/' + j + '/' + frame, () => {
        const art = document.createElement('canvas');
        art.width = art.height = 32;
        const b = art.getContext('2d'), a = frame * tau / 16, w = sin(a), lift = Math.round(3 * w);
        const colors = {
            k: '#150f26', v: '#392346', d: '#633659', m: '#a85779', p: '#ff86ad', r: '#ffced0',
            b: '#884126', o: '#e28932', g: '#ffd15a', h: '#fff1aa', W: '#fffdf2',
            F: '#c53930', f: '#ff6626', s: '#293757', S: '#50618e', i: '#9eb5da',
            t: '#124557', u: '#147c83', c: '#38d5da', C: '#aefff5',
            l: '#234c46', n: '#388557', e: '#81d547', E: '#dafa85',
            q: '#503291', Q: '#9253d6', z: '#cd90ff', Z: '#f5dfff'
        };
        const grid = Array.from({ length: 32 }, () => Array(32).fill(''));
        function dot(x, y, col) {
            x = Math.round(x);
            y = Math.round(y);
            if (x >= 0 && x < 32 && y >= 0 && y < 32)
                grid[y][x] = col;
        }
        function stampAt(x, y, rows) {
            rows.forEach((row, r) => { for (let i = 0; i < row.length; i++)
                if (row[i] !== '.')
                    dot(x + i, y + r, row[i]); });
        }
        function mirror(x, y, col) { dot(x, y, col); dot(31 - x, y, col); }
        function half(y, rows) {
            rows.forEach((row, r) => { for (let i = 0; i < row.length; i++)
                if (row[i] !== '.')
                    mirror(16 - row.length + i, y + r, row[i]); });
        }
        function star(x, y, col) { dot(x - 1, y, col); dot(x + 1, y, col); dot(x, y - 1, col); dot(x, y + 1, col); dot(x, y, 'W'); }
        const blink = frame === 12;
        if (j === 0) {
            // Skywatch: jointed clockwork pinions, twin lenses and a sapphire breastplate.
            for (let x = 1; x <= 11; x++) {
                const top = 6 + Math.round(x * .8 + lift * (11 - x) / 7), len = 4 + Math.round(x * .8);
                for (let i = 0; i < len; i++)
                    mirror(x, top + i, i === 0 ? 'h' : i < 3 ? 'g' : i === 3 ? 'b' : i === 4 ? 's' : i === len - 1 ? 'b' : x % 3 === 1 ? 'o' : x % 3 === 2 ? 'h' : 'g');
            }
            half(5, [
                'g.......', 'hg......', 'ogh...gg', 'boggggho', 'boghhggg',
                '.bggbbog', '..bohhhh', '..bhWWWh', '..bhWkkg', '..bokckb', '..sbhkkg',
                '..ssbbog', '...sSooh', '...osSig', '...hosSc', '...gosct', '...bogsc',
                '....boog', '....bgho', '.....bsv', '.....ggo', '....go..'
            ]);
            half(8, ['.gc', 'gCW', 'otc', '..b']);
            half(15, ['..oo', '...h', '...g', '...b']);
            if (blink)
                half(13, ['..bhhhhh', '..bobbbb', '..sbhWWg']);
            if (frame % 8 < 3)
                star(16, 4, 'g');
        }
        else if (j === 1) {
            // Briarheart: a curling jade shell, fern fronds and a nodding peony.
            stampAt(2, 11, [
                '...E.....E.....nneeenn....', '...e....e....neEEEEEEen...', '....n..n....eEennnnnEEnl..',
                '...eEEEEe..eEenlleeenEel..', '..eEeeeeEeneEnlnEEEnleell.', '..EeWWekEeneEleEenEnlnell.',
                '..EeWkekEeneEleEnnEnlnell.', '..eeekeeEnneEnleEEenlnell.', '..eneppeenlneEnlllnlneell.',
                '...eneeenllnneEeeeeeenll..', '...ennnnneellnnnnnnnlleen.', '..neEEEEeeennllllllneeEEEe.',
                '.neEhhhhhhEeeeeeeeeEEhhEEn', 'neeEEEEEEEEEEEEEEEEEEEEen.', '.lnnnnnnnnnnnnnnnnnnnnll.'
            ]);
            stampAt(4, 16, blink ? ['eeeeeee', 'kkeekke', 'eeeeeee', 'eneeeen'] : ['WkeeeWk', 'kkeeekk', 'kkeeekk', 'epeeepe']);
            stampAt(11, 6, ['e.............E', 'Ee...........Ee', 'nEen......neeEn', 'leEee....eeEen.', '.lnneennneenn..', '...llllllln....']);
            stampAt(15, 3 + Math.round(w), ['...rrr...', '..rpppr..', 'rpmpmpmpr', 'rpmrgrmpr', '.mpgWhpm.', 'rpphggppr', 'pmpprppmp', '.mmpppmm.', '...mdm...']);
            stampAt(3, 9 + Math.round(w), ['.E....E', 'Ee...Ee', '.n...n.', '..n.n..']);
            if (frame < 6)
                star(27, 11 - frame, 'E');
        }
        else if (j === 2) {
            // Wildfire: hooked horns and a coal-black drake with molten wing membranes.
            for (let x = 1; x < 12; x++) {
                const top = 6 + Math.round(x * .68 + lift * (11 - x) / 8), bottom = top + 12 - Math.round(4 * Math.abs(sin(x * .7)));
                for (let y = top; y <= bottom; y++)
                    mirror(x, y, y === top ? 'g' : y <= top + 2 ? 'F' : x === 1 || x === 6 || y === bottom ? 'v' : y === bottom - 1 ? 'F' : y - top < 6 ? 'o' : 'f');
            }
            half(4, [
                '.h......', '.g......', '.og.....', '..og....', '..bog...', '...bof..', '..Ffffgg',
                '.FffFffo', 'FggffffF', '.FohhfFk', '..vkkohf', '..vWhkkF', '...vggFo', '..FfFFoo',
                '...bboog', '...vvFFf', '....vbog', '...Fvvoh', '...fFvbg', '..FF.vvo', '..gg..vb', '..h...vv'
            ]);
            half(15, blink ? ['..vkkkkF', '...vkkFo'] : ['..vWhkkF', '...vggFo']);
            for (let i = 0; i < 7; i++) {
                const h = (i * 5 + frame) % 13;
                dot(10 + i * 2 + sin(a + i), 13 - h, h < 4 ? 'g' : h < 9 ? 'f' : 'F');
            }
            half(17, ['..bbooog', '...vkbko', '....vFff']);
        }
        else if (j === 3) {
            // Moonpool: a pearl crown above a translucent bell and independent tendrils.
            for (let i = 0; i < 7; i++) {
                const n = 6 + (i * 7 % 5), x = 7 + i * 3;
                for (let v = 0; v < n; v++) {
                    const X = x + Math.round(sin(a + i * .9 + v * .57) * (v / 4));
                    dot(X, 18 + v, v === n - 1 ? 'W' : i % 2 ? 'c' : 'z');
                    if (v < 4)
                        dot(X + 1, 18 + v, 'u');
                }
            }
            const bob = Math.round(w);
            half(4 + bob, [
                '.........CC', '....C...CWW', '....cC..CWZ', '....ucCgczz', '.....ogghgg',
                '....ccCCCWW', '...cCWWCCcc', '..cCWWCcccc', '.cCWWCccucc', '.cCWCccuccc',
                'cCCCccutcCt', 'cCccccutkkc', 'ucczcCutkkc', 'uccppccuccC', 'tuCCCCccCCC',
                '.tuzzzuuzzz', '..qZZq..qZZ'
            ]);
            if (blink)
                half(15 + bob, ['ucccccuccCc', 'ucczcCukkkc']);
            half(3 + bob, ['....ggggg', '..ghh....', '.g.......', '..oo.....', '....ooooo']);
            for (let k = 0; k < 3; k++)
                star(k === 1 ? 3 : 28, 24 - (frame + 6 * k) % 19, 'C');
        }
        else if (j === 4) {
            // Aurora: a floating lantern framed by swept, two-tone spirit flames.
            for (let k = 0; k < 2; k++)
                for (let t = 0; t < 14; t++) {
                    const x = 4 + Math.round(1.6 * sin(a + k * 3 + t * .6)), y = 21 - t + Math.round(2 * sin(a + k * 3));
                    for (let i = 0; i < 1 + (13 - t) / 4; i++)
                        dot(k ? 31 - x - i : x + i, y, i === 0 ? 'Q' : i < 2 ? 'c' : 'C');
                }
            for (let i = 0; i < 9; i++) {
                const x = 16 + Math.round(sin(a + i * .6) * i * .48);
                for (let n = -4 + floor(i / 2); n < 4 - floor(i / 2); n++)
                    dot(x + n, 11 - i, n < 0 ? 'Q' : n === 0 ? 'C' : 'z');
            }
            half(7, [
                '.....gg', '....g..', '....o..', '...oggg', '..ghZZZ', '.gzQQqq', 'ghQzZZZ',
                'obzZWWW', '.gZWkkW', '.gZWkkW', '.gzZWWW', '.ozzZCC', '..ogghh', '.ghooog',
                '..bbgoq', '....gqQ', '.....Qc', '.....cC', '......C'
            ]);
            if (blink)
                half(15, ['.gZWWWW', '.gZWkkW']);
            star(15 + Math.round(3 * w), 27 + Math.round(cos(a)), 'c');
        }
        else {
            // Gildwing: scalloped rose membranes, gold wing bones, coin pendant.
            for (let x = 1; x < 12; x++) {
                const top = 5 + Math.round(.63 * x + lift * (11 - x) / 7);
                const h = 13 - Math.round(4 * Math.abs(sin((x - 1) * PI / 5)));
                for (let y = 0; y < h; y++)
                    mirror(x, top + y, y === 0 ? 'h' : y === 1 || x === 1 || x === 6 && y < 9 ? 'g' : y === h - 1 ? 'b' : y >= h - 3 ? 'd' : y < 4 ? 'r' : y < 7 ? 'p' : 'm');
            }
            half(6, [
                '.g....', '.hg...', '.opg..', '.orpd.', '.opmdm', '.ddmpp', 'dmpppr', 'dprrrp',
                'mpWkkp', 'dmoWkp', 'dmprrr', '.dprrh', '.vddrp', '..oggg', '..bgho', '...ogo', '..vvbb', '..vd.m', '..g..g'
            ]);
            if (blink)
                half(14, ['mprrrp', 'dmkkkp']);
            if (frame % 8 < 4)
                star(16, 20, 'g');
            if (frame % 8 >= 4)
                star(3, 5 + lift, 'h');
        }
        // Single-pixel outline around the whole silhouette, including moving joints.
        for (let y = 0; y < 32; y++)
            for (let x = 0; x < 32; x++) {
                const key = grid[y][x];
                if (!key && !grid[y][x - 1] && !grid[y][x + 1] && !grid[y - 1]?.[x] && !grid[y + 1]?.[x])
                    continue;
                b.fillStyle = colors[key] || colors.k;
                b.fillRect(x, y, 1, 1);
            }
        return art;
    });
}
function drawFollower() {
    const j = run.pet, t = run.time - friend.awoke, col = petColors[j];
    const { x, y } = friend, active = evolved(j);
    if (active && t < 1.2) {
        const u = t / 1.2;
        c.save();
        c.globalAlpha = sin(PI * u);
        glow(x, y, 36, col + 'aa');
        for (let k = 0; k < 12; k++) {
            const a = k * tau / 12 + u * .9, r = 10 + Math.abs(.25 - u) * 29;
            const px = x + cos(a) * r, py = y + sin(a) * r;
            rect(px - 1, py - 1, 3, 3, col);
            if (k % 2 === 0) {
                rect(px - 2, py, 5, 1, white);
                rect(px, py - 2, 1, 5, white);
            }
        }
        c.restore();
    }
    if (friend.flash > 0)
        glow(x, y, 21, affinity[companionRoster[j].element][2] + '88');
    showBuddy(j, x, y, 2, active && !(t < .27));
}
function label(p) { if (p.empty)
    return "Empty"; return (p.curse ? 'CURSED ' : '') + p.name; }
function basicStats(g = gear) {
    const [b, m, a, r, u, s, v, k] = g.map(p => p.q), curse = g.filter(p => p.curse).length;
    let delay = [.24, .065, .66, .65, .89, .048, .14, .83, .48, .1, .28, .8, .16, .11, 1][b] * [1, .68, .95, 1.35, .55, 1.2, 1.3, .8, .94, 1.15, .62, .72, .46, 1.48, .4][r];
    let dmg = [18, 7, 69, 11, 98, 4, 11, 79, 10, 9, 24, 78, 10, 10, 114][b] * (1 + .008 * a + .006 * k + .008 * s) * (r === 3 ? 2.5 : r === 6 ? 1.65 : 1) * (1 + curse * .08);
    return { b, m, a, r, u, s, v, k, curse, delay, dmg, cap: [12, 48, 24, 18, 16, 32, 9, 60, 14, 36, 15, 28, 99, 40, 80][m], reload: m === 3 ? .22 : m === 10 ? .3 : .88 + .025 * m,
        speed: 115 + [0, 32, 0, -6, 42, -9, 12, 22, 3, 0, 48, -8, 10, 35, -12][s], pellets: (b === 3 ? 6 : b === 8 ? 4 : 1) + ([1, 6, 7, 8, 10, 12, 14].includes(u) ? 1 + u % 3 : 0) + (r === 9 ? 1 : 0),
        armor: [3, 5, 9, 11, 14].includes(s) ? .7 : 1, velocity: (b === 5 ? 155 : b === 4 ? 780 : 350) * (u === 2 ? 1.65 : 1 + .02 * u), spread: [2, 8].includes(s) || u === 5 || u === 13 ? .48 : 1 };
}
const traits = [
    ['Balanced', 'Rapid fire', 'High velocity', 'Six pellets', 'Pierces armor', 'Short flame', 'Quick', 'Heavy impact', 'Four pellets', 'Quick', 'Heavy', 'High impact', 'Rapid', 'Quick', 'Siege'],
    ['Standard', 'Large', 'Expanded', 'Fast reload', 'Regenerates', 'Large', 'Small', 'Huge', 'Light', 'Large', 'Fast reload', 'Large', 'Huge', 'Large', 'Huge'],
    ['Standard', 'Blast', 'Slow', 'Guided', 'Pierce', 'Chain lightning', 'Burn', 'Poison', 'Fragments', 'Life steal', 'Wind burst', 'Fast', 'Pierce', 'Critical', 'Blast'],
    ['Standard', 'Fast', 'Triple burst', 'Charge then fire', 'Fast', 'Steady', 'Heavy', 'Quick', 'Pulse', 'Double shot', 'Rapid', 'Quick', 'Rapid', 'Slow', 'Rapid'],
    ['Standard', 'Extra shots', 'High velocity', 'Bounce', 'Quiet', 'Focused', 'Extra shots', 'Extra shots', 'Extra shots', 'Long range', 'Extra shots', 'Spiral', 'Extra shots', 'Focused', 'Extra shots'],
    ['Balanced', 'Fast', 'Focus', 'Armor', 'Fast', 'Armor', 'Light', 'Fast', 'Focus', 'Armor', 'Fast', 'Armor', 'Light', 'Fast', 'Armor'],
    ['Grenade', 'Grenade', 'Beam', 'Cannon', 'Rocket', 'Radial', 'Timed mine', 'Spread', 'Beam', 'Mortar', 'Radial', 'Spread', 'Guided', 'Radial', 'Radial'],
    ['Neutral', 'Pierce', 'Healing', 'Burn', 'Pull', 'Slow', 'Lightning', 'Leech', 'Blast', 'Guided', 'Bounce', 'Twin', 'Random arc', 'Healing', 'Pull']
];
function start(practice = false, trial = null) {
    training = practice;
    selectSlot(0);
    stage = room = 0;
    hero = { ...resources(), x: 84, y: 183, hp: 100, ammo: 12, cd: 0, alt: 0, roll: 0, dash: 0, inv: 0, reload: 0, regen: 0, burst: 0, charge: 0, kick: 0 };
    gear = slots.map((_, i) => part(i, 0));
    bag = gear.slice();
    if (practice)
        bag = slots.flatMap((_, i) => names[i].map((_, j) => part(i, j)));
    run = { trial, pet: trial ? 0 : (save.favorite ?? 0), power: 0, recovery: 0, capacity: 0, speed: 0, wave: 1, arena: !trial && !practice && arenaChoice, echo: trial ? null : save.echo, name: knightName, blade: null, gold: 0, kills: 0, damage: 0, time: 0, seed: trial?.key || seed || Math.random().toString(36).slice(2, 9).toUpperCase(), endless };
    beginBond();
    rng = Array.from(run.seed).reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0;
    if (trial)
        stage = trial.floor;
    buildFloor();
    if (trial)
        trialRoute();
    if (run.arena)
        arenaSetup();
    if (!trial && !practice && pendingBlade >= 0) {
        props = rooms[0].props;
        loot = rooms[0].loot;
        hero.x = 79;
        wield(part(12, pendingBlade));
        pendingBlade = -1;
    }
    enter(trial?.kind === 'Rematch' ? 49 : 0);
}
function drop(x, y, price = 0) {
    let p = rollItem();
    return { x, y, p, price };
}
function checkpoint(entry = false) {
    if (run.trial || training || hero.hp <= 0 || (!rooms[room].clear && !entry))
        return;
    save.checkpoint = structuredClone({ rooms, stage, room, hero, gear, bag, run, rng });
    persist();
}
function resume() {
    slot = 0;
    let s = structuredClone(save.checkpoint);
    ({ rooms, stage, room, hero, gear, bag, run, rng } = s);
    training = false;
    endless = run.endless;
    run = { starter: -1, assists: 0, pet: 0, power: 0, recovery: 0, capacity: 0, speed: 0, ...run };
    restoreSave();
    restoreGear();
    selectSlot(0);
    enter(room);
}
function enter(i, side = 0) {
    lastTrade = '';
    room = i;
    mode = 'play';
    held = false;
    let t = rooms[i];
    t.seen = true;
    Object.assign(hero, { x: [79, 561, 320, 320][side], y: [183, 183, 75, 290][side], inv: .85, burst: 0, charge: 0, dash: 0 });
    props = t.props;
    hazards = t.hazards;
    loot = t.loot;
    freePoint(hero);
    for (let p of [...loot, ...t.coins, ...t.supplies])
        if (blockedBody(p.x, p.y))
            safeLoot(p);
    resetRoomArt();
    storm = null;
    linksFX = [];
    postBattle = false;
    shots = [];
    foes = [];
    fx = [];
    shake = ttl = 0;
    if (!training && !t.clear)
        rng = (Array.from(run.seed).reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) + stage * 19937 + i * 997) >>> 0;
    if (training || !t.clear) {
        let boss = t.type === "Boss", count = training ? 3 : boss ? 1 : 3 + min(5, floor(progressAt() * .19 + t.main / 30)) + pick(3) + (t.type === 'Crypt' ? 2 : 0);
        for (let j = 0; j < count; j++) {
            let species = (j + i + stage) % 3, kind = training ? 0 : boss ? atlas[stage % 50].motion : (stage * 5 + species * 3) % 8, hp = training ? 99999 : boss ? bossHealth() : vitality(kind, i);
            let x = training ? 404 : boss ? 444 : 368 + pick(189), y = training ? 105 + j * 80 : boss ? 180 : 72 + pick(222);
            if (!training && !boss)
                for (let trial = 0; trial < 30 && (dist(hero, { x, y }) < 138 || foes.some(e => dist(e, { x, y }) < 26) || blockedBody(x, y)); trial++) {
                    x = 75 + pick(490);
                    y = 75 + pick(215);
                }
            foes.push({ x, y, kind, species, type: morph(stage % 50, species), hp, max: hp, boss, cd: 1 + rand(), flash: 0, slow: 0, burn: 0, r: boss ? 18 : 9, phase: rand() * 6 });
        }
    }
    placeGhost();
    modifyEncounter();
    placeStray();
    fields = [];
    counts = {};
    procTimers = {};
    hero.pulse = 0;
    if (!t.clear || training)
        invoke('enter', hero);
    if (t.clear || i === 0)
        checkpoint(true);
}
function finish(win) {
    if (!training) {
        if (run.trial)
            recordTrial(win);
        else if (win)
            save.echo = null;
        if (!run.trial && !win && !run.arena)
            save.echo = structuredClone({ gear, blade: run.blade });
        const { weaponUses, ...result } = run;
        const boss = foes.find(e => e.boss && e.hp > 0);
        if (boss) {
            const remaining = boss.rage ? boss.hp / (boss.max + boss.firstBar) : (boss.hp + Math.ceil(boss.max * .65)) / (boss.max + Math.ceil(boss.max * .65));
            result.bossAttempt = { name: foeName(boss), rage: !!boss.rage, left: Math.ceil(100 * remaining) };
        }
        initArchive();
        save.history.unshift({ ...result, roomNumber: rooms[room].main + 1, echo: null, floor: stage + 1, win, build: [...(run.blade ? [run.blade.name] : []), ...gear.filter(p => !p.empty).map(label)].join(' / ') });
        rememberRun(save.history[0]);
        save.history = save.history.slice(0, 30);
        if (!run.trial) {
            save.checkpoint = null;
            if (win)
                save.wins++;
        }
        persist();
    }
    mode = win ? 'victory' : 'fallen';
    held = false;
}
function burst(p, color, n = 7, power = 78) {
    for (let i = 0; i < n; i++) {
        let a = random() * tau, v = random() * power;
        fx.push({ x: p.x, y: p.y, vx: cos(a) * v, vy: sin(a) * v, t: .12 + random() * .24, color });
    }
}
function foeName(e) {
    if (!e.boss)
        return creatures[stage % 50].mobs[e.species];
    return e.secret === 1 ? 'Hollow Oracle' : e.secret === 2 ? 'Glass Regent' : bosses[stage % 50];
}
function recordShot(p) {
    if (training)
        return;
    const uses = run.weaponUses ?? (run.weaponUses = {});
    const id = p.empty ? "basic" : p.id;
    const n = uses[id] = (uses[id] || 0) + 1;
    if (!run.favoriteWeapon || n > run.favoriteWeapon.count)
        run.favoriteWeapon = { name: p.empty ? "Basic gun" : p.name, count: n, i: p.i, j: p.j, trophy: p.trophy };
}
function hurt(n, source = 'Dungeon hazard') {
    if (hero.inv > 0 || training)
        return;
    run.lastHit = source;
    healthDamage(n);
    hero.inv = .78;
    invoke("hurt", hero);
    shake = 5;
    burst(hero, red);
    tone(100, .28, 'sawtooth');
}
function hit(e, d, quiet = false, environmental = false, companion = null) {
    if (e.hp <= 0 || e.lock > 0 || !Number.isFinite(d) || d <= 0)
        return;
    if (e.fracture > 0)
        d *= 1.25;
    if (e.elite === 3)
        d *= .65;
    let actual = training ? d : min(e.hp, d);
    if (actual > 0 && !environmental)
        recordContribution(e, companion);
    healthTick(e, -actual, quiet);
    run.damage += actual;
    e.hp = max(0, e.hp - d);
    if (!quiet) {
        e.flash = .075;
        burst(e, white, 3);
    }
    if (!training && !e.hp && e.boss && !e.rage) {
        ragePhase(e);
        return;
    }
    if (training) {
        e.hp = e.max;
        return;
    }
    if (e.hp <= 0) {
        sharedKill(e);
        if (environmental)
            run.environmentKills = (run.environmentKills || 0) + 1;
        if (e.boss) {
            run.lastBoss = foeName(e);
            guardianFall(e);
        }
        run.kills++;
        extraKills(e);
        spill(e);
        spoils(e);
        invoke("kill", e);
        burst(e, atlas[stage % 50].col, 22);
        tone(170, .14);
    }
}
function blast(p, d, r, bad = false) {
    burst(p, gold, 22, 180);
    shake = 3;
    tone(75, .3, 'sawtooth', .05);
    if (bad && dist(p, hero) < r)
        hurt(12, "Exploding barrel");
    for (let e of foes)
        if (dist(p, e) < r)
            hit(e, d, false, bad, p.companion);
}
function projectile(p, a, v, d, opts = {}) {
    const source = opts.bad && !opts.arrow ? foeName(p.species != null ? p : foes.find(e => e.boss) || { boss: true }) : undefined;
    shots.push({ source, path: [], x: p.x, y: p.y, vx: v * cos(a), vy: v * sin(a), d, t: 2, bad: false, used: new Set(), ...opts });
}
function reload() {
    if (run.blade)
        return;
    let z = stats();
    if (!hero.reload && hero.ammo < z.cap) {
        hero.reload = z.reload;
        hero.burst = 0;
        tone(310, .08);
    }
}
function shoot(alt = false, chain = false) {
    let z = stats(), a = angle(hero, mouse), p = { x: hero.x + cos(a) * 12, y: hero.y + sin(a) * 12 };
    if (alt) {
        let source = run.blade || gear[7];
        if (source.empty) {
            msg("Equip a core first");
            return;
        }
        if (hero.alt > 0)
            return;
        if (!consumeStamina(5)) {
            msg("Ultimate needs 5 stamina");
            return;
        }
        invoke("alt", hero);
        hero.alt = 4.5 / (1 + companionBuff('Mystic'));
        if (run.blade)
            unleash(source);
        else
            cast(ultimate(source), hero, { x: clamp(mouse.x, 42, 598), y: clamp(mouse.y, 54, 312) }, source, ultDamage(source));
        msg(ultName(source));
        tone(125, .3, 'sawtooth');
        return;
    }
    if (run.blade) {
        throwKnife(a);
        return;
    }
    if (hero.reload || hero.cd > 0)
        return;
    if (!hero.ammo) {
        reload();
        return;
    }
    if (z.r === 3 && hero.charge < .42)
        return;
    recordShot(gear[0]);
    hero.charge = 0;
    hero.ammo--;
    invoke("fire", hero);
    bonusShot();
    hero.cd = z.delay;
    hero.kick = .09;
    if (z.r === 2) {
        hero.burst = chain ? hero.burst - 1 : 2;
        if (hero.burst)
            hero.cd = .075;
    }
    let n = z.pellets;
    for (let i = 0; i < n; i++) {
        let dir = a + ((i - (n - 1) / 2) * .118 + (random() - .5) * .05) * z.spread + (z.u === 11 ? sin(clock * 20) * .23 : z.k === 12 ? (random() - .5) * .45 : 0);
        projectile(p, dir, z.velocity * (z.a === 11 || z.b === 2 ? 1.4 : 1), z.dmg * (random() < z.crit + (z.a === 13 ? .24 : 0) ? 2 : 1), { ammo: gear[2], siphon: z.leech,
            t: z.b === 5 ? .52 : z.u === 9 ? 4 : 2, blast: [1, 14].includes(z.a) || z.k === 8 || z.b === 7, slow: z.a === 2 || z.k === 5,
            home: z.a === 3 || z.k === 9, pierce: [4, 12].includes(z.a) || z.b === 4 || z.k === 1, arc: z.a === 5 || z.k === 6,
            burn: [6, 7].includes(z.a) || z.k === 3 || z.b === 5, pull: [4, 14].includes(z.k), bounce: z.u === 3 || z.k === 10 ? 3 : 0,
            heal: z.a === 9 || [2, 7, 13].includes(z.k), frag: z.a === 8, gust: z.a === 10, color: hues[(z.k + z.a) % 8] });
    }
    burst(p, gold, 4);
    ejectRound(a);
    shake = max(shake, z.b === 4 ? 4 : 1.3);
    tone(160 + z.b * 9, .11, 'sawtooth', z.u === 4 ? .008 : .035, 42);
}
function bullets(dt) {
    for (let s of shots.slice()) {
        s.t -= dt;
        if (s.blade)
            steerKnife(s, max(.0001, dt));
        trajectory(s, max(dt, .0001));
        if (s.turn) {
            let a = atan2(s.vy, s.vx) + s.turn * dt, v = hypot(s.vx, s.vy);
            s.vx = v * cos(a);
            s.vy = v * sin(a);
        }
        if (s.home && foes.length) {
            let e = foes.reduce((a, b) => dist(s, a) < dist(s, b) ? a : b), a = angle(s, e), v = hypot(s.vx, s.vy);
            s.vx += (cos(a) * v - s.vx) * dt * 6;
            s.vy += (sin(a) * v - s.vy) * dt * 6;
        }
        let steps = max(1, Math.ceil(hypot(s.vx, s.vy) * dt / 6));
        for (let j = 0; j < steps && s.t > 0; j++) {
            let tail = s.path.at(-1);
            if (!tail || dist(s, tail) > 3) {
                s.path.push({ x: s.x, y: s.y });
                if (s.path.length > 24)
                    s.path.shift();
            }
            s.x += s.vx * dt / steps;
            s.y += s.vy * dt / steps;
            if (s.blade && s.returning && dist(s, hero) < 10) {
                s.t = 0;
                break;
            }
            let bx = s.x < 37 || s.x > 603, by = s.y < 49 || s.y > 317;
            if (links(room)[3] === SECRET_ROOM && s.y > 316 && Math.abs(s.x - 320) < 27 && !s.bad && rooms[SECRET_ROOM].hidden) {
                rooms[SECRET_ROOM].hidden = false;
                msg('Secret passage uncovered');
                tone(800);
            }
            if (bx || by) {
                if (s.blade) {
                    s.x = clamp(s.x, 38, 602);
                    s.y = clamp(s.y, 50, 316);
                    returnKnife(s);
                    continue;
                }
                if (s.bounce > 0) {
                    s.bounce--;
                    if (bx)
                        s.vx *= -1;
                    if (by)
                        s.vy *= -1;
                }
                else
                    s.t = 0;
                continue;
            }
            if (!s.returning && rooms[room].walls.some(o => intersects(s.x, s.y, o, 1))) {
                if (s.blade)
                    returnKnife(s);
                else
                    s.t = 0;
                burst(s, muted, 3);
                continue;
            }
            let prop = props.find(o => o.hp > 0 && intersects(s.x, s.y, containerBox(o)));
            if (prop && !s.returning) {
                prop.hp -= s.d;
                if (s.blade)
                    returnKnife(s);
                else
                    s.t = 0;
                burst(prop, gold);
                if (prop.hp <= 0) {
                    destruction(prop);
                }
                ;
                continue;
            }
            if (s.arrow && s.bad) {
                const target = foes.find(e => e.hp > 0 && dist(s, e) < e.r + 3);
                if (target) {
                    hazardStrike(target, 70, 0);
                    s.t = 0;
                }
                else if (Math.abs(hero.x - s.x) < 14 && Math.abs(hero.y - s.y) < 16) {
                    hurt(s.d, 'Trap arrow');
                    s.t = 0;
                }
                continue;
            }
            if (s.bad) {
                if (dist(s, hero) < 10) {
                    hurt(s.d, s.source + ' / projectile');
                    s.t = 0;
                }
                continue;
            }
            for (let e of foes) {
                if (s.pull && dist(s, e) < 95)
                    queueGravity(e, s);
                if (dist(s, e) > e.r + (s.blade ? 9 : 3) || s.used.has(e) || e.hp <= 0)
                    continue;
                s.used.add(e);
                if (s.blade)
                    knifeHit(s, e);
                else
                    hit(e, s.d, false, false, s.companion);
                enchant(s, e);
                if (s.heal || s.siphon)
                    siphon((s.heal ? .85 : 0) + (s.siphon || 0) * .06);
                if (s.slow)
                    e.slow = 2;
                if (s.burn) {
                    e.burn = 2;
                    e.burnOwner = s.companion;
                }
                if (s.gust)
                    burst(e, '#b5fccc', 5);
                if (s.arc)
                    for (let other of foes)
                        if (other !== e && dist(e, other) < 110) {
                            hit(other, s.d * .55, false, false, s.companion);
                            for (let l = 0; l < 12; l++)
                                fx.push({ x: e.x + (other.x - e.x) * l / 12, y: e.y + (other.y - e.y) * l / 12, t: .1, color: blue, vx: 0, vy: 0 });
                        }
                if (s.frag)
                    for (let h = 0; h < 5; h++)
                        projectile(e, h * tau / 5, 220, 4 * powerAt(), { ammo: s.ammo, companion: s.companion, t: .42, resolving: s.resolving, used: new Set([e]) });
                if (!s.pierce) {
                    s.t = 0;
                    break;
                }
            }
        }
        if (s.t <= 0 && s.blast)
            blast(s, s.d * .8, 54);
    }
    resolveGravity(dt);
    shots = shots.filter(s => s.t > 0);
}
function enemies(dt) {
    for (let e of foes) {
        e.flash -= dt;
        e.cd -= dt * (run.trial?.mods & 2 ? 1.4 : 1);
        e.slow -= dt;
        e.burn -= dt;
        if (training || e.hp <= 0)
            continue;
        if (e.lock > 0) {
            e.lock -= dt;
            continue;
        }
        if (e.fracture > 0)
            e.fracture -= dt;
        if (e.poison > 0) {
            e.poison -= dt;
            hit(e, dt * (4 + 18 * (e.venom || 0)) * powerAt(), true, false, e.poisonOwner);
            if (e.poison <= 0)
                e.venom = 0;
        }
        if (e.scorch > 0) {
            e.scorch -= dt;
            hit(e, dt * 25 * powerAt(), true);
        }
        if (e.frozen > 0) {
            e.frozen -= dt;
            continue;
        }
        if (e.burn > 0)
            hit(e, dt * 7 * powerAt(), true, false, e.burnOwner);
        if (e.hp <= 0 || e.lock > 0)
            continue;
        let a = angle(e, hero), d = dist(e, hero), k = e.kind, b = e.boss;
        let v = (b ? 27 : k % 3 === 0 ? 59 : 35) + min(danger(), 30) * 1.7 + rooms[room].main * .14;
        if (b)
            v *= 1.16;
        if (e.rage)
            v *= 1.34;
        if (e.elite === 1)
            v *= 1.5;
        if (e.slow > 0)
            v *= e.boss ? .78 : .35;
        if (!b) {
            if (e.species === 0)
                v *= 1.24;
            if (e.species === 1)
                a += sin(clock * 3 + e.phase) * .9;
            if (e.species === 2 && d < 100)
                v *= .5;
        }
        if (k % 3 !== 0 && d < 135)
            a += 1.75;
        if (k === 3 || k === 6)
            a += sin(clock * 4 + e.phase) * .62;
        if (b && k === 0 && e.cd < .32)
            v *= 2;
        if (!b)
            [a, v] = stalk(e, a, v, d);
        if (b && k === 1 && e.cd < .28) {
            a = angle(e, hero);
            v *= 5;
        }
        if (b && k === 4)
            travel(hero, cos(a + PI) * dt * 18, sin(a + PI) * dt * 18);
        travel(e, v * dt * cos(a), v * dt * sin(a), enemyBox(e));
        if (d < e.r + 7)
            hurt(b ? 19 : 11, foeName(e) + " / contact");
        if (e.cd <= 0) {
            if (b) {
                if (!rareAttack(e))
                    barrage(e);
                e.cd /= (1.18 + min(.32, stage * .007)) * (e.rage ? 1.36 : 1);
                if (e.rage) {
                    const n = e.volley % 2 ? 8 : 6;
                    for (let j = 0; j < n; j++)
                        projectile(e, e.volley * .49 + j * tau / n, 128 + min(72, stage * 2), 13, { bad: true, t: 4, ammo: part(2, 18) });
                }
            }
            else {
                e.cd = (e.elite === 2 ? .58 : 1) * (2.25 + random() * .48) / (1 + min(.55, danger() * .017) + rooms[room].main * .003);
                let count = e.species + 1;
                for (let i = 0; i < count; i++)
                    projectile(e, angle(e, hero) + (i - (count - 1) / 2) * .23, 96 + 7 * k + min(80, stage * 3) + rooms[room].main * .36, 9, { ammo: part(2, (stage * 2 + e.species) % 100), bad: true, t: 4, turn: (stage % 5 - 2) * .09 * (i ? 1 : -1) });
            }
            tone(235, .09, 'triangle', .025);
        }
    }
    foes = foes.filter(e => e.hp > 0);
}
const doors = [{ x: 38, y: 183 }, { x: 602, y: 183 }, { x: 320, y: 50 }, { x: 320, y: 316 }];
function nearDoor() { return links(room).findIndex((l, i) => l !== -1 && !(l === SECRET_ROOM && rooms[SECRET_ROOM].hidden) && dist(doorPoint(i), hero) < 31); }
function nearby() { if (rooms[room].awakened && !rooms[room].clear)
    return; return loot.filter(p => dist(hero, p) < 27).sort((a, b) => dist(hero, a) - dist(hero, b))[0]; }
function interact() {
    if (nearStray()) {
        befriend();
        return;
    }
    if (nearGhost()) {
        talkGhost();
        return;
    }
    let o = nearby();
    if (caseReady() && dist(hero, casePos) < 43 && (!o || dist(hero, casePos) < dist(hero, o))) {
        openCase();
        return;
    }
    if (!o) {
        let station = closeStation();
        if (station)
            offer(station.id);
        return;
    }
    let p = o.p, previous = p.i === 12 ? run.blade : gear[p.i];
    if (!previous?.empty && previous?.id === p.id) {
        msg('Already equipped');
        return;
    }
    if (run.gold < o.price) {
        msg('Need ' + (o.price - run.gold) + ' more gold');
        return;
    }
    run.gold -= o.price;
    loot.splice(loot.indexOf(o), 1);
    if (p.i === 12) {
        wield(p);
        return;
    }
    if (run.blade && p.i < 8) {
        previous = run.blade;
        run.blade = null;
        hero.ammo = 12;
    }
    if (!previous.empty)
        loot.push({ x: o.x, y: o.y, p: previous, price: 0 });
    bag = bag.filter(item => item.i !== p.i);
    bag.push(p);
    if (!save.seen.includes(p.id))
        save.seen.push(p.id);
    selectSlot(p.i);
    equip(p);
    msg(label(p) + ' equipped');
    tone(540, .18, 'triangle', .1, 1080);
    checkpoint();
}
function equip(p) { gear[p.i] = p; hero.ammo = min(hero.ammo, stats().cap); hero.burst = hero.charge = 0; }
function tick(dt) {
    run.time += dt;
    survival(dt);
    let h = hero, z = stats();
    for (let k of ['cd', 'alt', 'roll', 'dash', 'inv', 'kick', 'reload']) {
        let was = h[k];
        h[k] = max(0, was - dt);
        if (k === 'reload' && was && !h.reload) {
            h.ammo = z.cap;
            invoke("reload", h);
            tone(430);
        }
    }
    if (z.m === 4 && (h.regen += dt) > .34) {
        h.ammo = min(z.cap, h.ammo + 1);
        h.regen = 0;
    }
    let dx = +!!keys.KeyD - +!!keys.KeyA, dy = +!!keys.KeyS - +!!keys.KeyW, l = hypot(dx, dy) || 1;
    if (keys.Space && !h.roll && consumeStamina(3)) {
        h.roll = z.roll;
        invoke("roll", h);
        h.dash = .18;
        h.inv = .31;
        h.dx = dx || dy ? dx / l : cos(angle(h, mouse));
        h.dy = dx || dy ? dy / l : sin(angle(h, mouse));
        tone(100, .2, 'triangle', .08, 400);
    }
    let x = h.x + (h.dash ? 390 * h.dx : dx / l * z.speed) * dt, y = h.y + (h.dash ? 390 * h.dy : dy / l * z.speed) * dt;
    let oldX = h.x, oldY = h.y;
    travel(h, x - oldX, y - oldY);
    trackBoots(h.x - oldX, h.y - oldY);
    let moved = hypot(h.x - oldX, h.y - oldY);
    h.walking = moved > .001;
    h.stride = (h.stride || 0) + moved * .127;
    if (held)
        h.charge += dt;
    else
        h.charge = 0;
    if (h.burst || held)
        shoot(false, h.burst > 0);
    for (let j = hazards.length - 1; j >= 0; j--)
        if (hazards[j].expires <= run.time)
            hazards.splice(j, 1);
    for (let o of hazards)
        if ((run.time + o.offset) % 4 > 3 && dist(h, o) < 16)
            hurt(10, (foeName(foes.find(e => e.boss) || { boss: true })) + " / ground attack");
    updateDevices(dt);
    environment(dt);
    updateFriend(dt);
    magic(dt);
    bladeMagic(dt);
    enemies(dt);
    bullets(dt);
    for (let e of foes)
        freePoint(e, enemyBox(e));
    collect(dt);
    collectSupplies(dt);
    for (let p of fx) {
        p.t -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
    }
    fx = fx.filter(p => p.t > 0);
    shake = max(0, shake - dt * 18);
    if (h.hp <= 0 && !useWard()) {
        finish(false);
        return;
    }
    if (!foes.length && !rooms[room].clear)
        clearRoom();
    if (rooms[room].clear && postBattle && !shots.some(s => s.resolving)) {
        postBattle = false;
        checkpoint();
    }
    tickRoomArt(dt);
    throughGate(dx, dy);
}
const gun = forgedGun;
function titleArt() {
    let grad = c.createLinearGradient(0, 0, 0, 285);
    grad.addColorStop(0, '#10122b');
    grad.addColorStop(.5, '#503153');
    grad.addColorStop(.86, '#e06a50');
    grad.addColorStop(1, '#ffbf61');
    rect(0, 0, W, H, grad);
    for (let i = 0; i < 145; i++)
        rect(i * 139 % 640, i * i * 7 % 165, 1 + (i % 9 === 1 ? 1 : 0), 1, i % 3 ? muted : white);
    glow(472, 147, 148, '#ff9b5677');
    disk(472, 147, 74, '#ffb14f');
    disk(472, 144, 71, '#ffda79');
    for (let i = 0; i < 16; i++)
        rect(367 + i * 71 % 173, 110 + i * 13 % 104, 15 + i * 17 % 65, 2 + i % 4, '#ffad5a88');
    for (let j = 0; j < 3; j++)
        for (let x = 0; x < 640; x += 3) {
            let y = 204 + j * 26 + sin(x * .033 + j * 3) * 17 + sin(x * .009) * 23 + sin(x * .095) * 6 + sin(x * 2) * 3;
            rect(x, y, 3, 360 - y, ['#9c4b56', '#663655', '#36243f'][j]);
        }
    function tower(x, y, w) {
        rect(x, y, w, 270 - y, '#261d37');
        for (let j = 0; j < 14; j++)
            rect(x + 2, y + j * 8, w - 3, 1, '#45304b');
        rect(x, y, 3, 270 - y, '#492945');
        for (let j = 0; j < w + 12; j += 2)
            rect(x + w / 2 - j * .5, y - w - 10 + j, j, 3, '#20192f');
        rect(x + w / 2, y - w - 25, 1, 21, ink);
        for (let k = 0; k < 18; k++)
            rect(x + w / 2 + k, y - w - 24 + sin(clock * 4 + k * .25), 1, 5 - k * .13, red);
        for (let j = y + 9; j < 222; j += 23) {
            glow(x + 6, j + 4, 11, '#ff804177');
            rect(x + 5, j, 3, 8, gold);
            rect(x + w - 7, j, 2, 8, '#b46151');
        }
    }
    tower(507, 134, 24);
    tower(557, 114, 31);
    tower(533, 161, 31);
    tower(594, 155, 21);
    tower(488, 182, 18);
    for (let x = 465; x < 640; x += 9)
        rect(x, 209 + (x % 5) * 2, 7, 42, '#261d37');
    for (let x = 0; x < 640; x += 4) {
        let y = 270 + sin(x * .023) * 15 + sin(x * .23) * 3;
        rect(x, y, 4, 360 - y, ink);
        rect(x, y, 4, 3, '#9f5050');
        rect(x, y + 5, 4, 3, '#492941');
        rect(x, y + 10 + sin(x) * 3, 3, 2, '#2d1d32');
    }
    for (let x = 0; x < 325; x += 23) {
        let h = 80 + sin(x) * 23;
        rect(x, 251 - h, 16, h + 35, '#181528');
        rect(x - 3, 247 - h, 22, 8, '#211831');
    }
    knightHD(450, 211 + sin(clock * 3), 101, slots.map((_, i) => part(i, 0)));
    gun(470, 227, -.2, 3, slots.map((_, i) => part(i, [3, 2, 1, 1, 2, 0, 3, 2][i] || 0)));
    for (let i = 0; i < 46; i++)
        rect((i * 71 + clock * 7) % 640, 351 - (clock * 16 + i * 19) % 155, 2, 2, i % 2 ? gold : red);
}
function title() {
    titleArt();
    txt('✦    THE FIFTY VAULTS    ✦', 40, 44, 11, gold);
    for (let j = 6; j >= 0; j--)
        txt('SHELLBOUND', 32, 84 + j, 52, j > 3 ? ink : j ? '#9a412f' : white, 'left', 700);
    rect(39, 120, 282, 1, '#d8784b');
    if (!ready) {
        txt('Loading...', 40, 160);
        return;
    }
    let y = 139;
    if (save.checkpoint) {
        btn(save.checkpoint.run?.arena ? 'CONTINUE  /  WAVE ' + save.checkpoint.run.wave : 'CONTINUE   /   F' + (save.checkpoint.stage + 1) + ' R' + ((save.checkpoint.rooms[save.checkpoint.room].main ?? 0) + 1), 39, y, 186, 26, resume, true);
        y += 30;
    }
    btn('NEW RUN', 39, y, 186, 26, newRun, !save.checkpoint);
    btn('TRAINING GROUNDS', 39, y + 30, 186, 26, () => start(true));
    btn('FIELD INDEX', 39, y + 60, 186, 24, () => openGuide('title'));
    btn('CONTROLS', 39, y + 88, 91, 24, () => { origin = 'title'; mode = 'help'; });
    btn(volume ? 'SOUND  ON' : 'SOUND  OFF', 134, y + 88, 91, 24, () => volume = !volume);
    btn('BOSS ATLAS', 39, y + 116, 186, 24, () => { origin = 'title'; mode = 'atlas'; });
    btn('THE SANCTUARY', 235, y, 151, 26, () => openHall(0));
    btn('COMPANIONS', 235, y + 30, 151, 26, () => openHall(1));
    btn('BOSS REMATCHES', 235, y + 60, 151, 24, () => openHall(2));
    btn('DAILY DESCENT', 235, y + 88, 151, 24, () => openHall(3));
    txt('SHELLBOUND   /   9.1.2', 39, 338, 10, muted);
    txt('FLOORS CLEARED   ' + save.unlocks + ' / 50', 602, 338, 10, gold, 'right');
}
function scenery(f, col) {
    for (let i = 0; i < 38; i++) {
        let x = 42 + (i * 73 + sin(clock + i) * 5) % 549, y = 311 - (i * 19 + clock * (5 + i % 8)) % 248;
        rect(x, y, 1, 2, col + '80');
    }
}
function world() {
    let f = stage % 50, col = training ? blue : atlas[f].col, t = rooms[room];
    rect(0, 0, W, H, ink);
    c.save();
    c.translate(shakeOn ? Math.round((random() - .5) * shake) : 0, shakeOn ? Math.round((random() - .5) * shake) : 0);
    masonry(f);
    if (t.host == null)
        biome(f, col);
    rect(40, 48, 560, 8, '#09091b66');
    for (let x of [80, 230, 410, 560])
        for (let y of [45, 325]) {
            torch(x, y, col);
        }
    if (t.host != null)
        chamberDecor(t);
    else
        scenery(f, col);
    if (!training)
        links(room).forEach((d, i) => {
            if (d === -1)
                return;
            let p = doorPoint(i), side = doorSide(i);
            if (d === SECRET_ROOM && rooms[SECRET_ROOM].hidden) {
                for (let j = 0; j < 6; j++)
                    rect(317 + j % 2 * 3, 315 + j * 3, 4, 3, ink);
                return;
            }
            gate(side, p, t.clear);
            if (i >= 2 || t.type === 'Crypt')
                txt(room >= 50 ? 'RETURN' : rooms[d].type.toUpperCase(), p.x + (side === 0 ? 31 : side === 1 ? -31 : 0), p.y + (side === 2 ? 17 : side === 3 ? -17 : 0), 10, gold, 'center');
        });
    groundDetails(f);
    spectacle();
    drawDevices();
    if (t.host != null)
        chamberFurniture(t);
    else
        for (let o of t.walls)
            drawCover(o, col);
    for (let o of hazards) {
        let n = (run.time + o.offset) % 4;
        seal(o.x, o.y, n, col);
    }
    for (let o of props)
        if (o.hp > 0)
            storage(o);
    drawStations();
    if (caseReady())
        drawCase();
    drawCoins();
    for (let p of t.supplies)
        drawSupply(p);
    for (const f of fields)
        drawDeployable(f);
    if (!t.awakened || t.clear)
        for (let o of loot)
            rarityLight(o);
    const captions = [];
    if (!t.awakened || t.clear)
        for (let o of loot) {
            let color = colors[tier(o.p)];
            glow(o.x, o.y, 30, color + '66');
            let y = o.y + sin(clock * 4) * 3;
            shadow(o.x, o.y + 12, 14);
            gild(o.x - 14, y - 14, 28, 28, color);
            stamp(o.p, o.x - 14, y - 14, 28);
            let caption = o.p.name + (o.price ? '  ' + o.price + 'g' : '');
            let w = min(t.type === "Shop" || t.type === "Secret" ? 90 : 144, caption.length * 6.1);
            const cx = clamp(o.x, w / 2 + 3, 637 - w / 2);
            let cy = o.y + 22;
            for (const offset of [22, 35, -23, 48, -36, 61, -49]) {
                const row = o.y + offset;
                if (row < 45 || row > 323 || captions.some(p => Math.abs(p.x - cx) < (p.w + w) / 2 + 4 && Math.abs(p.y - row) < 12))
                    continue;
                cy = row;
                break;
            }
            captions.push({ x: cx, y: cy, w, caption, color });
        }
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '10px Vault,Pixel,monospace';
    for (const p of captions) {
        c.fillStyle = ink;
        c.fillText(p.caption, p.x, p.y + 1, p.w);
        c.fillStyle = p.color;
        c.fillText(p.caption, p.x, p.y, p.w);
    }
    c.restore();
    for (let e of foes) {
        let s = e.boss ? 4 : 2;
        shadow(e.x, e.y + (e.boss ? 19 : 10), e.boss ? 21 : 12);
        drawRare(e);
        if (!e.boss)
            wildlife(e, f);
        if (e.boss) {
            if (e.rage)
                glow(e.x, e.y, 53 + sin(clock * 8) * 6, '#ff284fbb');
            if (e.secret)
                hiddenArt(e);
            else
                guardian(e, f);
        }
        else if (!training) {
            let y = max(45, e.y - 19);
            rect(e.x - 10, y, 20, 2, ink);
            rect(e.x - 10, y, 20 * clamp(e.hp / e.max, 0, 1), 2, red);
            let level = (e.elite ? ['', 'Rush ', 'Volley ', 'Guard '][e.elite] : '') + 'Lv ' + (1 + floor(danger() * 5));
            txt(level, e.x, y - 5, 8, ink, 'center', 700);
            txt(level, e.x, y - 6, 8, white, 'center', 700);
        }
    }
    fallingGuardian();
    let a = angle(hero, mouse);
    glow(hero.x, hero.y, 95, '#ffeeb322');
    showGhost();
    showStray();
    if (friend && run.pet >= 0)
        drawFollower();
    drawPlayer(a);
    if (hero.reload)
        rect(hero.x - 11, hero.y + 16, 22 * clamp(1 - hero.reload / stats().reload, 0, 1), 2, gold);
    for (const casing of brass)
        if (casing.z > 0)
            drawBrass(casing);
    for (let p of fx)
        if (!p.caption && !p.target) {
            c.fillStyle = p.color;
            c.fillRect(p.x, p.y, 1.5, 1.2);
            c.fillStyle = white;
            c.fillRect(p.x, p.y, .65, .65);
        }
    atmosphere(t);
    drawHeartbeat();
    for (let s of shots)
        s.arrow ? drawArrow(s) : drawBolt(s);
    spellTitle();
    drawFeedback();
    showBondNotice();
    let activeBoss = foes.find(e => e.boss && e.hp > 0);
    if (activeBoss)
        bossMeter(activeBoss, f, col);
    c.restore();
    rect(0, 30, 640, 1, '#886147');
    rect(0, 332, 640, 1, '#554052');
    gild(4, 3, 632, 25, '#c59865');
    meters();
    fitText('[TAB] ' + (run.blade ? run.blade.name + '  /  ' + ultName(run.blade) : (gear[0].empty ? 'Basic gun' : gear[0].name) + '  /  ' + (gear[2].empty ? 'Basic rounds' : gear[2].name)), 14, 346, 220, 11);
    txt('[B] Index     [Esc] Pause', 626, 346, 10, muted, 'right');
    let o = nearby(), i = nearDoor(), d = links(room)[i];
    mid(training ? 'TAB equip   /   T test ability' : t.clear ? run.arena ? '[N] Draft next wave' : run.trial && room === 49 ? 'Exit east to finish' : 'Walk through open gates' : foes.length + (foes.length === 1 ? ' enemy' : ' enemies'), 346, 10, blue);
    if (!storm && !nearGhost() && !nearStray() && o && !(caseReady() && dist(hero, casePos) < dist(hero, o))) {
        compareLoot(o);
        return;
    }
    let station = closeStation();
    let hint = nearStray() ? '[E] Befriend ' + pets[t.stray.id][0] : nearGhost() ? '[E] Talk to ghost' : station ? '[E] ' + station.id : i >= 0 && t.clear && !training ? (room === BOSS_ROOM && shots.some(s => s.resolving) ? 'Dodge the last volley' : 'Walk through   /   ' + (d === -2 ? run.trial ? 'Finish' : stage % 50 === 49 && !endless ? 'Escape' : 'Descend' : rooms[d].type)) : ttl > 0 ? notice : '';
    if (hint && !storm) {
        box(169, 278, 302, 23, ink, gold);
        fitText(hint, 178, 289, 284, 11);
    }
}
function back() {
    if (mode === 'recap') {
        mode = 'hall';
        return;
    }
    if (mode === 'guide') {
        mode = bookOrigin;
        return;
    }
    if (mode === 'deal' || mode === 'draft') {
        mode = 'play';
        return;
    }
    if (mode === 'atlas' && origin === 'guide') {
        mode = 'guide';
        return;
    }
    if (mode === 'knives') {
        mode = 'setup';
        return;
    }
    if (mode === 'case' || mode === 'fortune')
        return;
    if (mode === 'catalog') {
        mode = 'bench';
        return;
    }
    held = false;
    if (mode === 'play')
        mode = 'pause';
    else if (['help', 'codex'].includes(mode))
        mode = origin;
    else if (['bench', 'pause'].includes(mode))
        mode = 'play';
    else
        mode = 'title';
}
function menu() {
    if (mode === 'title') {
        if (ready)
            for (let i = 0; i < 12; i++)
                if (!save.seen.includes(i + ':0'))
                    save.seen.push(i + ':0');
        title();
        return;
    }
    if (mode === 'play') {
        world();
        return;
    }
    if (mode === 'fortune') {
        fortuneScreen();
        return;
    }
    if (mode === 'case') {
        caseScreen();
        return;
    }
    backdrop();
    if (mode === 'hall') {
        hallScreen();
        return;
    }
    if (mode === 'guide') {
        guide();
        return;
    }
    if (mode === 'deal') {
        dealScreen();
        return;
    }
    if (mode === 'draft') {
        draftScreen();
        return;
    }
    const headings = { atlas: 'Boss atlas', pause: 'Paused', bench: 'Equipment', catalog: 'Training arsenal', setup: 'New run', knives: 'Armory', victory: 'The vault is open', fallen: 'Death recap', recap: 'Death recap', codex: 'Part codex', help: 'Controls' };
    txt('SHELLBOUND   /   ' + (mode === 'victory' && run?.trial ? 'Challenge complete' : headings[mode]), 25, 25, 17, gold, 'left', 700);
    btn(['victory', 'fallen'].includes(mode) ? 'TITLE' : 'ESC  Back', 532, 13, 84, 24, back);
    rect(25, 46, 590, 1, '#5b475c');
    if (mode === 'recap') {
        deathRecap(save.history[logIndex]);
        return;
    }
    if (mode === 'knives') {
        bladePicker();
        return;
    }
    if (mode === 'atlas') {
        gallery();
        return;
    }
    if (mode === 'setup') {
        mid('Choose your descent', 83, 22);
        ['CAMPAIGN', 'ENDLESS', 'ARENA'].forEach((s, i) => btn(s, 161 + i * 107, 115, 104, 30, () => { arenaChoice = i === 2; endless = i === 1; }, arenaChoice ? i === 2 : endless ? i === 1 : i === 0));
        mid(arenaChoice ? 'Survive waves. Draft upgrades. Face a boss every fifth wave.' : endless ? 'Loop through harder floors until you fall.' : 'Defeat fifty guardians and escape the vault.', 166, 12, muted);
        if (pendingBlade >= 0)
            btn(blades[pendingBlade].name + '   /   Change blade', 211, 313, 218, 24, openKnives);
        mid(save.checkpoint ? 'Starting replaces your previous checkpoint.' : 'WASD move   ·   Aim and hold left click   ·   E interact', 256, 11, muted);
        btn('ENTER THE VAULT', 211, 270, 218, 35, beginDescent, true);
    }
    else if (mode === 'pause') {
        mid('Seed   ' + run.seed + '    /    ' + (training ? 'Training' : run.trial ? run.trial.kind : run.arena ? 'Arena' : endless ? 'Endless' : 'Campaign'), 72, 14);
        btn('RESUME', 210, 94, 220, 25, back, true);
        btn('EQUIPMENT', 210, 124, 220, 25, () => mode = 'bench');
        btn('FIELD INDEX    [B]', 210, 154, 220, 25, () => openGuide('pause'));
        btn('CONTROLS', 210, 184, 220, 25, () => { origin = 'pause'; mode = 'help'; });
        btn('Sound ' + (volume ? 'ON' : 'OFF'), 210, 214, 108, 25, () => volume = !volume);
        btn('Shake ' + (shakeOn ? 'ON' : 'OFF'), 322, 214, 108, 25, () => shakeOn = !shakeOn);
        btn('RETURN TO TITLE', 210, 253, 220, 25, () => { if (run.trial) {
            recordTrial(false);
            persist();
        }
        else if (!training && rooms[room].clear)
            checkpoint(); mode = 'title'; });
        if (!training)
            mid('Streak ' + (run.streak || 0) + '   /   Best ' + (run.best || 0) + '   /   Power ' + (run.temper || 0) + '/5   /   Armor ' + (run.plate || 0) + '/4   /   Study ' + (run.study || 0) + '/4' + (run.ward ? '   /   Ward ready' : ''), 325, 11, gold);
        mid(run.trial ? 'Leaving ends the challenge. Your campaign save is safe.' : training ? 'Training builds are temporary.' : 'Progress saves after each cleared room.', 303, 11, muted);
    }
    else if (mode === 'bench') {
        loadout();
    }
    else if (mode === 'catalog' || mode === 'codex') {
        arsenal(mode === 'codex');
    }
    else if (mode === 'help') {
        let lines = ['WASD|Move', 'Mouse  /  Left click|Aim  /  Hold to fire', 'Right click|Core or blade ult   /   5 stamina', 'R  /  Space|Reload  /  Roll for 3 stamina', 'E|Take or buy gear. Walk through gates.', 'Tab  /  B|Equipment  /  Field Index', 'Esc|Pause or go back'];
        lines.forEach((l, i) => { let [a, b] = l.split('|'); txt(a, 115, 79 + i * 28, 13, gold); txt(b, 289, 79 + i * 28, 13); });
        mid('Dodge rising spikes, arrow plates and lasers. Stone blocks shots.', 290, 12);
        mid('Loose coins give 1 gold each. Bags show their value.', 314, 12, red);
    }
    else {
        summary(save.history[0]);
        btn(run.trial ? 'MAIN MENU' : 'NEW RUN', 220, mode === 'fallen' ? 312 : 280, 200, 30, run.trial ? back : newRun, true);
    }
}
function deathRecap(h) {
    const place = h.arena ? 'Wave ' + h.wave : 'Floor ' + h.floor + '   /   Room ' + h.roomNumber;
    fitText(h.name + '   /   ' + (h.trial ? h.trial.kind + '   /   ' : '') + place, 26, 63, 360, 12, blue);
    txt(floor(h.time / 60) + 'm ' + floor(h.time % 60) + 's   /   ' + h.seed, 613, 63, 11, muted, 'right');
    box(25, 79, 590, 43, '#301b2b', '#934657');
    txt('FATAL HIT', 39, 101, 11, red);
    fitText(h.lastHit || 'Dungeon hazard', 143, 101, 453, 17);
    const stats = [['KILLS', h.kills], ['ENV. KILLS', h.environmentKills || 0], ['DAMAGE', floor(h.damage)], ['GOLD', h.gold], ['BEST STREAK', h.best || 0]];
    stats.forEach(([k, v], i) => {
        const x = 25 + i * 119;
        box(x, 129, 114, 48);
        txt(k, x + 57, 142, 10, muted, 'center');
        txt(v, x + 57, 162, 15, i === 1 ? blue : gold, 'center');
    });
    const w = h.favoriteWeapon, b = h.bossAttempt;
    box(25, 184, 292, 64);
    box(323, 184, 292, 64);
    if (w)
        stamp(w.trophy != null ? trophy(w.trophy) : part(w.i, w.j), 33, 192, 48);
    txt('FAVORITE WEAPON', w ? 88 : 39, 198, 10, blue);
    fitText(w ? w.name : 'No attacks fired', w ? 88 : 39, 217, 218, 13);
    if (w)
        txt(w.count + (w.i === 12 ? ' throw' : ' shot') + (w.count === 1 ? '' : 's'), 88, 235, 10, muted);
    txt(b ? 'BOSS ATTEMPT' : 'LAST BOSS', 336, 198, 10, blue);
    fitText(b ? b.name : h.lastBoss || 'No boss reached', 336, 217, 262, 13);
    if (b || h.lastBoss)
        txt(b ? (b.rage ? 'Rage' : 'Phase 1') + '   /   ' + b.left + '% total HP left' : 'Defeated', 336, 235, 10, b ? red : gold);
    const items = h.build.split(' / ');
    for (let i = 0; i < 3; i++)
        fitText(items.slice(i * 5, i * 5 + 5).join('  /  '), 26, 264 + i * 14, 588, 10, muted);
}
function summary(h) {
    if (!h.win) {
        deathRecap(h);
        return;
    }
    mid(h.name || 'Knight', 62, 13, blue);
    mid(h.trial ? h.trial.kind + '   /   ' + (h.win ? 'Victory' : 'Fallen') : h.arena ? 'Arena   /   Wave ' + h.wave : (h.win ? 'Escaped' : h.endless ? 'Endless' : 'Defeated') + '   /   Floor ' + h.floor, 90, 22);
    mid('Seed   ' + h.seed + '   ·   ' + floor(h.time) + ' seconds', 125, 13, muted);
    mid(h.kills + ' kills   /   ' + floor(h.damage) + ' damage   /   ' + h.gold + ' gold', 160, 14, gold);
    mid('Best perfect streak   ' + (h.best || 0) + (h.trial ? '    /    ' + h.time.toFixed(2) + ' s' : ''), 179, 10, blue);
    let p = h.build.split(' / ');
    for (let i = 0; i < 4; i++)
        fitText(p.slice(i * 3, i * 3 + 3).join('  /  '), 65, 192 + i * 20, 510, 12);
}
function create() {
    tex = this.textures.createCanvas('viewport', 1280, 720);
    c = tex.getContext();
    c.scale(2, 2);
    c.imageSmoothingEnabled = false;
    this.add.image(0, 0, 'viewport').setOrigin(0);
    canvas = this.game.canvas;
    createSetupFields();
    load();
    function move(e) { let r = canvas.getBoundingClientRect(); mouse = { x: (e.clientX - r.left) * 640 / r.width, y: (e.clientY - r.top) * 360 / r.height }; }
    canvas.onpointermove = move;
    canvas.oncontextmenu = e => e.preventDefault();
    canvas.onpointerdown = e => {
        move(e);
        if (!audio)
            audio = new AudioContext();
        if (audio.state === 'suspended')
            audio.resume();
        if (mode === 'play') {
            if (e.button === 2)
                shoot(true);
            else if (!e.button)
                held = true;
        }
        else if (!e.button) {
            buttons = [];
            menu();
            let f = buttons.pop();
            if (f) {
                tone(530, .05);
                f();
            }
        }
    };
    window.onpointerup = e => { if (!e.button)
        held = false; };
    window.onblur = () => { held = false; keys = {}; if (mode === 'play')
        mode = 'pause'; };
    window.onkeyup = e => keys[e.code] = false;
    window.onkeydown = e => {
        if (mode === "setup" && e.code === "Tab") {
            e.preventDefault();
            nameField.focus();
            return;
        }
        let k = e.code;
        if (['Tab', 'Space', 'Escape'].includes(k))
            e.preventDefault();
        if (e.repeat)
            return;
        keys[k] = true;
        if (mode === 'hall' && hallTab === 1 && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) {
            e.preventDefault();
            buddy = (buddy + ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 })[k] + pets.length) % pets.length;
        }
        else if (mode === 'guide' && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) {
            e.preventDefault();
            if (k === 'ArrowLeft' || k === 'ArrowRight') {
                chapter = (chapter + chapters.length + (k === 'ArrowLeft' ? -1 : 1)) % chapters.length;
                leaf = 0;
            }
            else {
                let n = chapters[chapter][1].length;
                leaf = (leaf + n + (k === 'ArrowUp' ? -1 : 1)) % n;
            }
        }
        else if (k === 'Escape' && mode !== 'title')
            back();
        else if (k === 'KeyB' && mode === 'guide')
            back();
        else if (k === 'KeyB' && ['play', 'pause', 'title', 'bench'].includes(mode))
            openGuide(mode);
        else if (k === 'KeyN' && mode === 'play' && run.arena && rooms[room].clear)
            startDraft();
        else if (k === 'Tab' && ['play', 'bench', 'catalog'].includes(mode)) {
            mode = mode === 'play' ? 'bench' : 'play';
            held = false;
        }
        else if (mode === 'play') {
            if (training && k === 'KeyT') {
                let p = gear[slot], a = signature(p);
                if (a.disabled) {
                    msg(a.text);
                    return;
                }
                cast(a, hero, mouse, p);
                msg(p.name + '   /   ' + elements[a.element] + ' ' + paths[a.form]);
            }
            if (k === 'KeyR')
                reload();
            if (k === 'KeyE')
                interact();
        }
    };
}
function update(time, delta) {
    let dt = min(delta * .001, .04);
    clock += dt;
    ttl -= dt;
    if (mode === 'fortune')
        advanceFortune();
    else if (mode === 'case' && clock - caseStart >= 3.6)
        finishCase();
    else if (mode === 'play')
        tick(dt);
    buttons = [];
    menu();
    positionSetup();
    let { x, y } = mouse;
    rect(x - 6, y, 13, 1, white);
    rect(x, y - 6, 1, 13, white);
    rect(x - 1, y - 1, 3, 3, red);
    tex.refresh();
}
Promise.all([document.fonts.load('700 20px Pixel'), document.fonts.load('10px Vault')]).finally(() => new Phaser.Game({ type: Phaser.AUTO, width: 1280, height: 720, pixelArt: true, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, fps: { target: 144 }, scene: { create, update }, audio: { noAudio: true } }));
