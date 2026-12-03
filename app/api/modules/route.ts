import {NextResponse} from 'next/server';
export const dynamic='force-dynamic';
export async function GET(){
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)return NextResponse.json({error:'Veritabanı yapılandırılmadı'},{status:503});
 try{
 const r=await fetch(url+'/rest/v1/medas_modules?select=id,title&order=id',{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('database');
 const modules=await r.json();
 return NextResponse.json({modules,source:'Supabase'});
 }catch{return NextResponse.json({error:'Veritabanı bağlantısı başarısız'},{status:503});}
}
