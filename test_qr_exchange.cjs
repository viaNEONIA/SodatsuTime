const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{webcrypto}=require('crypto');
const html=fs.readFileSync(__dirname+'/index.html','utf8');let script=html.split('<script>')[1].split('</script>')[0];script=script.slice(0,script.lastIndexOf('boot().then'));
const qrcode=require('./vendor/qrcode.js'),jsQR=require('./vendor/jsQR.js');
const noop=()=>{},ctx=new Proxy({},{get:(t,k)=>t[k]??noop,set:(t,k,v)=>(t[k]=v,true)}),nodes=new Map();
function node(){const classes=new Set();return {value:'',classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k),contains:k=>classes.has(k)},append:noop,replaceChildren:noop,setAttribute:noop,addEventListener:noop,getContext:()=>ctx,style:{},dataset:{},textContent:'',pause:noop}}
const document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},querySelectorAll:()=>[],querySelector:()=>node(),createElement:node,addEventListener:noop,hidden:false};
const sandbox=vm.createContext({crypto:webcrypto,document,window:{addEventListener:noop,scrollTo:noop},localStorage:{getItem:()=>null,setItem:noop},location:{origin:'https://vianeonia.github.io'},URL,TextEncoder,TextDecoder,btoa,atob,qrcode,jsQR,performance:{now:()=>1000},navigator:{},console,assert,setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop});
vm.runInContext(script,sandbox);
vm.runInContext(`
 function realRoundTrip(v){
  const code=encodeVisitQR(v),q=qrMatrix(code),n=q.getModuleCount(),scale=6,w=(n+8)*scale,pixels=new Uint8ClampedArray(w*w*4).fill(255);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){const p=(((y+4)*scale+dy)*w+(x+4)*scale+dx)*4;pixels[p]=pixels[p+1]=pixels[p+2]=0}
  const decoded=jsQR(pixels,w,w);assert(decoded,'actual QR matrix must decode');assert.equal(decoded.data,code);
  const out=decodeVisitQR(decoded.data);assert.deepEqual(out,v);return out
 }
 const a=fresh('dog'),b=fresh('cat');a.pet.name='こむぎ🐕';b.pet.name='すず🐈';a.total=731.123;a.growthMinutes=1169.7968;b.total=2300;b.growthMinutes=3680;b.placed=['ball','bed'];b.unlocks=['ball','bed'];
 const original=JSON.stringify({pet:a.pet,total:a.total,growth:a.growthMinutes,care:a.care});
 const inv=inviteFor(a);a.visits.outgoing.push(inv);const i=realRoundTrip(inv);assert.equal(i.visitor.total,a.growthMinutes);
 state=a;ready=true;assert.throws(()=>qrPreview(i),/自分/);
 state=b;assert(qrPreview(i));assert.equal(state.visits.guest,null);$('qrAccept').onclick();assert.equal(state.visits.guest.visitor.pet.id,a.pet.id);
 const receipt=finishVisit(b,Date.now(),()=>0.5);const r=realRoundTrip(receipt);
 assert.throws(()=>qrPreview(r),/自分宛て/);assert.throws(()=>qrPreview(i),/使用済み/);
 state=a;assert(qrPreview(r));$('qrAccept').onclick();assert.equal(a.visits.friends[0].pet.id,b.pet.id);assert.equal(a.diary[0].art.guest.pet.id,b.pet.id);assert.equal(a.diary[0].art.guest.total,b.growthMinutes);
 assert.throws(()=>qrPreview(r),/受取済み/);assert.equal(JSON.stringify({pet:a.pet,total:a.total,growth:a.growthMinutes,care:a.care}),original);assert(validate(a));assert(validate(b));
 for(const bad of ['https://example.com','SDT1:!', 'SDT1:'+ 'A'.repeat(2000),'SDT1:e30'])assert.throws(()=>decodeVisitQR(bad));
 const long=fresh('cat');long.pet.name='🐈'.repeat(40);realRoundTrip(inviteFor(long));
 let st=0;qrStream={getTracks:()=>[{stop:()=>st++}]};stopQRScan();assert.equal(st,1);assert.equal(qrStream,null);
 console.log('PASS: rendered QR pixels decoded with jsQR (visit, receipt, Japanese/emoji, long name), receipt roundtrip, self/duplicate/wrong recipient/malformed rejection, confirmation, unchanged growth/care, camera stop');
`,sandbox);
