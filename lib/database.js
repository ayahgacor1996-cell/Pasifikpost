const {OWNER,REPO,BRANCH,parseMarkdown}=require("./admin");

function config(){
 const url=String(process.env.SUPABASE_URL||"").replace(/\\/$/,"");
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY||"";
 if(!url||!key)throw new Error("Database belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di Vercel.");
 return {url,key};
}
function configured(){return !!(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY);}
async function request(path,options={}){
 const c=config();
 const response=await fetch(c.url+"/rest/v1/"+path,{...options,headers:{
  "apikey":c.key,"Authorization":"Bearer "+c.key,"Content-Type":"application/json",
  "Accept":"application/json",...(options.headers||{})
 }});
 const body=await response.text();
 let data=null;try{data=body?JSON.parse(body):null;}catch(e){data=body;}
 if(!response.ok){const error=new Error(data&&data.message||data&&data.error||"Database tidak dapat diakses.");error.status=response.status;throw error;}
 return data;
}
function fromRow(row){
 return {title:row.title,slug:row.slug,category:row.category,date:row.date,author:row.author,editor:row.editor||"",excerpt:row.excerpt||"",image:row.image||"",imageAlt:row.image_alt||"",imageCaption:row.image_caption||"",seoTitle:row.seo_title||"",seoDescription:row.seo_description||"",keywords:row.keywords||"",status:row.status,body:row.body||"",updatedAt:row.updated_at};
}
function toRow(a){
 return {title:a.title,slug:a.slug,category:a.category||"Morotai",date:a.date||new Date().toISOString().slice(0,10),author:a.author||"Redaksi KabarPasifik",editor:a.editor||"",excerpt:a.excerpt||"",image:a.image||"",image_alt:a.imageAlt||"",image_caption:a.imageCaption||"",seo_title:a.seoTitle||"",seo_description:a.seoDescription||"",keywords:a.keywords||"",status:a.status==="Terbit"?"Terbit":"Draft",body:a.body||"",updated_at:new Date().toISOString()};
}
async function listArticles(publishedOnly=false){
 const filter=publishedOnly?"&status=eq.Terbit":"";
 const rows=await request("articles?select=*&order=date.desc,updated_at.desc"+filter);
 return (rows||[]).map(fromRow);
}
async function saveArticle(article){
 const rows=await request("articles?on_conflict=slug",{method:"POST",headers:{"Prefer":"resolution=merge-duplicates,return=representation"},body:JSON.stringify(toRow(article))});
 return fromRow(rows&&rows[0]||toRow(article));
}
async function uploadImage(file,contentType,base64){
 const c=config();const bytes=Buffer.from(base64,"base64");
 const path="kabarpasifik-images/"+file;
 const response=await fetch(c.url+"/storage/v1/object/"+path,{method:"POST",headers:{
  "apikey":c.key,"Authorization":"Bearer "+c.key,"Content-Type":contentType,
  "Cache-Control":"max-age=31536000","x-upsert":"false"
 },body:bytes});
 const body=await response.text();let data={};try{data=body?JSON.parse(body):{};}catch(e){}
 if(!response.ok){const error=new Error(data.message||data.error||"Foto gagal disimpan ke penyimpanan.");error.status=response.status;throw error;}
 return c.url+"/storage/v1/object/public/"+path;
}
async function migrateFromGitHub(token){
 const base="/repos/"+OWNER+"/"+REPO+"/contents/content/berita";
 const headers={"Accept":"application/vnd.github+json","Authorization":"Bearer "+token,"X-GitHub-Api-Version":"2022-11-28"};
 const get=async path=>{const r=await fetch("https://api.github.com"+path,{headers});const d=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(d.message||"Gagal membaca berita lama dari GitHub.");e.status=r.status;throw e;}return d;};
 const files=await get(base+"?ref="+encodeURIComponent(BRANCH));
 if(!Array.isArray(files))throw new Error("Folder berita lama tidak ditemukan.");
 const markdownFiles=files.filter(f=>f.type==="file"&&/\\.md$/i.test(f.name));
 let migrated=0,imagesMigrated=0;
 const imageCache=new Map();
 let uploadFiles=[];
 try{const listed=await get("/repos/"+OWNER+"/"+REPO+"/contents/public/uploads?ref="+encodeURIComponent(BRANCH));if(Array.isArray(listed))uploadFiles=listed.filter(f=>f.type==="file");}catch(e){if(e.status!==404)throw e;}
 for(const file of markdownFiles){
  const item=await get(base+"/"+encodeURIComponent(file.name)+"?ref="+encodeURIComponent(BRANCH));
  if(!item.content||item.encoding!=="base64")continue;
  const raw=Buffer.from(item.content.replace(/\\s/g,""),"base64").toString("utf8");
  const parsed=parseMarkdown(raw,file.name);
  if(parsed.image&&parsed.image.startsWith("/uploads/")){
   const imageName=parsed.image.split("/").pop();
   if(imageCache.has(imageName))parsed.image=imageCache.get(imageName);
   else{
    const oldImage=uploadFiles.find(f=>f.name===imageName);
    if(oldImage){
     const imageData=await get("/repos/"+OWNER+"/"+REPO+"/contents/public/uploads/"+encodeURIComponent(imageName)+"?ref="+encodeURIComponent(BRANCH));
     if(imageData.content&&imageData.encoding==="base64"){
      const ext=(imageName.split(".").pop()||"jpg").toLowerCase();
      const mime=ext==="png"?"image/png":ext==="webp"?"image/webp":"image/jpeg";
      const url=await uploadImage(imageName,mime,imageData.content.replace(/\\s/g,""));
      imageCache.set(imageName,url);parsed.image=url;imagesMigrated++;
     }
    }
   }
  }
  await saveArticle(parsed);migrated++;
 }
 return {migrated,total:markdownFiles.length,imagesMigrated};
}
module.exports={config,configured,request,fromRow,toRow,listArticles,saveArticle,uploadImage,migrateFromGitHub};
