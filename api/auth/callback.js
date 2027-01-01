const {config,json,parseCookies,setCookie,clearCookie,encrypt}=require("../../lib/admin");
module.exports=async function(req,res){
 if(req.method!=="GET")return json(res,405,{error:"Metode tidak diizinkan."});
 try{
  const c=config(),u=new URL(req.url,"https://pasifikpost.vercel.app"),code=u.searchParams.get("code"),state=u.searchParams.get("state");
  const cookies=parseCookies(req),expected=cookies.pasifikpost_oauth_state;
  clearCookie(res,"pasifikpost_oauth_state");
  if(!code||!state||!expected||state!==expected){res.statusCode=302;res.setHeader("Location","/admin/?error=state");return res.end();}
  const tokenRes=await fetch("https://github.com/login/oauth/access_token",{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/json"},body:JSON.stringify({client_id:c.clientId,client_secret:c.clientSecret,code,redirect_uri:"https://pasifikpost.vercel.app/api/auth/callback"})});
  const tokenData=await tokenRes.json();
  if(!tokenData.access_token)throw new Error("OAuth token gagal diperoleh");
  const userRes=await fetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+tokenData.access_token,Accept:"application/vnd.github+json"}});
  const user=await userRes.json();
  if(!user.login||user.login.toLowerCase()!==c.admin){res.statusCode=302;res.setHeader("Location","/admin/?error=unauthorized");return res.end();}
  const value=encrypt({username:user.login,token:tokenData.access_token,exp:Date.now()+8*60*60*1000},c.secret);
  setCookie(res,"pasifikpost_admin",value,8*60*60);
  res.statusCode=302;res.setHeader("Location","/admin/");res.end();
 }catch(e){res.statusCode=302;res.setHeader("Location","/admin/?error=setup");res.end();}
};