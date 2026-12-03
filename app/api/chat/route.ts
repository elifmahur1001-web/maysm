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
const list=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',{headers:{'x-goog-api-key':key},signal:AbortSignal.timeout(8000),cache:'no-store'});
if(!list.ok)return NextResponse.json({error:'Gemini model listesine erişilemedi ('+list.status+').'},{status:503});
const catalog=await list.json();
const models=(catalog.models||[]) as {name:string,supportedGenerationMethods?:string[]}[];
const eligible=models.filter(m=>/^models\/gemini-[\d.]+-flash(?:-lite)?$/.test(m.name)&&m.supportedGenerationMethods?.includes('generateContent'));
const model=eligible.find(m=>m.name==='models/gemini-2.5-flash')||eligible.find(m=>m.name.endsWith('-flash-lite'))||eligible[0];
if(!model)return NextResponse.json({error:'Hesabınızda uygun Gemini Flash modeli bulunamadı.'},{status:503});
const r=await fetch('https://generativelanguage.googleapis.com/v1beta/'+model.name+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:AbortSignal.timeout(24000),body:JSON.stringify({systemInstruction:{parts:[{text:'Sen MEDAS AI, Türkçe konuşan genel sağlık eğitimi asistanısın. Açık ve anlaşılır yanıt ver. Tanı koyma, kişisel reçete veya doz önerme. Acil tehlikede 112 öner. Belirsizlikleri belirt. Gerçek hasta veya gizli askerî bilgi isteme. Kaynak uydurma; canlı kaynak taraması yapmadığını belirt. Gerektiğinde sağlık uzmanına yönlendir.'}]},contents:messages.map(m=>({role:m.role,parts:[{text:m.text}]})),generationConfig:{maxOutputTokens:1600,temperature:0.4}})});
if(!r.ok)return NextResponse.json({error:r.status===429?'Kullanım kotası doldu. Daha sonra deneyin.':'Gemini bağlantısı başarısız. ('+r.status+')'},{status:503});
const d=await r.json();const answer=d.candidates?.[0]?.content?.parts?.filter((p:{thought?:boolean})=>!p.thought).map((p:{text?:string})=>p.text||'').join('');
if(!answer)return NextResponse.json({error:'Yanıt alınamadı.'},{status:502});
return NextResponse.json({answer});
}catch{return NextResponse.json({error:'AI bağlantısı şu anda kullanılamıyor.'},{status:503});}
}
