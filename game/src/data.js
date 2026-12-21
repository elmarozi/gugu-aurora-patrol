// Gugu Aurora Patrol — data: ten patrols (72 objective quotas), 3 aircraft,
// 20 upgrade levels, 12 hamlets, 12 Royal Mail contracts, 13 medals.
// v3 adds Canyon Rescue Run (numbered slalom in order + wall near-miss) and
// Solstice Night Ferry (lighthouse-beam photo passes + ferry-deck landing).
// Every patrol mixes terrain, weather and time of day, and adds its own
// quota of rings, drones, fish, cargo drops, penguin rescues and storm gates.
'use strict';

const MISSIONS = [
  { id:1, name:'Dawn Coast Rescue', sub:'First light over Penguin Bay', terrain:'Coast & runway', weather:'Clear', time:'Dawn',
    desc:'Thread rings, drop cargo (C), scoop stranded penguins off the floes (B) and deliver them to a hamlet pad — then land.',
    rings:5, drones:3, fish:6, cargo:2, rescue:1, gates:2, slalom:0, ferry:0, timeSec:150, wind:0, spires:.25, droneHp:2, droneFire:2.7, reward:320, stars:[4000,7000,10500],
    pal:{skyTop:'#274b8f',skyMid:'#e88ca0',skyBot:'#ffd9a0',sun:'#fff3c4',sunY:.60,far:'#5a6fae',near:'#33477c',ground:'#69a85e',ground2:'#1f6f96',line:'#eaf6ff',accent:'#ffb703',aurora:.25} },
  { id:2, name:'Pine Valley Slalom', sub:'Storm gates between the pines', terrain:'Pine valley', weather:'Light snow', time:'Morning',
    desc:'Paired storm gates chain timer bonuses. Stay centred, keep the chain alive, mind the crosswind.',
    rings:6, drones:5, fish:8, cargo:2, rescue:2, gates:4, slalom:0, ferry:0, timeSec:160, wind:2, spires:.45, droneHp:2, droneFire:2.4, reward:480, stars:[5200,8800,13000],
    pal:{skyTop:'#35749e',skyMid:'#9fd8e8',skyBot:'#e8f7ee',sun:'#ffffff',sunY:.30,far:'#4a7a6a',near:'#234d3a',ground:'#dcefe2',ground2:'#3d7a52',line:'#ffffff',accent:'#2ec4b6',aurora:.1} },
  { id:3, name:'Blizzard Pass', sub:'Ice spires in a whiteout', terrain:'Ice spires', weather:'Blizzard', time:'Midday storm',
    desc:'Baron Blizzard seeded the pass with spires and stranded a whole floe of penguins. Barrel-roll (F) or loop (G) through trouble.',
    rings:7, drones:6, fish:8, cargo:3, rescue:2, gates:4, slalom:0, ferry:0, timeSec:170, wind:6, spires:.9, droneHp:3, droneFire:2.1, reward:700, stars:[6400,10500,15500],
    pal:{skyTop:'#5b7fa6',skyMid:'#a8c4de',skyBot:'#eef6fb',sun:'#f4faff',sunY:.22,far:'#7d9bbd',near:'#46617f',ground:'#eaf4fb',ground2:'#b9d6ea',line:'#ffffff',accent:'#4cc9f0',aurora:.15} },
  { id:4, name:'Aurora Dusk Strike', sub:'Drones under the northern lights', terrain:'Frozen fjord', weather:'Aurora', time:'Dusk',
    desc:'A drone squadron hides in the aurora glow. Photo-pass the lantern hamlets (V) between dogfights.',
    rings:7, drones:8, fish:10, cargo:3, rescue:3, gates:5, slalom:0, ferry:0, timeSec:180, wind:3, spires:.6, droneHp:3, droneFire:1.9, reward:950, stars:[7600,12400,18000],
    pal:{skyTop:'#0e1a4d',skyMid:'#3b2a7a',skyBot:'#c65d8f',sun:'#ffd6e8',sunY:.76,far:'#2c3a6e',near:'#16224a',ground:'#3f74a8',ground2:'#163d5c',line:'#cfeaff',accent:'#80ffdb',aurora:1} },
  { id:5, name:'Ember Ash Canyon', sub:'Volcano run, ash in the intakes', terrain:'Volcanic canyon', weather:'Ashfall', time:'Sunset',
    desc:'The old volcano woke up. Storm-gate slalom through the canyon — do not melt the scarf.',
    rings:8, drones:9, fish:10, cargo:3, rescue:3, gates:6, slalom:0, ferry:0, timeSec:180, wind:5, spires:1, droneHp:4, droneFire:1.7, reward:1250, stars:[8800,14200,20500],
    pal:{skyTop:'#4a1f3d',skyMid:'#b03a48',skyBot:'#ff9e57',sun:'#ffe3b3',sunY:.64,far:'#6e3348',near:'#3d1f2e',ground:'#5c4033',ground2:'#8a3324',line:'#ffd9a0',accent:'#ffcf56',aurora:.2} },
  { id:6, name:'Galaxy Aurora Finale', sub:'The crown route, under the stars', terrain:'Starlit ice cap', weather:'Aurora night', time:'Midnight',
    desc:'Baron Blizzard\'s elite wing guards the Galaxy Crown. Loops, rescues, gates — one perfect patrol ends the war.',
    rings:9, drones:11, fish:12, cargo:4, rescue:4, gates:6, slalom:0, ferry:0, timeSec:200, wind:4, spires:.8, droneHp:4, droneFire:1.5, reward:1900, stars:[10500,17000,24500],
    pal:{skyTop:'#04071a',skyMid:'#141b4d',skyBot:'#3b2a7a',sun:'#f4f6ff',sunY:.20,far:'#1c2450',near:'#0d1230',ground:'#6f9cc4',ground2:'#1b2c5e',line:'#d8ecff',accent:'#c77dff',aurora:1} },
  { id:7, name:'Volcano Mail Run', sub:'Royal Mail over the lava fjord', terrain:'Lava fjord', weather:'Ashfall', time:'Ember dusk',
    desc:'The volcano post route: drop Royal Mail cargo, photo-pass the hamlets for contract stamps, dodge ash and elite drones.',
    rings:9, drones:12, fish:12, cargo:5, rescue:4, gates:7, slalom:0, ferry:0, timeSec:210, wind:6, spires:1.1, droneHp:4, droneFire:1.45, reward:2400, stars:[12000,19500,28000],
    pal:{skyTop:'#2a0f1e',skyMid:'#8a2432',skyBot:'#ff7b3d',sun:'#ffd9a0',sunY:.58,far:'#5e2a33',near:'#33161f',ground:'#4a2c22',ground2:'#b33a1e',line:'#ffd9a0',accent:'#ffcf56',aurora:.3} },
  { id:8, name:'Paper-Crane Thermal Valley', sub:'Ride thermals with the crane flock', terrain:'Crane valley', weather:'Thermal breeze', time:'Crane dawn',
    desc:'A thousand paper cranes ride the valley thermals. Chain storm gates, rescue the last floes, stamp the final Royal Mail contracts.',
    rings:10, drones:13, fish:14, cargo:5, rescue:5, gates:8, slalom:0, ferry:0, timeSec:220, wind:5, spires:.85, droneHp:5, droneFire:1.35, reward:3000, stars:[14000,22500,32000],
    pal:{skyTop:'#1d4e6e',skyMid:'#7fc8bc',skyBot:'#ffd6e8',sun:'#fff3c4',sunY:.42,far:'#3f7a72',near:'#1e4d47',ground:'#bfe3d0',ground2:'#4a9e8f',line:'#ffffff',accent:'#ff8fab',aurora:.55} },
  { id:9, name:'Canyon Rescue Run', sub:'Numbered slalom between the walls', terrain:'Rescue canyon', weather:'Canyon breeze', time:'Golden hour',
    desc:'Thread the NUMBERED slalom gates IN ORDER (next gate glows gold — out of order earns nothing), skim the canyon walls for near-miss bonuses, and scoop stranded penguins off the rock ledges (B).',
    rings:6, drones:8, fish:10, cargo:3, rescue:4, gates:4, slalom:8, ferry:0, timeSec:220, wind:3, spires:.7, droneHp:4, droneFire:1.6, reward:3400, stars:[15000,24000,34000],
    pal:{skyTop:'#2a4d8f',skyMid:'#e88c5a',skyBot:'#ffd9a0',sun:'#fff3c4',sunY:.5,far:'#8a5a44',near:'#5c3a2e',ground:'#a06844',ground2:'#2e7fa8',line:'#ffe9c4',accent:'#ffb703',aurora:.15} },
  { id:10, name:'Solstice Night Ferry', sub:'Lighthouse beams over moonlit water', terrain:'Moonlit strait', weather:'Solstice night', time:'Midnight',
    desc:'Photo-pass (V) ONLY while a rotating lighthouse beam sweeps across you, guard the lit night ferry below, then land on its moving deck.',
    rings:7, drones:10, fish:12, cargo:4, rescue:3, gates:5, slalom:0, ferry:3, timeSec:230, wind:4, spires:.5, droneHp:5, droneFire:1.4, reward:4200, stars:[17000,27000,38000],
    pal:{skyTop:'#02061c',skyMid:'#10204d',skyBot:'#274b7a',sun:'#f4f6ff',sunY:.18,far:'#16264d',near:'#0a1730',ground:'#123a5e',ground2:'#081f3a',line:'#cfeaff',accent:'#ffe9a8',aurora:.85} },
];

const PLANES = [
  { id:'cub', name:'Gugu Cub', role:'Royal trainer', price:0, desc:'Forgiving wings, big rescue net, bigger heart.',
    speed:5, handling:6, armor:5, fire:5, body:'#e63946', wing:'#f4f1de', trim:'#ffb703', canopy:'#a8dadc' },
  { id:'icewing', name:'Icewing Interceptor', role:'Fjord interceptor', price:800, desc:'Twin frost jets, sharper turn, built for aurora patrols.',
    speed:8, handling:8, armor:6, fire:7, body:'#1d6fb8', wing:'#dff3ff', trim:'#4cc9f0', canopy:'#caf0f8' },
  { id:'galaxy', name:'Galaxy Crown Jet', role:'Crown flagship', price:2000, desc:'Holographic Galaxy livery, crown on the tail, thunder in the guns.',
    speed:10, handling:9, armor:8, fire:10, body:'#3b2a7a', wing:'#241547', trim:'#ffcf56', canopy:'#e0aaff' },
];

const UPGRADES = [
  { id:'engine', name:'Engine', icon:'🚀', max:5, desc:'Higher cruise speed and a longer boost tank.' },
  { id:'armor', name:'Armor', icon:'🛡️', max:5, desc:'+12 hull per level. Spires and drones hurt less.' },
  { id:'magnet', name:'Fish Magnet', icon:'🧲', max:5, desc:'Wider fish pickup radius and richer fish score.' },
  { id:'winch', name:'Rescue Winch', icon:'🪝', max:5, desc:'Wider rescue scoop and richer rescue score.' },
];
const upgradeCost = (level) => 150 + level * 150;

// Twelve named lantern hamlets on named shores — festival flyovers + photo passes.
const HAMLETS = [
  ['Aurora Lantern Cove','Penguin Bay'], ['Crownlight Village','King\'s Shore'],
  ['Icebell Harbour','Bellwater Sound'], ['Galaxy Lantern Bay','Starfall Coast'],
  ['Pineglow Hamlet','Pineglow Reach'], ['Frostfire Village','Ember Strand'],
  ['Moonlit Fishmarket','Moonwater Bay'], ['Stormgate Landing','Gale Shore'],
  ['Penguin Post Office','Parcel Point'], ['Aurora Observatory','Skywatch Head'],
  ['Lantern Bridge Town','Bridgewater'], ['Crown Jewel Port','Jewelwater Harbour'],
];

// Twelve Royal Mail contracts — one stamp per hamlet, earned in play by a
// photo pass (V), a rescue delivery (B) or a cargo drop (C) at that hamlet.
const CONTRACTS = HAMLETS.map(([name, shore], i) => ({
  id: i, hamlet: name, shore, name: name + ' Royal Mail',
}));

const MEDALS = [
  { id:'festival', icon:'🏮', name:'Lantern Festival', hint:'Fly over 3 hamlets' },
  { id:'photo', icon:'📸', name:'Photo Ace', hint:'3 photo passes' },
  { id:'loop', icon:'➰', name:'Loop Ace', hint:'2 loop-the-loops' },
  { id:'roll', icon:'🌀', name:'Barrel Roll', hint:'2 barrel rolls' },
  { id:'rescue', icon:'🐧', name:'Rescue Hero', hint:'Deliver every penguin' },
  { id:'slalom', icon:'⛩️', name:'Storm Slalom', hint:'Chain 4 storm gates' },
  { id:'cargo', icon:'📦', name:'Cargo Master', hint:'Drop every crate' },
  { id:'rings', icon:'⭕', name:'Ring Ace', hint:'Thread every ring' },
  { id:'drones', icon:'🛸', name:'Drone Ace', hint:'Splash every drone' },
  { id:'landing', icon:'🛬', name:'Perfect Landing', hint:'Centred LAND gate' },
  { id:'canyon', icon:'🏜️', name:'Canyon Ace', hint:'3 wall near-misses' },
  { id:'beam', icon:'🔦', name:'Beam Photographer', hint:'3 lighthouse-beam photos' },
  { id:'ferrydeck', icon:'⛴️', name:'Ferry Deck Landing', hint:'Land on the night ferry' },
];
const SAVE_KEY = 'gugu-aurora-patrol-v1';
