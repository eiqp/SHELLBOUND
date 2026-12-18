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
function load() {
    try {
        save = JSON.parse(localStorage.getItem('shell-v1')) || save;
    }
    catch { }
    try {
        let req = indexedDB.open('shellbound', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('game');
        req.onerror = () => ready = true;
        req.onsuccess = () => {
            db = req.result;
            let q = db.transaction('game').objectStore('game').get('save');
            q.onsuccess = () => { if (q.result && (q.result.revision || 0) >= (save.revision || 0))
                save = q.result; ready = true; };
            q.onerror = () => ready = true;
        };
    }
    catch {
        ready = true;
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
    c.font = weight + ' ' + size + 'px Pixel,monospace';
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
                    box(2, 1, 22, h + 6, ink, dark);
                    rect(11, 3, 3, h, col + '80');
                    rect(7, 6, 11, 2, col + '80');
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
                    rune(f, 8, 3, 1, col + '88');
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
    let piles = (_a = rooms[room]).coins ?? (_a.coins = []), amount = 3 + pick(5) + (e.boss ? 30 : 0);
    for (let j = 0; j < (e.boss ? 5 : 1); j++) {
        let a = e.phase + j * tau / 5;
        let p = { x: clamp(e.x + cos(a) * (e.boss ? 25 : 4), 49, 591), y: clamp(e.y + sin(a) * (e.boss ? 25 : 4), 62, 303), age: 0, value: j ? 6 : amount - (e.boss ? 24 : 0) };
        for (let o of props)
            if (o.hp > 0 && dist(o, p) < 21)
                p.x = o.x + (p.x < o.x ? -22 : 22);
        piles.push(p);
    }
}
function collect(dt) {
    let piles = rooms[room].coins ?? [], total = 0;
    for (let j = piles.length - 1; j >= 0; j--) {
        let p = piles[j];
        p.age += dt;
        if (p.age > .18 && dist(hero, p) < 18) {
            total += p.value;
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
const triggers = ['Every sixth shot', 'On reload', 'On dodge', 'On secondary', 'On coin pickup', 'When hit', 'On kill', 'Every eighth hit', 'On room entry', 'Every 7 seconds'];
const paths = ['seeker', 'ricochet fan', 'returning axe', 'orbiting saw', 'falling spears', 'crossfire', 'spiral', 'piercing lance', 'reverse wave', 'twin helix', 'sentry', 'scatter mine'];
const elements = ['frost', 'ember', 'siphon', 'shock', 'gravity', 'knockback', 'venom', 'silence', 'shatter', 'ward'];
function signature(p) {
    let event = (p.cut + p.i * 3) % 10, element = (p.family + event * 3 + p.i * 2) % 10, form = (p.i + element * 5 + event * 7) % 12;
    return { event, element, form, text: triggers[event] + ' • ' + elements[element] + ' ' + paths[form] };
}
let procTimers = {}, counts = {}, fields = [];
function invoke(event, point) {
    if (!hero || hero.hp <= 0)
        return;
    let id = events.indexOf(event), n = counts[event] = (counts[event] || 0) + 1;
    if ((id === 0 && n % 6) || (id === 7 && n % 8))
        return;
    for (let p of gear) {
        let a = signature(p);
        if (a.event !== id || (procTimers[p.id] || 0) > run.time)
            continue;
        procTimers[p.id] = run.time + (id === 5 ? .7 : 1.35);
        let target = foes.filter(e => e.hp > 0).sort((a, b) => dist(point, a) - dist(point, b))[0] || mouse;
        cast(a, point, target, p);
    }
}
function cast({ form, element }, point, target, p) {
    let origin = { x: point.x, y: point.y }, dir = angle(point, target), damage = 10 + stage * .62;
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
        else if (f.cd <= 0 && target) {
            projectile(f, angle(f, target), 260, f.damage, f.opts);
            f.cd = .79;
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
            break;
        case 2:
            siphon(1.2);
            break;
        case 3:
            for (let u of foes)
                if (u !== e && dist(u, e) < 105)
                    hit(u, s.d * .6);
            break;
        case 4:
            if (!training)
                for (let u of foes)
                    if (dist(u, e) < 150) {
                        u.x += (e.x - u.x) * .47;
                        u.y += (e.y - u.y) * .47;
                    }
            break;
        case 5:
            if (!training) {
                let a = angle(hero, e);
                e.x = clamp(e.x + cos(a) * 36, 48, 592);
                e.y = clamp(e.y + sin(a) * 36, 58, 304);
            }
            break;
        case 6:
            e.poison = 4;
            break;
        case 7:
            e.cd = max(e.cd, 1.6);
            break;
        case 8:
            for (let j = 0; j < 5; j++)
                projectile(e, tau * j / 5, 185, 6, { relic: true, t: .34, used: new Set([e]), ammo: s.ammo });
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
        branch(55 + j, 10 * j + 5 + pick(4), 3);
    }
    branch(SECRET_ROOM, 1 + 10 * pick(5), 3);
    rooms[SECRET_ROOM].hidden = true;
    for (let i = 0; i < rooms.length; i++) {
        let t = rooms[i];
        t.pattern = pick(4);
        if (training)
            continue;
        if (t.clear)
            for (let j = 0; j < 3; j++)
                t.loot.push(drop(195 + j * 125, 183, i === SECRET_ROOM ? 0 : 20 + pick(24) + min(160, stage * 4)));
        let rare = (i < 49 || t.type === 'Crypt') && rand() < (t.type === 'Crypt' ? .16 : .045) ? pick(6) : -1;
        for (let j = 0; j < 6; j++) {
            let golden = j === rare;
            let x = 124 + (j % 3) * 166 + pick(61), y = 83 + floor(j / 3) * 169 + pick(22) + (j < 3 ? 1 : -1) * (t.pattern === j % 3 ? 35 : 0);
            // Keep the central aisle and both branch landings open.
            if (Math.abs(x - 320) < 33)
                x = x < 320 ? 276 : 364;
            t.props.push({ x, y, golden, barrel: !golden && pick(2), hp: golden ? 45 : 22 });
        }
        if (!t.clear)
            for (let j = 0; j < min(7, 1 + floor(t.main / 16) + floor(stage / 4) + (t.type === 'Crypt' ? 1 : 0)); j++)
                t.hazards.push({ x: 150 + pick(340), y: 96 + pick(160), offset: rand() * 4 });
    }
}
function links(i) { return rooms[i].exits; }
function danger(i = room) { return min(stage, 75) + rooms[i].main / 49 + (rooms[i].type === 'Crypt' ? 1 : 0); }
function vitality(kind, i) {
    return Math.round(3 * (34 + stage * 3 + kind * 2) * (1 + rooms[i].main / 125) * (rooms[i].type === 'Crypt' ? 1.25 : 1));
}
function resources() {
    return { hunger: 10, stamina: 10, rest: 0, starve: 0, healing: 0, wounds: 0 };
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
}
function drainHunger(amount) {
    if (training)
        return;
    hero.hunger = max(0, hero.hunger - amount);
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
        h.stamina = min(10, h.stamina + dt * (h.hunger <= 0 ? .65 : h.hunger < 3 ? 1 : 1.5));
    if (!training && !rooms[room].clear) {
        drainHunger(dt * (1 + min(.5, stage * .012)) / 40);
        if (!h.hunger) {
            h.starve += dt;
            if (h.starve >= 12) {
                h.starve -= 12;
                h.hp -= 5;
                burst(h, red);
                msg('Starving   /   Find food');
            }
        }
    }
}
function siphon(amount) {
    if (hero.hp <= 0 || hero.hp >= 100 || !hero.hunger || training)
        return;
    hero.healing += amount;
    if (hero.healing >= 5) {
        hero.healing -= 5;
        hero.hp = min(100, hero.hp + 5);
    }
}
function healthDamage(n) {
    // Accumulate armor rounding across hits but only break half hearts.
    let amount = (n / 8) * stats().armor * (1 + .35 * stats().curse) * (1 + min(.65, danger() * .013));
    let raw = amount + hero.wounds, halves = max(1, floor(raw));
    hero.wounds = max(0, raw - halves);
    hero.hp = max(0, hero.hp - halves * 5);
}
function supply(pos, kind, value = 1) {
    let p = { x: clamp(pos.x, 52, 588), y: clamp(pos.y, 65, 300), kind, value, age: 0 };
    for (let o of props)
        if (o.hp > 0 && dist(o, p) < 23)
            p.x = o.x + (p.x < o.x ? -24 : 24);
    if (kind === 'coins')
        rooms[room].coins.push({ ...p, bag: value >= 15 });
    else
        rooms[room].supplies.push(p);
}
function spoils(e) {
    if (e.boss) {
        supply({ x: e.x, y: e.y + 19 }, 'food', 3);
        return;
    }
    if (rand() < .065)
        supply({ x: e.x - 12, y: e.y }, 'food');
    if (rand() < .012)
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
            loot.push(item);
        }
        else if (r < .65)
            supply(o, 'heart');
        else if (r < .83)
            supply(o, 'coins', 25 + pick(26));
        else
            supply(o, 'food', 4);
    }
    else if (r < .04)
        supply(o, 'food');
    else if (r < .12)
        supply(o, 'coins', 2 + pick(5));
    else if (r < .125)
        supply(o, 'heart');
}
function collectSupplies(dt) {
    let pile = rooms[room].supplies, changed = false;
    for (let i = pile.length - 1; i >= 0; i--) {
        let p = pile[i];
        p.age += dt;
        if (p.age < .14 || dist(hero, p) > 19)
            continue;
        let heart = p.kind === 'heart', text = '';
        if (heart) {
            if (hero.hp >= 100 || hero.hp <= 0)
                continue;
            text = hero.hp === 95 ? '+1/2 HEART' : '+1 HEART';
            hero.hp = min(100, hero.hp + 10);
        }
        else {
            if (hero.hunger >= 10)
                continue;
            let gain = min(10 - hero.hunger, p.value);
            hero.hunger = min(10, hero.hunger + p.value);
            hero.starve = 0;
            text = hero.hunger === 10 ? 'FULL' : '+' + Number(gain.toFixed(1)) + ' FOOD';
        }
        pile.splice(i, 1);
        changed = true;
        tone(heart ? 570 : 390, .22, 'triangle', .08, 920);
        burst(p, heart ? red : gold, 8);
        fx.push({ x: hero.x, y: hero.y - 25, vx: 0, vy: -18, t: .85, caption: text });
    }
    if (changed && rooms[room].clear)
        checkpoint();
}
function throughGate(dx, dy) {
    if (training || !rooms[room].clear)
        return;
    let i = nearDoor();
    if (i < 0 || dist(hero, doors[i]) > 16 || [-dx, dx, -dy, dy][i] <= 0)
        return;
    if (room === BOSS_ROOM && shots.some(s => s.resolving))
        return;
    let dest = links(room)[i];
    if (dest === -2) {
        if (stage % 50 === 49 && !endless) {
            finish(true);
            return;
        }
        stage++;
        buildFloor();
        enter(0);
    }
    else
        enter(dest, i ^ 1);
}
function clearRoom() {
    const t = rooms[room];
    t.clear = true;
    loot.push(drop(320, 183));
    if (t.type === 'Boss') {
        postBattle = shots.length > 0;
        for (let shot of shots)
            shot.resolving = true;
        save.unlocks = max(save.unlocks, min(10, stage + 1));
        loot.push(drop(390, 183));
    }
    if (t.type === 'Crypt' || t.type === 'Boss') {
        // Bank a heart on the ground if the knight is already at full health.
        if (hero.hp === 100)
            supply({ x: 254, y: 183 }, 'heart');
        else {
            hero.hp = min(100, hero.hp + 10);
            burst(hero, red, 12);
        }
    }
    msg(t.type === 'Boss' ? 'Guardian defeated   /   East gate' : t.type === 'Crypt' ? 'Crypt cleared   /   +1 heart' : 'Room clear   /   Walk through a gate');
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
    for (let x of [113, 211, 305, 401, 536, 583]) {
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
    header(11, 106, 'HEALTH', h.hp / 10 + '/10', '#ff7a88');
    for (let j = 0; j < 10; j++)
        lifeIcon(Math.round(22 + j * 19.4) / 2, 17, clamp(h.hp / 5 - j * 2, 0, 2));
    header(120, 204, 'FOOD', Math.ceil(h.hunger) + '/10', '#ffb463');
    segments(120, 85, 10, h.hunger, h.hunger < 3 ? red : '#ed9237', '#ffd484');
    header(218, 298, 'STAMINA', floor(h.stamina) + '/10', blue);
    segments(218, 81, 10, h.stamina, h.stamina >= 3 ? '#43cbc8' : '#956fb3', '#aafaf2');
    const cap = z.cap, units = cap <= 32 ? cap : 20;
    header(312, 394, h.reload ? 'RELOAD' : 'AMMO', h.ammo + '/' + cap, gold);
    segments(312, 83, units, (h.reload ? 1 - h.reload / z.reload : h.ammo / cap) * units, h.reload ? muted : gold, white);
    fitText(training ? 'TRAINING GROUNDS' : floors[stage % 50], 408, 10, 121, 10, training ? blue : atlas[stage % 50].col);
    fitText(training ? floor(run.damage) + ' DAMAGE' : 'F' + (stage + 1) + '   /   ' + (t.main + 1) + ' of 50   ' + t.type, 408, 21, 121, 9, white);
    txt('GOLD', 559, 10, 9, gold, 'center', 700);
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 10px Pixel,monospace';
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
    let col = p.kind === 'heart' ? red : p.kind === 'coins' ? gold : '#9ce877';
    shadow(x, p.y + 7, 8);
    glow(x, y, 20, col + '66');
    if (p.value > 1) {
        box(x - 7, y - 3, 15, 11, ink, col);
        rect(x - 5, y - 6, 11, 4, '#b17345');
        rect(x - 3, y - 8, 7, 2, gold);
        if (p.kind === 'coins') {
            coin(x, y + 2, 3);
            return;
        }
    }
    if (p.kind === 'heart') {
        lifeIcon(x - 8, y - 7, 2, 2);
        return;
    }
    rect(x - 1, y - 7, 2, 6, '#c58446');
    rect(x + 1, y - 6, 5, 2, '#94ff96');
    rect(x - 5, y - 2, 11, 7, '#64b948');
    rect(x - 4, y - 3, 8, 10, '#91d954');
    rect(x - 3, y - 1, 2, 2, white);
    rect(x - 3, y + 5, 7, 2, '#528b40');
}
function floorMap() {
    if (training) {
        mid('Training Grounds', 180, 18);
        return;
    }
    const t = rooms[room];
    mid('Floor ' + (stage + 1) + '   /   ' + floors[stage % 50] + '   /   Room ' + (t.main + 1) + ' of 50', 62, 13, gold);
    for (let j = 0; j < 50; j++) {
        let row = floor(j / 10), k = j % 10, x = 66 + (row % 2 ? 9 - k : k) * 56, y = 96 + row * 46;
        if (k < 9)
            rect(x + (row % 2 ? -56 : 0), y, 56, 1, '#806486');
        else if (j < 49)
            rect(x, y, 1, 46, '#806486');
        for (let side of [2, 3]) {
            let id = links(j)[side];
            if (id < 0 || rooms[id].hidden)
                continue;
            let branch = rooms[id], col = branch.type === 'Shop' ? gold : branch.type === 'Crypt' ? red : blue;
            let off = side === 2 ? -14 : 14;
            let bx = x + (side === 2 ? -10 : 10);
            box(bx - 7, y + off - 6, 15, 12, room === id ? col : ink, col);
            txt(branch.type === 'Secret' ? '?' : branch.type[0], bx, y + off, 9, room === id ? ink : col, 'center');
        }
    }
    for (let j = 0; j < 50; j++) {
        let row = floor(j / 10), x = 66 + (row % 2 ? 9 - j % 10 : j % 10) * 56, y = 96 + row * 46;
        let r = rooms[j], active = room === j;
        box(x - 17, y - 8, 34, 16, active ? gold : r.clear ? '#193943' : panel, active ? gold : r.clear ? blue : j === 49 ? red : '#5a526d');
        txt(j === 49 ? 'BOSS' : j + 1, x, y, 10, active ? ink : r.clear ? blue : white, 'center');
    }
    mid('S   Shop       C   Crypt       ?   Secret       Gold   You       Blue   Cleared', 312, 10);
    mid('Walk east to advance. Use the north and south gates for side rooms.', 333, 10, muted);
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
    const f = stage % 50, { score } = creatures[f], q = e.volley || 0, move = score[q % score.length], a = angle(e, hero), v = 112 + f, side = q % 2 ? 1 : -1;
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
        case 3:
            if (e.cd < .42) {
                a = angle(e, hero);
                v *= 2.1;
            }
            break;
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
        if (kick > .62) {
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
    gear = gear.map(p => part(p.i, p.j));
    bag = bag.map(p => part(p.i, p.j));
    for (let t of rooms)
        for (let o of t.loot)
            o.p = part(o.p.i, o.p.j);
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
    c.font = '700 ' + size + 'px Pixel,monospace';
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
    fitText(styles[p.family].toUpperCase() + '   /   ' + slots[slot] + '   #' + (p.j + 1), 425, 175, 188, 11, a);
    fitText(p.name, 425, 194, 188, 16);
    fitText(property(p), 425, 211, 188, 11, blue);
    let ability = signature(p);
    fitText(triggers[ability.event].toUpperCase(), 425, 228, 188, 10, gold);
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
    fitText(p.curse ? 'Curse   +35% damage dealt & taken' : book ? (save.seen.includes(p.id) ? 'Discovered' : 'Undiscovered') : gear[slot].id === p.id ? 'Equipped' : 'Click to equip', 425, 319, 190, 11, p.curse ? red : gold);
    txt(book ? save.seen.length + ' / 1,200 discovered   ·   Blue marks show collected gear' : 'Hover to preview   /   Click to equip   /   TAB to return', 128, 345, 10, muted);
}
const schoolEffects = ['Steady aim', 'Power', 'Velocity', 'Reload', 'Capacity', 'Fire rate', 'Critical', 'Dodge', 'Siphon', 'Strafe'];
function stats(g = gear) {
    let z = basicStats(g), [helm, plate, legs, boots] = g.slice(8);
    let mods = Array(10).fill(0);
    for (let p of g)
        mods[p.family] += p.j === 0 ? 0 : 1 + p.cut * .08;
    let [aim, power, flight, load, capacity, rate, crit, dodge, leech, stride] = mods;
    z.spread *= 1 / (1 + .12 * aim);
    z.dmg *= 1 + .085 * power + g[0].j * .002 + g[2].j * .001;
    z.velocity *= 1 + .08 * flight + g[4].j * .001;
    z.reload /= 1 + .08 * load + g[1].j * .002;
    z.cap += Math.ceil(capacity * 2);
    z.delay /= 1 + .045 * rate + g[3].j * .001;
    z.armor *= 1 - (8 + plate.q + plate.family) * .01;
    z.speed += 6 + 2 * boots.q + boots.family + Math.round(4 * stride) + floor(g[5].j / 10);
    z.dmg *= 1 + g[7].j * .002;
    if (z.k === 11)
        z.pellets++;
    return { ...z, crit: min(.65, .01 * (helm.q + 2 + helm.family % 4 + crit * 3)), roll: 1 / (1 + (5 + legs.q + legs.family) * .01 + dodge * .08), leech, altDmg: 1 + g[6].j * .005 };
}
function drawBolt(s, preview = false) {
    const p = s.ammo || part(2, s.bad ? 81 : 55), f = p.family, q = p.q, a = '#' + pigments[f], h = '#' + trims[f], trail = s.path || [];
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
        ['HP per hit', ([2, 7, 13].includes(z.k) || z.a === 9 ? .85 : 0) + z.leech * .06],
        ['Secondary damage', (32 + z.v * 3) * z.altDmg],
        ['Secondary cooldown', 4.5 - z.v * .075, 's', true]
    ];
}
function swapRows(p) {
    const next = gear.slice();
    next[p.i] = p;
    const before = swapMetrics(gear), after = swapMetrics(next);
    const primary = [0, 3, 0, 2, 1, 6, 12, 0, 5, 7, 8, 6][p.i];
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
    const p = o.p, old = gear[p.i], same = old.id === p.id, rows = swapRows(p);
    const green = '#76efa5', loss = '#ff8189', w = 245, h = (same ? 101 : 153) + rows.length * 14;
    const x = o.x < 320 ? 384 : 11, y = clamp(Math.round(hero.y - h / 2), 39, 325 - h);
    c.save();
    c.translate(x, y);
    box(0, 0, w, h, '#100f1ef7', '#766383');
    gild(0, 0, w, h, gold);
    function item(entry, top, tag, col) {
        rect(4, top, w - 8, 48, col + '0c');
        stamp(entry, 7, top + 3, 41);
        fitText(tag, 53, top + 8, 170, 9, col);
        fitText(label(entry), 53, top + 21, 182, 13, white);
        fitText(property(entry) + (entry.j ? '   /   ' + schoolEffects[entry.family] : ''), 53, top + 32, 182, 10, col);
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
function label(p) { return (p.curse ? 'CURSED ' : '') + p.name; }
function basicStats(g = gear) {
    const [b, m, a, r, u, s, v, k] = g.map(p => p.q), curse = g.filter(p => p.curse).length;
    let delay = [.24, .065, .66, .65, .89, .048, .14, .83, .48, .1, .28, .8, .16, .11, 1][b] * [1, .68, .95, 1.35, .55, 1.2, 1.3, .8, .94, 1.15, .62, .72, .46, 1.48, .4][r];
    let dmg = [18, 7, 69, 11, 98, 4, 11, 79, 10, 9, 24, 78, 10, 10, 114][b] * (1 + .035 * a + .025 * k + .04 * s) * (r === 3 ? 2.5 : r === 6 ? 1.65 : 1) * (1 + curse * .35);
    return { b, m, a, r, u, s, v, k, curse, delay, dmg, cap: [12, 48, 24, 18, 16, 32, 9, 60, 14, 36, 15, 28, 99, 40, 80][m], reload: m === 3 ? .22 : m === 10 ? .3 : .88 + .025 * m,
        speed: 115 + [0, 32, 0, -6, 42, -9, 12, 22, 3, 0, 48, -8, 10, 35, -12][s], pellets: (b === 3 ? 6 : b === 8 ? 4 : 1) + ([1, 6, 7, 8, 10, 12, 14].includes(u) ? 1 + u % 3 : 0) + (r === 9 ? 1 : 0),
        armor: [3, 5, 9, 11, 14].includes(s) ? .7 : 1, velocity: (b === 5 ? 155 : b === 4 ? 780 : 350) * (u === 2 ? 1.65 : 1 + .02 * u), spread: [2, 8].includes(s) || u === 5 || u === 13 ? .48 : 1 };
}
const traits = [
    ['Balanced', 'Rapid fire', 'High velocity', 'Six pellets', 'Pierces armor', 'Short flame', 'Quick', 'Heavy impact', 'Four pellets', 'Quick', 'Heavy', 'High impact', 'Rapid', 'Quick', 'Siege'],
    ['Standard', 'Large', 'Expanded', 'Fast reload', 'Regenerates', 'Large', 'Small', 'Huge', 'Light', 'Large', 'Fast reload', 'Large', 'Huge', 'Large', 'Huge'],
    ['Standard', 'Blast', 'Slow', 'Guided', 'Pierce', 'Chain lightning', 'Burn', 'Poison', 'Fragments', 'Life steal', 'Knockback', 'Fast', 'Pierce', 'Critical', 'Blast'],
    ['Standard', 'Fast', 'Triple burst', 'Charge then fire', 'Fast', 'Steady', 'Heavy', 'Quick', 'Pulse', 'Double shot', 'Rapid', 'Quick', 'Rapid', 'Slow', 'Rapid'],
    ['Standard', 'Extra shots', 'High velocity', 'Bounce', 'Quiet', 'Focused', 'Extra shots', 'Extra shots', 'Extra shots', 'Long range', 'Extra shots', 'Spiral', 'Extra shots', 'Focused', 'Extra shots'],
    ['Balanced', 'Fast', 'Focus', 'Armor', 'Fast', 'Armor', 'Light', 'Fast', 'Focus', 'Armor', 'Fast', 'Armor', 'Light', 'Fast', 'Armor'],
    ['Grenade', 'Grenade', 'Beam', 'Cannon', 'Rocket', 'Radial', 'Timed mine', 'Spread', 'Beam', 'Mortar', 'Radial', 'Spread', 'Guided', 'Radial', 'Radial'],
    ['Neutral', 'Pierce', 'Healing', 'Burn', 'Pull', 'Slow', 'Lightning', 'Leech', 'Blast', 'Guided', 'Bounce', 'Twin', 'Random arc', 'Healing', 'Pull']
];
function start(practice = false) {
    training = practice;
    selectSlot(0);
    stage = room = 0;
    hero = { ...resources(), x: 84, y: 183, hp: 100, ammo: 12, cd: 0, alt: 0, roll: 0, dash: 0, inv: 0, reload: 0, regen: 0, burst: 0, charge: 0, kick: 0 };
    gear = slots.map((_, i) => part(i, 0));
    bag = gear.slice();
    if (practice)
        bag = slots.flatMap((_, i) => names[i].map((_, j) => part(i, j)));
    run = { gold: 0, kills: 0, damage: 0, time: 0, seed: seed || Math.random().toString(36).slice(2, 9).toUpperCase(), endless };
    rng = Array.from(run.seed).reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0;
    buildFloor();
    enter(0);
}
function drop(x, y, price = 0) {
    let p = part(pick(12), 1 + pick(min(99, 69 + 3 * save.unlocks)));
    return { x, y, p, price };
}
function checkpoint(entry = false) {
    if (training || hero.hp <= 0 || (!rooms[room].clear && !entry))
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
    restoreSave();
    restoreGear();
    selectSlot(0);
    enter(room);
}
function enter(i, side = 0) {
    room = i;
    mode = 'play';
    held = false;
    let t = rooms[i];
    if (!training && !t.seen && !t.clear)
        drainHunger(i === 0 ? 0 : .2);
    t.seen = true;
    Object.assign(hero, { x: [79, 561, 320, 320][side], y: [183, 183, 75, 290][side], inv: .85, burst: 0, charge: 0, dash: 0 });
    props = t.props;
    hazards = t.hazards;
    loot = t.loot;
    for (let o of props)
        if (o.hp > 0 && dist(hero, o) < 21)
            o.x += o.x < 320 ? -36 : 36;
    postBattle = false;
    shots = [];
    foes = [];
    fx = [];
    shake = ttl = 0;
    if (!training && !t.clear)
        rng = (Array.from(run.seed).reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) + stage * 19937 + i * 997) >>> 0;
    if (training || !t.clear) {
        let boss = i === BOSS_ROOM, count = training ? 3 : boss ? 1 : 3 + min(10, floor(stage * .55) + floor(t.main / 14)) + pick(3) + (t.type === 'Crypt' ? 2 : 0);
        for (let j = 0; j < count; j++) {
            let species = (j + i + stage) % 3, kind = training ? 0 : boss ? atlas[stage % 50].motion : (stage * 5 + species * 3) % 8, hp = training ? 99999 : boss ? 2000 + stage * 300 : vitality(kind, i);
            let x = training ? 404 : boss ? 444 : 368 + pick(189), y = training ? 105 + j * 80 : boss ? 180 : 72 + pick(222);
            if (!training && !boss)
                for (let trial = 0; trial < 30 && (dist(hero, { x, y }) < 138 || foes.some(e => dist(e, { x, y }) < 26) || props.some(o => dist(o, { x, y }) < 25)); trial++) {
                    x = 75 + pick(490);
                    y = 75 + pick(215);
                }
            foes.push({ x, y, kind, species, type: morph(stage % 50, species), hp, max: hp, boss, cd: 1 + rand(), flash: 0, slow: 0, burn: 0, r: boss ? 18 : 9, phase: rand() * 6 });
        }
    }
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
        save.history.unshift({ ...run, floor: stage + 1, win, build: gear.map(label).join(' / ') });
        save.history = save.history.slice(0, 30);
        save.checkpoint = null;
        if (win)
            save.wins++;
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
function hurt(n) {
    if (hero.inv > 0 || training)
        return;
    healthDamage(n);
    hero.inv = .78;
    invoke("hurt", hero);
    shake = 5;
    burst(hero, red);
    tone(100, .28, 'sawtooth');
}
function hit(e, d) {
    if (e.hp <= 0)
        return;
    e.flash = .075;
    e.hp -= d;
    run.damage += d;
    burst(e, white, 3);
    if (training) {
        e.hp = e.max;
        return;
    }
    if (e.hp <= 0) {
        run.kills++;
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
        hurt(12);
    for (let e of foes)
        if (dist(p, e) < r)
            hit(e, d);
}
function projectile(p, a, v, d, opts = {}) {
    shots.push({ path: [], x: p.x, y: p.y, vx: v * cos(a), vy: v * sin(a), d, t: 2, bad: false, used: new Set(), ...opts });
}
function reload() {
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
        if (hero.alt > 0)
            return;
        if (!consumeStamina(5)) {
            msg("Ultimate needs 5 stamina");
            return;
        }
        invoke("alt", hero);
        hero.alt = 4.5 - z.v * .075;
        let radial = [5, 10, 13, 14].includes(z.v), n = radial ? 16 : [7, 11].includes(z.v) ? 7 : 1, beam = [2, 8].includes(z.v);
        for (let i = 0; i < n; i++)
            projectile(p, a + (radial ? i * tau / n : (i - (n - 1) / 2) * .14), beam ? 880 : z.v === 6 ? 42 : 270, (32 + z.v * 3) * z.altDmg, { ammo: part(2, 10 + z.v), blast: n === 1 && !beam, pierce: beam, home: z.v === 12, mine: z.v === 6, t: z.v === 6 ? 1 : 2, color: blue });
        tone(125, .3, 'sawtooth');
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
    hero.charge = 0;
    hero.ammo--;
    invoke("fire", hero);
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
            heal: z.a === 9 || [2, 7, 13].includes(z.k), frag: z.a === 8, push: z.a === 10, color: hues[(z.k + z.a) % 8] });
    }
    burst(p, gold, 4);
    fx.push({ x: hero.x, y: hero.y, vx: -cos(a) * 38, vy: -68, t: .6, color: gold, shell: true });
    shake = max(shake, z.b === 4 ? 4 : 1.3);
    tone(160 + z.b * 9, .11, 'sawtooth', z.u === 4 ? .008 : .035, 42);
}
function bullets(dt) {
    for (let s of shots.slice()) {
        s.t -= dt;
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
            let bx = s.x < 37 || s.x > 603, by = s.y < 49 || s.y > 317;
            if (links(room)[3] === SECRET_ROOM && s.y > 316 && Math.abs(s.x - 320) < 27 && !s.bad && rooms[SECRET_ROOM].hidden) {
                rooms[SECRET_ROOM].hidden = false;
                msg('Secret passage uncovered');
                tone(800);
            }
            if (bx || by) {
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
            let prop = props.find(o => o.hp > 0 && dist(s, o) < 11);
            if (prop) {
                prop.hp -= s.d;
                s.t = 0;
                burst(prop, gold);
                if (prop.hp <= 0) {
                    breakCrate(prop);
                    if (prop.barrel)
                        blast(prop, 64, 60, true);
                }
                ;
                continue;
            }
            if (s.bad) {
                if (dist(s, hero) < 10) {
                    hurt(s.d);
                    s.t = 0;
                }
                continue;
            }
            for (let e of foes) {
                if (s.pull && dist(s, e) < 95 && !training) {
                    e.x += (s.x - e.x) * dt / steps * 2;
                    e.y += (s.y - e.y) * dt / steps * 2;
                }
                if (dist(s, e) > e.r + 3 || s.used.has(e) || e.hp <= 0)
                    continue;
                s.used.add(e);
                hit(e, s.d);
                enchant(s, e);
                if (s.heal || s.siphon)
                    siphon((s.heal ? .85 : 0) + (s.siphon || 0) * .06);
                if (s.slow)
                    e.slow = 2;
                if (s.burn)
                    e.burn = 2;
                if (s.push && !training) {
                    e.x += s.vx * .045;
                    e.y += s.vy * .045;
                }
                if (s.arc)
                    for (let other of foes)
                        if (other !== e && dist(e, other) < 110) {
                            hit(other, s.d * .55);
                            for (let l = 0; l < 12; l++)
                                fx.push({ x: e.x + (other.x - e.x) * l / 12, y: e.y + (other.y - e.y) * l / 12, t: .1, color: blue, vx: 0, vy: 0 });
                        }
                if (s.frag)
                    for (let h = 0; h < 5; h++)
                        projectile(e, h * tau / 5, 220, 6, { ammo: s.ammo, t: .42, resolving: s.resolving, used: new Set([e]) });
                if (!s.pierce) {
                    s.t = 0;
                    break;
                }
            }
        }
        if (s.t <= 0 && s.blast)
            blast(s, s.d * .8, 54);
    }
    shots = shots.filter(s => s.t > 0);
}
function enemies(dt) {
    for (let e of foes) {
        e.flash -= dt;
        e.cd -= dt;
        e.slow -= dt;
        e.burn -= dt;
        if (training || e.hp <= 0)
            continue;
        if (e.poison > 0) {
            e.poison -= dt;
            e.hp -= dt * 6;
            run.damage += dt * 6;
            if (e.hp <= 0) {
                e.hp = .01;
                hit(e, .01);
                continue;
            }
        }
        if (e.burn > 0) {
            e.hp -= dt * 10;
            run.damage += dt * 10;
            if (e.hp <= 0) {
                e.hp = .01;
                hit(e, .01);
                continue;
            }
        }
        let a = angle(e, hero), d = dist(e, hero), k = e.kind, b = e.boss;
        let v = (b ? 27 : k % 3 === 0 ? 59 : 35) + min(danger(), 30) * 1.7 + rooms[room].main * .14;
        if (e.slow > 0)
            v *= .35;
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
        if (k === 0 && e.cd < .32)
            v *= 2;
        if (!b)
            [a, v] = stalk(e, a, v, d);
        if (b && k === 1 && e.cd < .28) {
            a = angle(e, hero);
            v *= 5;
        }
        if (b && k === 4) {
            hero.x = clamp(hero.x + cos(a + PI) * dt * 18, 46, 594);
            hero.y = clamp(hero.y + sin(a + PI) * dt * 18, 58, 307);
        }
        e.x = clamp(e.x + v * dt * cos(a), 50, 590);
        e.y = clamp(e.y + v * dt * sin(a), 62, 304);
        if (d < e.r + 7)
            hurt(b ? 19 : 11);
        if (e.cd <= 0) {
            if (b) {
                barrage(e);
                e.cd /= 1 + min(.35, stage * .008);
            }
            else {
                e.cd = (2.25 + random() * .48) / (1 + min(.55, danger() * .017) + rooms[room].main * .003);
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
function nearDoor() { return links(room).findIndex((l, i) => l !== -1 && !(l === SECRET_ROOM && rooms[SECRET_ROOM].hidden) && dist(doors[i], hero) < 31); }
function nearby() { return loot.filter(p => dist(hero, p) < 27).sort((a, b) => dist(hero, a) - dist(hero, b))[0]; }
function interact() {
    let o = nearby();
    if (o) {
        if (gear[o.p.i].id === o.p.id) {
            msg('Already equipped');
            return;
        }
        if (run.gold < o.price) {
            msg('Need ' + (o.price - run.gold) + ' more gold');
            return;
        }
        let previous = gear[o.p.i];
        run.gold -= o.price;
        loot.splice(loot.indexOf(o), 1, { x: o.x, y: o.y, p: previous, price: 0 });
        bag = bag.filter(p => p.id !== previous.id);
        if (!bag.some(p => p.id === o.p.id))
            bag.push(o.p);
        if (!save.seen.includes(o.p.id))
            save.seen.push(o.p.id);
        selectSlot(o.p.i);
        equip(o.p);
        msg(label(o.p) + ' equipped');
        tone(540, .18, 'triangle', .1, 1080);
        checkpoint();
        return;
    }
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
    if (!props.some(o => o.hp > 0 && dist(o, { x, y: h.y }) < 17))
        h.x = clamp(x, 46, 594);
    if (!props.some(o => o.hp > 0 && dist(o, { x: h.x, y }) < 17))
        h.y = clamp(y, 58, 307);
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
            hurt(10);
    magic(dt);
    enemies(dt);
    bullets(dt);
    collect(dt);
    collectSupplies(dt);
    for (let p of fx) {
        p.t -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.shell)
            p.vy += 230 * dt;
    }
    fx = fx.filter(p => p.t > 0);
    shake = max(0, shake - dt * 18);
    if (h.hp <= 0) {
        finish(false);
        return;
    }
    if (!foes.length && !rooms[room].clear)
        clearRoom();
    if (room === BOSS_ROOM && rooms[room].clear && postBattle && !shots.some(s => s.resolving)) {
        postBattle = false;
        checkpoint();
    }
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
    knightHD(398, 220 + sin(clock * 3), 101, slots.map((_, i) => part(i, 0)));
    gun(418, 236, -.2, 3, slots.map((_, i) => part(i, [3, 2, 1, 1, 2, 0, 3, 2][i] || 0)));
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
        btn('CONTINUE   /   F' + (save.checkpoint.stage + 1) + ' R' + ((save.checkpoint.rooms[save.checkpoint.room].main ?? 0) + 1), 39, y, 186, 26, resume, true);
        y += 30;
    }
    btn('NEW RUN', 39, y, 186, 26, () => mode = 'setup', !save.checkpoint);
    btn('TRAINING GROUNDS', 39, y + 30, 186, 26, () => start(true));
    btn('PART CODEX', 39, y + 60, 91, 24, () => { origin = 'title'; mode = 'codex'; selectSlot(0); gear = slots.map((_, i) => part(i, 0)); });
    btn('HISTORY', 134, y + 60, 91, 24, () => { page = 0; mode = 'history'; });
    btn('CONTROLS', 39, y + 88, 91, 24, () => { origin = 'title'; mode = 'help'; });
    btn(volume ? 'SOUND  ON' : 'SOUND  OFF', 134, y + 88, 91, 24, () => volume = !volume);
    btn('BOSS ATLAS', 39, y + 116, 186, 24, () => mode = 'atlas');
    txt('SHELLBOUND   /   5.0', 39, 338, 10, muted);
    txt('TIERS UNLOCKED   ' + save.unlocks + ' / 10', 602, 338, 10, gold, 'right');
}
function scenery(f, col) {
    for (let i = 0; i < 6; i++) {
        let x = 117 + i * 81;
        rune(f, x, 31, 2, col);
        for (let j = 0; j < 2; j++) {
            let y = j ? 300 : 50;
            rect(x + 6, y, 7, 16, '#101020');
            rect(x + 8, y, 3, 16, col + '55');
            for (let k = 0; k < 4; k++)
                rect(x + 1 + k * 4, y + (j ? 0 : 14), 3, 3, col + '88');
        }
    }
    for (let x of [41, 580])
        for (let y of [89, 241]) {
            box(x, y, 19, 40, '#191726', '#51445c');
            rune(f, x + 1, y + 11, 2, col);
            glow(x + 10, y + 20, 28, col + '38');
        }
    c.save();
    c.translate(320, 183);
    c.rotate(PI / 4);
    for (let r of [43, 48, 63]) {
        c.strokeStyle = col + '33';
        c.lineWidth = 2;
        c.strokeRect(-r, -r, 2 * r, 2 * r);
    }
    c.restore();
    c.globalAlpha = .36;
    rune(f, 304, 167, 4, col);
    c.globalAlpha = 1;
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
    biome(f, col);
    rect(40, 48, 560, 8, '#09091b66');
    for (let x of [80, 230, 410, 560])
        for (let y of [45, 325]) {
            torch(x, y, col);
        }
    scenery(f, col);
    if (!training)
        links(room).forEach((d, i) => {
            if (d === -1)
                return;
            let p = doors[i], vert = i < 2;
            if (d === SECRET_ROOM && rooms[SECRET_ROOM].hidden) {
                for (let j = 0; j < 6; j++)
                    rect(317 + j % 2 * 3, 315 + j * 3, 4, 3, ink);
                return;
            }
            gate(i, p, t.clear);
            if (i >= 2)
                txt(rooms[d].type.toUpperCase(), p.x, p.y + (i === 2 ? 17 : -17), 10, gold, 'center');
        });
    for (let o of hazards) {
        let n = (run.time + o.offset) % 4;
        seal(o.x, o.y, n, col);
    }
    for (let o of props)
        if (o.hp > 0)
            storage(o);
    drawCoins();
    for (let p of t.supplies)
        drawSupply(p);
    for (let f of fields) {
        box(f.x - 5, f.y - 5, 11, 11, ink, blue);
        rect(f.x - 2, f.y - 2, 4, 4, f.mine ? red : gold);
    }
    for (let o of loot) {
        let color = o.p.curse ? red : gold;
        glow(o.x, o.y, 30, color + '66');
        let y = o.y + sin(clock * 4) * 3;
        shadow(o.x, o.y + 12, 14);
        gild(o.x - 14, y - 14, 28, 28, color);
        stamp(o.p, o.x - 14, y - 14, 28);
        txt(o.p.name + (o.price ? '  ' + o.price + 'g' : ''), o.x, y + 21, 10, color, 'center');
    }
    for (let e of foes) {
        let s = e.boss ? 4 : 2;
        shadow(e.x, e.y + (e.boss ? 19 : 10), e.boss ? 21 : 12);
        if (!e.boss)
            wildlife(e, f);
        if (e.boss) {
            guardian(e, f);
            let frac = clamp(e.hp / e.max, 0, 1), accent = frac < .25 ? '#ff493c' : frac < .5 ? '#ec7335' : '#c23a57';
            box(169, 49, 302, 27, ink, col);
            fitText(bosses[f] + (e.attack ? '   /   ' + e.attack.toUpperCase() : ''), 175, 57, 190, 10, white);
            txt(Math.ceil(max(0, e.hp)) + ' / ' + e.max + ' HP', 465, 57, 10, gold, 'right');
            rect(173, 65, 294, 7, '#362035');
            rect(173, 65, 294 * frac, 7, accent);
            rect(173, 65, 294 * frac, 1, '#ffb08e');
            for (let pct of [.25, .50])
                rect(173 + 294 * pct, 64, 1, 9, white);
        }
        else if (!training) {
            rect(e.x - 10, e.y - 14, 20, 2, ink);
            rect(e.x - 10, e.y - 14, 20 * e.hp / e.max, 2, red);
        }
    }
    let a = angle(hero, mouse);
    glow(hero.x, hero.y, 95, '#ffeeb322');
    drawPlayer(a);
    if (hero.reload)
        rect(hero.x - 11, hero.y + 16, 22 * (1 - hero.reload / stats().reload), 2, gold);
    for (let p of fx)
        if (p.caption)
            txt(p.caption, p.x, p.y, 11, gold, "center");
        else {
            c.fillStyle = p.color;
            c.fillRect(p.x, p.y, p.shell ? 3 : 1.5, 1.2);
            c.fillStyle = white;
            c.fillRect(p.x, p.y, .65, .65);
        }
    for (let s of shots)
        drawBolt(s);
    c.restore();
    rect(0, 30, 640, 1, '#886147');
    rect(0, 332, 640, 1, '#554052');
    gild(4, 3, 632, 25, '#c59865');
    meters();
    fitText('[TAB] ' + gear[0].name + '  /  ' + gear[2].name, 14, 346, 220, 11);
    txt('[M] Map    [ESC] Pause', 626, 346, 10, muted, 'right');
    let o = nearby(), i = nearDoor(), d = links(room)[i];
    mid(training ? 'TAB equip   /   T test ability' : t.clear ? 'Walk through open gates' : foes.length + (foes.length === 1 ? ' enemy' : ' enemies'), 346, 10, blue);
    if (o) {
        compareLoot(o);
        return;
    }
    let hint = i >= 0 && t.clear && !training ? (room === BOSS_ROOM && shots.some(s => s.resolving) ? 'Dodge the last volley' : 'Walk through   /   ' + (d === -2 ? stage % 50 === 49 && !endless ? 'Escape' : 'Descend' : rooms[d].type)) : ttl > 0 ? notice : '';
    if (hint) {
        box(169, 278, 302, 23, ink, gold);
        fitText(hint, 178, 289, 284, 11);
    }
}
let page = 0;
function back() {
    held = false;
    if (mode === 'play')
        mode = 'pause';
    else if (['help', 'codex'].includes(mode))
        mode = origin;
    else if (['bench', 'map', 'pause'].includes(mode))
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
    backdrop();
    const headings = { atlas: 'Boss atlas', pause: 'Paused', bench: 'Workbench', map: 'Floor map', setup: 'New run', victory: 'The vault is open', fallen: 'Fallen', codex: 'Part codex', help: 'Controls', history: 'Run history' };
    txt('SHELLBOUND   /   ' + headings[mode], 25, 25, 17, gold, 'left', 700);
    btn(['victory', 'fallen'].includes(mode) ? 'TITLE' : 'ESC  Back', 532, 13, 84, 24, back);
    rect(25, 46, 590, 1, '#5b475c');
    if (mode === 'atlas') {
        gallery();
        return;
    }
    if (mode === 'setup') {
        mid('Choose your descent', 83, 22);
        btn('CAMPAIGN', 161, 115, 155, 30, () => endless = false, !endless);
        btn('ENDLESS', 324, 115, 155, 30, () => endless = true, endless);
        mid(endless ? 'Loop through harder floors until you fall.' : 'Defeat fifty guardians and escape the vault.', 166, 12, muted);
        btn('SEED   /   ' + (seed || 'RANDOM'), 161, 188, 318, 28, () => { let s = prompt('Enter a seed. Leave blank for random.', seed); if (s !== null)
            seed = s.trim().slice(0, 24); });
        mid(save.checkpoint ? 'Starting replaces your previous checkpoint.' : 'WASD move   ·   Aim and hold left click   ·   E interact', 245, 11, muted);
        btn('ENTER THE VAULT', 211, 270, 218, 35, () => { save.checkpoint = null; persist(); start(); }, true);
    }
    else if (mode === 'pause') {
        mid('Seed   ' + run.seed + '    /    ' + (training ? 'Training' : endless ? 'Endless' : 'Campaign'), 72, 14);
        btn('RESUME', 210, 94, 220, 25, back, true);
        btn('WORKBENCH', 210, 124, 220, 25, () => mode = 'bench');
        btn('PART CODEX', 210, 154, 220, 25, () => { origin = 'pause'; mode = 'codex'; });
        btn('CONTROLS', 210, 184, 220, 25, () => { origin = 'pause'; mode = 'help'; });
        btn('Sound ' + (volume ? 'ON' : 'OFF'), 210, 214, 108, 25, () => volume = !volume);
        btn('Shake ' + (shakeOn ? 'ON' : 'OFF'), 322, 214, 108, 25, () => shakeOn = !shakeOn);
        btn('RETURN TO TITLE', 210, 253, 220, 25, () => { if (!training && rooms[room].clear)
            checkpoint(); mode = 'title'; });
        mid(training ? 'Training builds are temporary.' : 'Progress saves after each cleared room.', 303, 11, muted);
    }
    else if (mode === 'bench' || mode === 'codex') {
        arsenal(mode === 'codex');
    }
    else if (mode === 'map') {
        floorMap();
    }
    else if (mode === 'help') {
        let lines = ['WASD|Move', 'Mouse  /  Left click|Aim  /  Hold to fire', 'Right click|Ultimate   /   5 stamina', 'R  /  Space|Reload  /  Roll for 3 stamina', 'E|Take or buy gear. Walk through gates.', 'Tab  /  M|Workbench  /  Map', 'Esc|Pause or go back'];
        lines.forEach((l, i) => { let [a, b] = l.split('|'); txt(a, 115, 79 + i * 28, 13, gold); txt(b, 289, 79 + i * 28, 13); });
        mid('Shoot cracked walls to reveal secrets. Avoid red hazard circles.', 290, 12);
        mid('Eat by walking over food. Empty hunger costs health in combat.', 314, 12, red);
    }
    else if (mode === 'history') {
        let h = save.history[page];
        if (!h)
            mid('No completed runs yet.', 162, 16);
        else {
            summary(h);
            btn('<', 245, 288, 36, 25, () => page = max(0, page - 1));
            mid((page + 1) + ' / ' + save.history.length, 300);
            btn('>', 359, 288, 36, 25, () => page = min(save.history.length - 1, page + 1));
        }
    }
    else {
        summary(save.history[0]);
        btn('NEW RUN', 220, 280, 200, 30, () => mode = 'setup', true);
    }
}
function summary(h) {
    mid((h.win ? 'Escaped' : h.endless ? 'Endless' : 'Defeated') + '   /   Floor ' + h.floor, 90, 22);
    mid('Seed   ' + h.seed + '   ·   ' + floor(h.time) + ' seconds', 125, 13, muted);
    mid(h.kills + ' kills   /   ' + floor(h.damage) + ' damage   /   ' + h.gold + ' gold', 160, 14, gold);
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
        let k = e.code;
        if (['Tab', 'Space', 'Escape'].includes(k))
            e.preventDefault();
        if (e.repeat)
            return;
        keys[k] = true;
        if (k === 'Escape' && mode !== 'title')
            back();
        else if (k === 'Tab' && ['play', 'bench'].includes(mode)) {
            mode = mode === 'play' ? 'bench' : 'play';
            held = false;
        }
        else if (k === 'KeyM' && ['play', 'map'].includes(mode)) {
            mode = mode === 'play' ? 'map' : 'play';
            held = false;
        }
        else if (mode === 'play') {
            if (training && k === 'KeyT') {
                let p = gear[slot], a = signature(p);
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
    if (mode === 'play')
        tick(dt);
    buttons = [];
    menu();
    let { x, y } = mouse;
    rect(x - 6, y, 13, 1, white);
    rect(x, y - 6, 1, 13, white);
    rect(x - 1, y - 1, 3, 3, red);
    tex.refresh();
}
document.fonts.load('700 20px Pixel').finally(() => new Phaser.Game({ type: Phaser.AUTO, width: 1280, height: 720, pixelArt: true, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, fps: { target: 144 }, scene: { create, update }, audio: { noAudio: true } }));
