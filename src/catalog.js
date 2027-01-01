/* Effects are pure game fiction. Most names are invented; a few real drug names are used with made-up effects. */
export const ITEMS = [];
const add = (base, list) => list.forEach(([id, name, brand, price, c1, c2, desc, o = {}]) =>
  ITEMS.push({ id, name, brand, price, c1, c2, desc, ...base, ...o, fx: { ...base.fx, ...(o.fx || {}) } }));

const NIC = { cat: 'Nicotine', dep: 'nicotine', depAmt: 7, dur: 45, tox: 4, fx: { sat: -.05, vig: .12, stam: -.15, focus: 1 }, shops: ['quik', 'smoke', 'gas'] };
add({ ...NIC, model: 'pack', use: 'smoke', lungs: 2.2, charges: 5 }, [
  ['harbor_red', 'Harbor Red', 'HARBOR', 9, '#8f1d22', '#f1e6cf', 'Full-flavor classic. Rough on the lungs, popular on the docks.'],
  ['harbor_menthol', 'Harbor Menthol', 'HARBOR', 9, '#14624a', '#e8f4ee', 'Icy menthol smoke. Same damage, colder.'],
  ['juniper', 'Juniper Slims', 'JUNIPER', 11, '#e9e4f0', '#5b3f8c', 'Thin, long, faintly floral. Looks expensive.', { lungs: 1.6 }],
]);
add({ ...NIC, model: 'cigar', use: 'smoke', lungs: 2.5, dur: 80, depAmt: 5, tox: 7, fx: { vig: .2, stam: -.25, sat: .08 } }, [
  ['aurelio', 'Robusto No. 4', 'DON AURELIO', 18, '#5a3018', '#c9a24b', 'Slow-burning hand-rolled cigar. A statement.'],
  ['anchor', 'Black Anchor Cigarillo', 'BLACK ANCHOR', 6, '#2c1a10', '#d8d2c4', 'Small, dark and harsh.', { dur: 45 }],
]);
add({ ...NIC, model: 'vape', use: 'vape', lungs: 1, charges: 8, depAmt: 8, dur: 35, shops: ['smoke', 'quik'] }, [
  ['nimbus_razz', 'Blue Razz 6K', 'NIMBUS', 19, '#1d6fe0', '#b43cf0', 'Disposable. Tastes like a melted freeze pop.'],
  ['nimbus_melon', 'Watermelon Ice 6K', 'NIMBUS', 19, '#e8385a', '#37c46b', 'Disposable. Big pink clouds of regret.'],
  ['loop_mango', 'Mango Tide', 'LOOP', 16, '#ff9a1f', '#ffd83d', 'Compact mango disposable.'],
  ['loop_mint', 'Cool Mint', 'LOOP', 16, '#12b8a6', '#d5fff7', 'Clean mint. Sneaky habit former.'],
]);
add({ ...NIC, model: 'tin', use: 'pouch', lungs: 0, charges: 6, dur: 60, fx: { vig: .08, stam: -.05 } }, [
  ['fjord_mint', 'Fjord Mint Pouches', 'FJORD', 7, '#0f3d57', '#7fe3ff', 'Smokeless mint pouches. No clouds, same hooks.'],
  ['fjord_citrus', 'Fjord Citrus Pouches', 'FJORD', 7, '#3d5710', '#f2e14c', 'Sharp citrus pouches.'],
  ['still_gum', 'Nicotine Gum', 'STILLWATER', 12, '#f4f6f8', '#2a7fd4', 'Peppermint gum. Eases cravings and slowly lowers dependence.', { model: 'blister', shops: ['pharm', 'quik'], depAmt: -6, fx: { vig: 0, stam: 0 } }],
]);

const THC = { cat: 'Cannabis', dep: 'cannabis', depAmt: 5, tox: 9, dur: 90, onset: 6, lungs: .8, shops: ['disp'], fx: { sat: .45, wob: .18, blur: .1, warm: .5, speed: -.1, trail: .2 }, after: { hunger: -28 } };
add({ ...THC, model: 'jar', use: 'smoke', charges: 4 }, [
  ['moonlit', 'Moonlit Kush 3.5g', 'VERDANT', 35, '#2b2357', '#b9a6ff', 'Indica flower. Fictional THC 19%. Couch gravity.', { fx: { speed: -.25, } }],
  ['copper', 'Copper Haze 3.5g', 'VERDANT', 42, '#7a3b12', '#ffb35c', 'Sativa flower. Fictional THC 24%. Everything is interesting.', { fx: { speed: .03, sat: .65 } }],
  ['river', 'Slow River 3.5g', 'VERDANT', 28, '#10454a', '#7ff0d8', 'Mellow hybrid. Fictional THC 12%.', { fx: { sat: .25, wob: .08, blur: 0 }, tox: 5 }],
]);
add({ ...THC, model: 'preroll', use: 'smoke' }, [
  ['tallboy', 'Tall Tale Infused Pre-Roll', 'TALL TALE', 16, '#c2185b', '#ffe08a', 'Oversized infused pre-roll. Fictional THC 38%.', { tox: 16, fx: { wob: .35, sat: .6 } }],
  ['trail', 'Trail Mates 5-Pack', 'GOLDFINCH', 30, '#e0a100', '#1d3a2a', 'Five mini pre-rolls. Fictional THC 18%.', { charges: 5 }],
]);
add({ ...THC, use: 'eat', lungs: 0, onset: 22, dur: 150 }, [
  ['sunny', 'Sunny Side Gummies', 'SUNWELL', 24, '#ff7a18', '#ffe14d', 'Ten gummies. Fictional 10mg. Takes a while. Be patient.', { model: 'pouch', charges: 10, tox: 11 }],
  ['cocoa', 'Night Cocoa Bar', 'SUNWELL', 22, '#2d1b12', '#d9a066', 'Infused chocolate. Creeps up slowly.', { model: 'bar', charges: 4, tox: 14, fx: { speed: -.2, wob: .3 } }],
]);
add({ ...THC, lungs: .5, depAmt: 9, tox: 22, fx: { wob: .42, sat: .7, blur: .25, trail: .4, speed: -.22 } }, [
  ['amber', 'Amber Jar Live Resin', 'MONOLITH', 55, '#111111', '#e9a520', 'Concentrate. Fictional THC 82%. Not for beginners.', { model: 'resin', use: 'vape', charges: 4 }],
  ['goldline', 'Goldline Cartridge', 'KITE', 38, '#f2c14e', '#101820', '1g cart. Fictional THC 76%. Pineapple profile.', { model: 'cart', use: 'vape', charges: 8, tox: 13 }],
  ['prism', 'Prism Dab Pen', 'PRISM', 48, '#3ae0c2', '#8e44ff', 'Rechargeable pen. Fictional THC 80%.', { model: 'pen', use: 'vape', charges: 7, tox: 16 }],
]);

const BOOZE = { cat: 'Alcohol', dep: 'alcohol', depAmt: 4, use: 'drink', dur: 80, onset: 4, liver: 1, shops: ['liquor'], fx: { wob: .12, blur: .16, sway: .5, warm: .2 } };
add({ ...BOOZE, model: 'beer', tox: 9 }, [
  ['lager', 'Lakeshore Lager', 'LAKESHORE', 4, '#e8d9a8', '#1f4e79', 'Crisp, cheap, cold.', { shops: ['quik', 'gas', 'liquor', 'club'], fx: { wob: .06, blur: .08, sway: .3 } }],
  ['stout', 'Night Owl Stout', 'NIGHT OWL', 6, '#1b120d', '#e59a3c', 'Dark and heavy. A meal in a bottle.', { after: { hunger: 8 } }],
]);
add({ ...BOOZE, model: 'can', tox: 8, fx: { wob: .05, blur: .06, sway: .3 } }, [
  ['fizz_cherry', 'Black Cherry Seltzer', 'FIZZWELL', 4, '#8c1239', '#ffd1dc', 'Sparkling and deceptively light.', { shops: ['quik', 'gas', 'liquor'] }],
  ['fizz_lime', 'Lime Seltzer', 'FIZZWELL', 4, '#5aa312', '#f4ffd6', 'Sparkling lime.', { shops: ['quik', 'gas', 'liquor'] }],
]);
add({ ...BOOZE, model: 'bottle', charges: 6, tox: 17, depAmt: 6, fx: { wob: .25, blur: .3, sway: .9 } }, [
  ['polar', 'Polar Crown Vodka', 'POLAR CROWN', 26, '#dceeff', '#173a7a', 'Triple-distilled fiction.', { shape: 'vodka' }],
  ['cielo', 'El Cielo Reposado', 'EL CIELO', 38, '#d8a24a', '#0d5c63', 'Rested agave spirit. Dance floor fuel.', { shape: 'tequila', fx: { speed: .08 } }],
  ['tanner', 'Old Tanner Whiskey', 'OLD TANNER', 34, '#9c4f12', '#f0e4c8', 'Oak, smoke, poor decisions.', { shape: 'whiskey' }],
  ['rossa', 'Vigna Rossa', 'VIGNA ROSSA', 19, '#3a0713', '#e8dcc0', 'Dry red wine.', { shape: 'wine', tox: 12, charges: 5 }],
]);
add({ ...BOOZE, model: 'cocktail', tox: 11, shops: [] }, [
  ['shot', 'Shot of Arak', "L'CHAIM", 0, '#f4f7ff', '#c9a23a', 'Poured at the shul. Free.'],
]);
add({ ...BOOZE, model: 'bottle', charges: 6, tox: 17, depAmt: 6, shops: [], fx: { wob: .25, blur: .3, sway: .9 } }, [
  ['kiddush', 'Kiddush Arak', "L'CHAIM", 0, '#eef4ff', '#1f3a8a', 'A free bottle from the shul.', { shape: 'vodka' }],
]);
add({ ...BOOZE, model: 'cocktail', tox: 14, shops: ['club'] }, [
  ['sunset', 'Neon Sunset', 'VELVET ROOM', 13, '#ff5e62', '#ffc371', 'House cocktail. Sweet and bright.', { fx: { sat: .3 } }],
  ['mule', 'Velvet Mule', 'VELVET ROOM', 12, '#c9e265', '#c87f4a', 'Ginger, lime, kick.'],
  ['midnight', 'Midnight Martini', 'VELVET ROOM', 15, '#3a2a7a', '#d6d0ff', 'Strong. Very strong.', { tox: 20 }],
]);

const X = { use: 'abstract', shops: ['black'], onset: 4, dur: 80 };
add(X, [
  ['static', 'White Static', 'UNMARKED', 80, '#f4f4f4', '#6ad0ff', 'Cocaine-class stimulant. A fast, brittle rush, then a hard crash and a pounding heart.', { cat: 'Cocaine', dep: 'stimulant', depAmt: 20, tox: 38, dur: 45, model: 'baggie', fx: { speed: .45, chr: .5, bri: .15, vig: .2, stam: 1.2, shake: .5 }, crash: { dur: 60, fx: { speed: -.25, sat: -.6, vig: .5, stam: -.6 } }, hp: -8 }],
  ['prismtabs', 'Prism Tabs', 'UNMARKED', 25, '#ff4fa3', '#3ae0ff', 'LSD-class hallucinogen. Colors breathe for a long while.', { cat: 'LSD', dep: 'psychedelic', depAmt: 2, tox: 24, dur: 170, onset: 15, model: 'blotter', fx: { hue: 1, wob: .7, chr: .6, trail: .65, sat: .8 } }],
  ['caps', 'Magic Mushrooms', 'WILD', 30, '#c0392b', '#efe2c4', 'Picked in Whisperpine Forest. Colours swim, the woods breathe and spores drift.', { cat: 'Mushrooms', dep: 'psychedelic', depAmt: 2, tox: 22, dur: 130, onset: 14, model: 'mush', fx: { hue: .6, wob: .65, warm: .6, sat: .8, speed: -.15, trail: .4 } }],
  ['heartbeats', 'Heartbeats', 'UNMARKED', 35, '#ff6fb5', '#fff1f8', 'MDMA-class. Lights glow, strangers feel like friends.', { cat: 'MDMA', dep: 'stimulant', depAmt: 9, tox: 30, dur: 110, onset: 10, model: 'hearts', fx: { sat: .7, bri: .2, warm: .6, chr: .15, stam: .6, speed: .15, love: 1 }, crash: { dur: 70, fx: { sat: -.55, speed: -.2 } } }],
  ['driftglass', 'Driftglass', 'UNMARKED', 45, '#bfe9ff', '#4a6a8a', 'Ketamine-class dissociative. The world slides far away and your legs forget you.', { cat: 'Ketamine', dep: 'dissociative', depAmt: 10, tox: 35, dur: 60, model: 'vial', fx: { tun: .8, blur: .45, speed: -.55, sway: 1, sat: -.5, fov: 22 } }],
  ['bluelull', 'Blue Lull', 'UNMARKED', 40, '#5678d6', '#e6ecff', 'Opioid-class. Heavy, quiet comfort. Extremely habit forming and dangerous to stack.', { cat: 'Opioids', dep: 'opioid', depAmt: 28, tox: 48, dur: 90, model: 'pills', fx: { blur: .35, vig: .55, speed: -.35, sat: -.25, warm: .4, numb: 1 } }],
  ['nitro', 'Giggle Cloud', 'PARTY CO', 8, '#c0c8d0', '#ff3d7f', 'Novelty party inhalant. Ten silly seconds and a headache.', { cat: 'Other', dep: 'dissociative', depAmt: 4, tox: 25, dur: 14, onset: 1, model: 'can', fx: { wob: .8, tun: .4, pitch: 1 }, hp: -6 }],
]);
add({ fx: {} }, [
  ['unknown', 'Unknown', '???', 60, '#0b0b10', '#8a5cff', 'No label. No ingredients. People who take it do not stay on the ground.', { cat: 'Mystery', use: 'abstract', model: 'vial', dur: 45, onset: 2, tox: 10, shops: ['black'], fx: { sat: .35, chr: .2, bri: .1 } }],
  ['salvia', 'Salvia', 'WILD', 25, '#2f7d46', '#d8f3c4', 'For about thirty seconds you will be something else entirely, somewhere else entirely.', { cat: 'Salvia', use: 'smoke', model: 'jar', tox: 8, shops: ['smoke', 'black'] }],
]);
add({ use: 'eat', cat: 'Mystery', shops: ['fizz', 'black'], onset: 2, tox: 6, fx: {} }, [
  ['toondrops', 'Toon Drops', 'DR. FIZZ', 40, '#ff4fa3', '#ffd23f', 'The whole world turns into a loud Saturday-morning cartoon for a minute and a half.', { dur: 100, use: 'drink', model: 'water', fx: { toon: 1, speed: .1 } }],
  ['pixelpop', 'Pixel Pop', 'DR. FIZZ', 30, '#2ee66b', '#1b1b3a', 'Fizzing candy. Reality drops to 8-bit.', { dur: 70, model: 'pouch', fx: { pixel: 1 } }],
  ['neonwire', 'Neon Wire', 'DR. FIZZ', 35, '#12061f', '#41e0ff', 'Everything goes black except the glowing edges.', { dur: 70, model: 'bar', fx: { neon: 1 } }],
  ['slowsyrup', 'Slow-Mo Syrup', 'DR. FIZZ', 45, '#7a3fd0', '#ffd27a', 'The world crawls. You do not. Try it on the highway.', { dur: 45, use: 'drink', model: 'water', fx: { slowmo: 1, chr: .15, sat: .15 } }],
  ['shrinkgum', 'Shrink Gummies', 'DR. FIZZ', 30, '#41e0ff', '#ffffff', 'You become very small. Dogs become very large.', { dur: 55, model: 'pouch', fx: { tiny: 1 } }],
  ['bigbean', 'Giant Jellybean', 'DR. FIZZ', 30, '#ff7a18', '#8aff5a', 'You become enormous and hop over fences.', { dur: 55, model: 'pouch', fx: { giant: 1 } }],
  ['phantom', 'Phantom Fizz', 'DR. FIZZ', 55, '#bfe9ff', '#5a6a8a', 'Walk straight through walls until it wears off.', { dur: 35, use: 'drink', model: 'can', fx: { ghost: 1 } }],
  ['moonsugar', 'Moon Sugar', 'DR. FIZZ', 25, '#2a2a6a', '#fff3a0', 'Gravity forgets about you. Planets drop by.', { dur: 70, model: 'pouch', fx: { moon: 1 } }],
]);
add({ cat: 'Mystery', shops: ['fizz', 'black'], fx: {} }, [
  ['brimstone', 'Brimstone Gummy', 'DOZE', 45, '#5a0a00', '#ff7a18', 'Knocks you out into a one-minute dream somewhere very warm. You wake up right where you were.', { use: 'eat', model: 'pouch', dur: 75, onset: 1, tox: 3, fx: { wob: .1, warm: .7 } }],
  ['noname', '????', '????', 66, '#f4f4f4', '#111111', 'Blank label. Smells like a waiting room. Whoever smoked it last would not say what happened.', { use: 'smoke', model: 'jar', dur: 45, onset: 1, tox: 8, fx: { sat: .35, wob: .1, chr: .2 } }],
]);
/* more of Dr. Fizz's cart: every one repaints the world in its own way */
add({ use: 'eat', cat: 'Mystery', shops: ['fizz', 'black'], onset: 1.5, tox: 5, dur: 90, fx: {} }, [
  ['sunsetsyrup', 'Sunset Syrup', 'DR. FIZZ', 40, '#ff4fd8', '#41e0ff', 'Vaporwave. A striped sun, pink skies and palm trees from a mall that never closed.', { use: 'drink', model: 'water', fx: { vapor: 1 } }],
  ['detectivedrops', 'Detective Drops', 'DR. FIZZ', 30, '#1a1a1a', '#e8e8e8', 'Black and white film noir. It was a long night in a short town.', { model: 'vial', use: 'drink', fx: { noir: 1 } }],
  ['thermomints', 'Thermo Mints', 'DR. FIZZ', 35, '#ff5a1f', '#2a0a5a', 'Heat vision. People glow. So do you, probably.', { model: 'pouch', fx: { therm: 1 } }],
  ['graphitegum', 'Graphite Gum', 'DR. FIZZ', 30, '#8a8a8a', '#f4f0e4', 'The whole town becomes a pencil drawing in somebody\'s notebook.', { model: 'pouch', fx: { sketch: 1 } }],
  ['glitchchip', 'Glitch Chip', 'DR. FIZZ', 45, '#021a08', '#3aff6a', 'You can see the code. It is mostly green.', { model: 'bar', fx: { matrix: 1 } }],
  ['prismpop', 'Prism Pop', 'DR. FIZZ', 40, '#7a3fd0', '#41ffd0', 'Kaleidoscope. Eight of everything, turning slowly.', { model: 'can', use: 'drink', dur: 60, fx: { kaleido: 1 } }],
  ['deepslushie', 'Deep Blue Slushie', 'DR. FIZZ', 35, '#0a5ab4', '#9fe8ff', 'The town sinks to the bottom of the sea. Fish everywhere.', { model: 'cup', use: 'drink', fx: { ocean: 1 } }],
  ['sugarrocks', 'Sugar Rush Rocks', 'DR. FIZZ', 30, '#ff8fc8', '#fff0a0', 'Candy Land. Lollipops grow out of the sidewalk and it sprinkles.', { model: 'pouch', fx: { candy: 1, speed: .2 } }],
  ['mirrormints', 'Mirrorball Mints', 'DR. FIZZ', 40, '#c8d0e0', '#ff3da0', 'Disco fever. Lights, confetti, and the whole town cannot stop dancing.', { model: 'pouch', fx: { disco: 1 } }],
  ['wiggleworms', 'Wiggle Worms', 'DR. FIZZ', 30, '#a0e040', '#ff6a6a', 'Everyone turns into bouncing noodle people.', { model: 'bag', fx: { noodle: 1 } }],
  ['saucersours', 'Saucer Sours', 'DR. FIZZ', 45, '#2aff9a', '#2a2a5a', 'Invasion night. Flying saucers over every block.', { model: 'bag', fx: { ufo: 1 } }],
  ['chachingchews', 'Cha-Ching Chews', 'DR. FIZZ', 35, '#1f9d4a', '#d8ffb0', 'It rains money. None of it is real.', { model: 'bar', fx: { money: 1 } }],
  ['midashoney', 'Midas Honey', 'DR. FIZZ', 50, '#d99a10', '#fff2b0', 'Everything you look at turns to solid gold.', { model: 'vial', use: 'drink', fx: { gold: 1 } }],
]);
/* toy-town hardware: nobody dies, they just go down for a bit */
add({ use: 'gun', cat: 'Weapon', shops: ['pawn', 'guns'], model: 'gun', fx: {} }, [
  ['pistol', 'Nine Lives Pistol', 'SAL\'S SPECIAL', 120, '#2b2e36', '#c9ced6', 'Click to shoot. Point it at a shopkeeper and press E to rob the register.', { gun: { rate: .35, shots: 1, range: 45, power: 1, cone: .03 } }],
  ['buzzsmg', 'Buzz Gun', 'SAL\'S SPECIAL', 380, '#3a4a2a', '#8aff5a', 'Three rounds a click, as fast as you can click.', { gun: { rate: .22, shots: 3, range: 35, power: 1, cone: .07 } }],
  ['boomstick', 'Bodega Boomstick', 'SAL\'S SPECIAL', 300, '#5a3018', '#9aa0aa', 'Short range, very persuasive.', { gun: { rate: .9, shots: 1, range: 16, power: 4, cone: .12, big: true } }],
]);
/* only Iron Sights stocks these */
add({ use: 'gun', cat: 'Weapon', shops: ['guns'], model: 'gun', fx: {} }, [
  ['sixshot', 'Six Shot Revolver', 'IRON SIGHTS', 220, '#8a8f99', '#6b3f22', 'Slow, heavy and accurate. Hits twice as hard as the pistol.', { gun: { rate: .55, shots: 1, range: 60, power: 2, cone: .02 } }],
  ['longrifle', 'Longshot Rifle', 'IRON SIGHTS', 650, '#3a2a1a', '#20242c', 'One very careful shot at a very long distance.', { gun: { rate: 1.1, shots: 1, range: 140, power: 4, cone: .005 } }],
  ['raygun', 'Glow Ray', 'IRON SIGHTS', 900, '#e8eef5', '#41ffc0', 'Somebody traded it in and would not say where it came from.', { gun: { rate: .28, shots: 1, range: 70, power: 2, cone: .02, beam: '#41ffc0' } }],
  ['minigun', 'Lawnmower Minigun', 'IRON SIGHTS', 1500, '#4a4e57', '#ffb02e', 'Six rounds a click. Gus says it is for lawns.', { gun: { rate: .12, shots: 6, range: 45, power: 1, cone: .09 } }],
]);
/* found, never sold: each one takes you somewhere else for two minutes */
add({ use: 'eat', cat: 'Mystery', shops: [], onset: 1, tox: 5, dur: 120, fx: { sat: .3 } }, [
  ['tidepearl', 'Tide Pearl', 'THE REEF', 90, '#0a7f8f', '#5ff0d8', 'A pearl that hums like the sea. Takes you to the Jelly Reef.', { dim: 'reef', model: 'vial' }],
  ['sugarstatic', 'Sugar Static', 'THE CANDY', 90, '#ff77c8', '#fff0f8', 'Crackling pink crystals. Takes you to Candy Static.', { dim: 'candy', model: 'pouch' }],
  ['clockseed', 'Clock Seed', 'THE ORCHARD', 90, '#8a4a14', '#ffc760', 'A brass seed that ticks. Takes you to the Gear Orchard.', { dim: 'gears', model: 'root' }],
  ['chromedrop', 'Chrome Drop', 'THE FLATS', 90, '#14103a', '#41e0ff', 'One perfectly round silver drop. Takes you to the Mirror Flats.', { dim: 'mirror', model: 'vial', use: 'drink' }],
  ['lavawax', 'Lava Wax', 'THE LAMP', 90, '#a01c5a', '#ffa23f', 'Warm wax that will not stop moving. Takes you to Lamp World.', { dim: 'lamp', model: 'pouch' }],
]);
add({ use: 'abstract', cat: 'Prescription', model: 'rx', shops: ['pharm', 'black'], dur: 90, onset: 8 }, [
  ['focusin', 'Focusin', 'CEDAR Rx', 30, '#e8801a', '#ffffff', 'Fictional focus prescription. Steady legs, no appetite.', { dep: 'stimulant', depAmt: 8, tox: 18, fx: { stam: .7, speed: .1, sat: -.1, focus: 1 }, after: { hunger: -10 } }],
  ['calmadex', 'Calmadex', 'CEDAR Rx', 30, '#d9a400', '#ffffff', 'Fictional sedative. Calms shakes and makes you drowsy.', { dep: 'sedative', depAmt: 12, tox: 28, fx: { blur: .2, speed: -.2, vig: .25, calm: 1 } }],
  ['relievo', 'Relievo', 'CEDAR Rx', 22, '#c85a10', '#ffffff', 'Fictional painkiller. Restores some health.', { dep: 'opioid', depAmt: 6, tox: 14, dur: 40, hp: 25, fx: { vig: .1 } }],
]);

/* real names, game effects: each has its own comedown, stacks on tox and can black you out */
add({ use: 'eat', model: 'pills', brand: 'Rx', shops: ['pharm', 'black'], onset: 3, dur: 75, tox: 18, depAmt: 10, fx: {} }, [
  ['adderall', 'Adderall', 'Rx', 30, '#ff8a2a', '#fff4e0', 'Locked in. Everything is sharp and you cannot sit still. You will not be hungry, then you will crash.', { cat: 'Stimulants', dep: 'stimulant', fx: { focus: 1, speed: .2, stam: .9, sat: .15, shake: .15 }, after: { hunger: -20 }, crash: { dur: 40, fx: { speed: -.2, sat: -.3, vig: .25 } } }],
  ['ritalin', 'Ritalin', 'Rx', 25, '#ffd76a', '#ffffff', 'A tidy, busy buzz.', { cat: 'Stimulants', dep: 'stimulant', dur: 55, tox: 15, fx: { focus: 1, speed: .1, stam: .6 }, after: { hunger: -14 } }],
  ['vyvanse', 'Vyvanse', 'Rx', 32, '#d88acb', '#ffffff', 'Slow to start and it goes on and on.', { cat: 'Stimulants', dep: 'stimulant', onset: 12, dur: 150, fx: { focus: 1, speed: .15, stam: .7, sat: .1 }, after: { hunger: -20 } }],
  ['modafinil', 'Modafinil', 'Rx', 28, '#f4f4f4', '#6ad0ff', 'Wide awake. Nothing fancy.', { cat: 'Stimulants', dep: 'stimulant', dur: 120, tox: 12, fx: { focus: 1, stam: .4 } }],
  ['caffeine', 'Caffeine Pills', 'Rx', 8, '#c8a27a', '#3a2418', 'Six coffees in a hurry. Jittery.', { cat: 'Stimulants', dep: 'stimulant', depAmt: 4, dur: 50, tox: 14, fx: { stam: .5, shake: .35 }, shops: ['pharm', 'quik', 'gas'] }],
  ['xanax', 'Xanax', 'Rx', 30, '#f4f4f4', '#9ab0c8', 'Everything goes soft and far away. Very bad on top of anything else that slows you down.', { cat: 'Downers', dep: 'sedative', depAmt: 20, tox: 36, fx: { blur: .45, speed: -.35, sway: .7, calm: 1, sat: -.2 } }],
  ['valium', 'Valium', 'Rx', 25, '#ffe14d', '#8a6d00', 'Loose shoulders, slow feet.', { cat: 'Downers', dep: 'sedative', depAmt: 16, dur: 100, tox: 28, fx: { blur: .25, speed: -.25, sway: .4, calm: 1 } }],
  ['ambien', 'Ambien', 'Rx', 25, '#e8b4a0', '#ffffff', 'You should be in bed. The furniture disagrees.', { cat: 'Downers', dep: 'sedative', depAmt: 14, tox: 32, onset: 6, fx: { blur: .5, vig: .5, wob: .6, speed: -.35, trail: .5, sway: .6 } }],
  ['melatonin', 'Melatonin', 'Rx', 6, '#b9a6ff', '#2b2357', 'Sleepy time.', { cat: 'Downers', dep: undefined, depAmt: 0, dur: 60, tox: 3, fx: { vig: .35, blur: .1, speed: -.12 }, shops: ['pharm', 'quik'] }],
  ['percocet', 'Percocet', 'Rx', 45, '#ffffff', '#5678d6', 'Warm and numb. Habit forming fast, dangerous to stack.', { cat: 'Painkillers', dep: 'opioid', depAmt: 26, dur: 90, tox: 44, hp: 20, fx: { blur: .25, vig: .4, speed: -.25, warm: .5, numb: 1 } }],
  ['morphine', 'Morphine', 'Rx', 55, '#bfe9ff', '#1c4a6a', 'Hospital strength. The floor is a long way down.', { cat: 'Painkillers', model: 'vial', dep: 'opioid', depAmt: 30, dur: 100, tox: 52, hp: 35, fx: { blur: .45, vig: .6, speed: -.45, warm: .5, numb: 1, sway: .5 }, shops: ['black'] }],
  ['codeine', 'Codeine Syrup', 'Rx', 40, '#7a2a9a', '#e8b4ff', 'Purple and slow. So is everything else.', { cat: 'Painkillers', model: 'water', use: 'drink', dep: 'opioid', depAmt: 18, dur: 110, tox: 34, fx: { slowmo: .5, blur: .3, speed: -.3, warm: .4, hue: .15, sway: .5 } }],
  ['ketamine', 'Ketamine', 'UNMARKED', 45, '#dff4ff', '#4a6a8a', 'You leave the building while your legs stay behind.', { cat: 'Trips', model: 'vial', dep: 'dissociative', depAmt: 10, dur: 60, tox: 35, fx: { tun: .85, blur: .4, speed: -.5, sway: 1, sat: -.45, fov: 24 }, shops: ['black'] }],
  ['mdma', 'MDMA', 'UNMARKED', 35, '#ff6fb5', '#fff1f8', 'The lights love you and you love everyone.', { cat: 'Trips', model: 'hearts', dep: 'stimulant', onset: 8, dur: 110, tox: 30, fx: { sat: .7, bri: .2, warm: .6, chr: .15, stam: .6, speed: .15, love: 1 }, crash: { dur: 50, fx: { sat: -.45, speed: -.15 } }, shops: ['black', 'club'] }],
  ['lsd', 'LSD', 'UNMARKED', 25, '#ff4fa3', '#3ae0ff', 'The walls breathe and the colours will not stay put.', { cat: 'Trips', model: 'blotter', dep: 'psychedelic', depAmt: 2, onset: 12, dur: 170, tox: 24, fx: { hue: 1, wob: .7, chr: .6, trail: .65, sat: .8 }, shops: ['black'] }],
  ['dmt', 'DMT', 'UNMARKED', 60, '#ffd23f', '#b04cff', 'Half a minute somewhere with no corners.', { cat: 'Trips', model: 'vial', use: 'vape', dep: 'psychedelic', depAmt: 2, onset: 2, dur: 35, tox: 30, fx: { swirl: .9, rings: .9, hue: 1, chr: .8, trail: 1, invert: .4, fov: 26 }, shops: ['black'] }],
]);
add({ use: 'eat', model: 'pills', cat: 'Mystery', onset: 1, fx: {} }, [
  ['light', 'Light', '???', 50, '#fff7a8', '#ffffff', 'One small glowing pill. Two minutes of superspeed.', { dur: 120, tox: 6, fx: { bri: .12, fov: 16, chr: .12 }, shops: ['pharm', 'quik', 'black'] }],
]);

/* Big T's own recipe. What it does to people's backsides is in folks.js. */
add({ use: 'eat', cat: 'Cannabis', dep: 'cannabis', depAmt: 5, shops: ['disp', 'black', 'fizz'] }, [
  ['bigtedibles', 'Big T Edibles', 'BIG T', 25, '#e02f2f', '#ffffff', 'Tuh. Yams. Everybody grows an enormous butt.', { model: 'bar', dur: 90, onset: 3, tox: 9, fx: { thicc: 1, wob: .22, sat: .35, warm: .3, speed: -.08 } }],
]);

/* from the lair under the beach house */
add({ cat: 'Weapon', shops: [], use: 'gun', model: 'gun', keep: true, fx: {} }, [
  ['raygun', 'Plasma Rifle', 'THE LAIR', 0, '#1c2a3a', '#22e6ff', 'Five bolts of plasma a click.', { gun: { rate: .3, shots: 5, range: 80, power: 2, cone: .025, beam: '#22e6ff' } }],
  ['railgun', 'Rail Cannon', 'THE LAIR', 0, '#2a1c3a', '#b86bff', 'One enormous violet line. Whatever it touches sits down.', { gun: { rate: .8, shots: 1, range: 140, power: 8, cone: .015, beam: '#d28bff' } }],
  ['novablaster', 'Nova Blaster', 'THE LAIR', 0, '#3a1c24', '#ff2d95', 'A whole fan of pink light.', { gun: { rate: .55, shots: 2, range: 40, power: 5, cone: .14, big: true, beam: '#ff5ab0' } }],
  ['stunbeam', 'Zap Wand', 'THE LAIR', 0, '#1c3a22', '#8aff5a', 'A green stutter of tiny zaps.', { gun: { rate: .18, shots: 8, range: 45, power: 1, cone: .05, beam: '#8aff5a' } }],
]);

/* only found at Alc's Deal House */
add({ shops: [], fx: {} }, [
  ['alcstash', "Alc's Stash Bag", 'ALC', 30, '#2f6b3a', '#ffd76a', "A fat bag from Alc's house. Six hits, very mellow, very green.", { cat: 'Cannabis', dep: 'cannabis', depAmt: 4, tox: 7, dur: 90, onset: 4, lungs: .6, model: 'pouch', use: 'smoke', charges: 6, fx: { sat: .5, wob: .2, blur: .08, warm: .5, speed: -.08, trail: .25 } }],
  ['alcshroom', "Alc's Shrooms", 'ALC', 20, '#3a2216', '#ffcf5a', 'A chocolate crunch bar with something extra. It makes you laugh. That is all it does.', { cat: 'Mushrooms', use: 'eat', model: 'bar', dur: 75, onset: 2, tox: 0 }],
]);

/* never sold: collect all fifteen names. It refills, and nothing can take it off you. */
add({ cat: 'Legendary', shops: [], use: 'vape', model: 'vape', charges: 100, dur: 90, onset: 1, tox: 0, keep: true, fx: {} }, [
  ['bignice', 'Big Nice', 'THE NAMES', 0, '#ffd23f', '#ff2d95', 'The yart of yarts. Fifty-six effects, endless laughing, total happiness. Refills itself and cannot be lost.', {}],
]);

/* AC's own. Earned at the roof shrine of the Yart Factory. What you see is in factory.js. */
add({ cat: 'Legendary', shops: [], use: 'vape', model: 'vape', charges: 50, dur: 70, onset: 1, tox: 3, fx: {} }, [
  ['acyart', 'AC Yart', 'THE SHRINE', 0, '#e8b423', '#7a3cff', 'A golden yart from the little ones. Fifty rips. You see things that are not there and suddenly have to be somewhere else.', { fx: { wob: .55, hue: .4, sat: .7, chr: .5, trail: .55, ripple: .35 } }],
]);

/* mushroom land: five kinds, five different rides */
add({ cat: 'Mushrooms', dep: 'psychedelic', depAmt: 1, use: 'eat', model: 'mush', shops: [], onset: 3, tox: 9, dur: 80, shroom: true, fx: {} }, [
  ['shroom_ember', 'Ember Caps', 'GLOW WOODS', 25, '#ff5a1f', '#ffe0a0', 'Hot orange. You see heat, and the air cooks.', { fx: { therm: .9, warm: .8, ripple: .5 } }],
  ['shroom_moon', 'Moonmilk Buttons', 'GLOW WOODS', 25, '#9fd8ff', '#ffffff', 'Pale and quiet. You go weightless and the world runs slow and see-through.', { fx: { moon: 1, slowmo: .7, ghost: .7, trail: .5 } }],
  ['shroom_jester', 'Jester Bells', 'GLOW WOODS', 25, '#b04cff', '#ffd23f', 'They jingle. Everything twirls to a disco nobody booked.', { fx: { swirl: .8, disco: 1, hue: .5, fov: 14 } }],
  ['shroom_pixie', 'Pixie Pins', 'GLOW WOODS', 25, '#3ddc84', '#f4fff0', 'Tiny green pins. So are you now, in a candy world.', { fx: { tiny: 1, candy: 1, sat: .6 } }],
  ['shroom_titan', 'Titan Toadstool', 'GLOW WOODS', 30, '#8a4a2a', '#ff6a6a', 'Heavy. You grow enormous and reality wobbles around your ankles.', { fx: { giant: 1, liquid: 1, zoom: .8, warm: .3 } }],
]);

add({ cat: 'Legendary', shops: [], use: 'vape', model: 'vape', charges: 30, dur: 75, onset: 1, tox: 14, fx: {} }, [
  ['mothership', 'The Mothership', 'NOT FROM HERE', 0, '#59ffd0', '#b05cff', 'A humming yart they gave you on the way out. Mythical. Two rips and you green out.', { fx: { swirl: .7, invert: .55, rings: .9, moon: .8, neon: .45, trail: 1, fish: .6, slowmo: .5, ripple: .5 } }],
]);

const FOOD = { cat: 'Food & Drink', use: 'eat', shops: ['quik', 'gas'], fx: {} };
add({ ...FOOD, shops: ['deli'] }, [
  ['hoagie_it', 'Italian Hoagie', 'UAUA', 8, '#0e6f74', '#ff8a1f', 'Built to order, a foot long.', { model: 'hoagie', after: { hunger: 65 }, flush: 6 }],
  ['hoagie_turkey', 'Turkey Hoagie', 'UAUA', 8, '#0e6f74', '#fff4dc', 'Turkey, lettuce, tomato, the works.', { model: 'hoagie', after: { hunger: 60 }, flush: 6 }],
  ['mac', 'Mac & Cheese', 'UAUA', 6, '#e8a020', '#0e6f74', 'A hot cup of it.', { model: 'cup', after: { hunger: 40 } }],
  ['pretzel', 'Soft Pretzel', 'UAUA', 3, '#a8632a', '#fff4dc', 'Warm, salty, twisted.', { model: 'pretzel', after: { hunger: 22 } }],
  ['smoothie', 'Mango Smoothie', 'UAUA', 5, '#ff8a1f', '#fff4dc', 'Cold and thick.', { model: 'cup', use: 'drink', after: { stamina: 20, hunger: 10 } }],
]);
add({ use: 'abstract', shops: [] }, [
  ['foreverroot', 'Forever Root', 'THE DEEP', 0, '#1f7a4a', '#c8ff6a', 'A glowing root from the bottom of the cave. Eat it and you never run out of breath again.', { cat: 'Mystery', model: 'root', dur: 40, onset: 1, tox: 3, fx: { sat: .5, hue: .25, chr: .15, bri: .08 } }],
]);
add({ use: 'vape', shops: [] }, [
  ['robotdih', 'Robot Dih', 'THE DEEP', 0, '#8b93a1', '#ff2a2a', 'A yart with a face. Every rip reboots you and puts you in a very fast chair for 45 seconds.', { cat: 'Robot', model: 'robot', charges: 60, dur: 45, onset: 1, tox: 2, fx: { hue: 1, wob: .7, chr: .9, trail: .7, sat: .9, shake: .2 } }],
]);
add(FOOD, [
  ['water', 'Spring Water', 'CLEARFALL', 2, '#bfe6ff', '#1877c9', 'Helps flush your system.', { model: 'water', use: 'drink', flush: 12, shops: ['quik', 'gas', 'club', 'diner', 'pharm', 'cinema'] }],
  ['volt', 'Volt Energy', 'VOLT', 4, '#111111', '#c8ff00', 'Caffeine slam. Stamina now, jitters later.', { model: 'can', use: 'drink', after: { stamina: 35 }, dur: 50, tox: 5, fx: { stam: .5, shake: .15 }, shops: ['quik', 'gas'] }],
  ['coffee', 'Hot Coffee', 'ROSIE\'S', 3, '#f5f0e6', '#7a4a2a', 'A quick shot of stamina.', { model: 'cup', use: 'drink', after: { stamina: 40 }, shops: ['diner', 'gas'] }],
  ['chips', 'Salt & Vinegar Chips', 'CRUNCHWAY', 3, '#2c7a7b', '#fefcbf', 'Loud and salty.', { model: 'bag', after: { hunger: 18 } }],
  ['choc', 'Milk Chocolate', 'BRAMBLE', 2, '#4a2a7a', '#ffd77a', 'Plain, honest chocolate.', { model: 'bar', after: { hunger: 12 } }],
  ['burger', 'Double Burger', 'ROSIE\'S', 11, '#e8a33d', '#6b3b1a', 'Fixes most problems.', { model: 'burger', after: { hunger: 60 }, flush: 8, shops: ['diner'] }],
  ['popcorn', 'Butter Popcorn', 'STARLITE', 7, '#d7263d', '#fff6e0', 'A bucket of it.', { model: 'popcorn', after: { hunger: 25 }, shops: ['cinema'] }],
  ['soda', 'Fountain Cola', 'STARLITE', 4, '#c1121f', '#ffffff', 'Mostly ice.', { model: 'cup', use: 'drink', after: { stamina: 15 }, shops: ['cinema', 'diner'] }],
  ['medkit', 'First Aid Kit', 'CEDAR', 35, '#f4f4f4', '#d62828', 'Restores 100 health.', { model: 'box', hp: 50, shops: ['pharm'] }],
  ['cleanslate', 'Clean Slate Program', 'CEDAR', 90, '#e8fff4', '#1f9d6b', 'Counselling kit: cuts all dependence and tolerance by more than half.', { model: 'box', detox: 1, shops: ['pharm'] }],
  ['tape', 'Lost Tape', '???', 40, '#2a2a2e', '#ff8c42', 'A mixtape somebody hid around town. Collectors pay for these.', { model: 'box', cat: 'Collectible', use: null, shops: [] }],
]);

/* Sweet-shop fiction from the corner delis */
add({ use: 'eat', cat: 'Mystery', shops: ['corner', 'fizz', 'black'], onset: 1.5, tox: 5, dur: 70, fx: {} }, [
  ['flipflops', 'Flip Flops', 'CORNER', 30, '#ff5a8a', '#2a2a5a', 'The town turns upside down. The sky is the floor now.', { model: 'pouch', dur: 45, fx: { flip: 1 } }],
  ['lookinglozenge', 'Looking Glass Lozenge', 'CORNER', 25, '#9fe8ff', '#ffffff', 'Everything swaps sides. Left is right and right is wrong.', { model: 'bar', fx: { looking: 1 } }],
  ['pogopops', 'Pogo Pops', 'CORNER', 20, '#ff9a1f', '#8aff5a', 'You cannot stop bouncing. Do not try.', { model: 'bag', fx: { bouncy: 1, fov: 8 } }],
  ['stretchtaffy', 'Stretch Taffy', 'CORNER', 25, '#ff77c8', '#fff0a0', 'Everybody in town grows twice as tall and very thin.', { model: 'bar', fx: { tall: 1, wob: .25 } }],
  ['pancakesyrup', 'Pancake Syrup', 'CORNER', 25, '#a8632a', '#ffd76a', 'Everybody goes flat and very wide.', { use: 'drink', model: 'water', fx: { flat: 1, warm: .3 } }],
  ['fastfizz', 'Fast Forward Fizz', 'CORNER', 35, '#c8ff00', '#111111', 'The whole town runs at triple speed. You do not.', { use: 'drink', model: 'can', fx: { fast: 1, chr: .2 } }],
  ['dragonpepper', 'Dragon Pepper', 'CORNER', 40, '#ff2a1a', '#ffd23f', 'Hot enough to see heat. Your feet will not stay still.', { model: 'vial', fx: { therm: .8, ripple: .5, speed: .5, warm: .8, shake: .25 } }],
  ['dreamfloat', 'Dream Float', 'CORNER', 45, '#b9a6ff', '#41e0ff', 'Slow, weightless and pastel.', { use: 'drink', model: 'cup', fx: { slowmo: .7, moon: 1, vapor: .8, trail: .5 } }],
]);
add({ use: 'firework', cat: 'Toys', shops: ['corner'], model: 'can', charges: 6, fx: {} }, [
  ['fireworks', 'Roof Rockets', 'CORNER', 20, '#d7263d', '#ffd23f', 'Six rockets. Point at the sky and use.', {}],
]);
add({ ...FOOD, shops: ['corner'] }, [
  ['choppedcheese', 'Chopped Cheese', 'CORNER', 7, '#c85a10', '#ffd23f', 'Hot off the flat top.', { model: 'hoagie', after: { hunger: 60 }, flush: 4 }],
  ['baglelox', 'Bagel with Lox', 'CORNER', 6, '#a8632a', '#ff8a7a', 'Everything bagel, the works.', { model: 'pretzel', after: { hunger: 45 } }],
  ['falafel', 'Falafel Cup', 'CORNER', 6, '#7a8a2a', '#f2e14c', 'Crispy, with tahini.', { model: 'cup', after: { hunger: 45 } }],
  ['sourpickle', 'Sour Pickle', 'CORNER', 2, '#4f8d2f', '#e8f4c0', 'Straight from the barrel.', { model: 'can', after: { hunger: 10, stamina: 10 } }],
  ['rugelach', 'Rugelach', 'CORNER', 4, '#8a4a2a', '#ffd77a', 'Chocolate, still warm.', { model: 'bar', after: { hunger: 20 } }],
  ['seeds', 'Sunflower Seeds', 'CORNER', 2, '#222222', '#f2d58a', 'You will be spitting shells for an hour.', { model: 'bag', after: { hunger: 8 } }],
]);

/* pulled out of the water; see fishing.js. Sold back at full price. */
add({ cat: 'Fish', shops: [], use: 'eat', model: 'fish', onset: 1, fx: {} }, [
  ['minnow', 'Minnow', 'LAKE', 4, '#9ab0c8', '#e8eef5', 'Barely counts.', { after: { hunger: 5 } }],
  ['bluegill', 'Bluegill', 'LAKE', 12, '#3a6ea8', '#ffb35c', 'A feisty little one.', { after: { hunger: 15 } }],
  ['bass', 'Largemouth Bass', 'LAKE', 28, '#4f7d2f', '#d8e8a0', 'The one everybody photographs.', { after: { hunger: 30 } }],
  ['catfish', 'Catfish', 'LAKE', 45, '#5a4a3a', '#c9b28a', 'Whiskers and attitude.', { after: { hunger: 40 } }],
  ['glowfish', 'Glow Fish', 'LAKE', 90, '#59ffd0', '#b05cff', 'It hums. Eat it if you dare.', { after: { hunger: 10 }, dur: 60, fx: { hue: .8, trail: .6, sat: .8, fish: .5 } }],
  ['mackerel', 'Mackerel', 'SEA', 15, '#2a6a8a', '#c8f0ff', 'Striped and quick.', { after: { hunger: 18 } }],
  ['salmon', 'Salmon', 'SEA', 40, '#e8785a', '#f4d0c0', 'Lox in the making.', { after: { hunger: 40 } }],
  ['tuna', 'Bluefin Tuna', 'SEA', 110, '#1a3a6a', '#d8e0f0', 'Heavy. Worth it.', { after: { hunger: 70 } }],
  ['swordfish', 'Swordfish', 'SEA', 180, '#3a4a7a', '#e8e8f8', 'Mind the pointy end.', { after: { hunger: 80 } }],
  ['shark', 'Baby Shark', 'SEA', 300, '#7a8a9a', '#ffffff', 'Small teeth, big price.', { after: { hunger: 80 } }],
  ['goldfishy', 'Golden Fish', '???', 1000, '#e8b423', '#fff2b0', 'Solid gold and somehow still wiggling.', { after: { hunger: 20 } }],
  ['oldboot', 'Old Boot', 'LOST', 1, '#5a3a22', '#2a1a10', 'Somebody is missing this.', { use: null, model: 'bag' }],
]);

/* the corner delis also carry a bit of everything */
const CORNER = ['harbor_red', 'loop_mango', 'fjord_mint', 'lager', 'fizz_cherry', 'polar', 'sunny', 'trail', 'cocoa', 'caffeine', 'light', 'toondrops', 'pixelpop', 'moonsugar', 'water', 'volt', 'coffee', 'chips', 'choc'];
for (const id of CORNER) { const it = ITEMS.find((i) => i.id === id); if (it && !it.shops.includes('corner')) it.shops = [...it.shops, 'corner']; }

/* one of each in the whole world; see relics.js */
add({ cat: 'Relic', shops: [], keep: true, fx: {} }, [
  ['mjolnir', 'Mjolnir', 'ASGARD', 0, '#8f97a6', '#c9a227', 'The old Norse hammer. Click throws it, F calls lightning, hold Space to fly.', { use: 'hammer', model: 'hammer' }],
  ['webslingers', 'Web Slingers', 'HOMEMADE', 0, '#d9dde4', '#22e6ff', 'Two wrist gadgets. Click to fire a line and swing on it.', { use: 'web', model: 'webs' }],
]);

/* cooked up in Fort Snack's field lab. All pretend. */
add({ cat: 'Army', shops: ['army'], use: 'eat', onset: 2, tox: 5, fx: {} }, [
  ['sgtsnack', 'Drill Sergeant Gummies', 'FORT SNACK', 30, '#4f7a3a', '#ffd23f', 'You will run everywhere and salute things.', { dur: 60, model: 'pouch', fx: { speed: .7, stam: 1, chr: .25 } }],
  ['nightowl', 'Night Ops Drops', 'FORT SNACK', 35, '#0f2a18', '#8aff5a', 'Everything goes neon, like you are on a mission.', { dur: 70, model: 'vial', use: 'drink', fx: { neon: 1, sat: .2 } }],
  ['tankfudge', 'Tank Fudge', 'FORT SNACK', 55, '#4a3020', '#c8ff6a', 'One square and you are the size of a tank.', { dur: 45, model: 'bar', fx: { giant: 1 } }],
  ['camocandy', 'Camo Candy', 'FORT SNACK', 60, '#566038', '#b9a77a', 'So well camouflaged that walls forget you are there.', { dur: 25, model: 'pouch', fx: { ghost: 1 } }],
  ['jetfizz', 'Paratrooper Fizz', 'FORT SNACK', 40, '#1c4e80', '#ffffff', 'Jump like the chute is already open.', { dur: 60, model: 'can', use: 'drink', fx: { moon: 1, fov: 6, speed: .2 } }],
]);
add({ use: 'portal', cat: 'Gadget', shops: ['guns'], model: 'portalgun', keep: true, fx: {} }, [
  ['portalgun', 'Portal Popper', 'HOMEBREW', 600, '#3a3550', '#ff9a1f', 'Pick any spot on the map, then walk through. Click or F.', {}],
]);

add({ cat: 'Scrap', shops: [], model: 'ironpoop', fx: {} }, [
  ['ironpoop', 'Iron Poop', 'ARI BAUM', 25, '#8c939c', '#d8dde4', 'Solid iron. Do not ask. Any shop pays scrap price for it.', {}],
]);

export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
