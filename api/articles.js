const {OWNER,REPO,BRANCH,getSession,json,github,readBody,safeSlug,markdown,parseMarkdown}=require("../lib/admin");
const db=require("../lib/database");
module.exports=async function(req,res){
 try{
  const session=getSession(req);if(!session)return json(res,401,{error:"Silakan masuk kembali."});
  if(db.configured()){
   if(req.method==="GET")return json(res,200,{articles:await db.listArticles(false)});
   if(req.method==="POST"){
    const data=await readBody(req,1500000);
    const title=String(data.title||"").trim(),body=String(data.body||"").trim();
    if(!title||!body)return json(res,400,{error:"Judul dan isi berita wajib diisi."});
    const slug=safeSlug(data.slug||title);if(!slug)return json(res,400,{error:"Tautan berita tidak valid."});
    const article={title,slug,category:String(data.category||"Morotai"),date:String(data.date||new Date().toISOString().slice(0,10)),author:String(data.author||"Redaksi KabarPasifik"),editor:String(data.editor||""),excerpt:String(data.excerpt||""),image:String(data.image||""),imageAlt:String(data.imageAlt||""),imageCaption:String(data.imageCaption||""),seoTitle:String(data.seoTitle||""),seoDescription:String(data.seoDescription||""),keywords:String(data.keywords||""),status:data.status==="Terbit"?"Terbit":"Draft",body};
    const saved=await db.saveArticle(article);
    return json(res,200,{ok:true,slug:saved.slug,status:saved.status,storage:"supabase"});
   }
   return json(res,405,{error:"Metode tidak diizinkan."});
  }
  const base="/repos/"+OWNER+"/"+REPO+"/contents/content/berita";
  if(req.method==="GET"){
   const files=await github(base+"?ref="+encodeURIComponent(BRANCH),session.token);
   const items=await Promise.all(files.filter(f=>f.type==="file"&&f.name.endsWith(".md")).map(async f=>{
    const item=await github(base+"/"+encodeURIComponent(f.name)+"?ref="+encodeURIComponent(BRANCH),session.token);
    const raw=Buffer.from(item.content.replace(/\n/g,""),"base64").toString("utf8");
    const a=parseMarkdown(raw,f.name);return {...a,sha:item.sha,filename:f.name};
   }));
   items.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
   return json(res,200,{articles:items});
  }
  if(req.method==="POST"){
   const data=await readBody(req,1500000);
   const title=String(data.title||"").trim(),body=String(data.body||"").trim();
   if(!title||!body)return json(res,400,{error:"Judul dan isi berita wajib diisi."});
   const slug=safeSlug(data.slug||title);if(!slug)return json(res,400,{error:"Tautan berita tidak valid."});
   const status=data.status==="Terbit"?"Terbit":"Draft";
   const article={title,slug,category:String(data.category||"Morotai"),date:String(data.date||new Date().toISOString().slice(0,10)),author:String(data.author||"Redaksi KabarPasifik"),editor:String(data.editor||""),excerpt:String(data.excerpt||""),image:String(data.image||""),imageAlt:String(data.imageAlt||""),imageCaption:String(data.imageCaption||""),seoTitle:String(data.seoTitle||""),seoDescription:String(data.seoDescription||""),keywords:String(data.keywords||""),status,body};
   const filename=slug+".md";let sha=data.sha||null;
   if(!sha){try{const old=await github(base+"/"+encodeURIComponent(filename)+"?ref="+encodeURIComponent(BRANCH),session.token);sha=old.sha;}catch(e){if(e.status!==404)throw e;}}
   const payload={message:(sha?"Perbarui":"Tambah")+" berita: "+title,content:Buffer.from(markdown(article),"utf8").toString("base64"),branch:BRANCH};if(sha)payload.sha=sha;
   const saved=await github(base+"/"+encodeURIComponent(filename),session.token,{method:"PUT",body:JSON.stringify(payload)});
   return json(res,200,{ok:true,slug,filename,commit:saved.commit&&saved.commit.sha,status});
  }
  return json(res,405,{error:"Metode tidak diizinkan."});
 }catch(e){return json(res,e.status||500,{error:e.message||"Terjadi kesalahan server."});}
};