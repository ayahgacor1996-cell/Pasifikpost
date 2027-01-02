const SITE_NAME="KabarPasifik";
function escapeHtml(value){
  return String(value||"").replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
module.exports=async function(req,res){
  if(req.method!=="GET"){
    res.setHeader("Allow","GET");
    res.statusCode=405;
    return res.end("Metode tidak diizinkan.");
  }
  const slug=String(req.query&&req.query.slug||"").trim();
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)){
    res.statusCode=400;
    return res.end("Tautan berita tidak valid.");
  }
  const host=String(req.headers.host||"").replace(/[^a-z0-9.:-]/gi,"");
  if(!host){
    res.statusCode=400;
    return res.end("Alamat situs tidak valid.");
  }
  const proto=String(req.headers["x-forwarded-proto"]||"https").split(",")[0].trim()==="http"?"http":"https";
  const origin=proto+"://"+host;
  try{
    const response=await fetch(origin+"/api/public-articles",{headers:{"Accept":"application/json"}});
    if(!response.ok)throw new Error("Daftar berita tidak tersedia.");
    const articles=await response.json();
    const article=Array.isArray(articles)?articles.find(item=>item&&item.slug===slug&&String(item.status||"").toLowerCase()==="terbit"):null;
    if(!article){
      res.statusCode=404;
      res.setHeader("Content-Type","text/html; charset=utf-8");
      return res.end("<!doctype html><html lang=\"id\"><meta charset=\"utf-8\"><title>Berita tidak ditemukan - KabarPasifik</title><body><p>Berita tidak ditemukan atau belum diterbitkan.</p><p><a href=\"/berita.html\">Kembali ke KabarPasifik</a></p></body></html>");
    }
    const title=String(article.seoTitle||article.title||"Berita KabarPasifik").trim();
    const description=String(article.seoDescription||article.excerpt||"Berita terbaru dari KabarPasifik.").trim();
    const image=article.image?new URL(article.image,origin).href:"";
    const articleUrl=origin+"/b/"+encodeURIComponent(article.slug);
    const redirectUrl=origin+"/berita.html?slug="+encodeURIComponent(article.slug);
    const meta=[
      '<meta property="og:site_name" content="'+escapeHtml(SITE_NAME)+'">',
      '<meta property="og:type" content="article">',
      '<meta property="og:title" content="'+escapeHtml(title)+'">',
      '<meta property="og:description" content="'+escapeHtml(description)+'">',
      '<meta property="og:url" content="'+escapeHtml(articleUrl)+'">',
      '<meta name="twitter:card" content="'+(image?"summary_large_image":"summary")+'">',
      '<meta name="twitter:title" content="'+escapeHtml(title)+'">',
      '<meta name="twitter:description" content="'+escapeHtml(description)+'">'
    ];
    if(image){
      meta.push('<meta property="og:image" content="'+escapeHtml(image)+'">');
      meta.push('<meta property="og:image:secure_url" content="'+escapeHtml(image)+'">');
      meta.push('<meta property="og:image:alt" content="'+escapeHtml(article.imageAlt||title)+'">');
      meta.push('<meta name="twitter:image" content="'+escapeHtml(image)+'">');
    }
    res.statusCode=200;
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.setHeader("Cache-Control","public, max-age=0, s-maxage=60, stale-while-revalidate=300");
    return res.end('<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(title)+' - KabarPasifik</title><meta name="description" content="'+escapeHtml(description)+'"><meta name="robots" content="index,follow,max-image-preview:large">'+meta.join("")+'<link rel="canonical" href="'+escapeHtml(articleUrl)+'"></head><body><p>Membuka berita KabarPasifik… <a href="'+escapeHtml(redirectUrl)+'">Lanjutkan membaca</a>.</p><script>window.location.replace('+JSON.stringify(redirectUrl)+')</script></body></html>');
  }catch(error){
    res.statusCode=502;
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.setHeader("Cache-Control","no-store");
    return res.end("<!doctype html><html lang=\"id\"><meta charset=\"utf-8\"><title>KabarPasifik</title><body><p>Pratinjau berita belum dapat dimuat. Silakan buka <a href=\"/berita.html\">KabarPasifik</a>.</p></body></html>");
  }
};
