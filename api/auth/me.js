const {getSession,json}=require("../../lib/admin");
module.exports=async function(req,res){
 if(req.method!=="GET")return json(res,405,{error:"Metode tidak diizinkan."});
 try{const s=getSession(req);if(!s)return json(res,401,{authenticated:false});return json(res,200,{authenticated:true,username:s.username});}
 catch(e){return json(res,503,{error:"Konfigurasi admin belum lengkap."});}
};