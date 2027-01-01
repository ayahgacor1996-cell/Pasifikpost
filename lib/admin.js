const crypto = require("crypto");
const OWNER = process.env.GITHUB_OWNER || "ayahgacor1996-cell";
const REPO = process.env.GITHUB_REPO || "Pasifikpost";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const COOKIE = "pasifikpost_admin";
function config() {
  const required = ["GITHUB_OAUTH_CLIENT_ID","GITHUB_OAUTH_CLIENT_SECRET","ADMIN_SESSION_SECRET","ADMIN_GITHUB_USERNAME"];
  const missing = required.filter(k => !process.env[k]);
  if (missing.length) throw new Error("Konfigurasi admin belum lengkap: " + missing.join(", "));
  return {clientId:process.env.GITHUB_OAUTH_CLIENT_ID,clientSecret:process.env.GITHUB_OAUTH_CLIENT_SECRET,secret:process.env.ADMIN_SESSION_SECRET,admin:process.env.ADMIN_GITHUB_USERNAME.toLowerCase()};
}
function parseCookies(req) {
  const raw=req.headers.cookie||"";
  return Object.fromEntries(raw.split(";").map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf("=");return [x.slice(0,i),decodeURIComponent(x.slice(i+1))]}));
}
function setCookie(res,name,value,maxAge) {
  const secure=process.env.NODE_ENV==="production"?"; Secure":"";
  const entry=name+"="+encodeURIComponent(value)+"; Path=/; HttpOnly; SameSite=Lax; Max-Age="+maxAge+secure;
  const prior=res.getHeader("Set-Cookie");
  res.setHeader("Set-Cookie",prior?(Array.isArray(prior)?prior.concat(entry):[prior,entry]):entry);
}
function clearCookie(res,name) { setCookie(res,name,"",0); }
function encrypt(payload,secret) {
  const key=crypto.createHash("sha256").update(secret).digest();
  const iv=crypto.randomBytes(12), cipher=crypto.createCipheriv("aes-256-gcm",key,iv);
  const data=Buffer.concat([cipher.update(JSON.stringify(payload),"utf8"),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),data]).toString("base64url");
}
function decrypt(value,secret) {
  try {
    const b=Buffer.from(value,"base64url"); if(b.length<29)return null;
    const key=crypto.createHash("sha256").update(secret).digest();
    const decipher=crypto.createDecipheriv("aes-256-gcm",key,b.subarray(0,12));
    decipher.setAuthTag(b.subarray(12,28));
    const raw=Buffer.concat([decipher.update(b.subarray(28)),decipher.final()]).toString("utf8");
    const data=JSON.parse(raw); return data.exp>Date.now()?data:null;
  } catch(e) { return null; }
}
function getSession(req) {
  const c=parseCookies(req)[COOKIE]; if(!c)return null;
  const cfg=config(); const s=decrypt(c,cfg.secret);
  return s&&s.username.toLowerCase()===cfg.admin?s:null;
}
function json(res,status,data) { res.statusCode=status;res.setHeader("Content-Type","application/json; charset=utf-8");res.setHeader("Cache-Control","no-store");res.end(JSON.stringify(data)); }
async function github(path,token,options={}) {
  const r=await fetch("https://api.github.com"+path,{...options,headers:{"Accept":"application/vnd.github+json","Authorization":"Bearer "+token,"X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json",...(options.headers||{})}});
  const data=await r.json().catch(()=>({}));
  if(!r.ok) { const e=new Error(data.message||"GitHub API error");e.status=r.status;throw e; }
  return data;
}
async function readBody(req,limit=1500000) {
  if(req.body!==undefined && req.body!==null) {
    if(typeof req.body==="string") return JSON.parse(req.body||"{}");
    if(typeof req.body==="object") return req.body;
  }
  let raw="";
  for await(const chunk of req) { raw+=chunk; if(raw.length>limit) { const e=new Error("Permintaan terlalu besar.");e.status=413;throw e; } }
  return JSON.parse(raw||"{}");
}
function safeSlug(value) {
  return String(value||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,90);
}
function yamlQuote(v) { return JSON.stringify(String(v||"")); }
function markdown(data) {
  return ["---","title: "+yamlQuote(data.title),"slug: "+yamlQuote(data.slug),"category: "+yamlQuote(data.category),"date: "+yamlQuote(data.date),"author: "+yamlQuote(data.author),"editor: "+yamlQuote(data.editor),"excerpt: "+yamlQuote(data.excerpt),"image: "+yamlQuote(data.image),"imageAlt: "+yamlQuote(data.imageAlt),"imageCaption: "+yamlQuote(data.imageCaption),"seoTitle: "+yamlQuote(data.seoTitle),"seoDescription: "+yamlQuote(data.seoDescription),"keywords: "+yamlQuote(data.keywords),"status: "+(data.status==="Terbit"?"Terbit":"Draft"),"---","",String(data.body||"").trim(),""].join("\n");
}
function parseMarkdown(src,name) {
  const m=src.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?([\s\S]*)$/);
  const meta={};
  if(m) {
    const lines=m[1].split(/\r?\n/);
    for(let i=0;i<lines.length;i++) {
      const x=lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
      if(!x) continue;
      const key=x[1]; let value=x[2].trim();
      if(value===">-"||value===">"||value==="|"||value==="|-") {
        const parts=[];
        while(i+1<lines.length && /^\s+/.test(lines[i+1])) { i++; if(lines[i].trim()) parts.push(lines[i].trim()); }
        meta[key]=parts.join(value[0]===">"?" ":"\n");
      } else {
        try { meta[key]=JSON.parse(value); }
        catch(e) { meta[key]=value.replace(/^["']|["']$/g,""); }
      }
    }
  }
  return {title:meta.title||name,slug:meta.slug||name.replace(/\.md$/,""),category:meta.category||"Morotai",date:meta.date||"",author:meta.author||"Redaksi KabarPasifik",editor:meta.editor||"",excerpt:meta.excerpt||"",image:meta.image||"",imageAlt:meta.imageAlt||"",imageCaption:meta.imageCaption||"",seoTitle:meta.seoTitle||"",seoDescription:meta.seoDescription||"",keywords:meta.keywords||"",status:meta.status||"Draft",body:m?m[2]:""};
}
module.exports={OWNER,REPO,BRANCH,COOKIE,config,parseCookies,setCookie,clearCookie,encrypt,decrypt,getSession,json,github,readBody,safeSlug,markdown,parseMarkdown};