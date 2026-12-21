import {guard} from '../../../lib/auth'
import {respond} from '../../../lib/http'
import {overview} from '../../../lib/overview'
export async function GET(req:Request){
  return respond(async()=>{await guard();return overview(new URL(req.url).searchParams.has('tools'))})
}
