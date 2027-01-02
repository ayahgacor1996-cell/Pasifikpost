const {getSession,json}=require("../lib/admin");
const db=require("../lib/database");
module.exports=async function(req,res){
 try{
  if(req.method!=="POST")return json(res,405,{error:"Metode tidak diizinkan."});
  const session=getSession(req);if(!session)return json(res,401,{error:"Silakan masuk kembali."});
  if(!db.configured())return json(res,503,{error:"Database belum dikonfigurasi di Vercel."});
  const result=await db.migrateFromGitHub(session.token);
  return json(res,200,{ok:true,...result,message:result.migrated+" berita dan "+result.imagesMigrated+" foto berhasil dipindahkan ke Supabase."});
 }catch(e){return json(res,e.status||500,{error:e.message||"Migrasi berita lama gagal."});}
};
