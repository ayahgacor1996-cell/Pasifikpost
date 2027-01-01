const {json,clearCookie}=require("../../lib/admin");
module.exports=async function(req,res){
 if(req.method!=="POST")return json(res,405,{error:"Metode tidak diizinkan."});
 clearCookie(res,"pasifikpost_admin");res.statusCode=302;res.setHeader("Location","/admin/");res.end();
};