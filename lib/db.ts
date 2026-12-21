import { Prisma, PrismaClient } from '@prisma/client'
const cache = globalThis as typeof globalThis & {db?: PrismaClient}
export const db = cache.db ??= new PrismaClient()

export class Problem extends Error {
  constructor(message:string, public status=400){super(message)}
}

export async function locked<T>(work:(tx:Prisma.TransactionClient)=>Promise<T>): Promise<T>{
  for(let i=0;;i++){
    try {
      return await db.$transaction(async tx=>{
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(731905)`
        return work(tx)
      },{isolationLevel:'ReadCommitted',maxWait:20000,timeout:25000})
    }catch(e){
      if(i>=3 || !(e instanceof Prisma.PrismaClientKnownRequestError) || e.code!=='P2034') throw e
      await new Promise(resolve=>setTimeout(resolve,40*2**i+Math.random()*50))
    }
  }
}
