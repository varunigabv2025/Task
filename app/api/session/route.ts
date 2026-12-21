import {cookies} from 'next/headers'
import {z} from 'zod'
import {login} from '../../../lib/auth'
import {respond} from '../../../lib/http'
export async function POST(req:Request){
  return respond(async()=>login(z.string().max(256).parse((await req.json()).key)))
}
export async function DELETE(){
  (await cookies()).delete('review')
  return Response.json({ok:true})
}
