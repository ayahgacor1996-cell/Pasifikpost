const db=require("../lib/database");

module.exports=async function(req,res){
  if(req.method!=="GET"){
    res.setHeader("Allow","GET");
    res.statusCode=405;
    return res.end("Metode tidak diizinkan.");
  }
  if(!db.configured()){
    res.statusCode=503;
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.setHeader("Cache-Control","no-store");
    return res.end(JSON.stringify({error:"Penyimpanan berita CERNA belum tersedia."}));
  }
  try{
    const published=await db.listArticles(true);
    res.statusCode=200;
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.setHeader("Cache-Control","public, max-age=0, s-maxage=60, stale-while-revalidate=300");
    return res.end(JSON.stringify(published));
  }catch(error){
    res.statusCode=502;
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.setHeader("Cache-Control","no-store");
    return res.end(JSON.stringify({error:"Database berita sementara tidak dapat diakses."}));
  }
};
