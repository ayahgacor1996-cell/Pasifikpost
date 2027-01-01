const {config,json,parseCookies,setCookie}=require("../../lib/admin");
const crypto=require("crypto");
module.exports=async function(req,res){
 if(req.method!=="GET")return json(res,405,{error:"Metode tidak diizinkan."});
 try{
  const c=config(),state=crypto.randomBytes(24).toString("hex");
  setCookie(res,"pasifikpost_oauth_state",state,600);
  const callback="https://pasifikpost.vercel.app/api/auth/callback";
  const url=new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id",c.clientId);url.searchParams.set("redirect_uri",callback);
  url.searchParams.set("scope","public_repo");url.searchParams.set("state",state);
  res.statusCode=302;res.setHeader("Location",url.toString());res.end();
 }catch(e){json(res,500,{error:"Login belum siap. Periksa konfigurasi admin di Vercel."});}
};