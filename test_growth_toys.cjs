const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{webcrypto}=require('crypto');
const html=fs.readFileSync(__dirname+'/index.html','utf8');let script=html.split('<script>')[1].split('</script>')[0];script=script.slice(0,script.lastIndexOf('boot().then'));
const qrcode=require('./vendor/qrcode.js'),jsQR=require('./vendor/jsQR.js');
const draws=[],noop=()=>{},ctx=new Proxy({},{get:(t,k)=>t[k]??((...args)=>draws.push([k,...args])),set:(t,k,v)=>(t[k]=v,true)}),nodes=new Map();
function node(){const classes=new Set();return {value:'',classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k),contains:k=>classes.has(k)},append:noop,replaceChildren:noop,setAttribute:noop,addEventListener:noop,getContext:()=>ctx,style:{},dataset:{},textContent:'',pause:noop}}
const document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},querySelectorAll:()=>[],querySelector:()=>node(),createElement:node,addEventListener:noop,hidden:false};
const sandbox=vm.createContext({crypto:webcrypto,document,window:{addEventListener:noop,scrollTo:noop},localStorage:{getItem:()=>null,setItem:noop},location:{origin:'https://vianeonia.github.io'},URL,TextEncoder,TextDecoder,btoa,atob,qrcode,jsQR,performance:{now:()=>1000},navigator:{},console,assert,draws,setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop});
vm.runInContext(script,sandbox);
vm.runInContext(`
const dog=fresh('dog'),cat=fresh('cat');dog.pet.seed=12345;cat.pet.seed=67890;dog.pet.personality='活発';cat.pet.personality='好奇心旺盛';state=dog;ready=true;
assert.equal(toyEntitlement(59.99),0);assert.equal(toyEntitlement(60),1);assert.equal(toyEntitlement(419.99),1);assert.equal(toyEntitlement(420),2);
assert.equal(makePraise(0,59.99,59.99,1000,false),null);
let p=makePraise(0,180,180,1000,false);assert.equal(p.hours,3);assert.equal(p.continuous,3);
p=makePraise(50,70,20,1000,false);assert.equal(p.hours,1);assert.equal(p.continuous,0);
assert.equal(makePraise(60,119.9,59.9,1000,false),null);
applyAway(30*MIN,Date.now(),true);assert.equal(dog.toyCollection.length,0);assert.equal(dog.lastPraise,null);
applyAway(30*MIN,Date.now(),true);assert.equal(dog.toyCollection.length,1);assert.equal(dog.lastPraise.hours,1);assert.equal(dog.lastPraise.continuous,0);assert(dog.lastPraise.sim);assert(dog.diary[0].text.includes('累計 1時間'));
const id=dog.toyCollection[0];assert(generatedToy(id));assert(beginPlay(id));assert.equal(playSession.id,id);assert.equal(playSession.kind,generatedToy(id).kind);assert.equal(dog.toyCollection.length,1);
endPlaySession();const firstScene=JSON.stringify(dog.diary[0].art);const oldTotal=dog.total;applyAway(360*MIN,Date.now(),true);assert.equal(dog.total,oldTotal+360);assert.equal(dog.lastPraise.hours,6);assert.equal(dog.toyCollection.length,2);assert.equal(dog.toyCollection[0],id);
assert(dog.diary.some(e=>JSON.stringify(e.art)===firstScene));assert(validate(dog));
assert.equal(replenishToys(dog).length,0);const restored=migrate(JSON.parse(JSON.stringify(dog)));assert.deepEqual(restored.toyCollection,dog.toyCollection);
const old=fresh('cat');delete old.toyCollection;delete old.lastPraise;old.total=1200;assert(validate(old));migrate(old);assert.equal(old.toyCollection.length,toyEntitlement(1200));assert(validate(old));assert.equal(old.lastPraise,null);
const full=fresh('dog');full.total=1e8;replenishToys(full);assert.equal(full.toyCollection.length,128);assert.equal(new Set(full.toyCollection).size,128);assert.equal(replenishToys(full).length,0);assert.notDeepEqual(toyPool(1),toyPool(2));assert(!validToyCollection(['g0-0-0','g0-0-0']));
state=dog;dog.care.dirt=.999;assert.equal(cleanGarden(),false);assert.equal(dog.care.dirt,.999);dog.care.dirt=1;assert(cleanGarden());assert.equal(dog.care.dirt,0);assert.equal(cleanGarden(),false);
const placed=new Set(UNLOCKS.map(x=>x.id));
const actions={dog:new Set(),cat:new Set()},poses={dog:new Set(),cat:new Set()};
for(const petData of [dog.pet,cat.pet])for(let day=0;day<100;day++){const start=Date.UTC(2026,0,1+day,8),rec=simulateDiarySegment({start,end:start+9*3600000},petData,placed,[],[],{});for(const e of rec){const def=DIARY_EVENTS.find(x=>x.id===e.actionId);assert(!def.species||def.species===petData.species);actions[petData.species].add(e.actionId);const scene=photoScene(e,petData);assert(validDiaryScene(scene));poses[petData.species].add(scene.pose);const view={pet:petData,total:1000,placed:[...placed],care:{dirt:0}},model={view,rec:e,scene};drawDiaryArt(document.createElement('canvas'),model)}}
assert(poses.dog.has('dig')&&poses.dog.has('sit')&&poses.dog.has('wag'));assert(poses.cat.has('groom')&&poses.cat.has('loaf')&&poses.cat.has('pounce'));assert(!poses.dog.has('groom')&&!poses.cat.has('dig'));
for(const seed of [10,20,30])for(const st of [dog,cat]){const r=rand(seed);for(let i=0;i<100;i++){const v=chooseVisualTarget(st,r);assert(SCENE_POSES.includes(v.pose));if(v.id)assert(st.placed.includes(v.id))}}
state=dog;render();for(let i=0;i<30;i++)frame(1000+i*16);
console.log('PASS: hour milestones, cumulative rewards, duplicate-free 128 variants, backup migration, clean refusal, species diary/visual pose coverage, historical scene snapshot, play rendering. Dog poses='+poses.dog.size+' cat poses='+poses.cat.size);
`,sandbox);
