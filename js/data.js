'use strict';
/* Reference data: materials, species, vessels, templates and model constants.
   Edit values here; no other file holds them. Species ranges are indicative care ranges. */

const MAT={
  leca:{name:'LECA, 8–16 mm',short:'LECA',role:'drain',rho:0.35,por:0.80,fc:0.10,color:'#B5714A',pat:'circles'},
  lava:{dry:true,name:'Lava rock, 8–16 mm',short:'Lava rock',role:'drain',rho:0.95,por:0.62,fc:0.14,color:'#6A3A33',pat:'scoria'},
  mesh:{name:'Mesh barrier',short:'Mesh',role:'barrier',rho:0.10,por:0.9,fc:0,color:'#66766F',pat:'mesh',fixed:0.2},
  charcoal:{name:'Horticultural charcoal',short:'Charcoal',role:'amend',rho:0.25,por:0.70,fc:0.18,color:'#2F302F',pat:'shards'},
  abg:{name:'ABG mix',short:'ABG mix',role:'sub',rho:0.28,por:0.78,fc:0.45,color:'#563B29',pat:'mix'},
  coir:{name:'Coco coir',short:'Coco coir',role:'sub',rho:0.12,por:0.88,fc:0.58,color:'#77523A',pat:'fibre'},
  sphag:{name:'Sphagnum, long-fibre',short:'Sphagnum',role:'sub',rho:0.05,por:0.92,fc:0.62,color:'#A2895A',pat:'wavy'},
  akadama:{name:'Akadama, 2–4 mm',short:'Akadama',role:'sub',rho:0.72,por:0.68,fc:0.36,color:'#A66A3F',pat:'granule'},
  grit:{dry:true,name:'Mineral grit',short:'Mineral grit',role:'sub',rho:1.10,por:0.52,fc:0.17,color:'#8E877E',pat:'granule'},
  sand:{dry:true,name:'Horticultural sand',short:'Sand',role:'sub',rho:1.55,por:0.40,fc:0.10,color:'#C6B087',pat:'stipple'},
  litter:{name:'Leaf litter',short:'Leaf litter',role:'top',rho:0.06,por:0.90,fc:0.30,color:'#875A30',pat:'leaves'},
  sheetmoss:{name:'Sheet moss',short:'Sheet moss',role:'top',rho:0.04,por:0.90,fc:0.55,color:'#4E7836',pat:'moss'}
};
const ROLE_LABEL={drain:'Drainage',barrier:'Barrier',amend:'Amendment',sub:'Substrate',top:'Top dressing'};
const MOIST={wet:[0.85,1.35],moist:[0.65,1.0],damp:[0.45,0.9],dry:[0.12,0.5]};
const MOIST_LABEL={wet:'constantly wet',moist:'evenly moist',damp:'damp, never wet',dry:'dry between waterings',epi:'epiphytic'};
const GROUPS={fern:'Ferns',moss:'Mosses & mats',foliage:'Foliage',flower:'Flowering',brom:'Bromeliads',bog:'Carnivorous',arid:'Arid'};
/* rh %, t °C, dli mol·m⁻²·d⁻¹, root/h/w cm, la leaf area m². form names the drawing in js/plants.js; shape tunes it. */
const FLORA=[
 {key:'fittonia',group:'foliage',common:'Nerve plant',bin:'Fittonia albivenis',fam:'Acanthaceae',rh:[70,95],t:[18,27],dli:[2,6],moist:'moist',root:5,h:12,w:14,la:0.010,form:'fittonia',col:{leaf:'#355F37',leaf2:'#2C5230',vein:'#EDE5E8',stem:'#6B7B4D'}},
 {key:'fittoniaR',group:'foliage',common:"Nerve plant 'Red Anne'",bin:'Fittonia albivenis',fam:'Acanthaceae',rh:[70,95],t:[18,27],dli:[2,6],moist:'moist',root:5,h:12,w:14,la:0.010,form:'fittonia',col:{leaf:'#3B5A35',leaf2:'#31502F',vein:'#D45A72',stem:'#7A5050'}},
 {key:'duffii',group:'fern',common:'Lemon button fern',bin:"Nephrolepis cordifolia 'Duffii'",fam:'Nephrolepidaceae',rh:[60,90],t:[16,26],dli:[3,8],moist:'moist',root:7,h:30,w:30,la:0.030,form:'fern',col:{leaf:'#5A9440',leaf2:'#4B8135',stem:'#5E6E3A'}},
 {key:'heart',group:'fern',common:'Heart fern',bin:'Hemionitis arifolia',fam:'Pteridaceae',rh:[70,95],t:[18,27],dli:[2,6],moist:'moist',root:5,h:15,w:15,la:0.012,form:'heart',col:{leaf:'#2E5A33',leaf2:'#3F7244',vein:'#77A271',stem:'#2E2420'}},
 {key:'leucobryum',group:'moss',common:'Cushion moss',bin:'Leucobryum glaucum',fam:'Leucobryaceae',rh:[75,100],t:[10,24],dli:[2,8],moist:'moist',root:1,h:4,w:9,la:0.006,form:'moss',epi:true,col:{leaf:'#5F8C5D',leaf2:'#B1CDA2',vein:'#D3E3C6',stem:'#456B48'}},
 {key:'selaginella',group:'moss',common:"Krauss's spikemoss",bin:'Selaginella kraussiana',fam:'Selaginellaceae',rh:[75,100],t:[15,25],dli:[2,6],moist:'moist',root:3,h:7,w:14,la:0.008,form:'selag',col:{leaf:'#6CA445',leaf2:'#5A9139',stem:'#4C7A30'}},
 {key:'pilea',group:'foliage',common:'Aquamarine',bin:'Pilea glauca',fam:'Urticaceae',rh:[50,90],t:[16,27],dli:[4,10],moist:'damp',root:4,h:8,w:16,la:0.006,form:'pilea',col:{leaf:'#86A596',leaf2:'#9DB9AB',vein:'#CFE0D6',stem:'#9A4848'}},
 {key:'ficus',group:'foliage',common:'Creeping fig',bin:"Ficus pumila 'Minima'",fam:'Moraceae',rh:[50,90],t:[13,28],dli:[4,12],moist:'damp',root:4,h:10,w:20,la:0.008,form:'ficus',col:{leaf:'#4D8236',leaf2:'#5E9343',vein:'#86B26B',stem:'#6F6A3E'}},
 {key:'peperomia',group:'foliage',common:'String of turtles',bin:'Peperomia prostrata',fam:'Piperaceae',rh:[50,85],t:[18,27],dli:[4,10],moist:'damp',root:3,h:6,w:14,la:0.004,form:'peperomia',col:{leaf:'#4F6E47',leaf2:'#5E7F55',vein:'#BCD0B2',stem:'#7A4E52'}},
 {key:'soleirolia',group:'moss',common:"Baby's tears",bin:'Soleirolia soleirolii',fam:'Urticaceae',rh:[60,95],t:[10,24],dli:[4,10],moist:'moist',root:3,h:5,w:12,la:0.007,form:'tears',col:{leaf:'#8DBF55',leaf2:'#73A843',stem:'#5E8C36'}},
 {key:'cryptanthus',group:'brom',common:'Earth star',bin:'Cryptanthus bivittatus',fam:'Bromeliaceae',rh:[50,90],t:[18,29],dli:[6,14],moist:'damp',root:4,h:8,w:16,la:0.010,form:'star',col:{leaf:'#8A5260',leaf2:'#7A4552',vein:'#E2AEB6',stem:'#5E3A40'}},
 {key:'hypoestes',group:'foliage',common:'Polka dot plant',bin:'Hypoestes phyllostachya',fam:'Acanthaceae',rh:[50,85],t:[18,27],dli:[6,14],moist:'damp',root:6,h:25,w:18,la:0.015,form:'polka',col:{leaf:'#4D7A44',leaf2:'#44703C',vein:'#EE90A8',stem:'#6E7A4A'}},
 {key:'haworthia',group:'arid',common:'Zebra haworthia',bin:'Haworthiopsis attenuata',fam:'Asphodelaceae',rh:[20,55],t:[10,30],dli:[8,20],moist:'dry',root:6,h:12,w:12,la:0.004,form:'rosette',col:{leaf:'#2F4E39',leaf2:'#3A5E45',vein:'#E8EEE6',stem:'#22392A'}},
 {key:'tillandsia',group:'brom',common:'Air plant',bin:'Tillandsia ionantha',fam:'Bromeliaceae',rh:[40,75],t:[15,30],dli:[8,18],moist:'epi',root:0,h:7,w:7,la:0.003,form:'tilly',epi:true,col:{leaf:'#A6BDA2',leaf2:'#93AD90',vein:'#D2545F',stem:'#7E8F72'}},
 {key:'adiantum',group:'fern',common:'Maidenhair fern',bin:'Adiantum raddianum',fam:'Pteridaceae',rh:[65,95],t:[16,26],dli:[2,7],moist:'moist',root:6,h:24,w:28,la:0.022,form:'maidenhair',note:'Wilts quickly if the substrate dries out once.',col:{leaf:'#7DB04F',leaf2:'#92C262',vein:'#C3DE95',stem:'#2A1D1A'}},
 {key:'asplenium',group:'fern',common:"Bird's nest fern",bin:'Asplenium nidus',fam:'Aspleniaceae',rh:[60,90],t:[17,28],dli:[2,8],moist:'moist',root:6,h:28,w:34,la:0.040,form:'nest',note:'Grows far larger than this over the years; use a young plant.',col:{leaf:'#6DAF3E',leaf2:'#589A35',vein:'#3B4A22',stem:'#4A3622'}},
 {key:'thuidium',group:'moss',common:'Delicate fern moss',bin:'Thuidium delicatulum',fam:'Thuidiaceae',rh:[75,100],t:[8,24],dli:[2,7],moist:'moist',root:1,h:4,w:16,la:0.007,form:'feather',epi:true,col:{leaf:'#8DAA3C',leaf2:'#A9C24F',vein:'#CBDC80',stem:'#6F6B2A'}},
 {key:'chamaedorea',group:'foliage',common:'Parlour palm',bin:'Chamaedorea elegans',fam:'Arecaceae',rh:[45,85],t:[16,28],dli:[3,10],moist:'damp',root:8,h:34,w:30,la:0.035,form:'palm',note:'Suits tall vessels as a young plant.',col:{leaf:'#4E8A3C',leaf2:'#3F7733',vein:'#86B466',stem:'#6F8A48'}},
 {key:'syngonium',group:'foliage',common:'Arrowhead vine',bin:'Syngonium podophyllum',fam:'Araceae',rh:[50,90],t:[16,29],dli:[3,10],moist:'damp',root:6,h:22,w:22,la:0.022,form:'arrow',col:{leaf:'#6FA557',leaf2:'#5C934A',vein:'#DDEBC4',stem:'#7FA561'}},
 {key:'begonia',group:'foliage',common:'Eyelash begonia',bin:'Begonia bowerae',fam:'Begoniaceae',rh:[55,85],t:[16,27],dli:[3,9],moist:'damp',root:4,h:14,w:18,la:0.012,form:'begonia',col:{leaf:'#6E9440',leaf2:'#7FA54B',vein:'#C9D88F',stem:'#A0574D',dark:'#3A2118'}},
 {key:'maranta',group:'foliage',common:'Prayer plant',bin:'Maranta leuconeura',fam:'Marantaceae',rh:[60,90],t:[18,28],dli:[2,7],moist:'moist',root:6,h:16,w:24,la:0.020,form:'ovals',shape:{n:9,spread:2.7,petiole:0.34,ratio:0.62,band:'#A9C765',vw:0.055},col:{leaf:'#2F5E38',leaf2:'#3A6B40',vein:'#C7404F',stem:'#8A4F4A'}},
 {key:'macodes',group:'foliage',common:'Lightning jewel orchid',bin:'Macodes petola',fam:'Orchidaceae',rh:[70,95],t:[18,28],dli:[1.5,5],moist:'moist',root:4,h:9,w:14,la:0.008,form:'ovals',shape:{n:7,spread:2.9,petiole:0.22,ratio:0.7,net:true,vw:0.045},col:{leaf:'#23402A',leaf2:'#2B4A2F',vein:'#D9C45F',stem:'#6B3F3B'}},
 {key:'episcia',group:'flower',common:'Flame violet',bin:'Episcia cupreata',fam:'Gesneriaceae',rh:[65,95],t:[19,29],dli:[4,10],moist:'moist',root:4,h:11,w:18,la:0.011,form:'ovals',shape:{n:9,spread:2.8,petiole:0.24,ratio:0.66,band:'#B9C2A4',flower:'#E2452F',flowers:4,vw:0.05},col:{leaf:'#6B4536',leaf2:'#5C4A34',vein:'#C9D2B0',stem:'#7E4238'}},
 {key:'saintpaulia',group:'flower',common:'African violet',bin:'Streptocarpus ionanthus',fam:'Gesneriaceae',rh:[50,85],t:[17,27],dli:[4,12],moist:'damp',root:5,h:12,w:20,la:0.012,form:'ovals',shape:{n:11,spread:2.8,petiole:0.36,ratio:0.78,flower:'#6B4FC0',flowers:9,vw:0.04},note:'Formerly Saintpaulia ionantha.',col:{leaf:'#4C7A45',leaf2:'#5B8A50',vein:'#87AE74',stem:'#8C6A5A'}},
 {key:'neoregelia',group:'brom',common:"Neoregelia 'Fireball'",bin:"Neoregelia 'Fireball'",fam:'Bromeliaceae',rh:[50,90],t:[16,30],dli:[6,16],moist:'epi',root:0,h:12,w:18,la:0.010,form:'brom',epi:true,note:'Mount on wood or stone; keep a little water in the central cup.',col:{leaf:'#8E2F33',leaf2:'#A8433B',vein:'#5E8A3E',stem:'#5A1F26'}},
 {key:'dionaea',group:'bog',common:'Venus flytrap',bin:'Dionaea muscipula',fam:'Droseraceae',rh:[40,85],t:[5,32],dli:[12,30],moist:'wet',root:8,h:10,w:14,la:0.005,form:'flytrap',note:'Needs mineral-poor water and a cold winter rest of about 3 months, which this model does not simulate. A sealed vessel does not suit it.',col:{leaf:'#7FAE3E',leaf2:'#93BF4C',vein:'#D2404A',stem:'#6A9436'}},
 {key:'drosera',group:'bog',common:'Cape sundew',bin:'Drosera capensis',fam:'Droseraceae',rh:[40,85],t:[7,30],dli:[10,25],moist:'wet',root:8,h:14,w:16,la:0.004,form:'sundew',note:'Needs mineral-poor water and strong light to form dew.',col:{leaf:'#86A83F',leaf2:'#9DB94E',vein:'#D43F4C',stem:'#6D7F33'}},
 {key:'echeveria',group:'arid',common:'Mexican snowball',bin:'Echeveria elegans',fam:'Crassulaceae',rh:[20,55],t:[7,30],dli:[12,30],moist:'dry',root:5,h:8,w:13,la:0.006,form:'echeveria',col:{leaf:'#8FB3A6',leaf2:'#A7C7BA',vein:'#E3A7A6',stem:'#5F8578'}},
 {key:'lithops',group:'arid',common:'Living stone',bin:'Lithops lesliei',fam:'Aizoaceae',rh:[15,50],t:[7,32],dli:[15,35],moist:'dry',root:6,h:3.5,w:9,la:0.002,form:'lithops',note:'Water only in its growing season; rots quickly in humid air.',col:{leaf:'#B08D6A',leaf2:'#C7A783',vein:'#6B4A33',stem:'#8A7A63'}},
 {key:'mammillaria',group:'arid',common:'Ladyfinger cactus',bin:'Mammillaria elongata',fam:'Cactaceae',rh:[15,50],t:[7,32],dli:[15,35],moist:'dry',root:5,h:12,w:14,la:0.003,form:'cactus',col:{leaf:'#6F9152',leaf2:'#84A562',vein:'#E9C55F',stem:'#4E6B3A'}}
];
const HARD=[
 {key:'seiryu',common:'Seiryu stone',bin:'Calcareous limestone',rho:2.7,fill:0.5,w:14,h:10,form:'stone',kind2:'seiryu',note:'Calcareous; slowly raises substrate pH',col:{leaf:'#8C9398',leaf2:'#BFC5C8',vein:'#EEF0F0',stem:'#596064'}},
 {key:'dragon',common:'Dragon stone',bin:'Ohko clay-mineral stone',rho:2.1,fill:0.5,w:16,h:9,form:'stone',kind2:'dragon',note:'pH-inert; deep pockets hold moss and epiphytes',col:{leaf:'#9F8460',leaf2:'#C7AD88',vein:'#6B553A',stem:'#6B553A'}},
 {key:'lavarock',common:'Lava boulder',bin:'Basaltic scoria',rho:1.2,fill:0.5,w:10,h:8,form:'stone',kind2:'lava',note:'Porous; wicks moisture, good moss anchor',col:{leaf:'#5C3833',leaf2:'#80524A',vein:'#2E1A17',stem:'#3A2420'}},
 {key:'spider',common:'Spiderwood',bin:'Rhododendron root wood',rho:0.6,fill:0.08,w:26,h:22,form:'wood',note:'Soak and scrub before use; may grow harmless white fungus',col:{leaf:'#7E5E42',leaf2:'#A88866',stem:'#5B3F2A'}},
 {key:'cork',common:'Cork bark flat',bin:'Quercus suber bark',rho:0.24,fill:0.18,w:18,h:14,form:'cork',note:'Rot-resistant background or epiphyte mount',col:{leaf:'#6A4A34',leaf2:'#8E6C50',stem:'#3F2B1E'}},
 {key:'slate',common:'Slate stack',bin:'Metamorphic slate',rho:2.75,fill:0.45,w:16,h:8,form:'slate',note:'pH-inert; ledges carry moss and epiphytes',col:{leaf:'#55606B',leaf2:'#7F8B96',vein:'#A9B3BB',stem:'#2F3840'}},
 {key:'pebbles',common:'River pebbles',bin:'Rounded quartzite',rho:2.6,fill:0.35,w:14,h:4,form:'pebbles',note:'pH-inert; for edging and dry stream beds',col:{leaf:'#A79C8B',leaf2:'#CFC6B6',vein:'#6F6A63',stem:'#6E665B'}}
];
const DEF={}; FLORA.forEach(d=>{d.kind='plant';DEF[d.key]=d}); HARD.forEach(d=>{d.kind='hard';DEF[d.key]=d});
const LIDS={closed:{ach:0.15,U:4.5,label:'closed'},vented:{ach:1.2,U:5.5,label:'vented'},open:{ach:6,U:7,label:'open'}};
const LIGHT={
  efficacy:2.2,        // LED efficacy, µmol·J⁻¹
  utilisation:0.65,    // share of emitted light that reaches the canopy
  heatFraction:0.5,    // share of LED power that warms the vessel
  roomPeak:6           // midday PPFD from room light, µmol·m⁻²·s⁻¹
};
/* Rate constants of the simulation. Assumed values, not fitted to measurements. */
const MODEL={
  fanAch:2,            // extra air changes per hour with the fan on
  sprayMl:1.2,         // water per spray, mL
  sprayVapour:0.4,     // share of a spray that evaporates at once
  soilEvap:5,          // soil evaporation, g·h⁻¹ per m² per g·m⁻³ deficit
  transpDay:6,         // transpiration, lights on, same unit per m² leaf
  transpNight:1,       // transpiration, lights off
  condense:4,          // condensation on glass, per m² glass
  capillary:0.05,      // capillary return from the reservoir, L·h⁻¹ per m²
  meshFactor:0.3,      // capillary return left with a mesh barrier in place
  maxPhoto:8,          // light- and CO₂-saturated uptake, µmol·m⁻²·s⁻¹
  leafResp:0.35,       // leaf respiration, µmol·m⁻²·s⁻¹
  soilResp:0.25,       // substrate respiration, µmol·m⁻²·s⁻¹
  litterResp:1.4,      // multiplier on soil respiration with leaf litter
  roomCO2:420,         // CO₂ in room air, µmol·mol⁻¹
  crewMould:0.45,      // multiplier on mould risk with a clean-up crew
  mouldTau:30,         // hours for mould risk to approach its target
  vigourTau:36         // hours for vigour to approach its target
};
const VESSELS={
  tank45:{label:'Tank 45 × 30 × 45 cm',shape:'rect',W:45,D:30,H:45},
  cube30:{label:'Cube 30 × 30 × 30 cm',shape:'rect',W:30,D:30,H:30},
  low60:{label:'Low tank 60 × 30 × 30 cm',shape:'rect',W:60,D:30,H:30},
  tall30:{label:'Tall tank 30 × 30 × 60 cm',shape:'rect',W:30,D:30,H:60},
  cloche25:{label:'Cloche Ø 25 × 35 cm',shape:'cloche',W:25,D:25,H:35},
  custom:{label:'Custom dimensions'}
};
const TEMPLATES={
  tropical:{name:'Tropical closed tank (example)',vessel:{shape:'rect',W:45,D:30,H:45},grade:4,
    layers:[{mat:'leca',th:4},{mat:'mesh'},{mat:'abg',th:7},{mat:'litter',th:1}],
    care:{lid:'closed',fan:false,crew:true,lightW:10,photo:12,onHour:8,roomT:21,roomRH:45},
    items:[{key:'spider',x:27,dy:-3,z:1,scale:1},{key:'seiryu',x:12,dy:-2,z:0,scale:0.9},{key:'seiryu',x:36,dy:-2.5,z:2,scale:0.7,flip:true},
      {key:'duffii',x:37,z:2,scale:0.85},{key:'heart',x:21,z:1,scale:0.9},{key:'fittonia',x:6,z:0,scale:0.9},{key:'fittoniaR',x:41,z:0,scale:0.8},
      {key:'selaginella',x:24,z:0},{key:'leucobryum',x:12,dy:6,z:0,scale:0.8},{key:'pilea',x:31,z:0,scale:0.9},{key:'soleirolia',x:17,z:2,scale:0.9}]},
  arid:{name:'Arid open tank (example)',vessel:{shape:'rect',W:40,D:25,H:25},grade:-3,start:0.15,
    layers:[{mat:'lava',th:2},{mat:'mesh'},{mat:'grit',th:6},{mat:'sand',th:1}],
    care:{lid:'open',fan:false,crew:false,lightW:28,photo:13,onHour:7,roomT:23,roomRH:40},
    items:[{key:'dragon',x:27,dy:-2,z:1},{key:'mammillaria',x:33,z:2},{key:'haworthia',x:8,z:1},{key:'echeveria',x:16,z:0},{key:'lithops',x:24,z:0},{key:'haworthia',x:35,z:0,scale:0.75},{key:'pebbles',x:6,dy:-1,z:0,scale:0.6}]},
  cloche:{name:'Moss cloche (example)',vessel:{shape:'cloche',W:25,D:25,H:35},grade:2,
    layers:[{mat:'leca',th:2.5},{mat:'mesh'},{mat:'akadama',th:2},{mat:'sphag',th:3},{mat:'sheetmoss',th:0.5}],
    care:{lid:'closed',fan:false,crew:true,lightW:4,photo:11,onHour:8,roomT:20,roomRH:50},
    items:[{key:'lavarock',x:9,dy:-1.5,z:1},{key:'leucobryum',x:9,dy:4.5,z:0,scale:0.7},{key:'leucobryum',x:17,z:0},{key:'selaginella',x:15,z:2,scale:0.8},{key:'fittonia',x:5,z:0,scale:0.65}]},
  fernery:{name:'Fern gully (example)',vessel:{shape:'rect',W:60,D:30,H:45},grade:5,
    layers:[{mat:'leca',th:3.5},{mat:'mesh'},{mat:'abg',th:8},{mat:'litter',th:0.5}],
    care:{lid:'closed',fan:false,crew:true,lightW:14,photo:12,onHour:8,roomT:21,roomRH:45},
    items:[{key:'cork',x:12,dy:-1.5,z:2,scale:1.2},{key:'spider',x:36,dy:-3,z:1,scale:1.05,flip:true},{key:'slate',x:44,dy:-1.5,z:0,scale:0.8},
      {key:'asplenium',x:13,z:1,scale:0.8},{key:'adiantum',x:49,z:1,scale:0.9},{key:'duffii',x:30,z:2,scale:0.8},{key:'macodes',x:22,z:0},{key:'maranta',x:33,z:0,scale:0.75},{key:'episcia',x:6,z:0,scale:0.85},
      {key:'thuidium',x:43,dy:4.5,z:0,scale:0.8},{key:'selaginella',x:54,z:0},{key:'leucobryum',x:27,z:0,scale:0.7}]},
  bog:{name:'Bog garden (example)',vessel:{shape:'rect',W:45,D:30,H:30},grade:2,start:1,
    layers:[{mat:'grit',th:1.5},{mat:'sphag',th:9}],
    care:{lid:'open',fan:false,crew:false,lightW:38,photo:14,onHour:7,roomT:20,roomRH:55},
    items:[{key:'spider',x:31,dy:-3,z:2,scale:0.65},{key:'drosera',x:10,z:1},{key:'dionaea',x:20,z:0},{key:'dionaea',x:32,z:0,scale:0.8},{key:'drosera',x:38,z:1,scale:0.85},{key:'pebbles',x:6,dy:-1,z:0,scale:0.6}]},
  empty:{name:'Untitled build',vessel:{shape:'rect',W:45,D:30,H:45},grade:0,
    layers:[{mat:'leca',th:3},{mat:'mesh'},{mat:'abg',th:6}],
    care:{lid:'closed',fan:false,crew:false,lightW:10,photo:12,onHour:8,roomT:21,roomRH:45},items:[]}
};
