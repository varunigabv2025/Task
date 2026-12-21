import {z} from 'zod'
import {guard} from '../../../lib/auth'
import {respond} from '../../../lib/http'
import {allocate,notify} from '../../../lib/leads'
import {simulate} from '../../../lib/payments'
import {provider} from '../../../lib/input'
const action=z.discriminatedUnion('kind',[
  z.object({kind:z.literal('generate'),lead:z.unknown(),fail:z.boolean()}),
  z.object({kind:z.literal('allocate'),id:z.string().uuid()}),
  z.object({kind:z.literal('notify'),id:z.string().uuid()}),
  provider.extend({kind:z.literal('payment'),mode:z.enum(['success','failed','invalid','replay'])})
])
export async function POST(req:Request){
  return respond(async()=>{
    await guard()
    const op=action.parse(await req.json())
    switch(op.kind){
      case 'generate':return allocate(op.lead,undefined,op.fail)
      case 'allocate':return allocate(null,op.id)
      case 'notify':return notify(op.id)
      case 'payment':return simulate(op.providerId,op.mode)
    }
  })
}
