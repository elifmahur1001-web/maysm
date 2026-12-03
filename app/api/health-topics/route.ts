import {NextResponse} from 'next/server';
export const dynamic='force-dynamic';
export async function GET(req:Request){
const q=new URL(req.url).searchParams.get('q')?.trim()||'';
if(q.length<2||q.length>100)return NextResponse.json({error:'2–100 karakterlik konu girin.'},{status:400});
try{
const u=new URL('https://wsearch.nlm.nih.gov/ws/query');u.searchParams.set('db','healthTopics');u.searchParams.set('term',q);u.searchParams.set('retmax','12');
const r=await fetch(u,{signal:AbortSignal.timeout(10000),cache:'no-store'});if(!r.ok)throw Error();
const xml=await r.text();
const clean=(s:string)=>s.replace(/<[^>]*>/g,'').replace(/&lt;[^]*?&gt;/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const items=Array.from(xml.matchAll(/<document\b([^>]*)>([\s\S]*?)<\/document>/g)).map(m=>{const url=m[1].match(/url="([^"]+)"/)?.[1]||'';const title=m[2].match(/<content name="title">([\s\S]*?)<\/content>/)?.[1]||'';return {url,title:clean(title)};}).filter(x=>x.title&&x.url.startsWith('https://medlineplus.gov/'));
return NextResponse.json({items,source:'MedlinePlus'});
}catch{return NextResponse.json({error:'Kaynak bağlantısı kurulamadı.'},{status:503});}
}
