const {OWNER,REPO,BRANCH,parseMarkdown}=require("../lib/admin");
const db=require("../lib/database");

const pages=["/","/berita.html","/arsip.html","/tentang-kami.html","/kontak.html","/susunan-redaksi.html","/pedoman-media-siber.html","/hak-jawab-koreksi.html","/kebijakan-privasi.html","/syarat-ketentuan.html","/disclaimer.html","/kirim-berita.html"];
const xml=value=>String(value||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");

module.exports=async function(req,res){
 if(req.method!=="GET"){res.setHeader("Allow","GET");res.statusCode=405;return res.end("Method not allowed");}
 const configuredSite=String(process.env.SITE_URL||"").trim();
 let origin="https://pasifikpost.vercel.app";
 if(configuredSite){try{const parsed=new URL(configuredSite);if(parsed.protocol==="https:")origin=parsed.origin;}catch(e){}}
 else {const host=String(req.headers["x-forwarded-host"]||req.headers.host||"").split(",")[0].trim().toLowerCase();if(/^(?:[a-z0-9-]+\.)+vercel\.app$/.test(host))origin="https://"+host;}
 try{
  if(db.configured()){
   const articles=await db.listArticles(true);
   const articleUrls=articles.filter(a=>a.slug).map(a=>'<url><loc>'+xml(origin+"/berita.html?slug="+encodeURIComponent(a.slug))+'</loc>'+(a.date?'<lastmod>'+xml(a.date)+'</lastmod>':"")+'</url>');
   const staticUrls=pages.map(path=>'<url><loc>'+xml(origin+path)+'</loc></url>');
   res.statusCode=200;res.setHeader("Content-Type","application/xml; charset=utf-8");
   res.setHeader("Cache-Control","public, max-age=0, s-maxage=300, stale-while-revalidate=900");
   return res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+staticUrls.join("")+articleUrls.join("")+'</urlset>');
  }
  const token=process.env.GITHUB_CONTENT_TOKEN||"";
  const headers={"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};
  if(token)headers.Authorization="Bearer "+token;
  const base="https://api.github.com/repos/"+OWNER+"/"+REPO+"/contents/content/berita";
  const response=await fetch(base+"?ref="+encodeURIComponent(BRANCH),{headers});
  if(!response.ok)throw new Error("Unable to read article list");
  const files=await response.json();
  if(!Array.isArray(files))throw new Error("Invalid article list");
  const markdownFiles=files.filter(file=>file.type==="file"&&/\.md$/i.test(file.name));
  const results=await Promise.all(markdownFiles.map(async file=>{
   const itemResponse=await fetch(base+"/"+encodeURIComponent(file.name)+"?ref="+encodeURIComponent(BRANCH),{headers});
   if(!itemResponse.ok)return null;
   const item=await itemResponse.json();
   if(!item.content||item.encoding!=="base64")return null;
   const source=Buffer.from(item.content.replace(/\s/g,""),"base64").toString("utf8");
   return parseMarkdown(source,file.name);
  }));
  const articles=results.filter(a=>a&&String(a.status||"").toLowerCase()==="terbit"&&a.slug)
   .map(a=>'<url><loc>'+xml(origin+"/berita.html?slug="+encodeURIComponent(a.slug))+'</loc>'+(a.date?'<lastmod>'+xml(a.date)+'</lastmod>':'')+'</url>');
  const staticUrls=pages.map(path=>'<url><loc>'+xml(origin+path)+'</loc></url>');
  res.statusCode=200;
  res.setHeader("Content-Type","application/xml; charset=utf-8");
  res.setHeader("Cache-Control","public, max-age=0, s-maxage=300, stale-while-revalidate=900");
  return res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+staticUrls.join("")+articles.join("")+'</urlset>');
 }catch(error){
  res.statusCode=502;res.setHeader("Content-Type","text/plain; charset=utf-8");res.setHeader("Cache-Control","no-store");
  return res.end("Sitemap sementara tidak dapat dibuat.");
 }
};
