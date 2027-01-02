const {getSession,json,readBody,safeSlug}=require("../lib/admin");
const db=require("../lib/database");

module.exports=async function(req,res){
 try{
  const session=getSession(req);
  if(!session)return json(res,401,{error:"Silakan masuk kembali."});
  if(!db.configured())return json(res,503,{error:"Penyimpanan CERNA belum siap. Hubungi administrator untuk mengaktifkan Supabase. Tidak ada berita atau Draft yang disimpan ke GitHub."});

  if(req.method==="GET"){
   return json(res,200,{articles:await db.listArticles(false),storage:"supabase"});
  }
  if(req.method==="POST"){
   const data=await readBody(req,1500000);
   const title=String(data.title||"").trim(),body=String(data.body||"").trim();
   if(!title||!body)return json(res,400,{error:"Judul dan isi berita wajib diisi."});
   const slug=safeSlug(data.slug||title);
   if(!slug)return json(res,400,{error:"Tautan berita tidak valid."});
   const article={
    title,slug,category:String(data.category||"Morotai"),
    date:String(data.date||new Date().toISOString().slice(0,10)),
    author:String(data.author||"Redaksi CERNA"),editor:String(data.editor||""),
    excerpt:String(data.excerpt||""),image:String(data.image||""),
    imageAlt:String(data.imageAlt||""),imageCaption:String(data.imageCaption||""),
    seoTitle:String(data.seoTitle||""),seoDescription:String(data.seoDescription||""),
    keywords:String(data.keywords||""),status:data.status==="Terbit"?"Terbit":"Draft",body
   };
   const saved=await db.saveArticle(article);
   return json(res,200,{ok:true,slug:saved.slug,status:saved.status,storage:"supabase"});
  }
  return json(res,405,{error:"Metode tidak diizinkan."});
 }catch(e){
  return json(res,e.status||500,{error:e.message||"Terjadi kesalahan server."});
 }
};
