// node second.js [unevenness in ms] [seconds] : the main TV and a second TV on an uneven link. How evenly does whoever is walking move on each?
// (line: two pieces due in the same millisecond must still arrive in order, or the link breaks and the second TV looks stuck when it isn't.)
// Needs the site on http://localhost:8123 (SITE=...) and an MQTT broker on port 9001 of this machine (PORT=...).
const {chromium}=require('playwright'),net=require('net'),fs=require('fs'),path=require('path');
(async()=>{const [jit='200',secs='60']=process.argv.slice(2);
const P=+(process.env.PORT||9001),root=path.join(__dirname,'../..');let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const delay=()=>60+rnd()*jit+(rnd()<.06?+jit*2:0);
const px=net.createServer(a=>{const b=net.connect(P);let t1=0;const line=[];b.on('data',d=>{const at=Math.max(t1,Date.now()+ +delay());t1=at;line.push(d);setTimeout(()=>{const q=line.shift();if(a.writable)a.write(q)},at-Date.now())});a.on('data',d=>setTimeout(()=>b.writable&&b.write(d),60));a.on('close',()=>b.destroy());b.on('close',()=>a.destroy());a.on('error',()=>{});b.on('error',()=>{})});await new Promise(r=>px.listen(0,r));
const s={url:(process.env.SITE||'http://localhost:8123')+'/'},br=await chromium.launch(),errs=[];
const mk=async(u)=>{const p=await(await br.newContext({viewport:{width:640,height:360}})).newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(/fonts\.g/,r=>r.abort());await p.route(/funfair\/board\.js/,async r=>{let t=fs.readFileSync(root+'/games/funfair/board.js','utf8').replace('const api = {','const api = { get _s() { return spots; }, ');r.fulfill({body:t,contentType:'text/javascript'})});await p.goto(u);return p};
const B=p=>'broker='+encodeURIComponent('ws://localhost:'+p);
const A=await mk(s.url+'games/funfair/?'+B(P));await A.waitForTimeout(1500);
await A.evaluate(()=>{__fair.join({t:'join',id:'ann1',name:'Ann'});for(let i=0;i<3;i++)document.querySelector('#players [data-bot]').click();tvMake.click();tvClose.click()});
const code=await A.evaluate(()=>JSON.parse(localStorage['pr.host.funfair']).tv);
const C=await mk(s.url+`games/funfair/?follow=${code}&`+B(px.address().port));await C.waitForTimeout(3000);await C.evaluate(()=>fGo.click());
const rec=()=>{const o=__fair.B.frame;window.R=[];let n=0;__fair.B.frame=(S,l,d)=>{o(S,l,d);const c=S.order&&S.players.find(p=>p.id===S.order[S.turn]),q=c&&__fair.B._s[c.id];R.push([performance.now(),S.phase,S.k,q?q.x:0,q?q.y-0:0,c&&c.id])}};
await A.evaluate(rec);await C.evaluate(rec);
await A.evaluate(()=>{__fair.command('start');let last=0;setInterval(()=>{const S=__fair.S;if(S.screen!=='game')return;if(S.phase==='intro'||S.phase==='mghow'||S.phase==='mg'){if(S.total-S.rem>1500){__fair.G.next();__fair.command('pause');__fair.command('resume')}}else if(S.order[S.turn]==='ann1'&&['turn','fork','stall','versus','target','pickn'].includes(S.phase)&&S.total-S.rem>1500){__fair.G.next();__fair.command('pause');__fair.command('resume')}},300)});
await A.waitForTimeout(+secs*1000);
for(const [n,p] of [['main  ',A],['second',C]]){const r=await p.evaluate(()=>R);let fr=0,mv=0,st=0,jp=0,fz=0,run=0,maxfz=0,hold=0;for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i];const dt=b[0]-a[0];if(b[1]==='step'&&a[1]==='step'&&a[5]===b[5]){const v=Math.hypot(b[3]-a[3],b[4]-a[4])/dt;fr++;if(v<.05){fz+=dt;run+=dt;maxfz=Math.max(maxfz,run)}else run=0;if(Math.hypot(b[3]-a[3],b[4]-a[4])>25)jp++}else run=0}
const gaps=r.slice(1).map((x,i)=>x[0]-r[i][0]).sort((a,b)=>a-b);console.log(n,'walking frames',fr,'| stood still mid-walk',(fz/1000).toFixed(2)+'s','longest',maxfz.toFixed(0)+'ms','| jumps',jp,'| frame gap p95',gaps[Math.floor(gaps.length*.95)].toFixed(1))}
console.log(errs.length?errs:'no errors');await br.close();process.exit()})();
