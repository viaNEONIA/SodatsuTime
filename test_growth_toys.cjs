const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{webcrypto}=require('crypto');
const html=fs.readFileSync(__dirname+'/index.html','utf8');let script=html.split('<script>')[1].split('</script>')[0];script=script.slice(0,script.lastIndexOf('boot().then'));
const qrcode=require('./vendor/qrcode.js'),jsQR=require('./vendor/jsQR.js');
const draws=[],noop=()=>{},ctx=new Proxy({},{get:(t,k)=>t[k]??((...args)=>draws.push([k,...args])),set:(t,k,v)=>(t[k]=v,true)}),nodes=new Map();
function node(){const classes=new Set();return {value:'',classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k),contains:k=>classes.has(k)},append:noop,replaceChildren:noop,setAttribute:noop,addEventListener:noop,getContext:()=>ctx,style:{},dataset:{},textContent:'',pause:noop}}
const document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},querySelectorAll:()=>[],querySelector:()=>node(),createElement:node,addEventListener:noop,hidden:false};
const sandbox=vm.createContext({crypto:webcrypto,document,window:{addEventListener:noop,scrollTo:noop},localStorage:{getItem:()=>null,setItem:noop},location:{origin:'https://vianeonia.github.io'},URL,TextEncoder,TextDecoder,btoa,atob,qrcode,jsQR,performance:{now:()=>1000},navigator:{},console,assert,draws,setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop});
vm.runInContext("Date.now=()=>new Date(2026,11,22,12).getTime()",sandbox);
vm.runInContext(script,sandbox);
vm.runInContext(`
const dog=fresh('dog'),cat=fresh('cat');dog.pet.seed=12345;cat.pet.seed=67890;dog.pet.personality='活発';cat.pet.personality='好奇心旺盛';state=dog;ready=true;
assert.equal(toyEntitlement(59.99),0);assert.equal(toyEntitlement(60),1);assert.equal(toyEntitlement(419.99),1);assert.equal(toyEntitlement(420),2);
const midnight=new Date(2026,11,22,0,0,0,0).getTime(),prev=dayKey(midnight-1),today=dayKey(midnight),wake=midnight+6*3600000,sleep=midnight+21*3600000;
assert(isSleepTime(wake-1));assert(!isSleepTime(wake+60*MIN));assert(!isSleepTime(wake));assert(!isSleepTime(sleep-1));assert(isSleepTime(sleep));
assert.equal(dailyPraise(59*MIN),'少しずつ、自分の時間をつくれたね。');assert(dailyPraise(60*MIN).includes('1時間'));
applyAway(570*MIN,wake+10*MIN,false);assert.equal(dog.toyCollection.length,0);assert.equal(dog.dailyAway[prev].real,20*MIN);assert.equal(dog.dailyAway[today].real,10*MIN);
applyAway(30*MIN,wake+60*MIN,false);assert.equal(dog.toyCollection.length,1);assert.equal(dog.dailyAway[today].real,40*MIN);
applyAway(20*MIN,wake+90*MIN,false);assert.equal(dog.dailyAway[today].real,60*MIN);assert.equal(dog.dailyAway[prev].real,20*MIN);
renderPraise(wake+90*MIN);assert($('praiseTitle').textContent.includes('1時間'));assert($('praiseYesterday').textContent.includes('20分'));
renderPraise(midnight+DAY);assert($('praiseTitle').textContent.includes('0分'));assert($('praiseYesterday').textContent.includes('1時間'));
const before=JSON.stringify(dog.dailyAway);renderPraise(midnight+DAY);assert.equal(JSON.stringify(dog.dailyAway),before);
// Week windows share the same unmodified calendar ledger; missing and test-only days are excluded.
const weekLedger={};const kd=n=>{const d=new Date(midnight);d.setDate(d.getDate()+n);return dayKey(d.getTime())};
weekLedger[kd(0)]={real:90*MIN,test:360*MIN};
weekLedger[kd(-1)]={real:30*MIN,test:0};
weekLedger[kd(-2)]={real:0,test:DAY};
weekLedger[kd(-7)]={real:120*MIN,test:0};
const week=weekData(weekLedger,midnight+90*MIN);
assert.equal(week.days.length,7);assert.equal(week.days[6].key,today);assert(week.days[6].today);assert.equal(week.days[0].key,kd(-6));assert.equal(week.total,120*MIN);assert.equal(week.recorded,2);assert.equal(week.average,60*MIN);assert(week.hasOlder);
const older=weekData(weekLedger,midnight,1);assert.equal(older.days[6].key,kd(-7));assert.equal(older.total,120*MIN);assert.equal(older.recorded,1);assert(!older.hasOlder);assert.equal(weekData({},midnight).average,null);
assert.equal(weekData({[today]:{real:0,test:DAY}},midnight).total,0);
const ledgerBefore=JSON.stringify(weekLedger);state={...dog,dailyAway:weekLedger};renderWeek(midnight);assert($('weekTotal').textContent.includes('2時間'));assert($('weekAvg').textContent.includes('1時間'));assert.equal($('weekNewer').disabled,true);assert.equal($('weekOlder').disabled,false);
weekOffset=1;renderWeek(midnight);assert($('weekTotal').textContent.includes('2時間'));assert.equal($('weekNewer').disabled,false);assert.equal($('weekOlder').disabled,true);assert.equal(JSON.stringify(weekLedger),ledgerBefore);weekOffset=0;state=dog;

const id=dog.toyCollection[0];assert(generatedToy(id));assert(beginPlay(id,1000,wake));assert.equal(playSession.id,id);assert.equal(playSession.kind,generatedToy(id).kind);assert.equal(dog.toyCollection.length,1);
endPlaySession();const firstScene=JSON.stringify(dog.diary[0].art);const oldTotal=dog.total;applyAway(360*MIN,wake+480*MIN,true);assert.equal(dog.total,oldTotal+360);assert.equal(dog.dailyAway[today].test,360*MIN);assert.equal(dog.dailyAway[today].real,60*MIN);assert.equal(dog.toyCollection.length,2);assert.equal(dog.toyCollection[0],id);
assert(dog.diary.some(e=>JSON.stringify(e.art)===firstScene));assert(validate(dog));
assert.equal(replenishToys(dog).length,0);const restored=migrate(JSON.parse(JSON.stringify(dog)));assert.deepEqual(restored.toyCollection,dog.toyCollection);
const old=fresh('cat');delete old.toyCollection;delete old.lastPraise;delete old.dailyAway;delete old.growthMinutes;old.total=1200;assert(validate(old));migrate(old);assert.equal(old.toyCollection.length,toyEntitlement(1200));assert(validate(old));assert.equal(old.lastPraise,null);assert.equal(old.growthMinutes,1200);assert.equal(growthMinutesOf(old),1200);assert.equal(Object.keys(old.dailyAway).length,0);assert.deepEqual(restored.dailyAway,dog.dailyAway);
const long=fresh('dog');addDailyAway(long,midnight-190*MIN,wake+2*DAY+30*MIN,false);assert.equal(long.dailyAway[prev].real,10*MIN);assert.equal(long.dailyAway[today].real,15*60*MIN);assert.equal(long.dailyAway[dayKey(midnight+DAY)].real,15*60*MIN);assert.equal(long.dailyAway[dayKey(midnight+2*DAY)].real,30*MIN);
addDailyAway(long,midnight-400*DAY,midnight+3*DAY,false);assert.equal(Object.keys(long.dailyAway).length,365);assert(validate(long));assert(!validDailyAway({'bad':{real:0,test:0}}));assert(!validDailyAway({[today]:{real:-1,test:0}}));
const full=fresh('dog');full.total=1e8;replenishToys(full);assert.equal(full.toyCollection.length,128);assert.equal(new Set(full.toyCollection).size,128);assert.equal(replenishToys(full).length,0);assert.notDeepEqual(toyPool(1),toyPool(2));assert(!validToyCollection(['g0-0-0','g0-0-0']));
state=dog;dog.care.dirt=.999;assert.equal(cleanGarden(1000,wake),false);assert.equal(dog.care.dirt,.999);dog.care.dirt=1;assert(cleanGarden(1000,wake));assert.equal(dog.care.dirt,0);assert.equal(cleanGarden(1000,wake),false);
const placed=new Set(UNLOCKS.map(x=>x.id));
const actions={dog:new Set(),cat:new Set()},poses={dog:new Set(),cat:new Set()};
for(const petData of [dog.pet,cat.pet])for(let day=0;day<100;day++){const start=Date.UTC(2026,0,1+day,8),rec=simulateDiarySegment({start,end:start+9*3600000},petData,placed,[],[],{});for(const e of rec){const def=DIARY_EVENTS.find(x=>x.id===e.actionId);assert(!def.species||def.species===petData.species);actions[petData.species].add(e.actionId);const scene=photoScene(e,petData);assert(validDiaryScene(scene));poses[petData.species].add(scene.pose);const view={pet:petData,total:1000,placed:[...placed],care:{dirt:0}},model={view,rec:e,scene};drawDiaryArt(document.createElement('canvas'),model)}}
assert(poses.dog.has('dig')&&poses.dog.has('sit')&&poses.dog.has('wag'));assert(poses.cat.has('groom')&&poses.cat.has('loaf')&&poses.cat.has('pounce'));assert(!poses.dog.has('groom')&&!poses.cat.has('dig'));
for(const seed of [10,20,30])for(const st of [dog,cat]){const r=rand(seed);for(let i=0;i<100;i++){const v=chooseVisualTarget(st,r);assert(SCENE_POSES.includes(v.pose));if(v.id)assert(st.placed.includes(v.id))}}
state=dog;render();for(let i=0;i<30;i++)frame(1000+i*16,wake);
const sleeper=fresh('cat');state=sleeper;sleeper.care.dirt=3;
const nightSnapshot=JSON.stringify({total:sleeper.total,care:sleeper.care,unlocks:sleeper.unlocks,toys:sleeper.toyCollection,diary:sleeper.diary,ledger:sleeper.dailyAway,best:sleeper.best});
assert.equal(applyAway(9*60*MIN,wake,false),0);
assert.equal(JSON.stringify({total:sleeper.total,care:sleeper.care,unlocks:sleeper.unlocks,toys:sleeper.toyCollection,diary:sleeper.diary,ledger:sleeper.dailyAway,best:sleeper.best}),nightSnapshot);
assert.equal(feedPet(sleep),false);assert.equal(beginPlay('ball',1000,sleep),false);assert.equal(cleanGarden(1000,sleep),false);assert.equal(sleeper.care.dirt,3);
frame(1000,sleep);assert($('sceneCaption').textContent.includes('おやすみ中'));assert.equal($('sleepNotice').hidden,false);frame(1016,wake);assert.equal($('sleepNotice').hidden,true);assert(!$('sceneCaption').textContent.includes('おやすみ中'));
assert.equal(awakeSegments(midnight-4*60*MIN,wake+120*MIN).reduce((a,b)=>a+b.end-b.start,0),3*60*MIN);assert.equal(applyAway(11*60*MIN,wake+60*MIN,false),2*60*MIN);assert.equal(sleeper.total,120);assert.equal(sleeper.dailyAway[prev].real,60*MIN);assert.equal(sleeper.dailyAway[today].real,60*MIN);assert.equal(sleeper.diary.length,2);assert(sleeper.diary.every(d=>d.events.every(e=>!isSleepTime(e.at))&&!isSleepTime(d.art.at)));assert(sleeper.diary.every(d=>d.art.total<=sleeper.growthMinutes));assert.equal(sleeper.toyCollection.length,1);
const legacyDay=fresh('dog');legacyDay.dailyAway[today]={real:DAY,test:0};addDailyAway(legacyDay,wake,sleep,false);assert.equal(legacyDay.dailyAway[today].real,DAY);
const multi=fresh('dog');state=multi;assert.equal(applyAway(3*DAY,wake+3*DAY,true),45*60*MIN);assert.equal(multi.total,45*60);assert.equal(Object.values(multi.dailyAway).reduce((s,r)=>s+r.real,0),0);assert.equal(Object.values(multi.dailyAway).reduce((s,r)=>s+r.test,0),45*60*MIN);
assert(validate(sleeper));assert(validate(multi));
assert.equal(sleeper.growthMinutes,192);assert.equal(multi.growthMinutes,45*60*1.6);
const legacyGrowth=fresh('cat');delete legacyGrowth.growthMinutes;legacyGrowth.total=18000;
const legacyProgress=progress(legacyGrowth.total),legacyStage=life(legacyGrowth.total);migrate(legacyGrowth);
assert.equal(legacyGrowth.growthMinutes,18000);assert.equal(progress(growthMinutesOf(legacyGrowth)),legacyProgress);assert.equal(life(growthMinutesOf(legacyGrowth)),legacyStage);
state=legacyGrowth;applyAway(60*MIN,wake+60*MIN);assert.equal(legacyGrowth.total,18060);assert.equal(legacyGrowth.growthMinutes,18096);
const grown=fresh('dog');state=grown;applyAway(30*DAY,wake+30*DAY,true);
assert.equal(grown.total,450*60);assert.equal(grown.growthMinutes,GROWTH_MAX);assert.equal(progress(growthMinutesOf(grown)),100);assert.equal(grown.toyCollection.length,toyEntitlement(grown.total));assert(grown.diary.every(d=>d.art.total<=GROWTH_MAX));assert.equal(snapshotPet(grown).total,GROWTH_MAX);
const backup=migrate(JSON.parse(JSON.stringify(grown)));assert.equal(backup.growthMinutes,GROWTH_MAX);assert.equal(backup.total,450*60);assert(validate(backup));assert(!validate({...backup,growthMinutes:-1}));assert(!validate({...backup,growthMinutes:GROWTH_MAX+1}));
assert.equal(addGrowthMinutes(GROWTH_MAX,60),GROWTH_MAX);


console.log('PASS: 30-day maximum growth, separate growth clock, migration and snapshot preservation, 21:00–06:00 pause, cross-midnight active calculation, care and diary pause, sleeping UI, legacy preservation, week navigation, recorded-day average, test exclusion, calendar day boundaries, midnight split, separate simulation, daily praise, cumulative rewards, duplicate-free 128 variants, backup migration, clean refusal, species diary/visual pose coverage, historical scene snapshot, play rendering. Dog poses='+poses.dog.size+' cat poses='+poses.cat.size);
`,sandbox);
