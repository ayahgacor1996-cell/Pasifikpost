const {getSession,json,readBody,safeSlug}=require("../lib/admin");
const db=require("../lib/database");

module.exports=async function(req,res){
 try{
  const session=getSession(req);
  if(!session)return json(res,401,{error:"Silakan masuk kembali."});
  if(req.method!=="POST")return json(res,405,{error:"Metode tidak diizinkan."});
  if(!db.configured())return json(res,503,{error:"Penyimpanan foto CERNA belum siap. Aktifkan Supabase terlebih dahulu. Foto tidak akan disimpan ke GitHub."});

  const data=await readBody(req,4300000);
  const name=String(data.name||"foto").split(/[\\/]/).pop();
  const match=name.match(/\\.(jpe?g|png|webp)$/i);
  if(!match)return json(res,400,{error:"Gunakan foto JPG, PNG, atau WebP."});
  const b64=String(data.base64||"").replace(/^data:image\\/[a-zA-Z0-9.+-]+;base64,/,"");
  if(!b64||b64.length>4100000)return json(res,400,{error:"Data foto tidak valid atau terlalu besar."});
  const ext=match[1].toLowerCase().replace("jpeg","jpg");
  const file=safeSlug(name.replace(/\\.[^.]+$/,""))+"-"+Date.now()+"."+ext;
  const mime=ext==="jpg"?"image/jpeg":"image/"+ext;
  const url=await db.uploadImage(file,mime,b64);
  return json(res,200,{ok:true,url,storage:"supabase"});
 }catch(e){
  return json(res,e.status||500,{error:e.message||"Gagal mengunggah foto."});
 }
};
