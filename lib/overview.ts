import {db} from './db'
export async function overview(tools:boolean){
  const providers=await db.provider.findMany({
    orderBy:{id:'asc'},include:{offers:{orderBy:{serviceId:'asc'}},_count:{select:{assignments:true}}}
  })
  if(tools){
    const [pending,notices,events]=await Promise.all([
      db.lead.findMany({where:{allocatedAt:null},orderBy:{createdAt:'asc'}}),
      db.notice.findMany({where:{sentAt:null},orderBy:{createdAt:'asc'}}),
      db.paymentEvent.findMany({take:12,orderBy:{createdAt:'desc'},include:{payment:true}})
    ])
    return {providers,pending,notices,events,records:[]}
  }
  const records=await db.assignment.findMany({include:{lead:true},orderBy:{createdAt:'desc'}})
  return {providers,records,pending:[],notices:[],events:[]}
}
export type Overview=Awaited<ReturnType<typeof overview>>
