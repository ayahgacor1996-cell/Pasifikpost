const {OWNER,REPO,BRANCH,getSession,json,github,safeSlug}=require("./_lib");
module.exports=async function(req,res){
 try{
  const s=getSession(req);if(!s)return json(res,401,{error:"Silakan masuk kembali."});
  if(req.method!=="POST")return json(res,405,{error:"Metode tidak diizinkan."});
  let raw="";for await(const chunk of req){raw+=chunk;if(raw.length>6500000)return json(res,413,{error:"Foto maksimal sekitar 4 MB."});}
  const data=JSON.parse(raw||"{}"),name=String(data.name||"foto").split(/[\\/]/).pop();
  const match=name.match(/\.(jpe?g|png|webp)$/i);if(!match)return json(res,400,{error:"Gunakan foto JPG, PNG, atau WebP."});
  const b64=String(data.base64||"").replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/,"");
  if(!b64||b64.length>5600000)return json(res,400,{error:"Data foto tidak valid atau terlalu besar."});
  const ext=match[1].toLowerCase().replace("jpeg","jpg"),file=safeSlug(name.replace(/\.[^.]+$/,""))+"-"+Date.now()+"."+ext;
  const path="public/uploads/"+file;
  await github("/repos/"+OWNER+"/"+REPO+"/contents/"+path,s.token,{method:"PUT",body:JSON.stringify({message:"Unggah foto berita: "+file,content:b64,branch:BRANCH})});
  return json(res,200,{ok:true,url:"/uploads/"+file});
 }catch(e){return json(res,e.status||500,{error:e.message||"Gagal mengunggah foto."});}
};