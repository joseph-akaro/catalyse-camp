// Vercel Function at /api: forwards the app's requests to the Catalyze Supabase Edge Function.
// It adds the shared secret and the visitor's address. Nothing is stored here.
// Environment variables (Vercel project settings, Production and Preview):
//   CATALYZE_FUNCTION_URL  https://<project-ref>.supabase.co/functions/v1/catalyze
//   CATALYZE_PROXY_SECRET  shared secret, also set on the Supabase function. Never put it in code.
const MAX_BODY=45000
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store'}})

export async function POST(request){
 const target=process.env.CATALYZE_FUNCTION_URL||'',secret=process.env.CATALYZE_PROXY_SECRET||''
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co\/functions\/v1\/catalyze$/.test(target)||secret.length<32)return json(500,{error:'The app is not configured yet.'})
 const body=await request.text()
 if(body.length>MAX_BODY)return json(413,{})
 // Vercel sets these from the connection; anything the visitor sends is replaced.
 const ip=(request.headers.get('x-real-ip')||request.headers.get('x-forwarded-for')?.split(',')[0]||'').trim()
 // Only these headers go on. The secret header is always ours, never the visitor's.
 const headers={'content-type':request.headers.get('content-type')||'',origin:request.headers.get('origin')||'',
  'x-catalyze-proxy':secret,'x-catalyze-client-ip':ip}
 const cookie=request.headers.get('cookie')
 if(cookie)headers.cookie=cookie
 let reply
 try{reply=await fetch(target,{method:'POST',headers,body,redirect:'error',signal:AbortSignal.timeout(25000)})}
 catch{return json(502,{error:'Unable to confirm. Check your connection and retry.'})}
 const out=new Headers({'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'})
 for(const name of ['set-cookie','retry-after']){const v=reply.headers.get(name);if(v)out.set(name,v)}
 return new Response(await reply.text(),{status:reply.status,headers:out})
}
export function GET(){return json(405,{})}
