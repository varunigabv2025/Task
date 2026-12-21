import {db,locked,Problem} from './db'
import {enquiry} from './input'

export async function notify(assignmentId:string,fail=false){
  const row=await db.notice.updateMany({
    where:{assignmentId,sentAt:null},
    data:{attempts:{increment:1},error:fail?'Simulated delivery failure':null,sentAt:fail?null:new Date()}
  })
  return {updated:row.count}
}

export async function allocate(input:unknown,retryId?:string,fail=false){
  const data=retryId?null:enquiry.parse(input)
  const result=await locked(async tx=>{
    const lead=data?await tx.lead.create({data}):await tx.lead.findUnique({where:{id:retryId}})
    if(!lead) throw new Problem('Unknown enquiry',404)
    if(lead.allocatedAt) throw new Problem('Already assigned',409)
    const {id,serviceId}=lead
    const offers=await tx.offer.findMany({where:{serviceId},include:{provider:true},orderBy:{providerId:'asc'}})
    const required=offers.filter(x=>x.mandatory)
    const pool=offers.filter(x=>!x.mandatory)
    const eligible=({provider:p}:typeof offers[number])=>p.active && p.remaining>0
    const missing=required.find(x=>!eligible(x))
    const selected=required.map(x=>x.providerId)
    let {cursor}=await tx.rotation.findUniqueOrThrow({where:{serviceId}})
    for(let i=0;i<pool.length && selected.length<3;i++){
      const offer=pool[cursor]
      cursor=(cursor+1)%pool.length
      if(eligible(offer)) selected.push(offer.providerId)
    }
    if(missing || selected.length!==3){
      const reason=missing?missing.provider.name+' is mandatory and '+(missing.provider.active?'out of quota':'inactive'):'Insufficient eligible providers'
      await tx.lead.update({where:{id},data:{reason}})
      return {id,reason,providers:[],jobs:[]}
    }
    const changed=await tx.provider.updateMany({where:{id:{in:selected},active:true,remaining:{gt:0}},data:{remaining:{decrement:1}}})
    if(changed.count!==3) throw new Problem('Eligibility changed. Please retry.',409)
    const jobs:string[]=[]
    for(const providerId of selected){
      const a=await tx.assignment.create({data:{leadId:id,providerId,notice:{create:{}}}})
      jobs.push(a.id)
    }
    await tx.rotation.update({where:{serviceId},data:{cursor}})
    await tx.lead.update({where:{id},data:{allocatedAt:new Date(),reason:null}})
    return {id,reason:null,providers:selected,jobs}
  })
  const {jobs,...summary}=result
  await Promise.allSettled(jobs.map(id=>notify(id,fail)))
  return summary
}
