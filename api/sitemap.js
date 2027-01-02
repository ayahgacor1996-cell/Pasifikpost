const db=require("../lib/database");

const pages=["/","/berita.html","/arsip.html","/tentang-kami.html","/kontak.html","/susunan-redaksi.html","/pedoman-media-siber.html","/hak-jawab-koreksi.html","/kebijakan-privasi.html","/syarat-ketentuan.html","/disclaimer.html","/kirim-berita.html"];
const xml=value=>String(value||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");

module.exports=async function(req,res){
 if(req.method!=="GET"){res.setHeader("Allow","GET");res.statusCode=405;return res.end("Method not allowed");}
 const configuredSite=String(process.env.SITE_URL||"").trim();
 let origin="";
 if(configuredSite){try{const parsed=new URL(configuredSite);if(parsed.protocol==="https:")origin=parsed.origin;}catch(e){}}
 if(!origin){const host=String(req.headers["x-forwarded-host"]||req.headers.host||"").split(",")[0].trim().toLowerCase();if(/^(?:[a-z0-9-]+\\.)+vercel\\.app$/.test(host))origin="https://"+host;}
 if(!origin){res.statusCode=503;res.setHeader("Content-Type","text/plain; charset=utf-8");res.setHeader("Cache-Control","no-store");return res.end("SITE_URL belum dikonfigurasi.");}
 if(!db.configured()){res.statusCode=503;res.setHeader("Content-Type","text/plain; charset=utf-8");res.setHeader("Cache-Control","no-store");return res.end("Database Supabase belum dikonfigurasi.");}
 try{
  const articles=await db.listArticles(true);
  const articleUrls=articles.filter(a=>a.slug).map(a=>'<url><loc>'+xml(origin+"/berita.html?slug="+encodeURIComponent(a.slug))+'</loc>'+(a.date?'<lastmod>'+xml(a.date)+'</lastmod>':"")+'</url>');
  const staticUrls=pages.map(path=>'<url><loc>'+xml(origin+path)+'</loc></url>');
  res.statusCode=200;res.setHeader("Content-Type","application/xml; charset=utf-8");
  res.setHeader("Cache-Control","public, max-age=0, s-maxage=300, stale-while-revalidate=900");
  return res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+staticUrls.join("")+articleUrls.join("")+'</urlset>');
 }catch(error){
  res.statusCode=502;res.setHeader("Content-Type","text/plain; charset=utf-8");res.setHeader("Cache-Control","no-store");
  return res.end("Sitemap sementara tidak dapat dibuat.");
 }
};
