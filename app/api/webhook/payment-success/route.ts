import {webhook} from '../../../../lib/payments'
import {respond} from '../../../../lib/http'
export async function POST(req:Request){
  return respond(async()=>webhook(Buffer.from(await req.arrayBuffer()),req.headers.get('x-signature')??''))
}
