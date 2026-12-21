import {respond} from '../../../lib/http'
import {allocate} from '../../../lib/leads'
export async function POST(req:Request){
  return respond(async()=>{
    const {id,reason}=await allocate(await req.json())
    return {id,status:reason?'pending':'allocated'}
  },201)
}
