import {NextResponse} from 'next/server';
export async function GET(req:Request){
const q=new URL(req.url).searchParams.get('q')?.trim()||'';
if(q.length<2||q.length>100)return NextResponse.json({error:'2–100 karakterlik konu girin.'},{status:400});
try{
const u=new URL('https://acilci.net/wp-json/wp/v2/search');u.searchParams.set('search',q);u.searchParams.set('per_page','8');u.searchParams.set('subtype','post');
const r=await fetch(u,{signal:AbortSignal.timeout(8000),redirect:'error',next:{revalidate:600}});
if(!r.ok)return NextResponse.json({error:'Kaynak araması şu anda kullanılamıyor.'},{status:502});
const d=await r.json();if(!Array.isArray(d))throw Error();
const items=d.filter(x=>typeof x.title==='string'&&typeof x.url==='string'&&x.url.startsWith('https://acilci.net/')).slice(0,8).map(x=>({title:x.title.slice(0,250),url:x.url,excerpt:''}));
return NextResponse.json({items});
}catch{return NextResponse.json({error:'Kaynak bağlantısı doğrulanamadı.'},{status:502});}
}