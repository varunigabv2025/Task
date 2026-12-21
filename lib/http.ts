import {Prisma} from '@prisma/client'
import {ZodError} from 'zod'
import {Problem} from './db'
export async function respond(action:()=>Promise<unknown>,status=200){
  try{return Response.json(await action(),{status,headers:{'Cache-Control':'private, no-store'}})}
  catch(e){
    if(e instanceof ZodError) return Response.json({error:e.issues.map(i=>i.path.join('.')+' '+i.message).join(', ')},{status:422})
    if(e instanceof SyntaxError) return Response.json({error:'Malformed JSON'},{status:400})
    if(e instanceof Prisma.PrismaClientKnownRequestError && e.code==='P2002') return Response.json({error:'Duplicate request for this mobile and service'},{status:409})
    if(e instanceof Problem) return Response.json({error:e.message},{status:e.status})
    return Response.json({error:'Operation unavailable. Please retry.'},{status:503})
  }
}
