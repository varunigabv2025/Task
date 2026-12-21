import {createHmac,randomUUID} from 'node:crypto'
import {db,locked,Problem} from './db'
import {secret,equal} from './auth'
import {provider,event} from './input'

export async function subscribe(input:unknown){
  const data=provider.parse(input)
  if(!await db.provider.findUnique({where:{id:data.providerId}})) throw new Problem('Unknown provider',404)
  return db.payment.create({data})
}
function sign(raw:Buffer){
  return createHmac('sha256',secret('WEBHOOK_SECRET')).update(raw).digest('hex')
}
export async function webhook(raw:Buffer,signature:string){
  if(!equal(sign(raw),signature)) throw new Problem('Invalid signature',401)
  const {paymentId,providerId,id,outcome}=event.parse(JSON.parse(raw.toString('utf8')))
  return locked(async tx=>{
    const payment=await tx.payment.findUnique({where:{id:paymentId}})
    if(!payment || payment.providerId!==providerId) throw new Problem('Unknown payment or provider',404)
    const previous=await tx.paymentEvent.findUnique({where:{id}})
    if(previous && (previous.paymentId!==paymentId || previous.outcome!==outcome)) throw new Problem('Conflicting event ID',409)
    const applied=!previous && payment.status==='pending'
    if(!previous) await tx.paymentEvent.create({data:{id,paymentId,outcome,applied}})
    const restored=applied && outcome==='success'
    if(applied){
      const now=new Date()
      await tx.payment.update({where:{id:paymentId},data:{status:outcome,completedAt:now}})
      if(restored) await tx.provider.update({where:{id:providerId},data:{remaining:10,renewedAt:now}})
    }
    return {paymentId,eventId:id,status:applied?outcome:payment.status,restored,duplicate:!applied}
  })
}
export async function simulate(providerId:number,mode:string){
  if(mode==='replay'){
    const old=await db.paymentEvent.findFirst({where:{payment:{providerId},outcome:'success',applied:true},orderBy:{createdAt:'desc'}})
    if(!old) throw new Problem('Run a successful payment first')
    const body=Buffer.from(JSON.stringify({providerId,paymentId:old.paymentId,id:old.id,outcome:old.outcome}))
    return webhook(body,sign(body))
  }
  const payment=await subscribe({providerId})
  const body=Buffer.from(JSON.stringify({providerId,paymentId:payment.id,id:randomUUID(),outcome:mode==='failed'?'failed':'success'}))
  return webhook(body,mode==='invalid'?'invalid':sign(body))
}
