const {config,json,parseCookies,setCookie,clearCookie,encrypt}=require("../../lib/admin");
module.exports=async function(req,res){
 if(req.method!=="GET")return json(res,405,{error:"Metode tidak diizinkan."});
 try{
  const c=config(),u=new URL(req.url,"https://pasifikpost.vercel.app"),code=u.searchParams.get("code"),state=u.searchParams.get("state");
  const cookies=parseCookies(req),expected=cookies.pasifikpost_oauth_state;
  clearCookie(res,"pasifikpost_oauth_state");
  if(!code||!state||!expected||state!==expected){
   console.error("PASIFIKPOST OAuth: state/cookie validation failed", {hasCode:!!code,hasState:!!state,hasCookie:!!expected,matched:!!(state&&expected&&state===expected)});
   res.statusCode=302;res.setHeader("Location","/admin/?error=state");return res.end();
  }
  const tokenRes=await fetch("https://github.com/login/oauth/access_token",{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/json"},body:JSON.stringify({client_id:c.clientId,client_secret:c.clientSecret,code,redirect_uri:"https://pasifikpost.vercel.app/api/auth/callback"})});
  const tokenData=await tokenRes.json().catch(()=>({}));
  if(!tokenRes.ok||!tokenData.access_token){
   console.error("PASIFIKPOST OAuth: token exchange failed", {httpStatus:tokenRes.status,oauthError:tokenData.error||"unknown",description:tokenData.error_description||"none"});
   res.statusCode=302;res.setHeader("Location","/admin/?error=token");return res.end();
  }
  const userRes=await fetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+tokenData.access_token,Accept:"application/vnd.github+json"}});
  const user=await userRes.json().catch(()=>({}));
  if(!userRes.ok||!user.login){
   console.error("PASIFIKPOST OAuth: GitHub user lookup failed", {httpStatus:userRes.status,message:user.message||"unknown"});
   res.statusCode=302;res.setHeader("Location","/admin/?error=user");return res.end();
  }
  if(user.login.toLowerCase()!==c.admin){
   console.error("PASIFIKPOST OAuth: unauthorized GitHub account", {login:user.login});
   res.statusCode=302;res.setHeader("Location","/admin/?error=unauthorized");return res.end();
  }
  const value=encrypt({username:user.login,token:tokenData.access_token,exp:Date.now()+8*60*60*1000},c.secret);
  setCookie(res,"pasifikpost_admin",value,8*60*60);
  res.statusCode=302;res.setHeader("Location","/admin/");res.end();
 }catch(e){
  console.error("PASIFIKPOST OAuth callback error:",e&&e.message?e.message:"unknown error");
  res.statusCode=302;res.setHeader("Location","/admin/?error=setup");res.end();
 }
};
