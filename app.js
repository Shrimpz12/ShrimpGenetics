const PROFILE_STORAGE_KEY = "snakestuff-device-profiles";
const ACTIVE_USER_KEY = "snakestuff-device-user";
const LEGACY_SAVE_KEY = "snakestuff-browser-save";
const TEMPERAMENTS = ["Docile","Curious","Skittish","Energetic","Hardy","Stubborn","Aggressive","Intolerant","Fierce"];
const SHRIMP_PATTERNS = ["Wild","Striped","Freckled","Rings"];
const BASE_BREED_COOLDOWN_MS=300000;
const BASE_HATCH_TIME_MS=20000;
const BABY_STAGE_DURATION_MS=10*60*1000;
const BASE_INCUBATOR_CAPACITY=8;
const BASE_COLLECTION_CAPACITY=20;
const COLLECTION_SLOTS_PER_LEVEL=5;
const BASE_BATTLE_REWARD=60;
const BATTLE_COINS_PER_LEVEL=100;
const UPGRADE_DEFINITIONS=[
  {id:"breedCooldown",name:"Breed cooldown reduction",maxLevel:15,baseCost:1200,costIncreaseRate:0.2,description:"Each level reduces each shrimp's 5-minute breeding cooldown by 3%."},
  {id:"hatchTime",name:"Hatch time",maxLevel:10,baseCost:1200,costIncreaseRate:0.2,description:"Each level reduces egg hatch time by 5%."},
  {id:"rarity",name:"Rarity",maxLevel:5,baseCost:2500,costIncreaseRate:0.2,description:"Each level gives offspring a 1% chance to gain one random new heterozygous morph."},
  {id:"incubatorSpace",name:"Incubator space",maxLevel:20,baseCost:1600,costIncreaseRate:0.2,description:"Each level adds 2 egg slots."},
  {id:"collectionSpace",name:"Collection capacity",maxLevel:25,baseCost:1000,costIncreaseRate:0.1,description:"Each level adds 5 shrimp slots; cost rises by 10% per level."},
  {id:"battleCoins",name:"Battle coin bonus",maxLevel:5,baseCost:1500,costIncreaseRate:0.2,description:"Each level adds 100 coins to each battle victory reward; cost rises by 20% per level."}
];
const UPGRADE_BY_ID=new Map(UPGRADE_DEFINITIONS.map(upgrade=>[upgrade.id,upgrade]));
const SIZE_TIERS = [
  {name:"Dwarf",minLength:1,maxLength:1.5,minWeight:0.05,maxWeight:0.15,assetScale:0.65,chance:8},
  {name:"Small",minLength:1.8,maxLength:2.5,minWeight:0.2,maxWeight:0.5,assetScale:0.82,chance:16},
  {name:"Average",minLength:2.8,maxLength:3.5,minWeight:0.6,maxWeight:1.2,assetScale:1,chance:30},
  {name:"Medium",minLength:4,maxLength:5.5,minWeight:1.5,maxWeight:3.5,assetScale:1.2,chance:25},
  {name:"Large",minLength:6.5,maxLength:9,minWeight:5,maxWeight:12,assetScale:1.5,chance:15},
  {name:"Jumbo",minLength:10,maxLength:18,minWeight:15,maxWeight:60,assetScale:2,chance:6}
];
const SIZE_TIER_BY_NAME = new Map(SIZE_TIERS.map(tier=>[tier.name,tier]));

function normalizedUpgradeLevels(upgrades={}) {
  return Object.fromEntries(UPGRADE_DEFINITIONS.map(({id,maxLevel})=>{
    const level=Number(upgrades[id]);
    return [id,Number.isFinite(level)?Math.min(maxLevel,Math.max(0,Math.floor(level))):0];
  }));
}

function upgradeCost(id) {
  const definition=UPGRADE_BY_ID.get(id);
  if(!definition) return null;
  const level=state.upgrades[id];
  if(level>=definition.maxLevel) return null;
  return Math.ceil(definition.baseCost*(1+definition.costIncreaseRate)**level);
}

function breedCooldownDuration() {
  return Math.round(BASE_BREED_COOLDOWN_MS*(1-0.03*state.upgrades.breedCooldown));
}

function shrimpBreedCooldownRemaining(shrimp,now=Date.now()) {
  return Math.max(0,(Number(shrimp?.nextBreedAt)||0)-now);
}

function hatchDuration() {
  return Math.round(BASE_HATCH_TIME_MS*(1-0.05*state.upgrades.hatchTime));
}

function incubatorCapacity() {
  return BASE_INCUBATOR_CAPACITY+state.upgrades.incubatorSpace*2;
}

function collectionCapacity() {
  return BASE_COLLECTION_CAPACITY+state.upgrades.collectionSpace*COLLECTION_SLOTS_PER_LEVEL;
}

function battleCoinReward() {
  return BASE_BATTLE_REWARD+state.upgrades.battleCoins*BATTLE_COINS_PER_LEVEL;
}

function clutchSizeForFreeSlots(freeSlots,roll=Math.random()) {
  if(freeSlots<=0) return 0;
  return Math.min(3+Math.floor(roll*6),Math.floor(freeSlots));
}

function formatDuration(milliseconds) {
  const totalSeconds=Math.ceil(Math.max(0,milliseconds)/1000);
  const minutes=Math.floor(totalSeconds/60);
  const seconds=totalSeconds%60;
  return minutes?`${minutes}:${String(seconds).padStart(2,"0")}`:`${seconds}s`;
}

function upgradeEffectDescription(id,level) {
  if(id==="breedCooldown") return `Cooldown: ${formatDuration(BASE_BREED_COOLDOWN_MS*(1-0.03*level))}`;
  if(id==="hatchTime") return `Hatch time: ${formatDuration(BASE_HATCH_TIME_MS*(1-0.05*level))}`;
  if(id==="rarity") return `New het chance: ${level}% per offspring`;
  if(id==="incubatorSpace") return `Capacity: ${BASE_INCUBATOR_CAPACITY+level*2} eggs`;
  if(id==="collectionSpace") return `Capacity: ${BASE_COLLECTION_CAPACITY+level*COLLECTION_SLOTS_PER_LEVEL} shrimp`;
  if(id==="battleCoins") return `Victory reward: ${BASE_BATTLE_REWARD+level*BATTLE_COINS_PER_LEVEL} coins`;
  return "";
}

function morphGeneKey(morph) {
  if(morph.gene) return morph.gene;
  const slug=morph.name.toLowerCase().replace(/&/g," and ").replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");
  return `morph_${slug}`;
}
const SPECIAL_TRAITS = ["extra_feelers","blind","dull","vibrant","bioluminescence"];
const SUPER_TRAITS = ["extra_feelers","dull","vibrant"];
const TRAIT_LABELS = {
  extra_feelers:"Extra feelers",
  blind:"Blind",
  dull:"Dull",
  vibrant:"Vibrant",
  bioluminescence:"Bioluminescence"
};
const SHRIMP_SPECIES = ["Normal","Angelic","Devil","Nephilim"];
const FACTION_SPECIES_COST = 1000;
const BASE_SHRIMP_SELL_VALUE = 100;
const SHRIMP_SPECIES_SELL_MULTIPLIER = {Normal:1,Angelic:1.5,Devil:1.5,Nephilim:3};
const TRAITS = [...new Set([...SHRIMP_MORPHS.map(morphGeneKey),...SPECIAL_TRAITS])];
const MORPH_BY_NAME = new Map(SHRIMP_MORPHS.map(morph=>[morph.name,morph]));
const MORPH_BY_GENE = new Map(SHRIMP_MORPHS.map(morph=>[morphGeneKey(morph),morph]));
const REDEEMABLE_CODES = new Map([["HOUSEISGAY",1000000]]);
const MORPH_COLORS = {
  albino:"#f3cbd5", axanthic:"#afb4b7", leucism:"#f7f7f2", melanistic:"#2c2927",
  piebald:"#efefea", erythristic:"#c93c42", clown:"#cd7f32", pastel:"#f4cd70", banana:"#f5deb3",
  leopard:"#704f30", fire:"#ed763f", strawberry:"#c4485c", sunkissed:"#ee9f3d",
  cinnamon:"#925334", chocolate:"#5e3828", sable:"#684a38", mahogany:"#70302a",
  red_factor:"#be2e30", tomato:"#dc2d37", normal:"#ffa500"
};

let state;
let currentView = "hub";
let selectedAquariumCollectionShrimpId = null;
let deviceUsername = "";
let deviceProfiles = {};
let selectedShrimpId = null;
let breederMotherId = null;
let breederFatherId = null;
let sacrificeFaction = null;
let battle = null;
let statusTimer;
let eggRefreshTimer;
let breedRefreshTimer;
let babyMaturationTimer;
let wildCatchPassTimer;
let wildCatchGameTimer;
let wildCatchPassElement=null;
let wildCatchGame=null;
let aquariumFrameTimer;
let aquariumMoveTimer;
let aquariumStateTimer;
let aquariumBlinkTimer;
let aquariumGazeTimer;
let aquariumNextBlinkTimer;
let aquariumFamiliarityTimer;
let aquariumBlushTimer;
let aquariumFearTimer;
let aquariumPointer={x:-10000,y:-10000};
let aquariumFearPhase=null;
let aquariumFearPhaseStarted=0;
const aquariumShrimpPositions=new Map();
const aquariumPositionKey=(tankId,shrimpId)=>JSON.stringify([tankId,shrimpId]);
const FAMILIARITY_DECAY_MS=120000;
const FAMILIARITY_DECAY_AMOUNT=5;
const MAX_REPUTATION=100;
const REPUTATION_STATE_VERSION=1;
const FACTION_SHRIMP_UNLOCK_REPUTATION=MAX_REPUTATION;
const SACRIFICE_REPUTATION_GAIN=5;
const MORPH_IMPORT_COST=10000;
const SHY_FAMILIARITY_THRESHOLD=30;
const PET_ACCEPTANCE_THRESHOLD=70;
const PET_COOLDOWN_MS=2000;
const BLUSH_DURATION_MS=750;
const SCARED_DURATION_MS=500;
const BATTLE_TURN_DURATION_MS=6000;
const BATTLE_RESULT_DELAY_MS=500;
const WILD_CATCH_MORPH_CHANCE=0.05;
const WILD_CATCH_POSITIVE_TRAIT_CHANCE=0.35;
const WILD_CATCH_ZONE_WIDTH=22;
const WILD_CATCH_MARKER_WIDTH=5;
let selectedBattleShrimpId = null;
const audioCache = new Map();
const soundPaths={
  click:"sound/click.mp3",
  shrimp:"sound/shrimpclick.mp3",
  hit:"sound/battle/hit1.mp3",
  win:"sound/battle/win.mp3",
  lose:"sound/battle/loose.mp3",
  miss:"sound/battle/miss.mp3",
  scared:"sound/scared.mp3",
  battleMusic:"sound/battle/battlemusic.mp3"
};
const soundBuffers=new Map();
const soundBufferPromises=new Map();
let battleMusicSource=null;
let battleMusicFallback=null;
let battleMusicGeneration=0;
const AudioContextConstructor=typeof window!=="undefined"
  ?(window.AudioContext||window.webkitAudioContext)
  :null;
const audioContext=AudioContextConstructor?new AudioContextConstructor():null;
const eyeDirections = ["right","rightup","up","leftup","left","leftdown","down","rightdown"];
const albinoEyeDirectionFiles = {
  right:"right",
  rightup:"upright",
  up:"up",
  leftup:"upleft",
  left:"left",
  leftdown:"downleft",
  down:"down",
  rightdown:"downright"
};

function uid(prefix="SNK") {
  return `${prefix}-${Math.random().toString(36).slice(2,10).toUpperCase()}`;
}

function randomBetween(min,max) {
  return min+Math.random()*(max-min);
}

function patternForAsset(assetId) {
  let hash=0;
  for(const character of String(assetId||"")) hash=(hash*31+character.charCodeAt(0))>>>0;
  return SHRIMP_PATTERNS[hash%SHRIMP_PATTERNS.length];
}

function randomSizeTier() {
  const total=SIZE_TIERS.reduce((sum,tier)=>sum+tier.chance,0);
  let roll=Math.random()*total;
  for(const tier of SIZE_TIERS) {
    roll-=tier.chance;
    if(roll<0) return tier;
  }
  return SIZE_TIERS[2];
}

function offspringSizeTier(mother,father) {
  const motherTier=SIZE_TIER_BY_NAME.get(mother.sizeTier);
  const fatherTier=SIZE_TIER_BY_NAME.get(father.sizeTier);
  if(!motherTier||!fatherTier) return randomSizeTier();
  if(motherTier.name!==fatherTier.name) return Math.random()<0.5?motherTier:fatherTier;
  const roll=Math.random();
  if(motherTier.name==="Small"&&roll<0.1) return SIZE_TIER_BY_NAME.get("Dwarf");
  if(motherTier.name==="Average") {
    if(roll<0.1) return SIZE_TIER_BY_NAME.get("Small");
    if(roll<0.2) return SIZE_TIER_BY_NAME.get("Large");
  }
  if(motherTier.name==="Large"&&roll<0.1) return SIZE_TIER_BY_NAME.get("Jumbo");
  return motherTier;
}

function breedSpecialTrait(mother,father,trait) {
  const canBeSuper=SUPER_TRAITS.includes(trait);
  const motherCount=Math.min(canBeSuper?2:1,traitAlleleCount(mother,trait));
  const fatherCount=Math.min(canBeSuper?2:1,traitAlleleCount(father,trait));
  const counts=[motherCount,fatherCount].sort((a,b)=>a-b);
  const [first,second]=counts;
  const regular=[1,0];
  const superAlleles=canBeSuper?[1,1]:regular;
  if(first===0&&second===0) {
    if(trait==="blind"||trait==="dull") return [0,0];
    return Math.random()<0.03?[1,0]:[0,0];
  }
  if(first===0&&second===1) return Math.random()<0.2?[1,0]:[0,0];
  if(first===0&&second===2) return regular;
  if(first===1&&second===1) return Math.random()<0.35?superAlleles:regular;
  if(first===1&&second===2) return Math.random()<0.3?superAlleles:regular;
  return Math.random()<0.4?superAlleles:regular;
}

function isCloselyRelated(mother,father) {
  const motherAncestors=new Set(mother.ancestorIds||[]);
  const fatherAncestors=new Set(father.ancestorIds||[]);
  return motherAncestors.has(father.id)||fatherAncestors.has(mother.id)||
    [...motherAncestors].some(id=>fatherAncestors.has(id));
}

function offspringAncestors(mother,father) {
  return [...new Set([mother.id,father.id,...(mother.ancestorIds||[]),...(father.ancestorIds||[])])].slice(0,128);
}

function combinedParentMorphName(mother,father) {
  const names=[...new Set([
    ...expressedMorphs(mother).map(morph=>morph.name),
    ...expressedMorphs(father).map(morph=>morph.name)
  ])];
  return names.length?names.join(" + "):(mother.morphName||father.morphName||"Wild-Type");
}

function offspringSpecies(mother,father) {
  const first=mother?.species||"Normal";
  const second=father?.species||"Normal";
  if((first==="Angelic"&&second==="Devil")||(first==="Devil"&&second==="Angelic")) return "Nephilim";
  if(first==="Nephilim"&&second==="Nephilim") {
    const roll=Math.random();
    if(roll<0.4) return "Angelic";
    if(roll<0.8) return "Devil";
    return "Nephilim";
  }
  if(first==="Nephilim"&&(second==="Angelic"||second==="Devil")) return second;
  if(second==="Nephilim"&&(first==="Angelic"||first==="Devil")) return first;
  if(first==="Nephilim") return second;
  if(second==="Nephilim") return first;
  return Math.random()<0.5?first:second;
}

function assignShrimpSize(shrimp,tier=randomSizeTier()) {
  shrimp.sizeTier=tier.name;
  shrimp.size=Number(randomBetween(tier.minLength,tier.maxLength).toFixed(2));
  shrimp.weight=Number(randomBetween(tier.minWeight,tier.maxWeight).toFixed(2));
}

function migrateShrimpSize(shrimp) {
  const tier=SIZE_TIER_BY_NAME.get(shrimp.sizeTier);
  if(tier&&Number.isFinite(shrimp.size)&&shrimp.size>=tier.minLength&&shrimp.size<=tier.maxLength&&
     Number.isFinite(shrimp.weight)&&shrimp.weight>=tier.minWeight&&shrimp.weight<=tier.maxWeight) return;
  let seed=0;
  for(const character of String(shrimp.id||shrimp.assetId||shrimp.name||"shrimp")) {
    seed=(seed*31+character.charCodeAt(0))>>>0;
  }
  const total=SIZE_TIERS.reduce((sum,item)=>sum+item.chance,0);
  let roll=seed%total;
  const selected=SIZE_TIERS.find(item=>{
    roll-=item.chance;
    return roll<0;
  })||SIZE_TIERS[2];
  const lengthRatio=((seed>>>8)%10000)/10000;
  const weightRatio=((seed>>>18)%10000)/10000;
  shrimp.sizeTier=selected.name;
  shrimp.size=Number((selected.minLength+(selected.maxLength-selected.minLength)*lengthRatio).toFixed(2));
  shrimp.weight=Number((selected.minWeight+(selected.maxWeight-selected.minWeight)*weightRatio).toFixed(2));
}

function assetScale(shrimp) {
  return SIZE_TIER_BY_NAME.get(shrimp.sizeTier)?.assetScale||1;
}

function geneInheritance(gene) {
  const morph=MORPH_BY_GENE.get(gene);
  return morph?.inheritance||"recessive";
}

function traitAlleleCount(shrimp,trait) {
  return (shrimp.genotype?.[trait]||[]).reduce((sum,allele)=>sum+Number(allele||0),0);
}

function hasSpecialTrait(shrimp,trait) {
  return SPECIAL_TRAITS.includes(trait)&&traitAlleleCount(shrimp,trait)>0;
}

function shrimpLivesInDarkness(shrimp) {
  return state.tanks.some(tank=>tank.shrimpIds.includes(shrimp.id)&&!tank.lights);
}

function parentsBreedInDarkness(mother,father) {
  return shrimpLivesInDarkness(mother)&&shrimpLivesInDarkness(father);
}

function specialTraitLabels(shrimp) {
  return SPECIAL_TRAITS.filter(trait=>hasSpecialTrait(shrimp,trait)).map(trait=>
    `${SUPER_TRAITS.includes(trait)&&traitAlleleCount(shrimp,trait)>1?"Super ":""}${TRAIT_LABELS[trait]}`
  );
}

function hatchMutationItems(shrimp) {
  const expressed=expressedMorphs(shrimp);
  const visuals=expressed.map(morph=>({label:morph.name,type:"visual"}));
  const visualGenes=new Set(expressed.map(morphGeneKey));
  const hets=SHRIMP_MORPHS.filter(morph=>{
    const gene=morphGeneKey(morph);
    return !visualGenes.has(gene)&&geneInheritance(gene)==="recessive"&&traitAlleleCount(shrimp,gene)===1;
  }).map(morph=>({label:morph.name,type:"het"}));
  return [...visuals,...hets];
}

function recordCollectionMorphDiscoveries() {
  const discovered=new Set(state.discoveredMorphs);
  for(const shrimp of state.collection) {
    expressedMorphs(shrimp).forEach(morph=>discovered.add(morph.name));
  }
  if(discovered.size===state.discoveredMorphs.length) return;
  state.discoveredMorphs=[...discovered];
  saveState(false);
}

function traitChips(items) {
  return items.map(({label,type})=>
    `<span class="trait-chip trait-chip--${type==="het"?"het":"visual"}">${escapeHtml(label)}</span>`
  ).join(" ");
}

function traitRenderStyle(shrimp) {
  const dull=traitAlleleCount(shrimp,"dull");
  const vibrant=traitAlleleCount(shrimp,"vibrant");
  return `--trait-grayscale:${dull===2?1:dull?0.72:0};--trait-saturation:${vibrant===2?2.5:vibrant?1.8:1}`;
}

function traitRenderClasses(shrimp) {
  return hasSpecialTrait(shrimp,"blind")?"trait-blind":"";
}

function extraFeelersSprites(shrimp) {
  if(isShrimpBaby(shrimp)) return null;
  const count=traitAlleleCount(shrimp,"extra_feelers");
  if(!count) return null;
  const prefix=count>1?"supxtrafeel":"xtrafeel";
  return [1,2].map(frame=>`assets/traits/${prefix}${frame}.png`);
}

function expressedMorphs(shrimp) {
  return SHRIMP_MORPHS.filter(morph=>{
    const alleles=shrimp.genotype?.[morphGeneKey(morph)];
    if(!Array.isArray(alleles)) return false;
    const count=alleles.reduce((sum,value)=>sum+Number(value||0),0);
    const inheritance=geneInheritance(morphGeneKey(morph));
    return inheritance==="recessive"?count===2:count>0;
  }).sort((a,b)=>{
    const aCount=shrimp.genotype[morphGeneKey(a)].reduce((sum,value)=>sum+Number(value||0),0);
    const bCount=shrimp.genotype[morphGeneKey(b)].reduce((sum,value)=>sum+Number(value||0),0);
    return bCount-aCount;
  });
}

function shrimpPattern(shrimp) {
  return expressedMorphs(shrimp).some(morph=>morph.name.toLowerCase().includes("tiger"))
    ?"Striped"
    :shrimp.pattern;
}

function syncShrimpMorph(shrimp) {
  const expressed=expressedMorphs(shrimp);
  const name=expressed.length?expressed.map(morph=>morph.name).join(" + "):"Wild-Type";
  shrimp.morphName=name;
  shrimp.coloration=name;
}

function newShrimp(options={}) {
  const genotype = {};
  TRAITS.forEach(trait => genotype[trait] = [0,0]);
  const visualTraits = options.traits || [];
  visualTraits.forEach(trait => {
    if (genotype[trait]) genotype[trait] = [1,1];
  });
  if (options.het) options.het.forEach(trait => {
    if (genotype[trait]) genotype[trait] = [1,0];
  });
  if(options.genotype) {
    for(const [trait,alleles] of Object.entries(options.genotype)) {
      if(Array.isArray(alleles)) genotype[trait]=alleles.slice(0,2).map(value=>Number(value)||0);
    }
  }
  const gender = options.gender || (Math.random() < .5 ? "Male" : "Female");
  const morphName=options.morphName || SHRIMP_MORPHS[Math.floor(Math.random()*SHRIMP_MORPHS.length)].name;
  const selectedMorph=MORPH_BY_NAME.get(morphName);
  if(selectedMorph&&!options.genotype?.[morphGeneKey(selectedMorph)]) genotype[morphGeneKey(selectedMorph)]=[1,1];
  const pattern = SHRIMP_PATTERNS.includes(options.pattern)
    ? options.pattern
    : SHRIMP_PATTERNS[Math.floor(Math.random()*SHRIMP_PATTERNS.length)];
  const temperament = TEMPERAMENTS[Math.floor(Math.random()*TEMPERAMENTS.length)];
  const shrimp={
    id: uid(),
    assetId: uid("SNK"),
    name: options.name || "",
    gender, pattern, morphName,
    genotype,
    species:SHRIMP_SPECIES.includes(options.species)?options.species:"Normal",
    ancestorIds:Array.isArray(options.ancestorIds)?[...new Set(options.ancestorIds.filter(id=>typeof id==="string"))].slice(0,128):[],
    nextBreedAt:Number.isFinite(options.nextBreedAt)?Math.max(0,options.nextBreedAt):0,
    temperament, familiarity: options.familiarity ?? 20,
    nextFamiliarityDecayAt:Date.now()+FAMILIARITY_DECAY_MS,
    lastFedAt:null,
    lastPetAt:null,
    developmentTrait: options.developmentTrait || "Normal",
    babyBornAt: options.babyBornAt || null
  };
  assignShrimpSize(shrimp, SIZE_TIER_BY_NAME.get(options.sizeTier)||randomSizeTier());
  syncShrimpMorph(shrimp);
  return shrimp;
}

function newWildCatchShrimp() {
  const genotype=Object.fromEntries(TRAITS.map(trait=>[trait,[0,0]]));
  if(Math.random()<WILD_CATCH_MORPH_CHANCE) {
    const morph=SHRIMP_MORPHS[Math.floor(Math.random()*SHRIMP_MORPHS.length)];
    genotype[morphGeneKey(morph)]=[1,1];
  }
  if(Math.random()<WILD_CATCH_POSITIVE_TRAIT_CHANCE) {
    const positiveTraits=["extra_feelers","vibrant","bioluminescence"];
    const trait=positiveTraits[Math.floor(Math.random()*positiveTraits.length)];
    genotype[trait]=trait==="bioluminescence"||Math.random()<0.2?[1,1]:[1,0];
  }
  return newShrimp({
    morphName:"Wild-Type",
    pattern:"Wild",
    genotype,
    species:"Normal",
    developmentTrait:"Normal"
  });
}

function decodeDna(dna) {
  try {
    const binary = atob(dna);
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    const parts = decoded.split("|");
    const metadata = JSON.parse(parts.pop() || "{}");
    if (parts.length !== 5) return null;
    const [gender,size,weight,pattern,geneParts] = parts;
    const genotype = {};
    TRAITS.forEach(t => genotype[t] = [0,0]);
    if (geneParts) geneParts.split(",").forEach(segment => {
      const [name,alleles] = segment.split(":");
      if (name && TRAITS.includes(name)) genotype[name] = [...alleles].map(Number);
    });
    const metadataMorph=legacyMorphName(metadata.morph_name||"Wild-Type");
    const selectedMorph=MORPH_BY_NAME.get(metadataMorph);
    if(selectedMorph&&!geneParts?.split(",").some(part=>part.startsWith(`${morphGeneKey(selectedMorph)}:`))) {
      genotype[morphGeneKey(selectedMorph)]=[1,1];
    }
    const expressed=expressedMorphs({genotype});
    const morphName=expressed.length?expressed.map(morph=>morph.name).join(" + "):"Wild-Type";
    return { id:metadata.asset_id || uid(), assetId:metadata.asset_id || uid("SNK"), name:metadata.name||"", gender, size:+size, weight:+weight, pattern,
      morphName, genotype, coloration:morphName, temperament:TEMPERAMENTS[Math.floor(Math.random()*TEMPERAMENTS.length)],
      familiarity:metadata.familiarity||20, developmentTrait:metadata.development_trait||"Normal",
      babyBornAt:metadata.baby_born_at||null };
  } catch (_) { return null; }
}

function defaultState() {
  return {
    coins:500,
    soundMuted:false,
    redeemedCodes:[],
    discoveredMorphs:[],
    collection:[
      newShrimp({morphName:"Red Cherry"}),
      newShrimp({morphName:"Blue Dream"}),
      newShrimp({morphName:"Green Jade"}),
      newShrimp({morphName:"Golden Back Yellow"})
    ],
    eggs:[],
    market:[],
    upgrades:normalizedUpgradeLevels(),
    reputation:{devil:0,god:0},
    reputationVersion:REPUTATION_STATE_VERSION,
    selectedTankShrimp:null,
    tank:{temperature:22,lights:true,rocks:false,driftwood:false},
    tanks:[],
    activeTankId:"tank-1",
    battleWins:0
  };
}

async function loadState() {
  const savedProfiles=localStorage.getItem(PROFILE_STORAGE_KEY);
  if(savedProfiles) {
    try {
      const parsedProfiles=JSON.parse(savedProfiles);
      if(parsedProfiles&&typeof parsedProfiles==="object"&&!Array.isArray(parsedProfiles)) deviceProfiles=parsedProfiles;
    } catch (error) {
      console.warn("Could not read the saved device profiles.",error);
    }
  }
  deviceUsername=localStorage.getItem(ACTIVE_USER_KEY)||"";
  const activeProfile=deviceProfiles[profileKey(deviceUsername)];
  const local=activeProfile?.save ? JSON.stringify(activeProfile.save) : localStorage.getItem(LEGACY_SAVE_KEY);
  if (local) {
    try {
      state = JSON.parse(local);
      migrateAppearance();
      return;
    } catch (_) {}
  }
  try {
    const response = await fetch("save_data.json");
    if (response.ok) {
      const saves = await response.json();
      const profile = saves.Breeder_User_1;
      if (profile?.storage_dna?.length) {
        const collection = profile.storage_dna.map(decodeDna).filter(Boolean).slice(0,BASE_COLLECTION_CAPACITY);
        if (collection.length) {
          state = { ...defaultState(), collection, coins:profile.wallet_coins ?? 500 };
          migrateAppearance();
          return;
        }
      }
    }
  } catch (_) {}
  state = defaultState();
  migrateAppearance();
  refreshMarket();
}

function saveState(notify=true) {
  if(deviceUsername) {
    deviceProfiles[profileKey(deviceUsername)]={username:deviceUsername,save:state};
    localStorage.setItem(PROFILE_STORAGE_KEY,JSON.stringify(deviceProfiles));
  } else {
    localStorage.setItem(LEGACY_SAVE_KEY,JSON.stringify(state));
  }
  if(notify) setStatus("Game saved.");
}

function redeemRewardCode(input) {
  const code=String(input||"").trim().toUpperCase();
  if(!code) return {success:false,message:"Enter a code."};
  const reward=REDEEMABLE_CODES.get(code);
  if(reward===undefined) return {success:false,message:"That code is not valid."};
  if(state.redeemedCodes.includes(code)) return {success:false,message:"That code has already been redeemed."};
  state.coins+=reward;
  state.redeemedCodes.push(code);
  saveState(false);
  renderWallet();
  return {success:true,message:`Code redeemed! ${reward.toLocaleString()} coins added.`};
}

function profileKey(username) {
  return username.trim().toLocaleLowerCase();
}

function renderDeviceUser() {
  document.getElementById("deviceUserLabel").textContent=deviceUsername?`User: ${deviceUsername}`:"Not logged in";
  document.getElementById("loginButton").textContent=deviceUsername?"Switch user":"Log in";
}

function openLoginDialog() {
  const picker=document.getElementById("savedUserPicker");
  picker.innerHTML=`<option value="">Enter a username</option>${Object.values(deviceProfiles)
    .map(profile=>`<option value="${escapeHtml(profile.username)}">${escapeHtml(profile.username)}</option>`).join("")}`;
  document.getElementById("usernameInput").value=deviceUsername;
  document.getElementById("cancelLogin").hidden=!deviceUsername;
  document.getElementById("loginDialog").showModal();
  document.getElementById("usernameInput").focus();
}

function switchDeviceUser(username) {
  const normalized=username.trim().replace(/\s+/g," ");
  if(!/^[\p{L}\p{N}_ -]{2,20}$/u.test(normalized)) {
    setStatus("Username must be 2–20 letters, numbers, spaces, underscores, or hyphens.");
    return;
  }
  const targetKey=profileKey(normalized);
  if(deviceUsername) saveState(false);
  const existing=deviceProfiles[targetKey];
  if(existing?.save) {
    state=JSON.parse(JSON.stringify(existing.save));
    migrateAppearance();
  } else if(!Object.keys(deviceProfiles).length) {
    migrateAppearance();
  } else {
    state=defaultState();
    migrateAppearance();
    refreshMarket();
  }
  deviceUsername=normalized;
  localStorage.setItem(ACTIVE_USER_KEY,deviceUsername);
  saveState(false);
  localStorage.removeItem(LEGACY_SAVE_KEY);
  document.getElementById("loginDialog").close();
  renderDeviceUser();
  currentView="hub";
  render();
  setStatus(`Logged in as ${deviceUsername}.`);
}

function setStatus(message) {
  const bar = document.getElementById("statusBar");
  bar.textContent = message;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(()=>bar.textContent="",5000);
}

function renderWallet() {
  document.getElementById("walletCoins").textContent = state.coins;
}

function baseSprite(shrimp) {
  if (shrimp.developmentTrait === "Fluffy") return "assets/fluffyshrimp/fluffyidle1.png";
  if (shrimp.developmentTrait === "Prominent plates") return "assets/warmshrimp/warmidle1.png";
  return "assets/shrimp/baseidle1.png";
}

function babySpriteFamily(shrimp) {
  if(!isShrimpBaby(shrimp)) return null;
  if(shrimp.species==="Nephilim") return "nephilim";
  if(shrimp.species==="Angelic") return "angelic";
  if(shrimp.species==="Devil") return "devil";
  if(shrimp.species!=="Normal") return null;
  if(shrimp.developmentTrait==="Fluffy") return "fluffy";
  if(shrimp.developmentTrait==="Prominent plates") return "warm";
  return "regular";
}

function isShrimpBaby(shrimp,now=Date.now()) {
  const bornAt=Number(shrimp?.babyBornAt);
  return Number.isFinite(bornAt)&&bornAt>0&&bornAt<=now&&now-bornAt<BABY_STAGE_DURATION_MS;
}

function isBaseNormalShrimp(shrimp) {
  return shrimp.species==="Normal"&&shrimp.developmentTrait==="Normal";
}

function legacyMorphName(value) {
  if(MORPH_BY_NAME.has(value)) return value;
  if(value==="Yellow Sakura / Yellow Fire") return "Fire Yellow";
  const text=(value||"").toLowerCase();
  if(text==="wild-type") return "Wild-Type";
  const aliases=[
    ["albino","Albino"],["erythristic","Erythristic"],["axanthic","Axanthic"],
    ["piebald","Piebald"],["melanistic","Melanistic"],["banana","Fire Yellow"],
    ["tomato","Fire Red"],["pastel","Sakura Red"],
    ["chocolate","Chocolate"],["sunkissed","Sunkist / Neon Orange"],
    ["leucism","Snow White (Caridina)"],["melanistic","Black Rose / Black Sakura"],
    ["orange","Tangerine"],["blue","Blue Dream"],["green","Green Jade"],
    ["red","Red Cherry"]
  ];
  return aliases.find(([match])=>text.includes(match))?.[1]||"Red Cherry";
}

function migrateShrimpGenetics(shrimp) {
  shrimp.familiarity=Number.isFinite(shrimp.familiarity)?Math.max(0,Math.min(100,shrimp.familiarity)):20;
  if(!Number.isFinite(shrimp.nextFamiliarityDecayAt)) shrimp.nextFamiliarityDecayAt=Date.now()+FAMILIARITY_DECAY_MS;
  if(!Number.isFinite(shrimp.lastPetAt)) shrimp.lastPetAt=null;
  if(!Number.isFinite(shrimp.lastFedAt)) shrimp.lastFedAt=null;
  const genotype=shrimp.genotype&&typeof shrimp.genotype==="object"?shrimp.genotype:{};
  const hasMorphGenes=SHRIMP_MORPHS.some(morph=>{
    const alleles=genotype[morphGeneKey(morph)];
    return Array.isArray(alleles)&&alleles.some(value=>Number(value)>0);
  });
  if(!hasMorphGenes) {
    const previousName=legacyMorphName(shrimp.morphName||shrimp.coloration);
    const previousMorph=MORPH_BY_NAME.get(previousName);
    if(previousMorph) genotype[morphGeneKey(previousMorph)]=[1,1];
  }
  for(const gene of Object.keys(genotype)) {
    if(!TRAITS.includes(gene)) delete genotype[gene];
  }
  for(const trait of TRAITS) {
    if(!Array.isArray(genotype[trait])) genotype[trait]=[0,0];
    else genotype[trait]=[Number(genotype[trait][0])||0,Number(genotype[trait][1])||0];
  }
  shrimp.genotype=genotype;
  if(!SHRIMP_SPECIES.includes(shrimp.species)) shrimp.species="Normal";
  if(!Array.isArray(shrimp.ancestorIds)) shrimp.ancestorIds=[];
  else shrimp.ancestorIds=[...new Set(shrimp.ancestorIds.filter(id=>typeof id==="string"))].slice(0,128);
  shrimp.nextBreedAt=Number.isFinite(shrimp.nextBreedAt)?Math.max(0,shrimp.nextBreedAt):0;
  if(!SHRIMP_PATTERNS.includes(shrimp.pattern)) shrimp.pattern=patternForAsset(shrimp.assetId||shrimp.id);
  syncShrimpMorph(shrimp);
}

function migrateAppearance() {
  if(!state||typeof state!=="object") state=defaultState();
  state.coins=Number.isFinite(state.coins)?state.coins:500;
  state.discoveredMorphs=Array.isArray(state.discoveredMorphs)
    ?[...new Set(state.discoveredMorphs.filter(name=>typeof name==="string"&&MORPH_BY_NAME.has(name)))]
    :[];
  state.soundMuted=state.soundMuted===true;
  state.redeemedCodes=Array.isArray(state.redeemedCodes)
    ?[...new Set(state.redeemedCodes.filter(code=>typeof code==="string").map(code=>code.trim().toUpperCase()))]
    :[];
  state.collection=Array.isArray(state.collection)?state.collection:[];
  state.collection=state.collection.filter(item=>item?.kind!=="wormOnString");
  delete state.jamesSacrifices;
  state.eggs=Array.isArray(state.eggs)?state.eggs:[];
  state.market=Array.isArray(state.market)?state.market:[];
  state.upgrades=normalizedUpgradeLevels(state.upgrades);
  delete state.nextBreedAt;
  const savedReputation=state.reputation||{};
  const reputationIsCurrent=state.reputationVersion===REPUTATION_STATE_VERSION;
  const normalizeReputation=value=>{
    if(!reputationIsCurrent) return value===MAX_REPUTATION?MAX_REPUTATION:0;
    const amount=Number(value);
    return Number.isFinite(amount)?Math.floor(Math.min(MAX_REPUTATION,Math.max(0,amount))):0;
  };
  state.reputation={
    devil:normalizeReputation(savedReputation.devil),
    god:normalizeReputation(savedReputation.god)
  };
  state.reputationVersion=REPUTATION_STATE_VERSION;
  state.tank={temperature:22,lights:true,rocks:false,driftwood:false,...(state.tank||{})};
  if(!Array.isArray(state.tanks)||!state.tanks.length) {
    state.tanks=[{
      id:"tank-1",name:"Tank 1",shrimpIds:state.collection.slice(0,4).map(shrimp=>shrimp.id),
      temperature:state.tank.temperature,lights:state.tank.lights,
      rocks:state.tank.rocks,driftwood:state.tank.driftwood
    }];
  }
  state.tanks=state.tanks.map((tank,index)=>({
    id:tank.id||tank.tank_id||`tank-${index+1}`,
    name:tank.name||`Tank ${index+1}`,
    shrimpIds:Array.isArray(tank.shrimpIds)?tank.shrimpIds.slice(0,4):Array.isArray(tank.shrimp_ids)?tank.shrimp_ids.slice(0,4):[],
    temperature:tank.temperature??22,
    lights:tank.lights??tank.lights_on??true,
    rocks:tank.rocks??tank.has_rocks??false,
    driftwood:tank.driftwood??tank.has_driftwood??false
  }));
  state.activeTankId=state.tanks.some(tank=>tank.id===state.activeTankId)?state.activeTankId:state.tanks[0].id;
  for(const tank of state.tanks) tank.shrimpIds=tank.shrimpIds.filter(id=>state.collection.some(shrimp=>shrimp.id===id));
  state.tank=activeTank();
  if(state.selectedTankShrimp&&!state.tank.shrimpIds.includes(state.selectedTankShrimp)) state.selectedTankShrimp=null;
  if(!state.selectedTankShrimp) state.selectedTankShrimp=state.tank.shrimpIds[0]||null;
  for(const shrimp of [...state.collection,...state.eggs.map(egg=>egg.shrimp).filter(Boolean)]) {
    migrateShrimpGenetics(shrimp);
    migrateShrimpSize(shrimp);
  }
  for(const item of state.market) {
    if(!item.shrimp) continue;
    migrateShrimpGenetics(item.shrimp);
    migrateShrimpSize(item.shrimp);
  }
}

function activeTank() {
  return state.tanks.find(tank=>tank.id===state.activeTankId)||state.tanks[0];
}

function setActiveTank(tankId) {
  if(!state.tanks.some(tank=>tank.id===tankId)) return;
  state.activeTankId=tankId;
  state.tank=activeTank();
  state.selectedTankShrimp=state.tank.shrimpIds[0]||null;
}

function shrimpVisualGenes(shrimp) {
  const visible=[],carriers=[];
  for(const morph of SHRIMP_MORPHS) {
    const gene=morphGeneKey(morph);
    const alleles=shrimp.genotype?.[gene];
    const count=Array.isArray(alleles)?alleles.reduce((sum,value)=>sum+Number(value||0),0):0;
    if(count===0) continue;
    const inheritance=geneInheritance(gene);
    const label=morph.name;
    if(inheritance==="recessive") {
      if(count===2) visible.push(label);
      else carriers.push(label);
    } else if(inheritance==="dominant") visible.push(label);
    else if(count===2) visible.push(`Super ${label}`);
    else visible.push(label);
  }
  return {visible,carriers};
}

function moveShrimpToTank(shrimpId,tankId) {
  const destination=state.tanks.find(tank=>tank.id===tankId);
  if(!destination) return false;
  if(destination.shrimpIds.includes(shrimpId)) return true;
  if(destination.shrimpIds.length>=4) return false;
  for(const tank of state.tanks) tank.shrimpIds=tank.shrimpIds.filter(id=>id!==shrimpId);
  destination.shrimpIds.push(shrimpId);
  return true;
}

function viewShrimpInAquarium(shrimpId) {
  let tank=state.tanks.find(item=>item.shrimpIds.includes(shrimpId))
    ||state.tanks.find(item=>item.shrimpIds.length<4);
  if(!tank) {
    tank={id:uid("TANK"),name:`Tank ${state.tanks.length+1}`,shrimpIds:[],temperature:22,lights:true,rocks:false,driftwood:false};
    state.tanks.push(tank);
  }
  if(!moveShrimpToTank(shrimpId,tank.id)) {
    setStatus("This tank is full (maximum 4 shrimp).");
    currentView="aquarium";
    render();
    return;
  }
  setActiveTank(tank.id);
  state.selectedTankShrimp=shrimpId;
  selectedAquariumCollectionShrimpId=shrimpId;
  currentView="aquarium";
  saveState(false);
  render();
}

function updateShrimpFamiliarity(shrimp,now=Date.now()) {
  const nextAt=Number(shrimp.nextFamiliarityDecayAt);
  if(!Number.isFinite(nextAt)||now<nextAt) return false;
  const decayCount=Math.floor((now-nextAt)/FAMILIARITY_DECAY_MS)+1;
  const previous=shrimp.familiarity;
  shrimp.familiarity=Math.max(0,shrimp.familiarity-decayCount*FAMILIARITY_DECAY_AMOUNT);
  shrimp.nextFamiliarityDecayAt=nextAt+decayCount*FAMILIARITY_DECAY_MS;
  return shrimp.familiarity!==previous;
}

function updateFamiliarityDisplay(shrimp) {
  const meter=document.getElementById("familiarityMeter");
  if(!meter||!shrimp) return;
  const value=Math.round(shrimp.familiarity);
  meter.value=value;
  meter.setAttribute("aria-valuenow",String(value));
  document.getElementById("familiarityValue").textContent=`${value}%`;
  const message=value<SHY_FAMILIARITY_THRESHOLD
    ?"Shy: gets startled and swims away when you get close."
    :value>=PET_ACCEPTANCE_THRESHOLD
      ?"Comfortable: stays calm when you come close."
      :"Still getting used to you.";
  document.getElementById("familiarityMessage").textContent=message;
  const petButton=document.getElementById("petButton");
  const remaining=shrimp.lastPetAt?PET_COOLDOWN_MS-(Date.now()-shrimp.lastPetAt):0;
  if(petButton) {
    petButton.disabled=remaining>0;
    petButton.textContent=remaining>0?`Pet (${Math.ceil(remaining/1000)}s)`:"Pet";
  }
}

function setShrimpEmotion(shrimpElement,emotion) {
  ["blush","scared","confused"].forEach(name=>shrimpElement.classList.toggle(`emotion-${name}`,name===emotion));
}

function idleSpritePair(shrimp) {
  const babyFamily=babySpriteFamily(shrimp);
  if(babyFamily==="nephilim"||babyFamily==="angelic") {
    const root=babyFamily==="nephilim"?"assets/Nephilimshrimp/baby":"assets/angelicshrimp/baby";
    return [`${root}/idle1.png`,`${root}/idle2.png`];
  }
  if(babyFamily==="devil") {
    return ["assets/devilshrimp/baby/babyidle1.png","assets/devilshrimp/baby/babyidle2.png"];
  }
  if(babyFamily==="fluffy") {
    return ["assets/fluffyshrimp/baby/flufbabyidle1.png","assets/fluffyshrimp/baby/flufbabyidle2.png"];
  }
  if(babyFamily==="warm") {
    return ["assets/warmshrimp/baby/warmbabyidle1.png","assets/warmshrimp/baby/warmbabyidle2.png"];
  }
  if(babyFamily==="regular") {
    return ["assets/shrimp/baby/babyidle1.png","assets/shrimp/baby/babyidle2.png"];
  }
  if(shrimp.species==="Nephilim") {
    return ["assets/Nephilimshrimp/Nephilimidle1.png","assets/Nephilimshrimp/Nephilimidle2.png"];
  }
  if(shrimp.species==="Angelic") {
    return ["assets/angelicshrimp/angelicidle1.png","assets/angelicshrimp/angelicidle2.png"];
  }
  if(shrimp.species==="Devil") {
    return ["assets/devilshrimp/didle1.png","assets/devilshrimp/didle2.png"];
  }
  if (shrimp.developmentTrait === "Fluffy") {
    return ["assets/fluffyshrimp/fluffyidle1.png","assets/fluffyshrimp/fluffyidle2.png"];
  }
  if (shrimp.developmentTrait === "Prominent plates") {
    return ["assets/warmshrimp/warmidle1.png","assets/warmshrimp/warmidle2.png"];
  }
  return ["assets/shrimp/baseidle1.png","assets/shrimp/baseidle2.png"];
}

function swimSpriteFrames(shrimp) {
  const babyFamily=babySpriteFamily(shrimp);
  if(babyFamily==="nephilim"||babyFamily==="angelic") {
    const root=babyFamily==="nephilim"?"assets/Nephilimshrimp/baby":"assets/angelicshrimp/baby";
    return [1,2,3,4,5,6].map(n=>`${root}/walk${n}.png`);
  }
  if(babyFamily==="devil") {
    return [1,2,3,4,5,6].map(n=>`assets/devilshrimp/baby/walk/babywalk${n}.png`);
  }
  if(babyFamily==="fluffy") {
    return [1,2,3,4,5,6].map(n=>`assets/fluffyshrimp/baby/walk/flufbabywalk${n}.png`);
  }
  if(babyFamily==="warm") {
    return [1,2,3,4,5,6].map(n=>`assets/warmshrimp/baby/walk/warmbabywalk${n}.png`);
  }
  if(babyFamily==="regular") {
    return [1,2,3,4,5,6].map(n=>`assets/shrimp/baby/walk/babywalk${n}.png`);
  }
  if(shrimp.species==="Nephilim") {
    return [1,2,3,4,5].map(n=>`assets/Nephilimshrimp/Nephilimwalk${n}.png`);
  }
  if(shrimp.species==="Angelic") {
    return [1,2,3,4,5].map(n=>`assets/angelicshrimp/angelicwalk${n}.png`);
  }
  if(shrimp.species==="Devil") {
    return [1,2,3,4,5,6].map(n=>`assets/devilshrimp/dwalk${n}.png`);
  }
  if (shrimp.developmentTrait === "Fluffy") {
    return [1,2,3,4,5,6].map(n=>`assets/fluffyshrimp/walk/flufwalk${n}.png`);
  }
  if (shrimp.developmentTrait === "Prominent plates") {
    return [1,2,3,4,5,6,7].map(n=>`assets/warmshrimp/walk/warmwalk${n}.png`);
  }
  return [1,2,3,4,5,6].map(n=>`assets/animations/swim/swim${n}.png`);
}

function riliPatternSprite(shrimp,pose,frame=0) {
  if(!expressedMorphs(shrimp).some(morph=>morph.name.toLowerCase().includes("rili"))) return null;
  if(shrimp.species==="Angelic"||shrimp.species==="Nephilim") {
    const root=shrimp.species==="Angelic"?"assets/angelicshrimp":"assets/Nephilimshrimp/geneticpatterns";
    const filename=pose==="idle"
      ?frame===0?"riliidle1+wa1.png":"riliidle2.png"
      :["riliidle1+wa1.png","riliw2,4.png","riliw3,5.png","riliw2,4.png","riliw3,5.png"][frame]||"riliw3,5.png";
    return `${root}/${filename}`;
  }
  if(shrimp.species==="Devil") return "assets/devilshrimp/devilrili.png";
  if(shrimp.developmentTrait==="Fluffy") return "assets/geneticpatterns/fluffyrili.png";
  if(shrimp.developmentTrait==="Prominent plates") return "assets/geneticpatterns/warmrili.png";
  return "assets/geneticpatterns/regrili.png";
}

function morphColor(shrimp) {
  const colors=expressedMorphs(shrimp)
    .filter(morph=>morphGeneKey(morph)!=="piebald")
    .map(morph=>morph.color.match(/[a-f\d]{2}/gi)?.map(value=>parseInt(value,16)));
  if(colors.length) {
    const mixed=colors.reduce((sum,color)=>sum.map((value,index)=>value+color[index]),[0,0,0]).map(value=>Math.round(value/colors.length));
    return `#${mixed.map(value=>value.toString(16).padStart(2,"0")).join("")}`;
  }
  for(const [trait,color] of Object.entries(MORPH_COLORS)) {
    if(trait==="piebald") continue;
    const count=(shrimp.genotype?.[trait]||[]).reduce((sum,value)=>sum+Number(value||0),0);
    if(count&&(geneInheritance(trait)!=="recessive"||count===2)) return color;
  }
  if(shrimp.species==="Devil") return "#6f242d";
  if(shrimp.species==="Nephilim") return "#c4aaa5";
  if(shrimp.species==="Angelic") return "#e8ddc4";
  if(shrimp.developmentTrait==="Prominent plates") return "#d2b48c";
  if(shrimp.developmentTrait==="Fluffy") return "#dceaf0";
  return "#ffa500";
}

function patternOverlaySprite(shrimp, pose, frame=0) {
  const shrimpPatternName=shrimpPattern(shrimp);
  if(!SHRIMP_PATTERNS.includes(shrimpPatternName)) return null;
  const pattern=shrimpPatternName.toLowerCase();
  const babyFamily=babySpriteFamily(shrimp);
  if(babyFamily==="nephilim") return `assets/Nephilimshrimp/baby/${pattern}.png`;
  if(babyFamily==="angelic") return `assets/angelicshrimp/baby/${pattern==="rings"?"ringed":pattern}.png`;
  if(babyFamily==="devil") {
    const filename=pattern==="wild"||pattern==="rings"?pattern:`baby${pattern}`;
    return `assets/devilshrimp/baby/patterns/${filename}.png`;
  }
  if(babyFamily==="fluffy") return `assets/fluffyshrimp/baby/patterns/flufbaby${pattern==="striped"?"stripes":pattern}.png`;
  if(babyFamily==="warm") return `assets/warmshrimp/baby/patterns/warmbaby${pattern}.png`;
  if(babyFamily==="regular") return `assets/shrimp/baby/patterns/baby${pattern}.png`;
  if(shrimp.species==="Nephilim") return `assets/Nephilimshrimp/Nephilim${pattern==="rings"?"rings":pattern}.png`;
  if(shrimp.species==="Angelic") return `assets/angelicshrimp/angelic${pattern}.png`;
  if(shrimp.species==="Devil") return `assets/devilshrimp/devil${pattern}.png`;
  if(shrimp.developmentTrait==="Fluffy") {
    if(shrimpPatternName==="Wild"&&pose==="idle"&&frame===1) return "assets/fluffyshrimp_patterns/fluffywild2.png";
    if(shrimpPatternName==="Wild"&&pose==="swim") {
      const walkPattern=frame===4?"flufwalkwild5.png":frame===0||frame===3?"flufwalkwild1,4.png":"flufwalkwild2,3,6.png";
      return `assets/fluffyshrimp_patterns/${walkPattern}`;
    }
    return `assets/fluffyshrimp_patterns/fluffy${pattern}.png`;
  }
  if(shrimp.developmentTrait==="Prominent plates") {
    return `assets/warmshrimp_patterns/warm${pattern==="rings"?"ring":pattern}.png`;
  }
  return `assets/shrimp_patterns/${pattern}.png`;
}

function patternOverlayClass(shrimp) {
  if(shrimp.species==="Devil") return "shrimp-pattern devil-pattern-mask";
  return shrimp.species==="Normal"&&shrimp.developmentTrait==="Fluffy"
    ?"shrimp-pattern fluffy-pattern-mask"
    :"shrimp-pattern";
}

function piedOverlaySprite(shrimp) {
  if((shrimp.genotype?.piebald||[]).reduce((sum,allele)=>sum+Number(allele||0),0)!==2) return null;
  let hash=0;
  for(const character of String(shrimp.assetId||shrimp.id||"")) hash=(hash*31+character.charCodeAt(0))>>>0;
  const variant=hash%3+1;
  const babyFamily=babySpriteFamily(shrimp);
  if(babyFamily==="nephilim") return `assets/Nephilimshrimp/baby/pied${variant}.png`;
  if(babyFamily==="angelic") return `assets/angelicshrimp/baby/pied${variant}.png`;
  if(babyFamily==="devil") return `assets/devilshrimp/baby/patterns/pied${variant}.png`;
  if(babyFamily==="regular") return `assets/shrimp/baby/patterns/pied${variant}.png`;
  if(babyFamily==="fluffy") return `assets/fluffyshrimp/baby/patterns/pied/flufbabypied${variant}.png`;
  if(babyFamily==="warm") return `assets/warmshrimp/baby/patterns/pied/warmbabypied${variant}.png`;
  if(shrimp.species==="Nephilim") return `assets/Nephilimshrimp/Nephilimpied${variant}.png`;
  if(shrimp.species==="Angelic") return `assets/angelicshrimp/angelicpied${variant}.png`;
  if(shrimp.species==="Devil") return `assets/devilshrimp/devilpied${variant}.png`;
  if(shrimp.developmentTrait==="Fluffy") return `assets/fluffyshrimp_patterns/pied/flufpied${variant}.png`;
  if(shrimp.developmentTrait==="Prominent plates") return `assets/warmshrimp_patterns/pied/warmpied${variant}.png`;
  return `assets/shrimp_patterns/pied/regpied${variant}.png`;
}

function patternColor(shrimp) {
  if(shrimpPattern(shrimp)==="Freckled"&&String(shrimp.coloration||"").toLowerCase().includes("banana")) return "#373737";
  const color=morphColor(shrimp).match(/[a-f\d]{2}/gi)?.map(value=>parseInt(value,16))||[255,165,0];
  if(shrimpPattern(shrimp)==="Wild"&&(shrimp.species==="Devil"||shrimp.species==="Nephilim")) {
    return `#${color.map(channel=>Math.round(channel+(255-channel)*0.82).toString(16).padStart(2,"0")).join("")}`;
  }
  return morphAccentColor(shrimp);
}

function morphAccentColor(shrimp) {
  const color=morphColor(shrimp).match(/[a-f\d]{2}/gi)?.map(value=>parseInt(value,16))||[255,165,0];
  const scale=shrimp.developmentTrait==="Normal"?0.55:0.65*0.72;
  return `#${color.map(channel=>Math.round(channel*scale).toString(16).padStart(2,"0")).join("")}`;
}

function artMarkup(shrimp, className="") {
  const isBaby=isShrimpBaby(shrimp);
  const usesBabySprites=babySpriteFamily(shrimp)!==null;
  const pair=idleSpritePair(shrimp);
  const pattern=patternOverlaySprite(shrimp,"idle",0);
  const patternSecond=patternOverlaySprite(shrimp,"idle",1);
  const riliPattern=isBaby?null:riliPatternSprite(shrimp,"idle",0);
  const riliPatternSecond=isBaby?null:riliPatternSprite(shrimp,"idle",1);
  const pied=piedOverlaySprite(shrimp);
  const mark=isBaby?null:markSprite(shrimp);
  const feelers=extraFeelersSprites(shrimp);
  const isBlind=hasSpecialTrait(shrimp,"blind");
  const blindEye=!isBaby&&isBlind?"assets/traits/blindeye.png":null;
  const babyEyeFallback=isBaby&&!usesBabySprites&&!isBlind;
  const nephilimHorns=!isBaby&&shrimp.species==="Nephilim"?"assets/Nephilimshrimp/Nephilimhorns.png":null;
  const accent=markAccentColor(shrimp);
  const albino=(shrimp.genotype?.albino?.reduce((a,b)=>a+b,0)>0);
  const battleFighter=className.includes("battle-player")||className.includes("battle-opponent");
  const eye=isBlind||(isBaby&&!babyEyeFallback)?null:babyEyeFallback
    ?(albino?"assets/eyes/albino/albineeye.png":"assets/eyes/direction/eyeright.png")
    :battleFighter
      ?(albino?"assets/eyes/albino/emotion/albineangry.png":"assets/eyes/emotion/eyeangry.png")
      :(albino?"assets/eyes/albino/albineeye.png":"assets/shrimp/eyeball.png");
  const blinkFrames=className.includes("collection-shrimp")&&eye
    ?[1,2,3].map(n=>`<img class="blink-frame${babyEyeFallback?" baby-eye-frame":""}" data-blink="${n}" src="assets/animations/blink/eye${n}.png" alt="">`).join("")
    :"";
  return `<div class="shrimp-render idle-render ${isBaseNormalShrimp(shrimp)?"base-normal-shrimp":""} ${usesBabySprites?"baby-shrimp":""} ${className} ${traitRenderClasses(shrimp)}" style="--asset-scale:${assetScale(shrimp)};--morph-hue:${shrimpColorHue(shrimp)}deg;--morph-color:${morphColor(shrimp)};--pattern-color:${patternColor(shrimp)};--rili-color:${morphAccentColor(shrimp)};--mark-color:${accent};${traitRenderStyle(shrimp)}" role="img" aria-label="${escapeHtml(shrimp.coloration)} · ${escapeHtml(shrimpPattern(shrimp))}">
    <img class="shrimp-base idle-a" src="${pair[0]}" alt="">
    <img class="shrimp-base idle-b" src="${pair[1]}" alt="">
    ${nephilimHorns?`<img class="shrimp-nephilim-horns" src="${nephilimHorns}" alt="">`:""}
    ${pattern?`<img class="${patternOverlayClass(shrimp)} pattern-idle-a" src="${pattern}" alt="">`:""}
    ${patternSecond?`<img class="${patternOverlayClass(shrimp)} pattern-idle-b" src="${patternSecond}" alt="">`:""}
    ${riliPattern?`<img class="shrimp-rili-pattern pattern-idle-a" src="${riliPattern}" alt="">`:""}
    ${riliPatternSecond?`<img class="shrimp-rili-pattern pattern-idle-b" src="${riliPatternSecond}" alt="">`:""}
    ${mark?`<img class="shrimp-mark" src="${mark}" alt="">`:""}
    ${pied?`<img class="shrimp-pied" src="${pied}" alt="">`:""}
    ${feelers?feelers.map((src,index)=>`<img class="shrimp-extra-feelers idle-${index?"b":"a"}" src="${src}" alt="">`).join(""):""}
    ${blindEye?`<img class="shrimp-blind-eye" src="${blindEye}" alt="">`:""}
    ${eye?`<img class="shrimp-eye${babyEyeFallback?" baby-eye":""}" src="${eye}" alt="">`:""}
    ${blinkFrames}
  </div>`;
}

function shrimpColorHue(shrimp) {
  const text=(shrimp.coloration||"").toLowerCase();
  if(text.includes("albino")) return 330;
  if(text.includes("axanthic")) return 160;
  if(text.includes("tomato")||text.includes("red")) return 300;
  if(text.includes("banana")) return 70;
  if(text.includes("pastel")) return 30;
  return 0;
}

function swimMarkup(shrimp) {
  const frames=swimSpriteFrames(shrimp);
  const isBaby=isShrimpBaby(shrimp);
  const usesBabySprites=babySpriteFamily(shrimp)!==null;
  const idle=idleSpritePair(shrimp);
  const patterns=frames.map((_,index)=>patternOverlaySprite(shrimp,"swim",index));
  const idlePatterns=idle.map((_,index)=>patternOverlaySprite(shrimp,"idle",index));
  const riliSwimFrames=isBaby?[]:frames.map((_,index)=>riliPatternSprite(shrimp,"swim",index));
  const riliIdleFrames=isBaby?[]:idle.map((_,index)=>riliPatternSprite(shrimp,"idle",index));
  const pied=piedOverlaySprite(shrimp);
  const mark=isBaby?null:markSprite(shrimp);
  const feelers=extraFeelersSprites(shrimp);
  const blindEye=!isBaby&&hasSpecialTrait(shrimp,"blind")?"assets/traits/blindeye.png":null;
  const nephilimHorns=!isBaby&&shrimp.species==="Nephilim"?"assets/Nephilimshrimp/Nephilimhorns.png":null;
  const accent=markAccentColor(shrimp);
  const albino=(shrimp.genotype?.albino?.reduce((a,b)=>a+b,0)>0);
  const eye=isBaby||hasSpecialTrait(shrimp,"blind")?null:albino?"assets/eyes/albino/albineeye.png":"assets/eyes/direction/eyeright.png";
  return `<div class="swim-render ${isBaseNormalShrimp(shrimp)?"base-normal-shrimp":""} ${usesBabySprites?"baby-shrimp":""} ${traitRenderClasses(shrimp)}" style="--morph-hue:${shrimpColorHue(shrimp)}deg;--morph-color:${morphColor(shrimp)};--pattern-color:${patternColor(shrimp)};--rili-color:${morphAccentColor(shrimp)};--mark-color:${accent};${traitRenderStyle(shrimp)}" role="img" aria-label="${escapeHtml(shrimp.coloration)} · ${escapeHtml(shrimpPattern(shrimp))}">
    ${frames.map((src,index)=>`<img class="swim-frame pose-frame shrimp-body-frame shrimp-swim-frame" src="${src}" data-frame="${index}" alt="">`).join("")}
    ${idle.map((src,index)=>`<img class="idle-frame pose-frame shrimp-body-frame" src="${src}" data-frame="${index}" alt="">`).join("")}
    ${nephilimHorns?`<img class="shrimp-nephilim-horns" src="${nephilimHorns}" alt="">`:""}
    ${patterns.map((src,index)=>`<img class="${patternOverlayClass(shrimp)} swim-frame pose-frame" src="${src}" data-frame="${index}" alt="">`).join("")}
    ${idlePatterns.map((src,index)=>`<img class="${patternOverlayClass(shrimp)} idle-frame pose-frame" src="${src}" data-frame="${index}" alt="">`).join("")}
    ${riliSwimFrames.map((src,index)=>src?`<img class="shrimp-rili-pattern swim-frame pose-frame" src="${src}" data-frame="${index}" alt="">`:"").join("")}
    ${riliIdleFrames.map((src,index)=>src?`<img class="shrimp-rili-pattern idle-frame pose-frame" src="${src}" data-frame="${index}" alt="">`:"").join("")}
    ${mark?`<img class="shrimp-mark" src="${mark}" alt="">`:""}
    ${pied?`<img class="shrimp-pied" src="${pied}" alt="">`:""}
    ${feelers?feelers.map((src,index)=>`<img class="shrimp-extra-feelers idle-frame pose-frame" data-frame="${index}" src="${src}" alt="">`).join(""):""}
    ${blindEye?`<img class="shrimp-blind-eye" src="${blindEye}" alt="">`:""}
    ${eye?`<img class="shrimp-eye" data-albino="${albino}" src="${eye}" alt="">`:""}
    ${eye?[1,2,3].map(n=>`<img class="blink-frame" data-blink="${n}" src="assets/animations/blink/eye${n}.png" alt="">`).join(""):""}
    ${isBaby?"":`<img class="emotion-effect blush-effect" src="assets/eyes/emotion/blusheffect.png" alt="">
    <img class="emotion-effect scared-effect" src="assets/eyes/emotion/cryeffect.png" alt="">
    <img class="emotion-effect confused-effect" src="assets/eyes/emotion/eyeconfused.png" alt="">
    <img class="emotion-effect surprised-effect" src="assets/eyes/emotion/eyesurprised.png" alt="">
    <img class="emotion-mark confused-mark" src="assets/eyes/emotion/confusedmark.png" alt="">
    <img class="emotion-mark surprised-mark" src="assets/eyes/emotion/surprisemark.png" alt="">`}
  </div>`;
}

function markSprite(shrimp) {
  const mark=expressedMorphs(shrimp)[0]?.mark;
  if(!mark) return null;
  if(shrimp.species==="Nephilim") {
    const asset={blackhead:"blackhead",spot:"spotnose",dorsal:"dorsalstripe"}[mark];
    return asset?`assets/Nephilimshrimp/Nephilim${asset}.png`:null;
  }
  const speciesPrefix=shrimp.species==="Angelic"?"angelic":shrimp.species==="Devil"?"devil":null;
  if(speciesPrefix) {
    const asset={blackhead:"blackhead",spot:"spotnose",dorsal:speciesPrefix==="Devil"?"stripe":"dorsalstripe"}[mark];
    return asset?`assets/${speciesPrefix}shrimp/${speciesPrefix}${asset}.png`:null;
  }
  const variety=shrimp.developmentTrait==="Fluffy"?"fluf":shrimp.developmentTrait==="Prominent plates"?"warm":"reg";
  const asset={blackhead:"blackhead",spot:"spotnose",dorsal:"dorstripe"}[mark];
  return asset?`assets/geneticpatterns/${variety}${asset}.png`:null;
}

function markAccentColor(shrimp) {
  const mark=expressedMorphs(shrimp)[0]?.mark;
  if(mark==="blackhead") return "#24232b";
  if(mark==="spot") return "#f5f0df";
  if(mark==="dorsal") return "#fff0a0";
  return "#ffffff";
}

function playSound(name) {
  if(state?.soundMuted) return Promise.resolve(false);
  const path=soundPaths[name];
  if(!path)return Promise.resolve(false);
  const playWithElement=async()=>{
    let audio=audioCache.get(name);
    if(!audio){
      audio=new Audio(path);
      audio.preload="auto";
      audioCache.set(name,audio);
    }
    audio.currentTime=0;
    try {
      await audio.play();
      return true;
    } catch(error) {
      console.warn(`Could not play sound "${name}".`,error);
      setStatus("Sound playback failed. Check device volume and browser audio permissions.");
      return false;
    }
  };
  if(!audioContext||typeof audioContext.decodeAudioData!=="function"){
    return playWithElement();
  }
  return audioContext.resume().then(()=>loadSoundBuffer(name)).then(buffer=>{
    const source=audioContext.createBufferSource();
    source.buffer=buffer;
    source.connect(audioContext.destination);
    source.start();
    return true;
  }).catch(error=>{
    console.warn(`Could not load sound "${name}" from ${path}.`,error);
    return playWithElement();
  });
}

function startBattleMusic() {
  if(state?.soundMuted) return;
  if(battleMusicSource||battleMusicFallback)return;
  const activeBattle=battle;
  const generation=++battleMusicGeneration;
  const startFallback=()=>{
    if(battle!==activeBattle||currentView!=="battle"||activeBattle?.over||generation!==battleMusicGeneration)return;
    let audio=audioCache.get("battleMusic");
    if(!audio){
      audio=new Audio(soundPaths.battleMusic);
      audio.preload="auto";
      audio.loop=true;
      audio.volume=0.55;
      audioCache.set("battleMusic",audio);
    }
    audio.loop=true;
    audio.volume=0.55;
    audio.play().then(()=>{
      if(battle!==activeBattle||currentView!=="battle"||generation!==battleMusicGeneration){
        audio.pause();
        audio.currentTime=0;
        return;
      }
      battleMusicFallback=audio;
    }).catch(error=>{
      console.warn("Could not play Arena music.",error);
      setStatus("Arena music could not play. Check device volume and browser audio permissions.");
    });
  };
  if(!audioContext||typeof audioContext.decodeAudioData!=="function"){
    startFallback();
    return;
  }
  audioContext.resume().then(()=>loadSoundBuffer("battleMusic")).then(buffer=>{
    if(battle!==activeBattle||currentView!=="battle"||activeBattle?.over||generation!==battleMusicGeneration)return;
    const source=audioContext.createBufferSource();
    const gain=audioContext.createGain();
    source.buffer=buffer;
    source.loop=true;
    gain.gain.value=0.55;
    source.connect(gain);
    gain.connect(audioContext.destination);
    source.start();
    battleMusicSource=source;
  }).catch(error=>{
    console.warn("Could not load Arena music.",error);
    startFallback();
  });
}

function stopBattleMusic() {
  battleMusicGeneration++;
  if(battleMusicSource){
    battleMusicSource.stop();
    battleMusicSource=null;
  }
  if(battleMusicFallback){
    battleMusicFallback.pause();
    battleMusicFallback.currentTime=0;
    battleMusicFallback=null;
  }
}

function loadSoundBuffer(name) {
  if(soundBuffers.has(name))return Promise.resolve(soundBuffers.get(name));
  if(soundBufferPromises.has(name))return soundBufferPromises.get(name);
  const promise=fetch(soundPaths[name])
    .then(response=>{
      if(!response.ok)throw new Error(`Sound request failed with HTTP ${response.status}`);
      return response.arrayBuffer();
    })
    .then(data=>audioContext.decodeAudioData(data))
    .then(buffer=>{
      soundBuffers.set(name,buffer);
      return buffer;
    });
  soundBufferPromises.set(name,promise);
  return promise;
}

document.addEventListener("pointerdown",()=>{
  if(!state?.soundMuted&&audioContext?.state==="suspended")audioContext.resume().catch(error=>console.warn("Could not unlock game audio.",error));
},{capture:true});
document.addEventListener("pointerdown",event=>{
  if(!wildCatchGame||event.button!==0) return;
  const track=document.getElementById("wildCatchTrack");
  if(track?.contains(event.target)) {
    const bounds=track.getBoundingClientRect();
    if(bounds.width) {
      const pointerPosition=Math.max(0,Math.min(1,(event.clientX-bounds.left)/bounds.width))*100;
      wildCatchGame.zonePosition=Math.max(0,Math.min(100-WILD_CATCH_ZONE_WIDTH,pointerPosition-WILD_CATCH_ZONE_WIDTH/2));
      updateWildCatchSafeZone(track);
    }
  }
  wildCatchGame.controlHeld=true;
  wildCatchGame.zoneVelocity=Math.max(wildCatchGame.zoneVelocity,2.5);
},{capture:true});
document.addEventListener("pointerup",()=>{
  if(wildCatchGame) wildCatchGame.controlHeld=false;
},{capture:true});
document.addEventListener("pointercancel",()=>{
  if(wildCatchGame) wildCatchGame.controlHeld=false;
},{capture:true});
window.addEventListener("blur",()=>{
  if(wildCatchGame) wildCatchGame.controlHeld=false;
});
document.addEventListener("keydown",()=>{
  if(!state?.soundMuted&&audioContext?.state==="suspended")audioContext.resume().catch(error=>console.warn("Could not unlock game audio.",error));
},{capture:true});

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
}

const recoloredImageCache=new Map();

function recolorImage(image,targetHex,kind="body",invertGreen=false) {
  if(!image || image.dataset.recoloring) return;
  image.dataset.recoloring="1";
  const cacheKey=`${image.src}|${targetHex}|${kind}|${invertGreen}`;
  if(recoloredImageCache.has(cacheKey)) {
    image.src=recoloredImageCache.get(cacheKey);
    return;
  }
  const canvas=document.createElement("canvas");
  canvas.width=image.naturalWidth||118;
  canvas.height=image.naturalHeight||118;
  const ctx=canvas.getContext("2d");
  try {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
    const target=targetHex.match(/[a-f\d]{2}/gi)?.map(v=>parseInt(v,16)) || [255,165,0];
    for(let i=0;i<pixels.data.length;i+=4) {
      if(pixels.data[i+3]<20) continue;
      const r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
      if(kind==="pattern") {
        const sources=image.closest(".baby-shrimp")?[[46,46,176],[9,5,247]]
          :[image.classList.contains("fluffy-pattern-mask")?[45,45,128]
            :image.classList.contains("devil-pattern-mask")?[46,46,176]
            :[9,5,247]];
        if(sources.some(source=>r===source[0]&&g===source[1]&&b===source[2])) {
          pixels.data[i]=target[0];
          pixels.data[i+1]=target[1];
          pixels.data[i+2]=target[2];
        } else {
          pixels.data[i+3]=0;
        }
        continue;
      }
      if(kind==="mask") {
        pixels.data[i]=target[0];
        pixels.data[i+1]=target[1];
        pixels.data[i+2]=target[2];
        continue;
      }
      if(kind==="rili") {
        if(r>150&&r>g*1.35&&r>b*1.35) {
          pixels.data[i]=target[0];
          pixels.data[i+1]=target[1];
          pixels.data[i+2]=target[2];
        }
        continue;
      }
      const greenSource=g>r+20&&g>b+20&&g>90;
      const bodyKind=kind==="body"||kind==="baby-body";
      let matches=bodyKind
        ? (
            (r>180&&g>=60&&g<190&&b<100) ||
            (r>220&&g>100&&g<210&&b<90) ||
            greenSource
          )
        : ((b>100&&r<100&&g<140)||(r>130&&g>110&&b>100));
      if(matches) {
        const shade=kind==="baby-body"&&greenSource
          ?Math.max(.7,Math.min(1.12,.62+g/255*.55))
          :Math.max(.78,Math.min(1.12,invertGreen&&greenSource?1.9-g/190:g/190));
        pixels.data[i]=Math.min(255,target[0]*shade);
        pixels.data[i+1]=Math.min(255,target[1]*shade);
        pixels.data[i+2]=Math.min(255,target[2]*shade);
      }
    }
    ctx.putImageData(pixels,0,0);
    const dataUrl=canvas.toDataURL();
    recoloredImageCache.set(cacheKey,dataUrl);
    image.src=dataUrl;
  } catch (_) {}
}

function enhanceShrimpSprites(view=document) {
  view.querySelectorAll(".shrimp-render,.swim-render").forEach(render=>{
    const css=getComputedStyle(render);
    const target=css.getPropertyValue("--morph-color").trim();
    const invertGreen=render.classList.contains("base-normal-shrimp");
    const bodyKind=render.classList.contains("baby-shrimp")?"baby-body":"body";
    render.querySelectorAll(".shrimp-base,.shrimp-body-frame,.shrimp-nephilim-horns").forEach(image=>{
      if(image.complete) recolorImage(image,target,bodyKind,invertGreen);
      else image.addEventListener("load",()=>recolorImage(image,target,bodyKind,invertGreen),{once:true});
    });
    const riliTarget=css.getPropertyValue("--rili-color").trim();
    render.querySelectorAll(".shrimp-rili-pattern").forEach(image=>{
      if(image.complete) recolorImage(image,riliTarget,"rili");
      else image.addEventListener("load",()=>recolorImage(image,riliTarget,"rili"),{once:true});
    });
    const patternTarget=css.getPropertyValue("--pattern-color").trim();
    render.querySelectorAll(".shrimp-pattern").forEach(image=>{
      if(image.complete) recolorImage(image,patternTarget,"pattern");
      else image.addEventListener("load",()=>recolorImage(image,patternTarget,"pattern"),{once:true});
    });
    const accent=css.getPropertyValue("--mark-color").trim();
    render.querySelectorAll(".shrimp-mark,.shrimp-pied,.shrimp-extra-feelers,.shrimp-blind-eye").forEach(image=>{
      const target=image.classList.contains("shrimp-pied")?"#ffffff":accent;
      const maskTarget=image.classList.contains("shrimp-extra-feelers")?"#17151a"
        :image.classList.contains("shrimp-blind-eye")?"#000000":target;
      if(image.complete) recolorImage(image,maskTarget,"mask");
      else image.addEventListener("load",()=>recolorImage(image,maskTarget,"mask"),{once:true});
    });
  });
}

function waitForImageLoad(image) {
  if(image.complete) return Promise.resolve();
  return new Promise(resolve=>{
    image.addEventListener("load",resolve,{once:true});
    image.addEventListener("error",resolve,{once:true});
  });
}

function shrimpName(shrimp) {
  return shrimp.name || `${shrimp.gender} ${shrimp.coloration}`;
}

function uniqueShrimpDisplayNames(shrimps) {
  const occurrences=new Map();
  return new Map(shrimps.map(shrimp=>{
    const name=shrimpName(shrimp);
    const occurrence=(occurrences.get(name)||0)+1;
    occurrences.set(name,occurrence);
    return [shrimp.id,occurrence===1?name:`${name}${occurrence}`];
  }));
}

function shrimpLineageLabel(shrimp) {
  if(shrimp.developmentTrait==="Fluffy") return "Fluffy";
  if(shrimp.developmentTrait==="Prominent plates") return "Warm";
  return shrimp.species||"Normal";
}

function shrimpMorphLabel(shrimp) {
  return shrimp.morphName||shrimp.coloration;
}

function shrimpSellValue(shrimp) {
  const morphCount=expressedMorphs(shrimp).length;
  const recessiveCarrierCount=SHRIMP_MORPHS.filter(morph=>
    geneInheritance(morphGeneKey(morph))==="recessive"&&traitAlleleCount(shrimp,morphGeneKey(morph))===1
  ).length;
  const extraMutationCount=traitAlleleCount(shrimp,"extra_feelers")>0?1:0;
  const extraFeelersAlleles=traitAlleleCount(shrimp,"extra_feelers");
  let multiplier=(SHRIMP_SPECIES_SELL_MULTIPLIER[shrimp.species]??1)*(
    1+
    Math.max(0,morphCount-1)*0.25+
    recessiveCarrierCount*0.1+
    extraMutationCount*0.2+
    (extraFeelersAlleles>1?0.1:0)
  );
  const dull=traitAlleleCount(shrimp,"dull");
  const vibrant=traitAlleleCount(shrimp,"vibrant");
  if(dull) multiplier*=dull>1?0.7:0.8;
  if(vibrant) multiplier*=vibrant>1?1.3:1.2;
  return Math.max(1,Math.round(BASE_SHRIMP_SELL_VALUE*multiplier));
}

function sellShrimp(shrimpId) {
  const shrimp=state.collection.find(item=>item.id===shrimpId);
  if(!shrimp){setStatus("Choose a shrimp from your collection.");return;}
  const value=shrimpSellValue(shrimp);
  state.collection=state.collection.filter(item=>item.id!==shrimpId);
  for(const tank of state.tanks) tank.shrimpIds=tank.shrimpIds.filter(id=>id!==shrimpId);
  state.tank=activeTank();
  state.selectedTankShrimp=state.tank.shrimpIds[0]||null;
  if(selectedShrimpId===shrimpId) selectedShrimpId=null;
  if(breederMotherId===shrimpId) breederMotherId=null;
  if(breederFatherId===shrimpId) breederFatherId=null;
  if(selectedBattleShrimpId===shrimpId) selectedBattleShrimpId=null;
  if(battle&&(battle.player.id===shrimpId||battle.opponent.id===shrimpId)) {
    battle=null;
    stopBattleMusic();
  }
  state.coins+=value;
  saveState(false);
  render();
  setStatus(`Sold ${shrimpName(shrimp)} for ${value} coins.`);
}

function refreshMarket() {
  state.market = [];
  const shuffled=[...SHRIMP_MORPHS];
  for(let i=shuffled.length-1;i>0;i--) {
    const swapIndex=Math.floor(Math.random()*(i+1));
    [shuffled[i],shuffled[swapIndex]]=[shuffled[swapIndex],shuffled[i]];
  }
  const offers=shuffled.slice(0,8);
  for (const morph of offers) {
    const shrimp = newShrimp({morphName:morph.name});
    const cost = 120 + Math.floor(Math.random()*180);
    state.market.push({shrimp,cost});
  }
}

function render() {
  recordCollectionMorphDiscoveries();
  if(currentView!=="wildcatch") {
    clearTimeout(wildCatchPassTimer);
    cancelAnimationFrame(wildCatchGameTimer);
    wildCatchPassTimer=null;
    wildCatchGameTimer=null;
    wildCatchPassElement=null;
    wildCatchGame=null;
  }
  if(currentView!=="breed") {
    clearInterval(breedRefreshTimer);
    breedRefreshTimer=null;
  }
  if(currentView!=="aquarium") {
    clearInterval(aquariumFrameTimer);
    clearInterval(aquariumMoveTimer);
    clearInterval(aquariumStateTimer);
    clearTimeout(aquariumBlinkTimer);
    clearInterval(aquariumGazeTimer);
    clearTimeout(aquariumNextBlinkTimer);
    aquariumFrameTimer=null;
    aquariumMoveTimer=null;
    aquariumStateTimer=null;
    aquariumBlinkTimer=null;
    aquariumGazeTimer=null;
    aquariumNextBlinkTimer=null;
    clearInterval(aquariumFamiliarityTimer);
    clearTimeout(aquariumBlushTimer);
    clearTimeout(aquariumFearTimer);
    aquariumFamiliarityTimer=null;
    aquariumBlushTimer=null;
    aquariumFearTimer=null;
    aquariumFearPhase=null;
  }
  renderWallet();
  document.querySelectorAll(".tab").forEach(tab=>tab.classList.toggle("active",tab.dataset.view===currentView));
  const view = document.getElementById("gameView");
  if (currentView==="hub") renderHub(view);
  if (currentView==="catalogue") renderMorphCatalogue(view);
  if (currentView==="breed") renderBreed(view);
  if (currentView==="eggs") renderEggs(view);
  if (currentView==="market") renderMarket(view);
  if (currentView==="aquarium") renderAquarium(view);
  if (currentView==="wildcatch") renderWildCatch(view);
  if (currentView==="battle") renderBattle(view);
  if (currentView==="sacrifice") renderSacrifice(view);
  if (currentView==="upgrades") renderUpgrades(view);
  requestAnimationFrame(()=>enhanceShrimpSprites(view));
  scheduleBabyMaturationRender();
}

function scheduleBabyMaturationRender() {
  clearTimeout(babyMaturationTimer);
  const nextMaturation=state.collection
    .map(shrimp=>Number(shrimp.babyBornAt)+BABY_STAGE_DURATION_MS)
    .filter(maturation=>Number.isFinite(maturation)&&maturation>Date.now())
    .sort((a,b)=>a-b)[0];
  if(!nextMaturation) {
    babyMaturationTimer=null;
    return;
  }
  babyMaturationTimer=setTimeout(()=>{
    babyMaturationTimer=null;
    render();
  },Math.max(0,nextMaturation-Date.now()+10));
}

function renderSacrifice(view) {
  const availableShrimp=state.collection;
  view.innerHTML=`
    <div class="sacrifice-panels" aria-label="Sacrifice artwork panels">
      ${[
        {id:"devil",name:"Devil"},
        {id:"god",name:"God"}
      ].map(({id,name})=>{
        const reputation=state.reputation[id];
        const percent=reputation/MAX_REPUTATION*100;
        return `<section class="sacrifice-panel sacrifice-${id}" aria-labelledby="${id}SacrificeTitle">
          <h2 id="${id}SacrificeTitle">${name}</h2>
          <div class="sacrifice-reputation">
            <div class="reputation-label"><span>Reputation</span><strong>${reputation} / ${MAX_REPUTATION}</strong></div>
            <div class="reputation-track" role="progressbar" aria-label="${name} reputation" aria-valuemin="0" aria-valuemax="${MAX_REPUTATION}" aria-valuenow="${reputation}">
              <span style="width:${percent}%"></span>
            </div>
          </div>
          <button class="primary sacrifice-action" data-sacrifice-faction="${id}" ${reputation>=MAX_REPUTATION?"disabled":""}>Sacrifice</button>
        </section>`;
      }).join("")}
    </div>`;
  view.querySelectorAll("[data-sacrifice-faction]").forEach(button=>{
    button.addEventListener("click",()=>openSacrificeDialog(button.dataset.sacrificeFaction));
  });
}

function openSacrificeDialog(faction) {
  if(!["devil","god"].includes(faction)){setStatus("Choose a valid sacrifice.");return;}
  const factionName=faction==="devil"?"Devil":"God";
  if(state.reputation[faction]>=MAX_REPUTATION){setStatus(`${factionName} reputation is already at maximum.`);return;}
  const availableShrimp=state.collection;
  if(!availableShrimp.length){setStatus("You do not have a shrimp to sacrifice.");return;}
  sacrificeFaction=faction;
  const select=document.getElementById("sacrificeShrimpSelect");
  select.innerHTML=availableShrimp.map(shrimp=>
    `<option value="${escapeHtml(shrimp.id)}">${escapeHtml(shrimpName(shrimp))}</option>`
  ).join("");
  document.getElementById("sacrificeDialogTitle").textContent=`Choose a shrimp to sacrifice to ${factionName}`;
  document.getElementById("sacrificeDialog").showModal();
}

function completeSacrifice(shrimpId,faction) {
  if(!["devil","god"].includes(faction)){setStatus("Choose a valid sacrifice.");return;}
  const shrimp=state.collection.find(item=>item.id===shrimpId);
  if(!shrimp){setStatus("Choose a shrimp from your collection.");return;}
  const previousReputation=state.reputation[faction];
  if(previousReputation>=MAX_REPUTATION){setStatus(`${faction==="devil"?"Devil":"God"} reputation is already at maximum.`);return;}
  state.collection=state.collection.filter(item=>item.id!==shrimpId);
  state.reputation[faction]=Math.min(MAX_REPUTATION,previousReputation+SACRIFICE_REPUTATION_GAIN);
  for(const tank of state.tanks) tank.shrimpIds=tank.shrimpIds.filter(id=>id!==shrimpId);
  state.tank=activeTank();
  state.selectedTankShrimp=state.tank.shrimpIds[0]||null;
  if(selectedShrimpId===shrimpId) selectedShrimpId=null;
  if(breederMotherId===shrimpId) breederMotherId=null;
  if(breederFatherId===shrimpId) breederFatherId=null;
  if(selectedBattleShrimpId===shrimpId) selectedBattleShrimpId=null;
  if(battle&&(battle.player.id===shrimpId||battle.opponent.id===shrimpId)){
    battle=null;
    stopBattleMusic();
  }
  saveState(false);
  const factionName=faction==="devil"?"Devil":"God";
  setStatus(`${shrimpName(shrimp)} was sacrificed to ${factionName}. +${state.reputation[faction]-previousReputation} ${factionName} reputation.`);
}

function renderHub(view) {
  const selected = state.collection.find(s=>s.id===selectedShrimpId);
  view.innerHTML = `
    <div class="view-header"><h2>Your Collection</h2><span class="muted">${state.collection.length}/${collectionCapacity()} collection items</span></div>
    <div class="collection-layout">
      <div class="storage-grid">
        ${state.collection.map(s=>`
          <article class="shrimp-card ${s.id===selectedShrimpId?"selected":""}" data-select="${s.id}">
            ${artMarkup(s,"collection-shrimp")}
            <h3>${escapeHtml(shrimpName(s))}</h3>
            <p><span class="pattern-dot" style="background:${morphColor(s)}"></span>${escapeHtml(shrimpLineageLabel(s))} · ${escapeHtml(shrimpPattern(s))} · ${escapeHtml(s.gender)}</p>
            <p class="muted">${escapeHtml(shrimpMorphLabel(s))}</p>
            ${specialTraitLabels(s).length?`<p class="trait-labels">${specialTraitLabels(s).map(escapeHtml).join(" · ")}</p>`:""}
            <p class="muted">${escapeHtml(s.sizeTier)} · ${s.size.toFixed(1)} cm · ${s.weight.toFixed(2)} g</p>
          </article>`).join("")}
      </div>
      <aside class="detail-panel">
        ${selected ? `
          <h3>${escapeHtml(shrimpName(selected))}</h3>
          ${artMarkup(selected,"collection-shrimp")}
          <p><b>Color morph:</b> ${escapeHtml(shrimpMorphLabel(selected))}</p>
          <p><b>Lineage:</b> ${escapeHtml(shrimpLineageLabel(selected))}</p>
          <p><b>Pattern:</b> ${escapeHtml(shrimpPattern(selected))}</p>
          <p><b>Traits:</b> ${specialTraitLabels(selected).map(escapeHtml).join(", ")||"None"}</p>
          <p><b>Temperament:</b> ${escapeHtml(selected.temperament)}</p>
          <p><b>Size tier:</b> ${escapeHtml(selected.sizeTier)}</p>
          <p><b>Length:</b> ${selected.size.toFixed(1)} cm</p>
          <p><b>Weight:</b> ${selected.weight.toFixed(2)} g</p>
          <p><b>Familiarity:</b> ${selected.familiarity}%</p>
          <p class="muted">Sale value increases with rare lineages, extra morphs, mutation carriers, and positive traits. Dull lowers the price; Vibrant raises it.</p>
          <div class="detail-actions">
            <button class="primary" data-open-aquarium="${selected.id}">View in Aquarium</button>
            <button class="secondary" data-pick-battle="${selected.id}">Send to Arena</button>
            <button class="secondary" data-sell-shrimp="${selected.id}">Sell · ${shrimpSellValue(selected)} coins</button>
          </div>` : `<h3>Select a shrimp</h3><p class="muted">Choose a shrimp to inspect its genes and care options.</p>`}
      </aside>
    </div>`;
  view.querySelectorAll("[data-select]").forEach(card=>card.addEventListener("click",()=>{selectedShrimpId=card.dataset.select;render();}));
  view.querySelectorAll("[data-open-aquarium]").forEach(button=>button.onclick=()=>viewShrimpInAquarium(button.dataset.openAquarium));
  view.querySelectorAll("[data-pick-battle]").forEach(b=>b.onclick=()=>{
    selectedShrimpId=b.dataset.pickBattle;
    selectedBattleShrimpId=b.dataset.pickBattle;
    currentView="battle";
    render();
  });
  view.querySelectorAll("[data-sell-shrimp]").forEach(button=>button.onclick=()=>sellShrimp(button.dataset.sellShrimp));
  startCollectionBlinking(view);
}

function renderMorphCatalogue(view) {
  view.innerHTML=`
    <div class="view-header">
      <h2>Morph Catalogue</h2>
      <span class="muted">${state.discoveredMorphs.length}/${SHRIMP_MORPHS.length} discovered</span>
    </div>
    <p class="muted">Discover a morph by collecting a shrimp that expresses it.</p>
    <div class="morph-dex-grid">${SHRIMP_MORPHS.map(morph=>{
      if(!state.discoveredMorphs.includes(morph.name)) {
        return `<article class="morph-dex-card is-undiscovered">
          <div class="morph-dex-art morph-dex-silhouette"><img src="assets/shrimp/baseidle1.png" alt=""></div>
          <h3>??</h3>
        </article>`;
      }
      const shrimp=newShrimp({
        morphName:morph.name,
        species:"Normal",
        developmentTrait:"Normal",
        pattern:"Wild",
        sizeTier:"Average"
      });
      return `<article class="morph-dex-card">
        <div class="morph-dex-art">${artMarkup(shrimp,"morph-dex-shrimp")}</div>
        <h3>${escapeHtml(morph.name)}</h3>
      </article>`;
    }).join("")}</div>`;
}

function startCollectionBlinking(view) {
  view.querySelectorAll(".collection-layout .shrimp-render").forEach(render=>{
    const eye=render.querySelector(".shrimp-eye");
    const frames=[...render.querySelectorAll(".blink-frame")];
    if(!eye||frames.length!==3) return;

    const scheduleBlink=delay=>setTimeout(()=>{
      if(!render.isConnected) return;
      eye.style.opacity="0";
      let frameIndex=0;
      const showFrame=()=>{
        if(!render.isConnected) return;
        frames.forEach((frame,index)=>frame.style.opacity=index===frameIndex?"1":"0");
        frameIndex++;
        if(frameIndex<frames.length) {
          setTimeout(showFrame,80);
          return;
        }
        setTimeout(()=>{
          frames.forEach(frame=>frame.style.opacity="0");
          eye.style.opacity="";
          scheduleBlink(3500+Math.random()*6500);
        },80);
      };
      showFrame();
    },delay);

    scheduleBlink(1000+Math.random()*6000);
  });
}

function renderBreed(view) {
  clearInterval(breedRefreshTimer);
  let mother=state.collection.find(s=>s.id===breederMotherId);
  let father=state.collection.find(s=>s.id===breederFatherId);
  if(mother&&isShrimpBaby(mother)) { breederMotherId=null; mother=null; }
  if(father&&isShrimpBaby(father)) { breederFatherId=null; father=null; }
  const capacity=incubatorCapacity();
  const motherRemaining=shrimpBreedCooldownRemaining(mother);
  const fatherRemaining=shrimpBreedCooldownRemaining(father);
  const cooldownMessages=[
    motherRemaining>0?`Mother ready in ${formatDuration(motherRemaining)}`:"",
    fatherRemaining>0?`Father ready in ${formatDuration(fatherRemaining)}`:""
  ].filter(Boolean);
  const incubatorFull=state.eggs.length>=capacity;
  view.innerHTML=`
    <div class="view-header"><h2>Breeding Lab</h2><span class="muted">Choose one female and one male. Incubator: ${state.eggs.length}/${capacity}</span></div>
    <p class="muted">Each shrimp has its own 5-minute cooldown. Clutches contain 1-5 eggs (average 3), limited by free incubator space.</p>
    <details class="trait-guide">
      <summary>Special trait effects and breeding odds</summary>
      <ul>
        <li><b>Extra feelers:</b> an extra set at 1/4 size; super at 1/2 size.</li>
        <li><b>Blind:</b> no eyes, 20% lower defense, and 3x the usual miss chance; no super form.</li>
        <li><b>Dull:</b> greyer color and sells for 20% less; super is grayscale and sells for 30% less.</li>
        <li><b>Large eyes:</b> eyes are 15% larger and opponents get +20 percentage points to their miss chance; no super form.</li>
        <li><b>Vibrant:</b> richer color and sells for 20% more; super is extra saturated and sells for 30% more.</li>
      </ul>
      <p>Each special gene rolls independently. Normal x normal: 3% regular; normal x regular: 20% regular; normal x super: regular; regular x regular: 65% regular / 35% super; regular x super: 70% regular / 30% super; super x super: 60% regular / 40% super. A shared ancestor gives a 60% chance to add one random defect (Blind or Dull).</p>
    </details>
    <div class="breeder-grid">
      ${["Mother","Father"].map(role=>{
        const chosen=role==="Mother"?mother:father;
        const requiredGender=role==="Mother"?"Female":"Male";
        const available=state.collection.filter(s=>s.gender===requiredGender&&!isShrimpBaby(s));
        return `<section class="breeder-slot"><h3>${role}</h3>
          ${chosen?artMarkup(chosen)+`<h3>${escapeHtml(shrimpName(chosen))}</h3><p class="muted" data-selected-breed-cooldown="${escapeHtml(chosen.id)}">${shrimpBreedCooldownRemaining(chosen)>0?`Ready in ${formatDuration(shrimpBreedCooldownRemaining(chosen))}`:"Ready to breed"}</p>`:`<p class="muted">No ${role.toLowerCase()} selected.</p>`}
          <div class="shrimp-picker">${available.map(s=>`<button class="picker-item ${chosen?.id===s.id?"active":""}" data-parent="${role}" data-id="${s.id}"><b>${escapeHtml(shrimpName(s))}</b><br><small>${escapeHtml(shrimpLineageLabel(s))} · ${escapeHtml(shrimpMorphLabel(s))}</small>${specialTraitLabels(s).length?`<br><small>${specialTraitLabels(s).map(escapeHtml).join(", ")}</small>`:""}<br><small class="picker-cooldown" data-breed-cooldown="${escapeHtml(s.id)}">${shrimpBreedCooldownRemaining(s)>0?`Ready in ${formatDuration(shrimpBreedCooldownRemaining(s))}`:"Ready to breed"}</small></button>`).join("")}</div>
        </section>`;
      }).join("")}
      <div class="breeding-footer">
        <button id="breedButton" class="primary" ${!mother||!father||motherRemaining>0||fatherRemaining>0||incubatorFull?"disabled":""}>${cooldownMessages.length?cooldownMessages[0].replace("Mother ready in ","Ready in ").replace("Father ready in ","Ready in "):incubatorFull?"Incubator Full":"Create Eggs"}</button>
        <span id="breedCooldownStatus" class="muted">${cooldownMessages.length?`${cooldownMessages.join("; ")}.`:incubatorFull?"All incubator slots are full.":"Ready to breed."}</span>
      </div>
    </div>`;
  view.querySelectorAll("[data-parent]").forEach(b=>b.onclick=()=>{
    if(b.dataset.parent==="Mother") breederMotherId=b.dataset.id; else breederFatherId=b.dataset.id;
    render();
  });
  view.querySelector("#breedButton")?.addEventListener("click",breedEgg);
  const updateAvailability=()=>{
    const button=view.querySelector("#breedButton");
    const status=view.querySelector("#breedCooldownStatus");
    if(!button||!status) return;
    const timeNow=Date.now();
    const motherTime=shrimpBreedCooldownRemaining(mother,timeNow);
    const fatherTime=shrimpBreedCooldownRemaining(father,timeNow);
    const remainingMessages=[
      motherTime>0?`Mother ready in ${formatDuration(motherTime)}`:"",
      fatherTime>0?`Father ready in ${formatDuration(fatherTime)}`:""
    ].filter(Boolean);
    const full=state.eggs.length>=incubatorCapacity();
    button.disabled=!mother||!father||motherTime>0||fatherTime>0||full;
    button.textContent=remainingMessages.length?remainingMessages[0].replace("Mother ready in ","Ready in ").replace("Father ready in ","Ready in "):full?"Incubator Full":"Create Eggs";
    status.textContent=remainingMessages.length
      ?`${remainingMessages.join("; ")}.`
      :full?"All incubator slots are full.":"Ready to breed.";
    view.querySelectorAll("[data-breed-cooldown]").forEach(label=>{
      const shrimp=state.collection.find(item=>item.id===label.dataset.breedCooldown);
      const remaining=shrimpBreedCooldownRemaining(shrimp,timeNow);
      label.textContent=remaining>0?`Ready in ${formatDuration(remaining)}`:"Ready to breed";
    });
    view.querySelectorAll("[data-selected-breed-cooldown]").forEach(label=>{
      const shrimp=state.collection.find(item=>item.id===label.dataset.selectedBreedCooldown);
      const remaining=shrimpBreedCooldownRemaining(shrimp,timeNow);
      label.textContent=remaining>0?`Ready in ${formatDuration(remaining)}`:"Ready to breed";
    });
  };
  breedRefreshTimer=setInterval(updateAvailability,1000);
}

function breedEgg() {
  const mother=state.collection.find(s=>s.id===breederMotherId);
  const father=state.collection.find(s=>s.id===breederFatherId);
  if(!mother||!father){setStatus("Choose both parents first.");return;}
  if(isShrimpBaby(mother)||isShrimpBaby(father)){setStatus("Shrimp babies cannot breed until they are grown.");return;}
  const now=Date.now();
  const motherRemaining=shrimpBreedCooldownRemaining(mother,now);
  const fatherRemaining=shrimpBreedCooldownRemaining(father,now);
  if(motherRemaining>0||fatherRemaining>0) {
    const waits=[
      motherRemaining>0?`Mother is ready in ${formatDuration(motherRemaining)}`:"",
      fatherRemaining>0?`Father is ready in ${formatDuration(fatherRemaining)}`:""
    ].filter(Boolean);
    setStatus(`${waits.join("; ")}.`);
    return;
  }
  const freeSlots=incubatorCapacity()-state.eggs.length;
  if(freeSlots<=0){setStatus("The incubator is full.");return;}
  const clutchSize=clutchSizeForFreeSlots(freeSlots);
  for(let index=0;index<clutchSize;index++) {
    const baby=createOffspringShrimp(mother,father);
    state.eggs.push({
      id:uid("EGG"),shrimp:baby,createdAt:now,
      parentNames:[shrimpName(mother),shrimpName(father)]
    });
  }
  const cooldownEndsAt=now+breedCooldownDuration();
  mother.nextBreedAt=cooldownEndsAt;
  father.nextBreedAt=cooldownEndsAt;
  saveState(false);
  setStatus(`${clutchSize} egg${clutchSize===1?" was":"s were"} laid.`);
  render();
}

function createOffspringShrimp(mother,father) {
  const genotype={};
  TRAITS.forEach(trait=>{
    if(SPECIAL_TRAITS.includes(trait)) {
      genotype[trait]=breedSpecialTrait(mother,father,trait);
      return;
    }
    const a=mother.genotype[trait][Math.floor(Math.random()*2)];
    const b=father.genotype[trait][Math.floor(Math.random()*2)];
    genotype[trait]=[a,b].sort().reverse();
  });
  if(isCloselyRelated(mother,father)&&Math.random()<0.6) {
    const defectCandidates=["blind","dull"].filter(trait=>traitAlleleCount({genotype},trait)===0);
    if(defectCandidates.length) {
      const defect=defectCandidates[Math.floor(Math.random()*defectCandidates.length)];
      genotype[defect]=[1,0];
    }
  }
  if(Math.random()<state.upgrades.rarity*0.01) {
    const mutationCandidates=TRAITS.filter(trait=>
      !SPECIAL_TRAITS.includes(trait)&&
      genotype[trait][0]===0&&genotype[trait][1]===0&&
      !(mother.genotype[trait]||[]).some(allele=>Number(allele)>0)&&
      !(father.genotype[trait]||[]).some(allele=>Number(allele)>0)
    );
    if(mutationCandidates.length) {
      const trait=mutationCandidates[Math.floor(Math.random()*mutationCandidates.length)];
      genotype[trait]=[1,0];
    }
  }
  if(parentsBreedInDarkness(mother,father)) genotype.bioluminescence=[1,1];
  const alleles=[];
  const active=[];
  TRAITS.forEach(t=>{
    const count=genotype[t].reduce((a,b)=>a+b,0);
    if(count) alleles.push(t);
  });
  alleles.forEach(t=>active.push(t));
  const morphName=combinedParentMorphName(mother,father);
  const gender=Math.random()<.5?"Male":"Female";
  const species=offspringSpecies(mother,father);
  const baby={...newShrimp({
    gender,morphName,pattern:Math.random()<.5?shrimpPattern(mother):shrimpPattern(father),
    traits:active,sizeTier:offspringSizeTier(mother,father).name,
    developmentTrait:state.tank.temperature<18?"Fluffy":state.tank.temperature>26?"Prominent plates":"Normal",
    species,ancestorIds:offspringAncestors(mother,father),babyBornAt:null
  }),genotype};
  syncShrimpMorph(baby);
  baby.species=species;
  return baby;
}

function renderEggs(view) {
  clearInterval(eggRefreshTimer);
  const duration=hatchDuration();
  const capacity=incubatorCapacity();
  view.innerHTML=`<div class="view-header"><h2>Egg Incubator</h2><span class="muted">${state.eggs.length}/${capacity} eggs · ${formatDuration(duration)} hatch time</span></div>
    ${state.eggs.length?`<div class="egg-grid">${state.eggs.map(egg=>{
      const elapsed=Math.max(0,Date.now()-Number(egg.createdAt||Date.now()));
      const progress=Math.min(100,elapsed/duration*100);
      const ready=elapsed>=duration;
      const remainingSeconds=Math.ceil(Math.max(0,duration-elapsed)/1000);
      return `<article class="egg-card"><img src="assets/icons/egg.png" alt="Egg"><h3>Incubating</h3><div class="progress"><div style="width:${progress}%"></div></div><p>${ready?"Ready to hatch!":`${remainingSeconds} seconds`}</p><button class="primary" data-hatch="${egg.id}" ${ready?"":"disabled"}>Hatch</button></article>`;
    }).join("")}</div>`:`<div class="empty-state"><h3>No eggs yet</h3><p class="muted">Visit the Breeder to create one.</p></div>`}`;
  view.querySelectorAll("[data-hatch]").forEach(b=>b.onclick=()=>{
    const egg=state.eggs.find(e=>e.id===b.dataset.hatch);
    if(!egg)return;
    if(Date.now()-Number(egg.createdAt||Date.now())<hatchDuration()) return;
    if(state.collection.length>=collectionCapacity()){setStatus("Collection is full.");return;}
    const parentIds=(egg.shrimp.ancestorIds||[]).slice(0,2);
    const parentNames=Array.isArray(egg.parentNames)&&egg.parentNames.length
      ?egg.parentNames
      :parentIds.map(id=>state.collection.find(shrimp=>shrimp.id===id)).map(shrimp=>shrimp?shrimpName(shrimp):"Unknown parent");
    egg.shrimp.babyBornAt=Date.now();
    state.collection.push(egg.shrimp); state.eggs=state.eggs.filter(e=>e.id!==egg.id);
    setStatus("A baby shrimp hatched!");
    saveState(false);render();
    showHatchCelebration(egg.shrimp,parentNames);
  });
  if (state.eggs.length) {
    eggRefreshTimer=setInterval(()=>{
      if(currentView==="eggs") renderEggs(document.getElementById("gameView"));
    },1000);
  }
}

function showHatchCelebration(shrimp,parentNames) {
  const dialog=document.getElementById("hatchDialog");
  const details=document.getElementById("hatchSummary");
  const traits=specialTraitLabels(shrimp).map(label=>({label,type:"visual"}));
  const mutations=hatchMutationItems(shrimp);
  const parents=parentNames.length?parentNames:["Unknown parent","Unknown parent"];
  details.innerHTML=`
    <div class="hatch-shrimp-preview">${artMarkup(shrimp,"hatchling-art")}</div>
    <section><h3>Parents</h3><p>${parents.map(escapeHtml).join(" × ")}</p></section>
    <section><h3>Hatchling</h3><p>${escapeHtml(shrimp.gender)} ${escapeHtml(shrimp.species)} · ${escapeHtml(shrimp.sizeTier)} · ${escapeHtml(shrimp.pattern)}</p></section>
    <div class="hatch-stats">
      <span>Length <b>${shrimp.size.toFixed(2)} cm</b></span>
      <span>Weight <b>${shrimp.weight.toFixed(2)} g</b></span>
      <span>Temperament <b>${escapeHtml(shrimp.temperament)}</b></span>
      <span>Development <b>${escapeHtml(shrimp.developmentTrait)}</b></span>
    </div>
    <section><h3>Traits</h3><p>${traits.length?traitChips(traits):"No traits"}</p></section>
    <section><h3>Mutations</h3><p>${mutations.length?traitChips(mutations):"None detected"}</p></section>`;
  const colors=["#e95c58","#f2bb45","#53a77d","#5a9ed6","#ab76c3","#f08e55"];
  dialog.querySelector(".hatch-confetti").innerHTML=Array.from({length:36},(_,index)=>
    `<span style="--confetti-left:${Math.random()*100}%;--confetti-delay:${Math.random()*.7}s;--confetti-drift:${Math.round(Math.random()*180-90)}px;--confetti-rotation:${Math.round(Math.random()*720)}deg;--confetti-color:${colors[index%colors.length]}"></span>`
  ).join("");
  dialog.showModal();
  requestAnimationFrame(()=>enhanceShrimpSprites(dialog));
}

function renderUpgrades(view) {
  view.innerHTML=`
    <div class="view-header"><h2>Upgrades</h2><span class="muted">${state.coins.toLocaleString()} coins</span></div>
    <p class="muted">Prices increase by 20% per level unless a card specifies otherwise.</p>
    <div class="upgrade-grid">
      ${UPGRADE_DEFINITIONS.map(({id,name,maxLevel,baseCost,description})=>{
        const level=state.upgrades[id];
        const cost=upgradeCost(id);
        const maxed=level>=maxLevel;
        return `<article class="upgrade-card">
          <div class="upgrade-heading"><h3>${name}</h3><span>Level ${level}/${maxLevel}</span></div>
          <p>${description}</p>
          <p><b>Current:</b> ${upgradeEffectDescription(id,level)}</p>
          <p><b>Next:</b> ${maxed?"Max level reached.":upgradeEffectDescription(id,level+1)}</p>
          <button class="primary" data-upgrade="${id}" ${maxed||state.coins<cost?"disabled":""}>${maxed?"Max Level":`Upgrade · ${cost.toLocaleString()} coins`}</button>
        </article>`;
      }).join("")}
    </div>`;
  view.querySelectorAll("[data-upgrade]").forEach(button=>button.addEventListener("click",()=>purchaseUpgrade(button.dataset.upgrade)));
}

function purchaseUpgrade(id) {
  const definition=UPGRADE_BY_ID.get(id);
  if(!definition){setStatus("Unknown upgrade.");return;}
  const level=state.upgrades[id];
  if(level>=definition.maxLevel){setStatus(`${definition.name} is already at maximum level.`);return;}
  const cost=upgradeCost(id);
  if(state.coins<cost){setStatus("Not enough coins for this upgrade.");return;}
  state.coins-=cost;
  state.upgrades[id]=level+1;
  saveState(false);
  render();
  setStatus(`${definition.name} upgraded to level ${level+1}.`);
}

function renderMarket(view) {
  if(!state.market.length) refreshMarket();
  view.innerHTML=`<div class="view-header"><h2>Marketplace</h2><button class="secondary" id="refreshImports">Refresh imports</button></div>
    <section class="morph-catalogue">
      <div><h3>Import a specific genetic morph</h3><p class="muted">Each catalogue morph is an inherited gene. Imports start homozygous; offspring inherit each gene from both parents. Markings are limited to supported head and back accents.</p></div>
      <div class="catalogue-controls"><input id="catalogMorph" list="morphNames" placeholder="Search shrimp color morphs"><datalist id="morphNames">${SHRIMP_MORPHS.map(m=>`<option value="${escapeHtml(m.name)}">`).join("")}</datalist><button class="primary" id="importMorph">Import · ${MORPH_IMPORT_COST} coins</button></div>
    </section>
    <section class="faction-market">
      <h3>Faction lineages</h3>
      <div class="faction-market-grid">${[
        {species:"Angelic",faction:"god",label:"God"},
        {species:"Devil",faction:"devil",label:"Devil"}
      ].map(({species,faction,label})=>{
        const unlocked=state.reputation[faction]>=FACTION_SHRIMP_UNLOCK_REPUTATION;
        return `<article class="faction-market-card">
          <strong>${species} shrimp</strong>
          <p class="muted">${unlocked?`${label} reputation unlock achieved.`:`Reach ${FACTION_SHRIMP_UNLOCK_REPUTATION} ${label} reputation to unlock.`}</p>
          <button class="primary" data-buy-species="${species}" ${!unlocked||state.coins<FACTION_SPECIES_COST||state.collection.length>=collectionCapacity()?"disabled":""}>${unlocked?`Buy · ${FACTION_SPECIES_COST} coins`:"Locked"}</button>
        </article>`;
      }).join("")}</div>
    </section>
    <div class="market-list">${state.market.map((item,index)=>`
      <article class="market-row">${artMarkup(item.shrimp)}
        <div class="market-info"><h3>${escapeHtml(shrimpName(item.shrimp))}</h3><p>${escapeHtml(shrimpLineageLabel(item.shrimp))} · ${escapeHtml(shrimpMorphLabel(item.shrimp))} · ${item.shrimp.gender}</p>${specialTraitLabels(item.shrimp).length?`<p class="trait-labels">${specialTraitLabels(item.shrimp).map(escapeHtml).join(" · ")}</p>`:""}<p class="muted">${escapeHtml(item.shrimp.sizeTier)} · ${item.shrimp.size.toFixed(1)} cm · ${item.shrimp.weight.toFixed(2)} g</p></div>
        <div class="market-price"><strong>${item.cost} coins</strong><br><button class="primary" data-buy="${index}" ${state.coins>=item.cost&&state.collection.length<collectionCapacity()?"":"disabled"}>Buy</button></div>
      </article>`).join("")}</div>`;
  view.querySelector("#refreshImports").onclick=()=>{refreshMarket();render();};
  view.querySelector("#importMorph").onclick=()=>{
    const name=view.querySelector("#catalogMorph").value.trim();
    const morph=MORPH_BY_NAME.get(name);
    if(!morph){setStatus("Choose a morph name from the catalogue.");return;}
    if(state.collection.length>=collectionCapacity()){setStatus("Collection is full.");return;}
    if(state.coins<MORPH_IMPORT_COST){setStatus("Not enough coins to import this shrimp.");return;}
    state.coins-=MORPH_IMPORT_COST;
    state.collection.push(newShrimp({morphName:morph.name}));
    view.querySelector("#catalogMorph").value="";
    setStatus(`${morph.name} added to your collection.`);
    render();
  };
  view.querySelectorAll("[data-buy-species]").forEach(button=>button.onclick=()=>{
    const species=button.dataset.buySpecies;
    const faction=species==="Angelic"?"god":species==="Devil"?"devil":null;
    if(!SHRIMP_SPECIES.includes(species)||!faction){setStatus("Choose a valid faction lineage.");return;}
    if(state.reputation[faction]<FACTION_SHRIMP_UNLOCK_REPUTATION){setStatus(`${species} shrimp require ${FACTION_SHRIMP_UNLOCK_REPUTATION} ${faction==="god"?"God":"Devil"} reputation.`);return;}
    if(state.collection.length>=collectionCapacity()){setStatus("Collection is full.");return;}
    if(state.coins<FACTION_SPECIES_COST){setStatus("Not enough coins to buy this lineage.");return;}
    state.coins-=FACTION_SPECIES_COST;
    state.collection.push(newShrimp({species}));
    saveState(false);
    setStatus(`${species} shrimp added to your collection.`);
    render();
  });
  view.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>{
    const item=state.market[+b.dataset.buy];
    if(state.coins<item.cost||state.collection.length>=collectionCapacity())return;
    state.coins-=item.cost;state.collection.push(item.shrimp);state.market.splice(+b.dataset.buy,1);
    setStatus("Shrimp added to your collection.");
    render();
  });
}

function renderWildCatch(view) {
  clearTimeout(wildCatchPassTimer);
  cancelAnimationFrame(wildCatchGameTimer);
  wildCatchPassTimer=null;
  wildCatchGameTimer=null;
  wildCatchPassElement=null;
  wildCatchGame=null;
  view.innerHTML=`<section class="wild-catch-panel" aria-labelledby="wildCatchTitle">
    <div class="wild-catch-bubbles" aria-hidden="true">
      <span style="--bubble-left:12%;--bubble-size:18px;--bubble-delay:-1s"></span>
      <span style="--bubble-left:27%;--bubble-size:10px;--bubble-delay:-4s"></span>
      <span style="--bubble-left:76%;--bubble-size:15px;--bubble-delay:-2s"></span>
      <span style="--bubble-left:91%;--bubble-size:9px;--bubble-delay:-5s"></span>
    </div>
    <div class="wild-catch-content">
      <span class="wild-catch-kicker">Keep an eye on the current</span>
      <h2 id="wildCatchTitle">Wild Catch</h2>
      <p>Wild shrimp occasionally swim by. Click one to try to catch it; rare morphs and mutations may appear, while positive traits are more common.</p>
      <div class="wild-catch-status" id="wildCatchStatus" role="status">Watching the water for shrimp...</div>
      <div class="wild-catch-lane" id="wildCatchLane" aria-label="Wild shrimp pass through here"></div>
      <section class="wild-catch-game" id="wildCatchGame" hidden>
        <h3 id="wildCatchGameTitle">Keep the marker in the white zone</h3>
        <div class="wild-catch-preview" id="wildCatchPreview"></div>
        <p id="wildCatchInstruction">Click anywhere to boost the white zone right; click the track to place it under your cursor. Hold to keep it moving; release for a leftward pull.</p>
        <div class="wild-catch-track" id="wildCatchTrack" role="slider" tabindex="0" aria-label="Move the white safe zone" aria-valuemin="0" aria-valuemax="78" aria-valuenow="0">
          <div class="wild-catch-safe-zone" id="wildCatchSafeZone"></div>
          <div class="wild-catch-marker" id="wildCatchMarker"></div>
        </div>
        <progress class="wild-catch-progress" id="wildCatchProgress" max="100" value="45" aria-label="Catch progress"></progress>
        <p class="wild-catch-progress-label" id="wildCatchProgressLabel">Catch progress: 45%</p>
        <button class="secondary" id="wildCatchContinue" type="button" hidden>Continue</button>
      </section>
      <p class="wild-catch-note">Move the white window over the marker to build progress. If progress reaches zero, the shrimp escapes. Collection: <span id="wildCatchCollectionCount">${state.collection.length}</span>/${collectionCapacity()}.</p>
    </div>
    <div class="wild-catch-reef" aria-hidden="true"></div>
  </section>`;
  const track=view.querySelector("#wildCatchTrack");
  track.addEventListener("keydown",event=>{
    if(!wildCatchGame||!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
    event.preventDefault();
    const maxPosition=100-WILD_CATCH_ZONE_WIDTH;
    wildCatchGame.zoneVelocity=0;
    if(event.key==="ArrowLeft") wildCatchGame.zonePosition=Math.max(0,wildCatchGame.zonePosition-4);
    if(event.key==="ArrowRight") wildCatchGame.zonePosition=Math.min(maxPosition,wildCatchGame.zonePosition+4);
    if(event.key==="Home") wildCatchGame.zonePosition=0;
    if(event.key==="End") wildCatchGame.zonePosition=maxPosition;
    updateWildCatchSafeZone(track);
  });
  view.querySelector("#wildCatchContinue").addEventListener("click",()=>{
    view.querySelector("#wildCatchGame").hidden=true;
    view.querySelector("#wildCatchStatus").textContent="Watching the water for another shrimp...";
    scheduleWildCatchPass(2500+Math.random()*4500);
  });
  scheduleWildCatchPass(1800+Math.random()*1800);
}

function updateWildCatchSafeZone(track) {
  const safeZone=track.querySelector("#wildCatchSafeZone");
  safeZone.style.left=`${wildCatchGame.zonePosition}%`;
  track.setAttribute("aria-valuenow",String(Math.round(wildCatchGame.zonePosition)));
}

function scheduleWildCatchPass(delay) {
  if(currentView!=="wildcatch"||wildCatchGame) return;
  clearTimeout(wildCatchPassTimer);
  wildCatchPassTimer=setTimeout(spawnWildCatchPass,delay);
}

function spawnWildCatchPass() {
  wildCatchPassTimer=null;
  if(currentView!=="wildcatch"||wildCatchGame) return;
  const lane=document.getElementById("wildCatchLane");
  if(!lane?.isConnected) return;
  const status=document.getElementById("wildCatchStatus");
  if(state.collection.length>=collectionCapacity()) {
    status.textContent="Your collection is full. Make room before catching another shrimp.";
    scheduleWildCatchPass(10000);
    return;
  }
  const shrimp=newWildCatchShrimp();
  const passerby=document.createElement("button");
  passerby.type="button";
  passerby.className=`wild-catch-passer${Math.random()<0.5?" from-right":""}`;
  passerby.setAttribute("aria-label","Try to catch a wild shrimp");
  passerby.innerHTML=artMarkup(shrimp,"wild-catch-passer-art");
  passerby.addEventListener("click",()=>startWildCatchMinigame(shrimp,passerby));
  passerby.addEventListener("animationend",event=>{
    if(event.target!==passerby||wildCatchPassElement!==passerby) return;
    passerby.remove();
    wildCatchPassElement=null;
    status.textContent="Watching the water for another shrimp...";
    scheduleWildCatchPass(4500+Math.random()*6500);
  });
  wildCatchPassElement=passerby;
  lane.appendChild(passerby);
  enhanceShrimpSprites(passerby);
  status.textContent="A wild shrimp is swimming by! Click it to try a catch.";
}

function startWildCatchMinigame(shrimp,passerby) {
  if(wildCatchGame||state.collection.length>=collectionCapacity()) {
    setStatus("Your collection is full. Make room before catching another shrimp.");
    return;
  }
  passerby.remove();
  wildCatchPassElement=null;
  clearTimeout(wildCatchPassTimer);
  wildCatchPassTimer=null;
  wildCatchGame={
    shrimp,
    markerPosition:Math.random()*(100-WILD_CATCH_MARKER_WIDTH),
    markerVelocity:(Math.random()<0.5?-1:1)*(0.6+Math.random()*1.2),
    zonePosition:Math.random()*(100-WILD_CATCH_ZONE_WIDTH),
    zoneVelocity:0,
    controlHeld:false,
    lastUpdate:performance.now(),
    progress:45
  };
  const game=document.getElementById("wildCatchGame");
  const track=document.getElementById("wildCatchTrack");
  game.hidden=false;
  document.getElementById("wildCatchGameTitle").textContent="Keep the marker in the white zone";
  document.getElementById("wildCatchInstruction").textContent="Click anywhere to boost the white zone right; click the track to place it under your cursor. Hold to keep it moving; release for a leftward pull.";
  document.getElementById("wildCatchPreview").innerHTML=artMarkup(shrimp,"wild-catch-preview-art");
  document.getElementById("wildCatchContinue").hidden=true;
  document.getElementById("wildCatchProgress").value=wildCatchGame.progress;
  document.getElementById("wildCatchProgressLabel").textContent=`Catch progress: ${wildCatchGame.progress}%`;
  track.setAttribute("aria-disabled","false");
  updateWildCatchSafeZone(track);
  enhanceShrimpSprites(document.getElementById("wildCatchPreview"));
  document.getElementById("wildCatchStatus").textContent="The shrimp is pulling! Keep the marker in the white zone.";
  wildCatchGameTimer=requestAnimationFrame(updateWildCatchMinigame);
}

function updateWildCatchMinigame(now=performance.now()) {
  if(!wildCatchGame) return;
  const timeScale=Math.min((now-wildCatchGame.lastUpdate)/100,2);
  wildCatchGame.lastUpdate=now;
  if(Math.random()<1-Math.pow(0.82,timeScale)) {
    wildCatchGame.markerVelocity=(Math.random()<0.5?-1:1)*(0.6+Math.random()*1.2);
  }
  const maximumPosition=100-WILD_CATCH_MARKER_WIDTH;
  wildCatchGame.markerPosition+=wildCatchGame.markerVelocity*timeScale;
  if(wildCatchGame.markerPosition<0) {
    wildCatchGame.markerPosition=0;
    wildCatchGame.markerVelocity=Math.abs(wildCatchGame.markerVelocity);
  } else if(wildCatchGame.markerPosition>maximumPosition) {
    wildCatchGame.markerPosition=maximumPosition;
    wildCatchGame.markerVelocity=-Math.abs(wildCatchGame.markerVelocity);
  }
  applyWildCatchGravity(timeScale);
  const markerCenter=wildCatchGame.markerPosition+WILD_CATCH_MARKER_WIDTH/2;
  const isOnTarget=markerCenter>=wildCatchGame.zonePosition&&markerCenter<=wildCatchGame.zonePosition+WILD_CATCH_ZONE_WIDTH;
  wildCatchGame.progress=Math.max(0,Math.min(100,wildCatchGame.progress+(isOnTarget?2.2:-1.3)*timeScale));
  document.getElementById("wildCatchMarker").style.left=`${wildCatchGame.markerPosition}%`;
  updateWildCatchSafeZone(document.getElementById("wildCatchTrack"));
  document.getElementById("wildCatchProgress").value=wildCatchGame.progress;
  document.getElementById("wildCatchProgressLabel").textContent=`Catch progress: ${Math.round(wildCatchGame.progress)}%${isOnTarget?" · holding!":" · slipping..."}`;
  if(wildCatchGame.progress>=100) finishWildCatchMinigame(true);
  else if(wildCatchGame.progress<=0) finishWildCatchMinigame(false);
  if(wildCatchGame) wildCatchGameTimer=requestAnimationFrame(updateWildCatchMinigame);
}

function applyWildCatchGravity(timeScale) {
  const gravity=0.6;
  const rightwardThrust=1.2;
  const maximumVelocity=2.5;
  const maximumPosition=100-WILD_CATCH_ZONE_WIDTH;
  wildCatchGame.zoneVelocity=Math.max(
    -maximumVelocity,
    Math.min(maximumVelocity,wildCatchGame.zoneVelocity+(wildCatchGame.controlHeld?rightwardThrust:0)*timeScale-gravity*timeScale)
  );
  wildCatchGame.zonePosition+=wildCatchGame.zoneVelocity*timeScale;
  if(wildCatchGame.zonePosition<=0) {
    wildCatchGame.zonePosition=0;
    if(wildCatchGame.zoneVelocity<0) wildCatchGame.zoneVelocity=0;
  } else if(wildCatchGame.zonePosition>=maximumPosition) {
    wildCatchGame.zonePosition=maximumPosition;
    if(wildCatchGame.zoneVelocity>0) wildCatchGame.zoneVelocity=0;
  }
}

function finishWildCatchMinigame(caught) {
  if(!wildCatchGame) return;
  cancelAnimationFrame(wildCatchGameTimer);
  wildCatchGameTimer=null;
  const game=wildCatchGame;
  wildCatchGame=null;
  const track=document.getElementById("wildCatchTrack");
  track.setAttribute("aria-disabled","true");
  document.getElementById("wildCatchContinue").hidden=false;
  const title=document.getElementById("wildCatchGameTitle");
  const instruction=document.getElementById("wildCatchInstruction");
  const status=document.getElementById("wildCatchStatus");
  if(caught&&state.collection.length<collectionCapacity()) {
    state.collection.push(game.shrimp);
    document.getElementById("wildCatchCollectionCount").textContent=String(state.collection.length);
    if(!recordCollectionMorphDiscoveries()) saveState(false);
    title.textContent="You caught it!";
    const traits=specialTraitLabels(game.shrimp);
    instruction.textContent=`${shrimpMorphLabel(game.shrimp)} added to your collection${traits.length?` with ${traits.join(", ")}`:""}.`;
    status.textContent="Catch successful! Your new shrimp is in the collection.";
    setStatus("A wild shrimp joined your collection!");
  } else {
    title.textContent=caught?"Collection full":"It got away!";
    instruction.textContent=caught
      ?"Your collection filled up before the catch could be added."
      :"The shrimp escaped. Wait for another one to swim by.";
    status.textContent=caught?"Your collection is full.":"The shrimp got away!";
  }
}

function renderAquarium(view) {
  const existingTank=view.querySelector("#tank");
  if(existingTank?.dataset.tankId&&existingTank.clientWidth) {
    const tankId=existingTank.dataset.tankId;
    view.querySelectorAll(".tank-shrimp").forEach(element=>{
      const left=Number.parseFloat(getComputedStyle(element).left);
      const top=Number.parseFloat(getComputedStyle(element).top);
      if(Number.isFinite(left)&&Number.isFinite(top)) {
        aquariumShrimpPositions.set(
          aquariumPositionKey(tankId,element.dataset.selectTankShrimp),
          [left/existingTank.clientWidth*100,top]
        );
      }
    });
  }
  clearInterval(aquariumFamiliarityTimer);
  clearInterval(aquariumFrameTimer);
  clearInterval(aquariumMoveTimer);
  clearInterval(aquariumStateTimer);
  clearInterval(aquariumGazeTimer);
  clearTimeout(aquariumBlinkTimer);
  clearTimeout(aquariumNextBlinkTimer);
  clearTimeout(aquariumBlushTimer);
  clearTimeout(aquariumFearTimer);
  aquariumFamiliarityTimer=null;
  aquariumFrameTimer=null;
  aquariumMoveTimer=null;
  aquariumStateTimer=null;
  aquariumGazeTimer=null;
  aquariumBlinkTimer=null;
  aquariumNextBlinkTimer=null;
  aquariumFearPhase=null;
  if(!state.tanks.length) {
    const firstTank={id:uid("TANK"),name:"Tank 1",shrimpIds:[],temperature:22,lights:true,rocks:false,driftwood:false};
    state.tanks.push(firstTank);
    setActiveTank(firstTank.id);
    saveState(false);
  }
  const tank=activeTank();
  state.tank=tank;
  const tankShrimp=state.collection.filter(s=>tank.shrimpIds.includes(s.id));
  const tankDisplayNames=uniqueShrimpDisplayNames(tankShrimp);
  const collectionDisplayNames=uniqueShrimpDisplayNames(state.collection);
  const tankDisplayName=resident=>tankDisplayNames.get(resident.id)||shrimpName(resident);
  const collectionDisplayName=resident=>collectionDisplayNames.get(resident.id)||shrimpName(resident);
  let shrimp=tankShrimp.find(s=>s.id===state.selectedTankShrimp)||tankShrimp[0]||null;
  state.selectedTankShrimp=shrimp?.id||null;
  if(!state.collection.some(item=>item.id===selectedAquariumCollectionShrimpId)) selectedAquariumCollectionShrimpId=null;
  const collectionShrimp=state.collection.find(item=>item.id===selectedAquariumCollectionShrimpId)||null;
  const tankSpots=[[12,24],[60,30],[28,140],[72,150]];
  const genes=shrimpVisualGenes(shrimp||{genotype:{}});
  view.innerHTML=`<div class="view-header"><h2>Your Aquariums</h2><span class="muted">${state.tanks.length} tank${state.tanks.length===1?"":"s"} · ${state.collection.length} shrimp</span></div>
    <div class="aquarium-layout">
      <section class="aquarium-left">
        <nav class="aquarium-tank-list" aria-label="Choose a tank">
          ${state.tanks.map(item=>`<button class="aquarium-tank-card ${item.id===tank.id?"active":""}" data-open-tank="${escapeHtml(item.id)}" aria-pressed="${item.id===tank.id}">
            <strong>${escapeHtml(item.name)}</strong><small>${item.shrimpIds.length}/4 shrimp</small>
          </button>`).join("")}
          <button class="secondary aquarium-new-tank" id="addTankButton">+ New tank</button>
        </nav>
        <div class="aquarium-main">
          <div class="aquarium-tank-heading">
            <h3>${escapeHtml(tank.name)} <span class="muted">${tankShrimp.length}/4</span></h3>
            <div class="tank-rename">
              <input id="tankNameInput" maxlength="24" aria-label="Tank name" value="${escapeHtml(tank.name)}">
              <button class="secondary" id="renameTankButton">Rename</button>
            </div>
          </div>
          <div class="tank${tank.lights?"":" lights-off"}" id="tank" data-tank-id="${escapeHtml(tank.id)}">
            <img class="tank-bg" src="assets/tank.png" alt="">
            <div class="tank-bubbles" aria-hidden="true">
              <span style="--bubble-left:14%;--bubble-size:8px;--bubble-delay:-2s"></span>
              <span style="--bubble-left:32%;--bubble-size:5px;--bubble-delay:-6s"></span>
              <span style="--bubble-left:53%;--bubble-size:10px;--bubble-delay:-4s"></span>
              <span style="--bubble-left:72%;--bubble-size:6px;--bubble-delay:-1s"></span>
              <span style="--bubble-left:88%;--bubble-size:9px;--bubble-delay:-7s"></span>
            </div>
            ${tank.driftwood?`<img class="tank-decoration tank-wood" src="assets/wood.png" alt="">`:""}
            ${tank.rocks?`<img class="tank-decoration tank-rocks" src="assets/rocks.png" alt="">`:""}
            ${tank.lights?"":`<div class="tank-darkness"></div>`}
            ${tankShrimp.map((resident,index)=>{
              const [left,top]=aquariumShrimpPositions.get(aquariumPositionKey(tank.id,resident.id))||tankSpots[index]||tankSpots[0];
              const isSelected=resident.id===shrimp?.id;
              const isBioluminescent=hasSpecialTrait(resident,"bioluminescence");
              return `<button class="tank-shrimp${isSelected?"":" tank-resident"}${isBioluminescent?" bioluminescent-shrimp":""}" ${isSelected?'id="tankShrimp"':""} data-select-tank-shrimp="${escapeHtml(resident.id)}" data-start-left="${left}" data-start-top="${top}" style="left:${left}%;top:${top}px" aria-label="${isSelected?escapeHtml(tankDisplayName(resident)):`Select ${escapeHtml(tankDisplayName(resident))}`}">${swimMarkup(resident)}</button>`;
            }).join("")}
            ${tankShrimp.length?"":`<p class="tank-empty-message">Select a shrimp from your collection to add it here.</p>`}
            <img class="tank-frontplant" src="assets/frontplant.png" alt="">
          </div>
          <div class="tank-roster" aria-label="Shrimp in this tank">
            ${tankShrimp.map(resident=>`<button class="${resident.id===shrimp?.id?"active":""}" data-select-tank-shrimp="${escapeHtml(resident.id)}">${escapeHtml(tankDisplayName(resident))}</button>`).join("")}
          </div>
          <section class="care-panel">
            <div class="tank-care-heading">
              <h3>Tank care</h3>
              <label for="tempRange">Temperature <b id="tempValue">${tank.temperature}°C</b></label>
              <input id="tempRange" type="range" min="10" max="35" value="${tank.temperature}">
            </div>
            <div class="care-buttons tank-care-buttons">
              <button class="primary" id="feedButton" ${shrimp?"":"disabled"}>Feed</button>
              <button class="primary" id="petButton" ${shrimp?"":"disabled"}>Pet</button>
              <button class="secondary" id="lightButton">${tank.lights?"Lights off":"Lights on"}</button>
              <button class="secondary" id="rocksButton">${tank.rocks?"Rocks ✓":"Add rocks"}</button>
              <button class="secondary" id="woodButton">${tank.driftwood?"Wood ✓":"Add wood"}</button>
            </div>
            ${shrimp?`<section class="familiarity-panel" aria-label="Shrimp familiarity">
              <div class="familiarity-heading"><b>Familiarity</b><span id="familiarityValue">${Math.round(shrimp.familiarity)}%</span></div>
              <progress id="familiarityMeter" max="100" value="${Math.round(shrimp.familiarity)}" aria-label="Familiarity" aria-valuenow="${Math.round(shrimp.familiarity)}"></progress>
              <p id="familiarityMessage" class="familiarity-message"></p>
            </section>`:""}
            ${shrimp?`<details class="genome-panel">
              <summary>${escapeHtml(tankDisplayName(shrimp))} — Genes</summary>
              <p><b>Color morph:</b> ${escapeHtml(shrimpMorphLabel(shrimp))}</p>
              <div class="gene-columns">
                <section><h4>Visual / expressed</h4>${genes.visible.length?`<ul>${genes.visible.map(g=>`<li>${escapeHtml(g.replace(/_/g," "))}</li>`).join("")}</ul>`:"<p>None</p>"}</section>
                <section><h4>Heterozygous carriers</h4>${genes.carriers.length?`<ul>${genes.carriers.map(g=>`<li>${escapeHtml(g.replace(/_/g," "))}</li>`).join("")}</ul>`:"<p>None</p>"}</section>
              </div>
            </details>`:""}
          </section>
        </div>
      </section>
      <aside class="aquarium-collection-panel">
        <div class="aquarium-collection-heading"><h3>Your shrimp</h3><span>${state.collection.length}</span></div>
        <p class="muted">Select a shrimp, then add it to ${escapeHtml(tank.name)}.</p>
        <div class="aquarium-collection-list">
          ${state.collection.map(item=>{
            const home=state.tanks.find(existing=>existing.shrimpIds.includes(item.id));
            return `<button class="aquarium-shrimp-card ${item.id===selectedAquariumCollectionShrimpId?"selected":""}" data-select-aquarium-shrimp="${escapeHtml(item.id)}" aria-pressed="${item.id===selectedAquariumCollectionShrimpId}">
              ${artMarkup(item,"aquarium-card-art")}
              <span class="aquarium-shrimp-copy"><strong>${escapeHtml(collectionDisplayName(item))}</strong><small>${home?`In ${escapeHtml(home.name)}`:"Not in a tank"}</small></span>
            </button>`;
          }).join("")}
          ${state.collection.length?"":`<p class="muted">No shrimp in your collection yet.</p>`}
        </div>
        <button class="primary aquarium-add-shrimp" id="putShrimpInTank" ${collectionShrimp&&!tank.shrimpIds.includes(collectionShrimp.id)&&tank.shrimpIds.length<4?"":"disabled"}>${collectionShrimp?(tank.shrimpIds.includes(collectionShrimp.id)?"Already in this tank":`Add to ${escapeHtml(tank.name)}`):"Select a shrimp"}</button>
      </aside>
    </div>`;
  view.querySelectorAll("[data-open-tank]").forEach(button=>button.onclick=()=>{
    setActiveTank(button.dataset.openTank);
    saveState(false);
    render();
  });
  view.querySelectorAll("[data-select-tank-shrimp]").forEach(button=>button.onclick=()=>{
    state.selectedTankShrimp=button.dataset.selectTankShrimp;
    render();
  });
  view.querySelectorAll("[data-select-aquarium-shrimp]").forEach(button=>button.onclick=()=>{
    selectedAquariumCollectionShrimpId=button.dataset.selectAquariumShrimp;
    render();
  });
  view.querySelector("#putShrimpInTank").onclick=()=>{
    if(!collectionShrimp) return;
    if(!moveShrimpToTank(collectionShrimp.id,tank.id)){setStatus("This tank is full (maximum 4 shrimp).");return;}
    state.selectedTankShrimp=collectionShrimp.id;
    saveState(false);
    render();
  };
  view.querySelector("#addTankButton").onclick=()=>{
    const newTank={id:uid("TANK"),name:`Tank ${state.tanks.length+1}`,shrimpIds:[],temperature:22,lights:true,rocks:false,driftwood:false};
    state.tanks.push(newTank);
    setActiveTank(newTank.id);
    saveState(false);
    render();
  };
  view.querySelector("#renameTankButton").onclick=()=>{
    const name=view.querySelector("#tankNameInput").value.trim().slice(0,24);
    if(!name){setStatus("Tank name cannot be empty.");return;}
    tank.name=name;
    saveState(false);
    setStatus(`Renamed tank to ${name}.`);
    render();
  };
  const range=view.querySelector("#tempRange");
  range.oninput=()=>{tank.temperature=+range.value;view.querySelector("#tempValue").textContent=`${range.value}°C`;};
  updateFamiliarityDisplay(shrimp);
  view.querySelector("#feedButton").onclick=()=>{
    if(!shrimp)return;
    playSound("shrimp");
    updateShrimpFamiliarity(shrimp);
    shrimp.familiarity=Math.min(100,shrimp.familiarity+15);
    shrimp.nextFamiliarityDecayAt=Date.now()+FAMILIARITY_DECAY_MS;
    saveState(false);
    updateFamiliarityDisplay(shrimp);
    setStatus(`Fed ${shrimpName(shrimp)}. Familiarity: ${Math.round(shrimp.familiarity)}%.`);
  };
  view.querySelector("#petButton").onclick=()=>{
    if(!shrimp)return;
    const remaining=shrimp.lastPetAt?PET_COOLDOWN_MS-(Date.now()-shrimp.lastPetAt):0;
    if(remaining>0){setStatus(`Wait ${Math.ceil(remaining/1000)}s before petting again.`);return;}
    playSound("shrimp");
    updateShrimpFamiliarity(shrimp);
    shrimp.familiarity=Math.min(100,shrimp.familiarity+3);
    shrimp.lastPetAt=Date.now();
    shrimp.nextFamiliarityDecayAt=Math.max(shrimp.nextFamiliarityDecayAt,Date.now()+FAMILIARITY_DECAY_MS);
    const renderElement=view.querySelector("#tankShrimp .swim-render");
    if(renderElement) {
      setShrimpEmotion(renderElement,"blush");
      clearTimeout(aquariumBlushTimer);
      aquariumBlushTimer=setTimeout(()=>{
        if(renderElement.isConnected&&renderElement.classList.contains("emotion-blush")) setShrimpEmotion(renderElement,null);
      },BLUSH_DURATION_MS);
    }
    saveState(false);
    updateFamiliarityDisplay(shrimp);
    setStatus(`Petted ${shrimpName(shrimp)}. Familiarity: ${Math.round(shrimp.familiarity)}%.`);
  };
  view.querySelector("#lightButton").onclick=()=>{tank.lights=!tank.lights;setStatus(tank.lights?"Tank lights turned on.":"Tank lights turned off.");render();};
  view.querySelector("#rocksButton").onclick=()=>{tank.rocks=!tank.rocks;render();};
  view.querySelector("#woodButton").onclick=()=>{tank.driftwood=!tank.driftwood;render();};
  const moving=view.querySelector("#tankShrimp");
  if(moving){
    clearInterval(aquariumFrameTimer);
    clearInterval(aquariumMoveTimer);
    clearInterval(aquariumStateTimer);
    clearTimeout(aquariumBlinkTimer);
    clearInterval(aquariumGazeTimer);
    clearTimeout(aquariumNextBlinkTimer);
    const tankArea=moving.parentElement;
    const maxLeft=Math.max(12,100-moving.offsetWidth/tankArea.clientWidth*100-3);
    const maxTop=Math.max(0,tankArea.clientHeight-moving.offsetHeight);
    const startLeft=Number(moving.dataset.startLeft);
    const startTop=Number(moving.dataset.startTop);
    let left=Math.min(Number.isFinite(startLeft)?startLeft:18,maxLeft);
    let top=Math.min(Number.isFinite(startTop)?startTop:230,maxTop);
    const positionKey=aquariumPositionKey(tank.id,shrimp.id);
    aquariumShrimpPositions.set(positionKey,[left,top]);
    let direction=1;
    let fearUntil=0;
    let nextFearAt=0;
    let spritesReady=false;
    const renderElementFrame=(element,movingNow,frame=0)=>{
      const fallbackFrames=new Set();
      if(movingNow) {
        element.querySelectorAll(`.swim-frame[data-frame="${frame}"]`).forEach(image=>{
          if(image.naturalWidth>0) return;
          const layerClass=["shrimp-body-frame","shrimp-pattern","shrimp-rili-pattern"]
            .find(className=>image.classList.contains(className));
          const fallback=layerClass?element.querySelector(`.idle-frame.${layerClass}`):null;
          if(fallback?.naturalWidth>0) fallbackFrames.add(fallback);
        });
      }
      element.classList.toggle("is-swimming",movingNow);
      element.classList.toggle("is-idle",!movingNow);
      element.querySelectorAll(".pose-frame").forEach(image=>{
        const correctPose=image.classList.contains(movingNow?"swim-frame":"idle-frame");
        const isCurrent=correctPose&&Number(image.dataset.frame)===frame;
        image.style.opacity=isCurrent||fallbackFrames.has(image)?1:0;
      });
    };
    const renderFrame=(movingNow,frame=0)=>renderElementFrame(moving,movingNow,frame);
    const residentStates=[...view.querySelectorAll(".tank-resident")].map(element=>{
      const residentMaxLeft=Math.max(12,100-element.offsetWidth/tankArea.clientWidth*100-3);
      const residentMaxTop=Math.max(0,tankArea.clientHeight-element.offsetHeight);
      const residentStartLeft=Number(element.dataset.startLeft);
      const residentStartTop=Number(element.dataset.startTop);
      const resident={
        element,
        left:Math.min(Number.isFinite(residentStartLeft)?residentStartLeft:18,residentMaxLeft),
        top:Math.min(Number.isFinite(residentStartTop)?residentStartTop:230,residentMaxTop),
        maxLeft:residentMaxLeft,
        maxTop:residentMaxTop,
        direction:1,
        frameIndex:0,
        nextMoveAt:Date.now()+600+Math.random()*2400,
        spritesReady:false,
        frames:[...element.querySelectorAll(".shrimp-swim-frame")]
      };
      aquariumShrimpPositions.set(aquariumPositionKey(tank.id,element.dataset.selectTankShrimp),[resident.left,resident.top]);
      element.classList.add("facing-right");
      element.style.left=`${resident.left}%`;
      element.style.top=`${resident.top}px`;
      return resident;
    });
    const renderResidentFrame=(resident,movingNow,frame=0)=>renderElementFrame(resident.element,movingNow,frame);
    const spriteImages=[...view.querySelectorAll(".tank-shrimp img")];
    Promise.all(spriteImages.map(waitForImageLoad)).then(()=>{
      if(!moving.isConnected)return;
      enhanceShrimpSprites(view);
      return Promise.all(spriteImages.map(waitForImageLoad));
    }).then(()=>{
      if(!moving.isConnected)return;
      spritesReady=true;
      renderFrame(false,Number(moving.dataset.idleFrame||0));
      residentStates.forEach(resident=>{
        resident.spritesReady=true;
        renderResidentFrame(resident,false,Number(resident.element.dataset.idleFrame||0));
      });
    });
    moving.classList.add("facing-right");
    renderFrame(false,0);
    const move=()=>{
      if(!spritesReady||Date.now()<fearUntil)return;
      direction=left>=maxLeft?-1:left<=12?1:direction;
      moving.classList.toggle("facing-right",direction>0);
      moving.classList.toggle("facing-left",direction<0);
      left=Math.max(12,Math.min(maxLeft,left+direction*(14+Math.random()*10)));
      top=Math.random()*maxTop;
      moving.style.left=`${left}%`;
      moving.style.top=`${top}px`;
      aquariumShrimpPositions.set(positionKey,[left,top]);
      renderFrame(true,0);
      setTimeout(()=>renderFrame(false,0),1200);
    };
    const frames=moving.querySelectorAll(".shrimp-swim-frame");
    let frameIndex=0;
    aquariumFrameTimer=setInterval(()=>{
      if(spritesReady&&frames.length&&moving.classList.contains("is-swimming")) {
        frameIndex=(frameIndex+1)%frames.length;
        renderFrame(true,frameIndex);
      }
      residentStates.forEach(resident=>{
        if(!resident.spritesReady||!resident.frames.length||!resident.element.classList.contains("is-swimming")) return;
        resident.frameIndex=(resident.frameIndex+1)%resident.frames.length;
        renderResidentFrame(resident,true,resident.frameIndex);
      });
    },120);
    moving.style.left=`${left}%`;moving.style.top=`${top}px`;
    let nextMoveAt=Date.now()+3400;
    const moveResident=resident=>{
      resident.direction=resident.left>=resident.maxLeft?-1:resident.left<=12?1:resident.direction;
      resident.element.classList.toggle("facing-right",resident.direction>0);
      resident.element.classList.toggle("facing-left",resident.direction<0);
      resident.left=Math.max(12,Math.min(resident.maxLeft,resident.left+resident.direction*(14+Math.random()*10)));
      resident.top=Math.random()*resident.maxTop;
      resident.element.style.left=`${resident.left}%`;
      resident.element.style.top=`${resident.top}px`;
      aquariumShrimpPositions.set(aquariumPositionKey(tank.id,resident.element.dataset.selectTankShrimp),[resident.left,resident.top]);
      resident.frameIndex=0;
      renderResidentFrame(resident,true,0);
      setTimeout(()=>{
        if(resident.element.isConnected) renderResidentFrame(resident,false,Number(resident.element.dataset.idleFrame||0));
      },1200);
    };
    aquariumMoveTimer=setInterval(()=>{
      const now=Date.now();
      if(spritesReady&&now>=nextMoveAt&&now>=fearUntil) {
        move();
        nextMoveAt=Date.now()+3400;
      }
      residentStates.forEach(resident=>{
        if(!resident.spritesReady||now<resident.nextMoveAt) return;
        moveResident(resident);
        resident.nextMoveAt=Date.now()+2600+Math.random()*2200;
      });
    },250);
    aquariumStateTimer=setInterval(()=>{
      if(spritesReady&&!moving.classList.contains("is-swimming")) {
        renderFrame(false,Number(moving.dataset.idleFrame||0));
        moving.dataset.idleFrame=Number(moving.dataset.idleFrame||0)===0?"1":"0";
      }
      residentStates.forEach(resident=>{
        if(!resident.spritesReady||resident.element.classList.contains("is-swimming")) return;
        renderResidentFrame(resident,false,Number(resident.element.dataset.idleFrame||0));
        resident.element.dataset.idleFrame=Number(resident.element.dataset.idleFrame||0)===0?"1":"0";
      });
    },750);
    const tankElement=tankArea;
    tankElement.addEventListener("pointermove",event=>{aquariumPointer={x:event.clientX,y:event.clientY};});
    tankElement.addEventListener("pointerleave",()=>{aquariumPointer={x:-10000,y:-10000};});
    aquariumFamiliarityTimer=setInterval(()=>{
      if(!spritesReady||!moving.isConnected||!shrimp)return;
      if(updateShrimpFamiliarity(shrimp)) saveState(false);
      updateFamiliarityDisplay(shrimp);
      const bounds=moving.getBoundingClientRect();
      const centerX=bounds.left+bounds.width/2;
      const centerY=bounds.top+bounds.height/2;
      const dx=centerX-aquariumPointer.x;
      const dy=centerY-aquariumPointer.y;
      const distance=Math.hypot(dx,dy);
      if(shrimp.familiarity>=SHY_FAMILIARITY_THRESHOLD||distance>115||Date.now()<nextFearAt)return;
      nextFearAt=Date.now()+1800;
      fearUntil=Date.now()+SCARED_DURATION_MS*2;
      aquariumFearPhase="confused";
      clearTimeout(aquariumFearTimer);
      setShrimpEmotion(moving.querySelector(".swim-render"),"confused");
      renderFrame(false,Number(moving.dataset.idleFrame||0));
      aquariumFearTimer=setTimeout(()=>{
        if(!moving.isConnected)return;
        aquariumFearPhase="scared";
        setShrimpEmotion(moving.querySelector(".swim-render"),"scared");
        playSound("scared");
        const magnitude=Math.max(distance,1);
        const escapeX=dx/magnitude;
        const escapeY=dy/magnitude;
        direction=escapeX>=0?1:-1;
        moving.classList.toggle("facing-right",direction>0);
        moving.classList.toggle("facing-left",direction<0);
        left=Math.max(12,Math.min(maxLeft,left+escapeX*24));
        top=Math.max(0,Math.min(maxTop,top+escapeY*100));
        moving.style.left=`${left}%`;
        moving.style.top=`${top}px`;
        aquariumShrimpPositions.set(positionKey,[left,top]);
        renderFrame(true,0);
        aquariumFearTimer=setTimeout(()=>{
          if(!moving.isConnected)return;
          aquariumFearPhase=null;
          setShrimpEmotion(moving.querySelector(".swim-render"),null);
          renderFrame(false,Number(moving.dataset.idleFrame||0));
        },SCARED_DURATION_MS);
      },SCARED_DURATION_MS);
    },250);
    moving.addEventListener("click",()=>playSound("shrimp"));
    const eye=moving.querySelector(".shrimp-eye");
    const setGaze=()=>{
      if(!eye||moving.classList.contains("is-swimming")) return;
      const directionName=eyeDirections[Math.floor(Math.random()*eyeDirections.length)];
      const albino=eye.dataset.albino==="true";
      eye.src=albino
        ?`assets/eyes/albino/direction/albine${albinoEyeDirectionFiles[directionName]}.png`
        :`assets/eyes/direction/eye${directionName}.png`;
    };
    if(eye) aquariumGazeTimer=setInterval(setGaze,2400);
    const blink=()=>{
      if(!moving.isConnected||!eye) return;
      const blinkFrames=[...moving.querySelectorAll(".blink-frame")];
      let frame=0;
      aquariumBlinkTimer=setInterval(()=>{
        blinkFrames.forEach(image=>image.style.opacity=0);
        if(frame<blinkFrames.length) {
          eye.style.opacity=0;
          blinkFrames[frame].style.opacity=1;
        }
        else {
          eye.style.opacity=1;
          clearInterval(aquariumBlinkTimer);
          aquariumBlinkTimer=null;
        }
        frame++;
      },80);
      if(eye) aquariumNextBlinkTimer=setTimeout(blink,2500+Math.random()*2500);
    };
    if(eye) aquariumNextBlinkTimer=setTimeout(blink,2500+Math.random()*2500);
  }
}

const BATTLE_CLASS_STATS = {
  Base:{Heavy:{hp:130,defense:70,speed:30},Average:{hp:100,defense:50,speed:50},Light:{hp:70,defense:25,speed:85}},
  Fluffy:{Heavy:{hp:145,defense:80,speed:20},Average:{hp:115,defense:65,speed:35},Light:{hp:85,defense:45,speed:65}},
  Warm:{Heavy:{hp:115,defense:45,speed:45},Average:{hp:90,defense:35,speed:70},Light:{hp:75,defense:20,speed:95}}
};

function battleType(shrimp) {
  if(shrimp.developmentTrait==="Fluffy") return "Fluffy";
  if(shrimp.developmentTrait==="Prominent plates") return "Warm";
  return "Base";
}

function battleBuild(shrimp) {
  if(["Dwarf","Small"].includes(shrimp.sizeTier)) return "Light";
  if(["Large","Jumbo"].includes(shrimp.sizeTier)) return "Heavy";
  return "Average";
}

function battleStats(shrimp) {
  const type=battleType(shrimp);
  const build=battleBuild(shrimp);
  const stats={...BATTLE_CLASS_STATS[type][build],attack:5,build,type};
  if(hasSpecialTrait(shrimp,"blind")) stats.defense=Math.max(1,Math.round(stats.defense*0.8));
  return stats;
}

function battleMoves(shrimp) {
  const type=battleType(shrimp);
  const build=battleBuild(shrimp);
  const sizeMoves={
    Base:{
      Heavy:{name:"Smother",damage:30,ailments:[["out of breath",1]]},
      Average:{name:"Strike",damage:20},
      Light:{name:"Scratch",damage:8,hits:"multi",priority:true,ignoreNegativeAttackSwing:true,ailments:[["bleeding",1]]}
    },
    Fluffy:{
      Heavy:{name:"Fluffy smother",damage:35,ailments:[["out of breath",2]]},
      Average:{name:"Bite",damage:20},
      Light:{name:"Shed",damage:0,ailments:[["itchy",1]]}
    },
    Warm:{
      Heavy:{name:"Ram",damage:30,ailments:[["injury",1]]},
      Average:{name:"Slam",damage:25,ailments:[["bleeding",1]]},
      Light:{name:"Cutter",damage:15,hits:"multi",ailments:[["bleeding",0.5]]}
    }
  };
  const baseMoves={
    Base:[{name:"Hit",damage:15},{name:"Snap",damage:10,ailments:[["flinch",1]]}],
    Fluffy:[{name:"Hit",damage:15},{name:"Flick",damage:10,ailments:[["confused",1]]}],
    Warm:[{name:"Slash",damage:15},{name:"Snarl",damage:0,effect:"snarl"}]
  };
  const special={
    Base:{name:"Bubbles",damage:20,hits:5,missChance:0.5,once:true},
    Fluffy:{name:"Snowcoat",damage:20,ailments:[["itchy",1],["frozen",1]]},
    Warm:{name:"Tumbleweed",damage:20,ailments:[["blinded",1],["sandy",1],["confused",1]],once:true}
  }[type];
  return [
    ...baseMoves[type].map((move,index)=>({...move,category:`Base ${index+1}`})),
    {...sizeMoves[type][build],category:"Size"},
    {...special,category:"Special"}
  ];
}

function newBattleCombatant(shrimp) {
  return {stats:battleStats(shrimp),moves:battleMoves(shrimp),statuses:[],specialUsed:false,
    attackMultiplier:1,attackBuffUntilRound:0,immuneUntilRound:0,surviveRound:0,lastActedRound:0};
}

function battleStatus(combatant,name) {
  return combatant.statuses.find(status=>status.name===name);
}

function applyBattleStatus(combatant,name,stacks,round) {
  const existing=battleStatus(combatant,name);
  const turns=name==="bleeding"?4:name==="rainbow"?2:name==="flinch"?1:2;
  if(existing) {
    existing.stacks+=stacks;
    existing.turns=turns;
    existing.appliedRound=round;
  } else {
    combatant.statuses.push({name,stacks,turns,appliedRound:round});
  }
}

function battleStatusLabels(combatant) {
  return combatant.statuses.map(status=>`${status.name}${status.stacks!==1?` ×${status.stacks}`:""}`).join(", ")||"No ailments";
}

function battleConditionTags(combatant,side,battleState) {
  const conditions=combatant.statuses.map(status=>({
    label:`${status.name}${status.stacks!==1?` ×${status.stacks}`:""}`,
    type:"negative"
  }));
  if(combatant.attackMultiplier>1) conditions.push({label:`Attack ×${combatant.attackMultiplier}`,type:"positive"});
  if(combatant.immuneUntilRound>0&&combatant.immuneUntilRound>=battleState.round) conditions.push({label:"Immune",type:"positive"});
  if(combatant.surviveRound>0&&combatant.surviveRound===battleState.round) conditions.push({label:"Won't fall",type:"positive"});
  if(battleState.guard===side) conditions.push({label:"Guarded",type:"positive"});
  if(!conditions.length) return "";
  return `<div class="battle-condition-tags" aria-label="Battle effects">${conditions.map(condition=>
    `<span class="battle-condition-tag ${condition.type}">${escapeHtml(condition.label)}</span>`
  ).join("")}</div>`;
}

function refreshBattleConditionTags(fighter,combatant,side,battleState) {
  const current=fighter.querySelector(".battle-condition-tags");
  const markup=battleConditionTags(combatant,side,battleState);
  if(current) {
    if(markup) current.outerHTML=markup;
    else current.remove();
  } else if(markup) {
    fighter.insertAdjacentHTML("afterbegin",markup);
  }
}

function battleCanUseMove(combatant,move) {
  if(battleStatus(combatant,"frozen")) return move.name==="Squirm";
  if(battleStatus(combatant,"rainbow")) return move.name==="Squirm";
  if(battleStatus(combatant,"suffocation")) return move.name==="Guard"||move.name==="Squirm"||move.defensive;
  return true;
}

function battleRandomDefensiveMove(combatant) {
  const options=[
    ...combatant.moves.filter(move=>move.defensive&&(!move.once||!combatant.specialUsed)),
    {name:"Guard",damage:0},
    {name:"Squirm",damage:0}
  ].filter(move=>battleCanUseMove(combatant,move));
  return options[Math.floor(Math.random()*options.length)]||{name:"Squirm",damage:0};
}

function battleHp(battleState,side) {
  return side==="player"?battleState.pHp:battleState.oHp;
}

function setBattleHp(battleState,side,hp) {
  if(side==="player") battleState.pHp=hp;
  else battleState.oHp=hp;
}

function resolveBattleMove(battleState,side,move) {
  const attacker=side==="player"?battleState.playerCombat:battleState.opponentCombat;
  const targetSide=side==="player"?"opponent":"player";
  const target=targetSide==="player"?battleState.playerCombat:battleState.opponentCombat;
  const attackerLabel=side==="player"?shrimpName(battleState.player):`Wild ${battleType(battleState.opponent)}`;
  const targetLabel=targetSide==="player"?shrimpName(battleState.player):`Wild ${battleType(battleState.opponent)}`;
  const messages=[];
  if(!battleCanUseMove(attacker,move)) return [`${attackerLabel} cannot act.`];
  if(battleStatus(attacker,"frozen")) {
    attacker.lastActedRound=battleState.round;
    return [`${attackerLabel} is frozen and cannot move.`];
  }
  const flinch=battleStatus(attacker,"flinch");
  if(flinch&&(flinch.appliedRound<battleState.round||
     flinch.appliedRound===battleState.round&&attacker.lastActedRound!==battleState.round)) {
    flinch.turns=0;
    attacker.lastActedRound=battleState.round;
    return [`${attackerLabel} is flinched and loses its turn.`];
  }
  if(move.once&&attacker.specialUsed) return [`${attackerLabel} has already used ${move.name}.`];
  if(move.once) attacker.specialUsed=true;
  if(move.name==="Tumbleweed") {
    battleState.visualEffect="tumbleweed";
    battleState.visualEffectUntilRound=battleState.round;
  }
  if(move.name==="Guard") {
    battleState.guard=side;
    attacker.lastActedRound=battleState.round;
    return [`${attackerLabel} guards against the next hit.`];
  }
  if(move.name==="Squirm") {
    attacker.lastActedRound=battleState.round;
    return [`${attackerLabel} squirms. Nothing happens.`];
  }
  if(battleStatus(attacker,"confused")&&Math.random()<0.5) {
    const damage=resolveBattleDamage(battleState,side,side,move.damage||0,move.ignoreNegativeAttackSwing);
    attacker.lastActedRound=battleState.round;
    return [`${attackerLabel} is confused and hits itself${damage?` for ${damage} damage`:""}.`];
  }
  const actingShrimp=side==="player"?battleState.player:battleState.opponent;
  const defendingShrimp=targetSide==="player"?battleState.player:battleState.opponent;
  const missChance=Math.min(0.95,
    0.05*(hasSpecialTrait(actingShrimp,"blind")?3:1)+
    (battleStatus(attacker,"blinded")?0.9:0)+
    (battleStatus(attacker,"out of breath")?0.3*battleStatus(attacker,"out of breath").stacks:0)+
    (battleStatus(attacker,"itchy")?0.2:0)+(battleStatus(attacker,"sandy")?0.2:0));
  if(Math.random()<missChance) {
    attacker.lastActedRound=battleState.round;
    return [`${attackerLabel}'s ${move.name} misses.`];
  }
  if(move.effect==="snarl") {
    attacker.attackMultiplier=1.5;
    attacker.attackBuffUntilRound=battleState.round+1;
    attacker.lastActedRound=battleState.round;
    return [`${attackerLabel} uses Snarl and gains 1.5x attack damage.`];
  }
  const targetIsImmune=target.immuneUntilRound>=battleState.round;
  const hitCount=move.hits==="multi"?2+Math.floor(Math.random()*3):(move.hits||1);
  let totalDamage=0,successfulHits=0;
  for(let hit=0;hit<hitCount&&battleHp(battleState,targetSide)>0;hit++) {
    if(move.missChance&&Math.random()<move.missChance) continue;
    totalDamage+=resolveBattleDamage(battleState,side,targetSide,move.damage,move.ignoreNegativeAttackSwing);
    successfulHits++;
  }
  attacker.lastActedRound=battleState.round;
  if(move.hits===5) messages.unshift(`${attackerLabel}: ${move.name} - ${totalDamage} damage (${successfulHits}/5 bubbles hit).`);
  else messages.unshift(`${attackerLabel}: ${move.name} - ${totalDamage} damage${hitCount>1?` across ${successfulHits} hits`:""}.`);
  if(targetIsImmune) messages.push(`${targetLabel} is immune to the attack.`);
  else if(battleHp(battleState,targetSide)>0) {
    for(const [name,stacks] of move.ailments||[]) {
      applyBattleStatus(target,name,stacks,battleState.round);
      messages.push(`${targetLabel} is affected by ${name}${stacks>1?` (${stacks} stacks)`:""}.`);
    }
  }
  if(totalDamage>0) playSound("hit");
  if(attacker.attackBuffUntilRound<=battleState.round) attacker.attackMultiplier=1;
  return messages;
}

function resolveBattleDamage(battleState,attackerSide,targetSide,baseDamage,ignoreNegativeAttackSwing=false) {
  if(baseDamage<=0||battleHp(battleState,targetSide)<=0) return 0;
  const attacker=attackerSide==="player"?battleState.playerCombat:battleState.opponentCombat;
  const target=targetSide==="player"?battleState.playerCombat:battleState.opponentCombat;
  const targetShrimp=targetSide==="player"?battleState.player:battleState.opponent;
  if(target.immuneUntilRound>=battleState.round) return 0;
  const targetHp=battleHp(battleState,targetSide);
  const attackSwing=(attacker.stats.attack-5)*2;
  let damage=Math.max(0,Math.round(baseDamage+(ignoreNegativeAttackSwing?Math.max(0,attackSwing):attackSwing)));
  if(battleStatus(attacker,"fear")) damage=Math.round(damage*0.5);
  damage=Math.round(damage*(attacker.attackMultiplier||1));
  if(hasSpecialTrait(targetShrimp,"blind")) damage=Math.round(damage/0.8);
  if(battleState.guard===targetSide) {
    damage=Math.round(damage*0.55);
    battleState.guard=null;
  }
  const marked=battleStatus(target,"marked");
  if(marked) {
    damage=Math.ceil(targetHp*0.7);
    target.statuses=target.statuses.filter(status=>status!==marked);
  }
  const nextHp=targetHp-damage;
  setBattleHp(battleState,targetSide,attacker.surviveRound===battleState.round&&nextHp<=0
    ?Math.min(5,targetHp):Math.max(0,nextHp));
  return damage;
}

function renderBattle(view) {
  if(!battle){
    renderBattleSelect(view);
    return;
  }
  const p=battle.player,o=battle.opponent;
  const pc=battle.playerCombat,oc=battle.opponentCombat;
  const ps=pc.stats,os=oc.stats;
  if(battle.over&&(battle.outcome==="loss"||battle.outcome==="win")){
    stopBattleMusic();
    const won=battle.outcome==="win";
    const reward=battleCoinReward();
    view.innerHTML=`<div class="battle-result ${won?"victory-screen":"defeat-screen"}">
      <h2>${won?"You Won!":"You Lost!"}</h2>
      <p>${won
        ?`${escapeHtml(shrimpName(battle.player))} won the arena battle. You earned ${reward} coins.`
        :`${escapeHtml(shrimpName(battle.player))} was defeated in the arena.`}</p>
      <div class="battle-result-actions">
        <button class="primary" data-action="retry">${won?"Battle Again":"Try Again"}</button>
        <button class="secondary" data-action="collection">Back to Collection</button>
      </div>
    </div>`;
    view.querySelector('[data-action="retry"]').onclick=()=>{
      battle.pHp=ps.hp;battle.oHp=os.hp;battle.over=false;battle.outcome=null;
      battle.playerCombat=newBattleCombatant(battle.player);
      battle.opponentCombat=newBattleCombatant(battle.opponent);
      battle.round=0;battle.guard=null;battle.visualEffect="";battle.visualEffectUntilRound=0;
      battle.lossPending=false;battle.winPending=false;battle.rewardGranted=false;battle.turnActive=false;battle.log="The arena is ready.";render();startBattleMusic();
    };
    view.querySelector('[data-action="collection"]').onclick=()=>{
      battle?.turnTimers?.forEach(clearTimeout);
      stopBattleMusic();battle=null;currentView="hub";render();
    };
    return;
  }
  const arenaEffect=battle.visualEffectUntilRound>=battle.round?battle.visualEffect||"":"";
  view.innerHTML=`<div class="view-header"><h2>Arena</h2><span class="muted">${state.battleWins} victories</span></div>
    <div class="arena-layout">
      <div class="arena ${arenaEffect}">
        <div class="arena-fighter player-fighter">${battleConditionTags(pc,"player",battle)}<div class="battle-art">${artMarkup(p,"battle-player")}</div><h3>${escapeHtml(shrimpName(p))}</h3><div class="hp"><div style="width:${battle.pHp/ps.hp*100}%"></div></div><p>${battle.pHp}/${ps.hp} HP</p><p class="battle-ailments">${escapeHtml(battleStatusLabels(pc))}</p></div>
        <div class="arena-fighter opponent-fighter">${battleConditionTags(oc,"opponent",battle)}<div class="battle-art">${artMarkup(o,"battle-opponent")}</div><h3>Wild ${escapeHtml(os.type)}</h3><div class="hp"><div style="width:${battle.oHp/os.hp*100}%"></div></div><p>${battle.oHp}/${os.hp} HP</p><p class="battle-ailments">${escapeHtml(battleStatusLabels(oc))}</p></div>
      </div>
      <aside class="battle-controls"><h3>Battle</h3><p id="battleLog">${escapeHtml(battle.log)}</p>
        <div class="battle-moves">${pc.moves.map((move,index)=>`
          <button class="${move.category==="Special"?"primary":"secondary"}" data-move="${index}" ${battle.over||battle.turnActive||move.once&&pc.specialUsed||!battleCanUseMove(pc,move)?"disabled":""}>
            <small>${escapeHtml(move.category)}</small><strong>${escapeHtml(move.name)} - ${move.damage} damage${move.once?" · once":""}</strong>
          </button>`).join("")}</div>
        <div class="battle-utility">
          <button class="secondary" data-action="guard" ${battle.over||battle.turnActive||!battleCanUseMove(pc,{name:"Guard"})?"disabled":""}>Guard</button>
          <button class="secondary" data-action="squirm" ${battle.over||battle.turnActive||!battleCanUseMove(pc,{name:"Squirm"})?"disabled":""}>Squirm</button>
          <button class="secondary" data-action="retreat">Retreat</button>
        </div>
      </aside>
    </div>`;
  view.querySelectorAll("[data-action], [data-move]").forEach(b=>b.onclick=()=>{
    if(b.dataset.action==="retreat"){
      battle?.turnTimers?.forEach(clearTimeout);
      stopBattleMusic();battle=null;currentView="hub";render();return;
    }
    if(battle.over||battle.turnActive)return;

    const currentBattle=battle;
    let playerMove=b.dataset.move!==undefined?pc.moves[Number(b.dataset.move)]:{name:b.dataset.action==="guard"?"Guard":"Squirm",damage:0};
    const playerIsEnraged=battleStatus(pc,"anger");
    if(playerIsEnraged&&(battleStatus(pc,"rainbow")||battleStatus(pc,"frozen"))) {
      playerMove={name:"Squirm",damage:0};
    } else if(playerIsEnraged&&battleStatus(pc,"suffocation")) {
      playerMove=battleRandomDefensiveMove(pc);
    } else if(playerIsEnraged) {
      const available=pc.moves.filter(move=>!move.once||!pc.specialUsed);
      if(available.length) playerMove=available[Math.floor(Math.random()*available.length)];
    }
    const opponentMoves=oc.moves.filter(move=>!move.once||!oc.specialUsed);
    let opponentMove=opponentMoves[Math.floor(Math.random()*opponentMoves.length)]||{name:"Squirm",damage:0};
    if(battleStatus(oc,"rainbow")||battleStatus(oc,"frozen")) opponentMove={name:"Squirm",damage:0};
    else if(battleStatus(oc,"suffocation")) opponentMove=battleRandomDefensiveMove(oc);
    if(battleStatus(oc,"anger")&&!battleStatus(oc,"rainbow")&&!battleStatus(oc,"frozen")&&!battleStatus(oc,"suffocation")&&opponentMoves.length) {
      opponentMove=opponentMoves[Math.floor(Math.random()*opponentMoves.length)];
    }
    const playerBreathless=Boolean(battleStatus(pc,"out of breath"));
    const opponentBreathless=Boolean(battleStatus(oc,"out of breath"));
    const playerSpeed=ps.speed*(battleStatus(pc,"injury")?0.5:1)*(battleStatus(pc,"itchy")||battleStatus(pc,"sandy")?0.75:1);
    const opponentSpeed=os.speed*(battleStatus(oc,"injury")?0.5:1)*(battleStatus(oc,"itchy")||battleStatus(oc,"sandy")?0.75:1);
    let playerActsFirst=playerSpeed>=opponentSpeed;
    if(opponentMove.priority&&!opponentBreathless&&!playerMove.priority) playerActsFirst=false;
    else if(playerMove.priority&&!playerBreathless&&!opponentMove.priority) playerActsFirst=true;
    else if(playerBreathless&&!opponentBreathless) playerActsFirst=false;
    else if(opponentBreathless&&!playerBreathless) playerActsFirst=true;
    const playerFighter=view.querySelector(".player-fighter");
    const opponentFighter=view.querySelector(".opponent-fighter");
    const actionButtons=view.querySelectorAll('[data-action="guard"],[data-action="squirm"],[data-move]');
    const log=view.querySelector("#battleLog");
    const updateHp=()=>{
      const playerBar=view.querySelector(".player-fighter .hp div");
      const opponentBar=view.querySelector(".opponent-fighter .hp div");
      if(playerBar)playerBar.style.width=`${currentBattle.pHp/ps.hp*100}%`;
      if(opponentBar)opponentBar.style.width=`${currentBattle.oHp/os.hp*100}%`;
      const playerHp=view.querySelector(".player-fighter .hp+p");
      const opponentHp=view.querySelector(".opponent-fighter .hp+p");
      if(playerHp)playerHp.textContent=`${currentBattle.pHp}/${ps.hp} HP`;
      if(opponentHp)opponentHp.textContent=`${currentBattle.oHp}/${os.hp} HP`;
      const playerAilments=view.querySelector(".player-fighter .battle-ailments");
      const opponentAilments=view.querySelector(".opponent-fighter .battle-ailments");
      if(playerAilments)playerAilments.textContent=battleStatusLabels(pc);
      if(opponentAilments)opponentAilments.textContent=battleStatusLabels(oc);
      refreshBattleConditionTags(playerFighter,pc,"player",currentBattle);
      refreshBattleConditionTags(opponentFighter,oc,"opponent",currentBattle);
    };
    currentBattle.turnActive=true;
    currentBattle.turnTimers=[];
    currentBattle.round=(currentBattle.round||0)+1;
    currentBattle.guard=null;
    if(currentBattle.visualEffectUntilRound<currentBattle.round) currentBattle.visualEffect="";
    currentBattle.visualEffectUntilRound=currentBattle.visualEffectUntilRound||0;
    const roundMessages=[];
    if(playerIsEnraged) roundMessages.push(`${shrimpName(p)} is enraged and ignores commands.`);
    actionButtons.forEach(button=>button.disabled=true);
    for(const [side,combatant] of [["player",pc],["opponent",oc]]) {
      const toasty=battleStatus(combatant,"toasty");
      if(toasty&&battleHp(currentBattle,side)>0) {
        const damage=5*toasty.stacks;
        setBattleHp(currentBattle,side,Math.max(0,battleHp(currentBattle,side)-damage));
        roundMessages.push(`${side==="player"?shrimpName(p):`Wild ${os.type}`} takes ${damage} toasty damage.`);
      }
    }

    const schedule=(callback,delay)=>{
      currentBattle.turnTimers.push(setTimeout(()=>{
        if(battle!==currentBattle)return;
        callback();
      },delay));
    };
    const finishBattle=(outcome,sound)=>{
      if(currentBattle.outcomePending||currentBattle.over)return;
      currentBattle.outcomePending=true;
      currentBattle.turnTimers.forEach(clearTimeout);
      currentBattle.turnTimers=[];
      playSound(sound).then(()=>{
        if(battle!==currentBattle)return;
        schedule(()=>{
          currentBattle.over=true;
          currentBattle.outcome=outcome;
          currentBattle.outcomePending=false;
          currentBattle.lossPending=false;
          currentBattle.winPending=false;
          currentBattle.turnActive=false;
          if(outcome==="win"&&!currentBattle.rewardGranted){
            state.coins+=battleCoinReward();state.battleWins++;currentBattle.rewardGranted=true;
          }
          render();
        },BATTLE_RESULT_DELAY_MS);
      });
    };
    currentBattle.log=roundMessages.join(" ");
    log.textContent=currentBattle.log||`${playerActsFirst?"Your shrimp moves first.":"The wild shrimp moves first."}`;
    updateHp();
    if(currentBattle.oHp<=0||currentBattle.pHp<=0) {
      if(currentBattle.oHp<=0) {
        currentBattle.winPending=true;
        finishBattle("win","win");
      } else {
        currentBattle.lossPending=true;
        finishBattle("loss","lose");
      }
      return;
    }
    const lunge=fighter=>{
      fighter.classList.remove("battle-circle","battle-strike");
      void fighter.offsetWidth;
      fighter.classList.add("battle-strike");
    };
    const circle=fighter=>{
      fighter.classList.remove("battle-strike");
      fighter.classList.add("battle-circle");
    };
    const performMove=(side,move)=>{
      if(currentBattle.outcomePending||currentBattle.pHp<=0||currentBattle.oHp<=0)return;
      const fighter=side==="player"?playerFighter:opponentFighter;
      const messages=resolveBattleMove(currentBattle,side,move);
      if(move.damage>0||move.effect) lunge(fighter);
      if(currentBattle.visualEffectUntilRound>=currentBattle.round&&currentBattle.visualEffect) {
        view.querySelector(".arena")?.classList.add(currentBattle.visualEffect);
      }
      roundMessages.push(...messages);
      currentBattle.log=roundMessages.join(" ");
      log.textContent=currentBattle.log;
      updateHp();
      if(currentBattle.oHp<=0) {
        currentBattle.winPending=true;
        currentBattle.log+=" The wild shrimp was defeated. Victory shortly.";
        log.textContent=currentBattle.log;
        finishBattle("win","win");
      } else if(currentBattle.pHp<=0) {
        currentBattle.lossPending=true;
        currentBattle.log+=` ${shrimpName(p)} was defeated. Showing results shortly.`;
        log.textContent=currentBattle.log;
        finishBattle("loss","lose");
      }
    };

    if(playerActsFirst){
      schedule(()=>performMove("player",playerMove),350);
      schedule(()=>{if(currentBattle.oHp>0)circle(opponentFighter);},750);
      schedule(()=>performMove("opponent",opponentMove),2300);
    }else{
      schedule(()=>performMove("opponent",opponentMove),350);
      schedule(()=>{if(currentBattle.pHp>0)circle(playerFighter);},750);
      schedule(()=>performMove("player",playerMove),2300);
    }
    schedule(()=>{
      if(currentBattle.oHp<=0){
        finishBattle("win","win");
        return;
      }else if(currentBattle.pHp<=0){
        finishBattle("loss","lose");
        return;
      }else{
        for(const [side,combatant] of [["player",pc],["opponent",oc]]) {
          const bleeding=battleStatus(combatant,"bleeding");
          if(bleeding&&bleeding.appliedRound<currentBattle.round&&battleHp(currentBattle,side)>0) {
            const damage=Math.round(3*bleeding.stacks);
            setBattleHp(currentBattle,side,Math.max(0,battleHp(currentBattle,side)-damage));
            roundMessages.push(`${side==="player"?shrimpName(p):`Wild ${os.type}`} takes ${damage} bleeding damage.`);
          }
          combatant.statuses=combatant.statuses.filter(status=>{
            if(status.turns<=0) return false;
            if(status.appliedRound>=currentBattle.round) return true;
            status.turns--;
            return status.turns>0;
          });
          if(combatant.attackBuffUntilRound<=currentBattle.round) combatant.attackMultiplier=1;
          if(combatant.immuneUntilRound<=currentBattle.round) combatant.immuneUntilRound=0;
          if(combatant.surviveRound<=currentBattle.round) combatant.surviveRound=0;
        }
        currentBattle.guard=null;
        updateHp();
        if(currentBattle.oHp<=0) {
          finishBattle("win","win");
          return;
        }
        if(currentBattle.pHp<=0) {
          finishBattle("loss","lose");
          return;
        }
        currentBattle.log=roundMessages.join(" ");
        currentBattle.log+=" Turn complete.";
        currentBattle.turnActive=false;
      }
      render();
    },BATTLE_TURN_DURATION_MS);
  });
}

function renderBattleSelect(view) {
  const availableShrimp=state.collection;
  const selected=availableShrimp.find(s=>s.id===selectedBattleShrimpId)||availableShrimp[0];
  if(selected) selectedBattleShrimpId=selected.id;
  const stats=selected?battleStats(selected):null;
  view.innerHTML=`<div class="view-header"><h2>Choose Your Shrimp</h2><span class="muted">${state.battleWins} arena victories</span></div>
    ${availableShrimp.length?`<div class="battle-select-layout">
      <div class="battle-pick-list">${availableShrimp.map(shrimp=>`
        <button class="battle-pick ${shrimp.id===selected?.id?"active":""}" data-battle-pick="${shrimp.id}">
          ${artMarkup(shrimp)}
          <span><b>${escapeHtml(shrimpName(shrimp))}</b><small>${escapeHtml(shrimpLineageLabel(shrimp))} · ${battleType(shrimp)} · ${escapeHtml(shrimp.sizeTier)} · ${shrimp.weight.toFixed(2)} g</small></span>
        </button>`).join("")}</div>
      <aside class="detail-panel battle-preview">
        ${selected?`${artMarkup(selected)}<h3>${escapeHtml(shrimpName(selected))}</h3>
          <p>${escapeHtml(shrimpMorphLabel(selected))}</p>
          <p>Lineage: ${escapeHtml(shrimpLineageLabel(selected))}</p>
          <p>Traits: ${specialTraitLabels(selected).map(escapeHtml).join(", ")||"None"}</p>
          <p>Temperament: ${escapeHtml(selected.temperament)}</p>
          <p>Type: ${stats.type} · Build: ${stats.build}</p>
          <div class="battle-stat-list">
            <span>Attack <b>${stats.attack}</b></span><span>Speed <b>${stats.speed}</b></span>
            <span>Defense <b>${stats.defense}</b></span><span>Health <b>${stats.hp}</b></span>
          </div>
          <button class="primary" id="startBattleButton">Start Battle</button>`:""}
      </aside>
    </div>`:`<div class="empty-state"><h3>No shrimp to battle</h3><p>Collect or hatch a shrimp first.</p></div>`}`;
  view.querySelectorAll("[data-battle-pick]").forEach(button=>button.onclick=()=>{
    selectedBattleShrimpId=button.dataset.battlePick;
    render();
  });
  view.querySelector("#startBattleButton")?.addEventListener("click",()=>{
    const player=state.collection.find(s=>s.id===selectedBattleShrimpId);
    if(!player){setStatus("Choose a shrimp first.");return;}
    const opponentType=["Base","Fluffy","Warm"][Math.floor(Math.random()*3)];
    const opponent=newShrimp({
      morphName:SHRIMP_MORPHS[Math.floor(Math.random()*SHRIMP_MORPHS.length)].name,
      developmentTrait:opponentType==="Warm"?"Prominent plates":opponentType==="Fluffy"?"Fluffy":"Normal"
    });
    const playerCombat=newBattleCombatant(player);
    const opponentCombat=newBattleCombatant(opponent);
    battle={player,opponent,playerCombat,opponentCombat,pHp:playerCombat.stats.hp,oHp:opponentCombat.stats.hp,
      round:0,guard:null,visualEffect:"",visualEffectUntilRound:0,log:"The arena is ready.",over:false};
    render();
    startBattleMusic();
  });
}

document.querySelectorAll(".tab").forEach(tab=>tab.addEventListener("click",()=>{
  if(tab.dataset.view!=="battle")stopBattleMusic();
  if(tab.dataset.view==="battle"&&!battle) selectedBattleShrimpId=selectedShrimpId||state.collection[0]?.id||null;
  currentView=tab.dataset.view;
  render();
  if(tab.dataset.view==="battle"&&battle&&!battle.over)startBattleMusic();
}));
document.addEventListener("click",event=>{
  if(event.target.closest("button")) playSound("click");
});
const settingsDialog=document.getElementById("settingsDialog");
const muteSoundsToggle=document.getElementById("muteSoundsToggle");
const redeemCodeInput=document.getElementById("redeemCodeInput");
const redeemCodeFeedback=document.getElementById("redeemCodeFeedback");
document.getElementById("settingsButton").onclick=()=>{
  muteSoundsToggle.checked=state.soundMuted;
  redeemCodeFeedback.textContent="";
  settingsDialog.showModal();
};
document.getElementById("closeSettingsButton").onclick=()=>settingsDialog.close();
muteSoundsToggle.addEventListener("change",()=>{
  state.soundMuted=muteSoundsToggle.checked;
  if(state.soundMuted) {
    stopBattleMusic();
    audioCache.forEach(audio=>{
      audio.pause();
      audio.currentTime=0;
    });
    if(audioContext?.state==="running") {
      audioContext.suspend().catch(error=>console.warn("Could not mute game audio.",error));
    }
  } else if(currentView==="battle"&&battle&&!battle.over) {
    startBattleMusic();
  }
  saveState(false);
});
document.getElementById("redeemCodeForm").addEventListener("submit",event=>{
  event.preventDefault();
  const result=redeemRewardCode(redeemCodeInput.value);
  redeemCodeFeedback.textContent=result.message;
  redeemCodeFeedback.classList.toggle("is-error",!result.success);
  if(result.success) redeemCodeInput.value="";
});
document.getElementById("saveButton").onclick=()=>saveState(true);
document.getElementById("loginButton").onclick=openLoginDialog;
document.getElementById("savedUserPicker").onchange=event=>{
  if(event.target.value) document.getElementById("usernameInput").value=event.target.value;
};
document.getElementById("loginForm").addEventListener("submit",event=>{
  event.preventDefault();
  switchDeviceUser(document.getElementById("usernameInput").value);
});
document.getElementById("cancelLogin").onclick=()=>document.getElementById("loginDialog").close();
document.getElementById("closeHatchDialog").onclick=()=>document.getElementById("hatchDialog").close();
document.getElementById("loginDialog").addEventListener("cancel",event=>{
  if(!deviceUsername) event.preventDefault();
});
const sacrificeDialog=document.getElementById("sacrificeDialog");
document.getElementById("sacrificeForm").addEventListener("submit",event=>{
  event.preventDefault();
  if(!sacrificeFaction){setStatus("Choose a faction first.");return;}
  const faction=sacrificeFaction;
  completeSacrifice(document.getElementById("sacrificeShrimpSelect").value,faction);
  sacrificeDialog.close();
  sacrificeFaction=null;
  render();
});
document.getElementById("cancelSacrifice").onclick=()=>{
  sacrificeDialog.close();
  sacrificeFaction=null;
};
sacrificeDialog.addEventListener("cancel",()=>{sacrificeFaction=null;});
const resetDialog=document.getElementById("confirmDialog");
document.getElementById("resetButton").onclick=()=>resetDialog.showModal();
document.getElementById("cancelReset").onclick=()=>resetDialog.close();
document.getElementById("confirmReset").onclick=()=>{
  if(deviceUsername) delete deviceProfiles[profileKey(deviceUsername)];
  else localStorage.removeItem(LEGACY_SAVE_KEY);
  state=defaultState();selectedShrimpId=null;breederMotherId=null;breederFatherId=null;battle=null;refreshMarket();
  if(deviceUsername) saveState(false);
  else localStorage.removeItem(LEGACY_SAVE_KEY);
  resetDialog.close();currentView="hub";setStatus("New game started.");render();
};

loadState().then(()=>{
  if(!state.market.length)refreshMarket();
  renderDeviceUser();
  render();
  if(!deviceUsername) openLoginDialog();
  setStatus(deviceUsername?`Welcome back, ${deviceUsername}.`:"Choose a username to save this game on your device.");
});
