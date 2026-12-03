import {NextResponse} from 'next/server';
import {timingSafeEqual} from 'node:crypto';
export const maxDuration=60;
export const runtime='nodejs';
export async function POST(req:Request){
 const key=process.env.GEMINI_API_KEY?.trim(), model=process.env.MEDAS_IMAGE_MODEL?.trim(), secret=process.env.MEDAS_IMAGE_ACCESS_CODE?.trim();
 if(!key||!model||!secret||secret.length<16)return NextResponse.json({error:'Görsel üretimi henüz yönetici tarafından etkinleştirilmedi.'},{status:503});
 if(!/^gemini-[a-z0-9.-]+$/i.test(model))return NextResponse.json({error:'Görsel modeli yapılandırması geçersiz.'},{status:503});
 const supplied=Buffer.from(req.headers.get('x-medas-image-code')||'');const expected=Buffer.from(secret);
 if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return NextResponse.json({error:'Görsel erişim kodu geçersiz.'},{status:401});
 try{
 const raw=await req.text();if(raw.length>4000)return NextResponse.json({error:'İstek çok uzun.'},{status:400});
 const body=JSON.parse(raw);const prompt=typeof body?.prompt==='string'?body.prompt.trim():'';
 if(!prompt||prompt.length>600)return NextResponse.json({error:'1–600 karakterlik açıklama girin.'},{status:400});
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:AbortSignal.timeout(45000),body:JSON.stringify({contents:[{parts:[{text:'Create a non-graphic educational medical illustration, not a real patient image or diagnostic scan. Avoid identifiable people, confidential information, and procedural treatment instructions. User description: '+prompt}]}],generationConfig:{responseModalities:['TEXT','IMAGE']}})});
 if(!r.ok)return NextResponse.json({error:r.status===429?'Görsel üretim kotası doldu.':'Görsel modeli yanıt vermedi. Model erişimini ve faturalandırmayı kontrol edin.'},{status:503});
 const d=await r.json();const parts=d.candidates?.[0]?.content?.parts;
 const img=Array.isArray(parts)?parts.find((p:any)=>p.inlineData&&['image/png','image/jpeg','image/webp'].includes(p.inlineData.mimeType)&&typeof p.inlineData.data==='string'):null;
 if(!img||img.inlineData.data.length>12000000)return NextResponse.json({error:'Uygun görsel alınamadı.'},{status:502});
 return NextResponse.json({image:'data:'+img.inlineData.mimeType+';base64,'+img.inlineData.data},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Görsel üretimi tamamlanamadı.'},{status:503});}
}
