import {NextRequest,NextResponse} from 'next/server';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
 const q=(req.nextUrl.searchParams.get('q')||'').trim();
 if(q.length<2||q.length>180)return NextResponse.json({error:'2–180 karakter arasında arama yazın.'},{status:400});
 try{
 const base='https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
 const search=new URLSearchParams({db:'pubmed',term:q,retmode:'json',retmax:'8',sort:'relevance'});
 const a=await fetch(base+'esearch.fcgi?'+search,{cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!a.ok)throw Error('search');
 const data=await a.json();const ids:string[]=data.esearchresult?.idlist||[];
 if(!ids.length)return NextResponse.json({items:[]});
 const b=await fetch(base+'esummary.fcgi?'+new URLSearchParams({db:'pubmed',id:ids.join(','),retmode:'json'}),{cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!b.ok)throw Error('summary');
 const d=await b.json();
 return NextResponse.json({items:ids.filter(id=>d.result?.[id]).map(id=>({id,title:d.result[id].title,date:d.result[id].pubdate,journal:d.result[id].source,url:'https://pubmed.ncbi.nlm.nih.gov/'+id+'/'}))});
 }catch{return NextResponse.json({error:'PubMed şu anda yanıt vermiyor. Daha sonra tekrar deneyin.'},{status:503});}
}
