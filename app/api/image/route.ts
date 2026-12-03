import {NextResponse} from 'next/server';
import {timingSafeEqual,createHmac} from 'node:crypto';
export const maxDuration=60;
export const runtime='nodejs';
export async function POST(req:Request){
 const key=process.env.GEMINI_API_KEY?.trim(), model=process.env.MEDAS_IMAGE_MODEL?.trim(), secret=process.env.MEDAS_IMAGE_ACCESS_CODE?.trim();
 if(!key||!model||!secret||secret.length<16)return NextResponse.json({error:'Görsel üretimi henüz yönetici tarafından etkinleştirilmedi.'},{status:503});
 if(!/^gemini-[a-z0-9.-]+$/i.test(model))return NextResponse.json({error:'Görsel modeli yapılandırması geçersiz.'},{status:503});
 const equal=(a:string,b:string)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
 const token=req.headers.get('cookie')?.match(/(?:^|;\s*)medas_image_session=([^;]+)/)?.[1]||'';
 const [expiry,signature]=token.split('.');
 const sign=(v:string)=>createHmac('sha256',secret).update('medas-image:'+v).digest('hex');
 const valid=!!expiry&&!!signature&&Number(expiry)>Date.now()&&equal(signature,sign(expiry));
 if(!valid&&!equal(req.headers.get('x-medas-image-code')||'',secret))return NextResponse.json({error:'Görsel erişim kodunu bir kez girin.'},{status:401});
 try{
 const raw=await req.text();if(raw.length>4000)return NextResponse.json({error:'İstek çok uzun.'},{status:400});
 const body=JSON.parse(raw);const prompt=typeof body?.prompt==='string'?body.prompt.trim():'';
 if(!prompt||prompt.length>600)return NextResponse.json({error:'1–600 karakterlik açıklama girin.'},{status:400});
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:AbortSignal.timeout(45000),body:JSON.stringify({contents:[{parts:[{text:'Create a non-graphic educational medical illustration, not a real patient image or diagnostic scan. Avoid identifiable people, confidential information, and procedural treatment instructions. User description: '+prompt}]}],generationConfig:{responseModalities:['TEXT','IMAGE']}})});
 if(!r.ok)return NextResponse.json({error:r.status===429?'Görsel üretim kotası doldu.':'Görsel modeli yanıt vermedi. Model erişimini ve faturalandırmayı kontrol edin.'},{status:503});
 const d=await r.json();const parts=d.candidates?.[0]?.content?.parts;
 const img=Array.isArray(parts)?parts.find((p:any)=>p.inlineData&&['image/png','image/jpeg','image/webp'].includes(p.inlineData.mimeType)&&typeof p.inlineData.data==='string'):null;
 if(!img||img.inlineData.data.length>12000000)return NextResponse.json({error:'Uygun görsel alınamadı.'},{status:502});
 const response=NextResponse.json({image:'data:'+img.inlineData.mimeType+';base64,'+img.inlineData.data},{headers:{'Cache-Control':'no-store'}});
 const expires=String(Date.now()+86400000);response.cookies.set('medas_image_session',expires+'.'+sign(expires),{httpOnly:true,secure:true,sameSite:'strict',path:'/api/image',maxAge:86400});return response;
 }catch{return NextResponse.json({error:'Görsel üretimi tamamlanamadı.'},{status:503});}
}
