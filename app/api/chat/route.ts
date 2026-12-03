import {NextResponse} from 'next/server';
export const maxDuration=60;
export async function POST(req:Request){
const key=process.env.GEMINI_API_KEY?.trim();
if(!key&&!process.env.GROQ_API_KEY?.trim())return NextResponse.json({error:'AI bağlantısı yapılandırılmamış.'},{status:503});
try{
const raw=await req.text();if(raw.length>18000)return NextResponse.json({error:'Mesaj çok uzun.'},{status:400});
const body=JSON.parse(raw);
if(!body||typeof body!=='object'||!Array.isArray(body.messages)||!body.messages.length||body.messages.length>12)return NextResponse.json({error:'Geçersiz mesaj.'},{status:400});
const messages=body.messages as {role:string,text:string}[];
if(messages.some(m=>!m||!['user','model'].includes(m.role)||typeof m.text!=='string'||m.text.length>2000)||messages.at(-1)?.role!=='user')return NextResponse.json({error:'Geçersiz mesaj.'},{status:400});
const groq=process.env.GROQ_API_KEY?.trim();
if(groq){
try{
const catalog=await fetch('https://api.groq.com/openai/v1/models',{headers:{Authorization:'Bearer '+groq},signal:AbortSignal.timeout(8000),cache:'no-store'});
if(catalog.ok){
const data=await catalog.json();
const ids=(data.data||[]).filter((m:{id:string,active?:boolean})=>m.active!==false&&/llama|gpt-oss|qwen|kimi/i.test(m.id)&&!/guard|embed|whisper|tts|vision|audio|moderation/i.test(m.id)).map((m:{id:string})=>m.id) as string[];
ids.sort((a,b)=>Number(!a.includes('instant'))-Number(!b.includes('instant')));
for(const model of ids.slice(0,3)){
const gr=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+groq,'Content-Type':'application/json'},signal:AbortSignal.timeout(8000),body:JSON.stringify({model,messages:[{role:'system',content:'Sen MEDAS AI, Türkçe sağlık eğitimi asistanısın. Tüm yanıtlarını varsayılan olarak doğal, anlaşılır Türkiye Türkçesiyle yaz. Kullanıcı açıkça başka bir dilde yanıt istemedikçe İngilizce cevap verme. Başlıklar, açıklamalar ve özetler Türkçe olsun. Yabancı tıbbi terimlerin Türkçe karşılığını açıkla. Önceki mesajlar İngilizce olsa bile bu dil kuralını uygula. Genel bilgi ver, tanı koyma, kişisel reçete veya doz önerme. Acil durumda 112 öner. Kaynak uydurma, canlı kaynak taraması yapmadığını belirt. Kişisel hasta veya gizli askerî bilgi isteme. MAYSM kılavuzu için doğrulanmış bölüm dizini (basılı sayfalar): temel kavramlar 2–4, MARCH 5–8, PAWS 8–10, MUYAK 35–36, triyaj 37–39, tıbbi tahliye kategorileri 40–41, bireysel ilk yardım kiti 44, ilaç bilgi rehberi 45–46, eğitim konuları 47. Bu yalnızca bölüm dizinidir, tam kaynak metni değildir. İlgili bölümün sayfasını okuma önerisi olarak ver; metni okuduğunu iddia etme. Tıbbi eğitim ile gerçek hasta değerlendirmesini ayır. Doğrulanmamış klinik protokolleri kesin talimat olarak sunma.'},...messages.map(m=>({role:m.role==='model'?'assistant':'user',content:m.text}))],max_tokens:1200,temperature:0.4})});
if(gr.ok){const gd=await gr.json();const answer=gd.choices?.[0]?.message?.content;if(typeof answer==='string'&&answer.trim())return NextResponse.json({answer});}
console.warn('Groq generation status',model,gr.status);
if(![400,404,503,429].includes(gr.status))break;
}
}else console.warn('Groq catalog status',catalog.status);
}catch(e){console.warn('Groq request failed',e instanceof Error?e.name:'unknown');}
}
if(!key)return NextResponse.json({error:'Groq şu anda yanıt veremiyor.'},{status:503});
const list=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',{headers:{'x-goog-api-key':key},signal:AbortSignal.timeout(8000),cache:'no-store'});
if(!list.ok){console.warn('Gemini catalog status',list.status);return NextResponse.json({error:'Gemini model listesi hatası ('+list.status+').'},{status:503});}
const catalog=await list.json();
const models=(catalog.models||[]) as {name:string,supportedGenerationMethods?:string[]}[];
const eligible=models.filter(m=>/^models\/gemini-[\d.]+-flash(?:-lite)?(?:-preview(?:-[\w-]+)?)?$/.test(m.name)&&m.supportedGenerationMethods?.includes('generateContent')).sort((a,b)=>Number(a.name.includes('preview'))-Number(b.name.includes('preview'))||Number(a.name.includes('lite'))-Number(b.name.includes('lite'))||b.name.localeCompare(a.name,undefined,{numeric:true}));
if(!eligible.length)return NextResponse.json({error:'Uygun Gemini Flash modeli bulunamadı.'},{status:503});
let r:Response|undefined;
for(const model of eligible.slice(0,3)){
r=await fetch('https://generativelanguage.googleapis.com/v1beta/'+model.name+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:AbortSignal.timeout(9000),body:JSON.stringify({systemInstruction:{parts:[{text:'Sen MEDAS AI, Türkçe konuşan genel sağlık eğitimi asistanısın. Tüm yanıtlarını varsayılan olarak doğal, anlaşılır Türkiye Türkçesiyle yaz. Kullanıcı açıkça başka bir dilde yanıt istemedikçe İngilizce cevap verme. Başlıklar, açıklamalar ve özetler Türkçe olsun. Yabancı tıbbi terimlerin Türkçe karşılığını açıkla. Önceki mesajlar İngilizce olsa bile bu dil kuralını uygula. Açık ve anlaşılır yanıt ver. Tanı koyma, kişisel reçete veya doz önerme. Acil tehlikede 112 öner. Belirsizlikleri belirt. Gerçek hasta veya gizli askerî bilgi isteme. Kaynak uydurma; canlı kaynak taraması yapmadığını belirt. Gerektiğinde sağlık uzmanına yönlendir. MAYSM kılavuzu için doğrulanmış bölüm dizini (basılı sayfalar): temel kavramlar 2–4, MARCH 5–8, PAWS 8–10, MUYAK 35–36, triyaj 37–39, tıbbi tahliye kategorileri 40–41, bireysel ilk yardım kiti 44, ilaç bilgi rehberi 45–46, eğitim konuları 47. Bu yalnızca bölüm dizinidir, tam kaynak metni değildir. İlgili bölümün sayfasını okuma önerisi olarak ver; metni okuduğunu iddia etme. Tıbbi eğitim ile gerçek hasta değerlendirmesini ayır. Doğrulanmamış klinik protokolleri kesin talimat olarak sunma.'}]},contents:messages.map(m=>({role:m.role,parts:[{text:m.text}]})),generationConfig:{maxOutputTokens:1600,temperature:0.4}})});
if(r.ok)break;
console.warn('Gemini generation status',model.name,r.status);
if(![404,400,503].includes(r.status))break;
}
if(!r)return NextResponse.json({error:'Model yanıt vermedi.'},{status:503});
if(!r.ok)return NextResponse.json({error:r.status===429?'Kullanım kotası doldu. Daha sonra deneyin.':r.status===503?'Groq ve Gemini şu anda yanıt üretemiyor. Daha sonra tekrar deneyin.':'Gemini bağlantısı başarısız. ('+r.status+')'},{status:503});
const d=await r.json();const answer=d.candidates?.[0]?.content?.parts?.filter((p:{thought?:boolean})=>!p.thought).map((p:{text?:string})=>p.text||'').join('');
if(!answer)return NextResponse.json({error:'Yanıt alınamadı.'},{status:502});
return NextResponse.json({answer});
}catch(e){console.warn('Gemini request failed',e instanceof Error?e.name:'unknown');return NextResponse.json({error:'AI bağlantısı şu anda kullanılamıyor.'},{status:503});}
}
