import {guard} from '../../../lib/auth'
import {subscribe} from '../../../lib/payments'
import {respond} from '../../../lib/http'
export async function POST(req:Request){
  return respond(async()=>{await guard();return subscribe(await req.json())},201)
}
