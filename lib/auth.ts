import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {cookies} from 'next/headers'
import {Problem} from './db'

export function secret(key:'ADMIN_KEY'|'WEBHOOK_SECRET'){
  const value=process.env[key]
  if(!value || value.length<32) throw new Problem('Missing server configuration',503)
  return value
}
export function equal(a:string,b:string){
  const digest=(s:string)=>createHash('sha256').update(s).digest()
  return timingSafeEqual(digest(a),digest(b))
}
function tag(exp:string){
  return createHmac('sha256',secret('ADMIN_KEY')).update('session:'+exp).digest('hex')
}
export async function login(key:string){
  if(!equal(key,secret('ADMIN_KEY'))) throw new Problem('Invalid access key',401)
  const exp=String(Date.now()+3600000)
  ;(await cookies()).set('review',exp+'.'+tag(exp),{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',path:'/',maxAge:3600})
  return {ok:true}
}
export async function authorized(){
  const [exp,mac]=(await cookies()).get('review')?.value.split('.')??[]
  return !!mac && Number(exp)>Date.now() && equal(mac,tag(exp))
}
export async function guard(){
  if(!await authorized()) throw new Problem('Sign in required',401)
}
