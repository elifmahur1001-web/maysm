import {NextResponse} from 'next/server';
export const maxDuration=30;
export async function POST(req:Request){
const key=process.env.GEMINI_API_KEY;
if(!key)return NextResponse.json({error:'AI bağlantısı yapılandırılmamış.'},{status:503});
try{
const raw=await req.text();if(raw.length>18000)return NextResponse.json({error:'Mesaj çok uzun.'},{status:400});
const body=JSON.parse(raw);
if(!Array.isArray(body.messages)||!body.messages.length||body.messages.length>12)return NextResponse.json({error:'Geçersiz mesaj.'},{status:400});
const messages=body.messages as {role:string,text:string}[];
if(messages.some(m=>!m||!['user','model'].includes(m.role)||typeof m.text!=='string'||m.text.length>2000)||messages.at(-1)?.role!=='user')return NextResponse.json({error:'Geçersiz mesaj.'},{status:400});
const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:AbortSignal.timeout(24000),body:JSON.stringify({systemInstruction:{parts:[{text:'Sen MEDAS AI, Türkçe konuşan genel sağlık eğitimi asistanısın. Açık ve anlaşılır yanıt ver. Tanı koyma, kişisel reçete veya doz önerme. Acil tehlikede 112 öner. Belirsizlikleri belirt. Gerçek hasta veya gizli askerî bilgi isteme. Kaynak uydurma; canlı kaynak taraması yapmadığını belirt. Gerektiğinde sağlık uzmanına yönlendir.'}]},contents:messages.map(m=>({role:m.role,parts:[{text:m.text}]})),generationConfig:{maxOutputTokens:1600,temperature:0.4}})});
if(!r.ok)return NextResponse.json({error:r.status===429?'Kullanım kotası doldu. Daha sonra deneyin.':'Gemini bağlantısı başarısız. ('+r.status+')'},{status:503});
const d=await r.json();const answer=d.candidates?.[0]?.content?.parts?.filter((p:{thought?:boolean})=>!p.thought).map((p:{text?:string})=>p.text||'').join('');
if(!answer)return NextResponse.json({error:'Yanıt alınamadı.'},{status:502});
return NextResponse.json({answer});
}catch{return NextResponse.json({error:'AI bağlantısı şu anda kullanılamıyor.'},{status:503});}
}
