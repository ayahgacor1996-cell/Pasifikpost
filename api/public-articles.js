const {OWNER,REPO,BRANCH,parseMarkdown}=require("../lib/admin");
const db=require("../lib/database");

module.exports=async function(req,res){
  if(req.method!=="GET"){
    res.setHeader("Allow","GET");
    res.statusCode=405;
    return res.end("Metode tidak diizinkan.");
  }

  if(db.configured()){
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
  }

  const token=process.env.GITHUB_CONTENT_TOKEN||"";
  const headers={
    "Accept":"application/vnd.github+json",
    "X-GitHub-Api-Version":"2022-11-28"
  };
  if(token)headers.Authorization="Bearer "+token;

  const base="https://api.github.com/repos/"+OWNER+"/"+REPO+"/contents/content/berita";
  const request=async function(url){
    const response=await fetch(url,{headers});
    const data=await response.json().catch(()=>({}));
    if(!response.ok){
      const error=new Error(data.message||"Konten berita belum dapat dimuat.");
      error.status=response.status;
      throw error;
    }
    return data;
  };

  try{
    const files=await request(base+"?ref="+encodeURIComponent(BRANCH));
    if(!Array.isArray(files))throw new Error("Daftar berita tidak valid.");

    const markdownFiles=files.filter(file=>file.type==="file"&&/\.md$/i.test(file.name));
    const results=await Promise.all(markdownFiles.map(async file=>{
      const item=await request(base+"/"+encodeURIComponent(file.name)+"?ref="+encodeURIComponent(BRANCH));
      if(!item.content||item.encoding!=="base64")return null;
      const source=Buffer.from(item.content.replace(/\s/g,""),"base64").toString("utf8");
      const article=parseMarkdown(source,file.name);
      if(String(article.category||"").toLowerCase()==="advetorial")article.category="Advertorial";
      return article;
    }));

    const published=results.filter(article=>article&&String(article.status||"").toLowerCase()==="terbit"&&article.title)
      .sort((a,b)=>String(b.date).localeCompare(String(a.date)));

    res.statusCode=200;
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.setHeader("Cache-Control","public, max-age=0, s-maxage=60, stale-while-revalidate=300");
    return res.end(JSON.stringify(published));
  }catch(error){
    res.statusCode=error.status===404?404:502;
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.setHeader("Cache-Control","no-store");
    return res.end(JSON.stringify({error:"Berita belum dapat dimuat. Periksa konfigurasi akses konten di Vercel."}));
  }
};
