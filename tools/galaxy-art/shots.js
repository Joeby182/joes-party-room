// node shots.js <folder with the pictures> <out folder> map|fork|chars|clip...   clip writes frames, then ffmpeg joins them
const {chromium}=require("playwright"),fs=require("fs"),path=require("path"),http=require("http"),{execFileSync}=require("child_process");
const [src,out,...kinds]=process.argv.slice(2),fair=path.join(__dirname,"../../games/funfair/art");
(async()=>{fs.mkdirSync(out,{recursive:true});
  const srv=http.createServer((q,r)=>{const n=path.basename(q.url.split("?")[0]);const f=[path.join(src,n),path.join(__dirname,n),path.join(__dirname,"../funfair-art",n),path.join(fair,n)].find(f=>fs.existsSync(f));if(!f){r.writeHead(404);return r.end()}r.writeHead(200,{"content-type":n.endsWith("html")?"text/html":"application/octet-stream"});fs.createReadStream(f).pipe(r)}).listen(0);
  const b=await chromium.launch(),p=await b.newPage();p.on("console",m=>console.log(m.text()));p.on("pageerror",e=>console.log("ERR",e.message));await p.goto(`http://localhost:${srv.address().port}/preview.html`);console.log("pictures",await p.evaluate("load()"));
  const grab=async(k,t,f,q)=>fs.writeFileSync(f,Buffer.from((await p.evaluate(([k,t,q])=>{go(k,t);return cv.toDataURL("image/jpeg",q)},[k,t,q])).split(",")[1],"base64"));
  for(const k of kinds){const[n,at]=k.split("@");if(n!=="clip"||at){await grab(n,+(at||1),`${out}/${n}${at?"-"+at:""}.jpg`,.93);continue}
    const d=fs.mkdtempSync("/tmp/clip-"),F=30,T=12;for(let i=0;i<F*T;i++)await grab("clip",i/F,`${d}/${String(i).padStart(4,"0")}.jpg`,.92);
    execFileSync("ffmpeg",["-y","-loglevel","error","-framerate",F,"-i",`${d}/%04d.jpg`,"-c:v","libx264","-crf","20","-preset","medium","-pix_fmt","yuv420p","-movflags","+faststart",`${out}/clip.mp4`])}
  await b.close();srv.close()})();
