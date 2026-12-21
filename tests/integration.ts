import {test} from 'node:test'
import assert from 'node:assert/strict'
import {db} from '../lib/db'
import {allocate,notify} from '../lib/leads'
import {POST} from '../app/api/leads/route'

assert.equal(process.env.ALLOW_TEST_DB,'yes-reset')
assert.equal(new URL(process.env.DATABASE_URL!).pathname,'/prowider_test')
const sample=(n:number,serviceId=1)=>({name:'Sample '+n,city:'Chennai',description:'Synthetic request',mobile:String(9000000000+n),serviceId})
const post=(n:number,serviceId=1)=>POST(new Request('http://localhost/api/leads',{method:'POST',body:JSON.stringify(sample(n,serviceId))}))
async function reset(){
  await db.$executeRaw`TRUNCATE "Lead","Payment" CASCADE`
  await db.provider.updateMany({data:{active:true,remaining:10,renewedAt:null}})
  await db.rotation.updateMany({data:{cursor:0}})
}
test('concurrent duplicate rejection and distinct services',async()=>{
  await reset()
  const statuses=(await Promise.all(Array.from({length:20},()=>post(1)))).map(r=>r.status)
  assert.equal(statuses.filter(x=>x===201).length,1)
  assert.equal(statuses.filter(x=>x===409).length,19)
  assert.equal((await post(1,2)).status,201)
  assert.equal((await post(1,3)).status,201)
  assert.equal(await db.assignment.count(),9)
})
test('20 parallel requests, quota and atomicity',async()=>{
  await reset()
  const responses=await Promise.all(Array.from({length:20},(_,i)=>post(i)))
  assert.ok(responses.every(r=>r.status===201))
  const rows=await db.lead.findMany({include:{assignments:true}})
  assert.equal(rows.filter(l=>l.allocatedAt).length,10)
  for(const l of rows){
    assert.equal(new Set(l.assignments.map(a=>a.providerId)).size,l.allocatedAt?3:0)
    if(!l.allocatedAt) assert.match(l.reason!,/quota/)
  }
  assert.equal((await db.provider.aggregate({_sum:{remaining:true}}))._sum.remaining,50)
})
test('rotation survives reconnect, mandatory membership, skip inactive and retry',async()=>{
  await reset()
  assert.deepEqual((await allocate(sample(1))).providers,[1,2,3])
  await db.$disconnect()
  assert.deepEqual((await allocate(sample(2))).providers,[1,4,2])
  assert.deepEqual((await allocate(sample(3))).providers,[1,3,4])
  assert.deepEqual((await allocate(sample(4,2))).providers,[5,6,7])
  for(const [i,p] of [2,3,5,6,7,8].entries()) assert.deepEqual((await allocate(sample(i,3))).providers,[1,4,p])
  await db.provider.updateMany({where:{id:{in:[2,5]}},data:{active:false}})
  assert.deepEqual((await allocate(sample(8))).providers,[1,3,4])
  const pending=await allocate(sample(9,2))
  assert.match(pending.reason!,/inactive/)
  await db.provider.update({where:{id:5},data:{active:true}})
  assert.deepEqual((await allocate(null,pending.id)).providers,[5,8,6])
})
test('notification retries are independent',async()=>{
  await reset()
  await allocate(sample(1),undefined,true)
  const failed=await db.notice.findMany({where:{sentAt:null}})
  assert.equal(failed.length,3)
  for(const job of failed) await notify(job.assignmentId)
  assert.equal(await db.notice.count({where:{attempts:2,error:null}}),3)
  assert.equal(await db.assignment.count(),3)
  assert.equal((await db.provider.aggregate({_sum:{remaining:true}}))._sum.remaining,77)
})
