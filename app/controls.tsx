'use client'
import {useState} from 'react'
import type {Overview} from '../lib/overview'

async function request(op:unknown){
  try{
    const r=await fetch('/api/test-tools',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(op)})
    const b=await r.json()
    if(!r.ok) return 'Rejected ('+r.status+') · '+b.error
    if(b.providers) return b.id.slice(0,8)+' · '+(b.reason?'Pending · '+b.reason:'Assigned to providers '+b.providers.join(', '))
    if(b.paymentId) return 'Payment '+b.paymentId+' · '+b.status+(b.duplicate?' · Replay ignored':b.restored?' · Quota restored':' · No quota change')
    return b.updated?'Simulated notification delivered':'No outstanding notification'
  }catch{return 'Network error'}
}
export default function Controls({data,provider,refresh}:{data:Overview,provider:number,refresh:()=>void}){
  const [serviceId,setService]=useState(1)
  const [fail,setFail]=useState(false)
  const [busy,setBusy]=useState(false)
  const [results,show]=useState<string[]>([])
  async function run(...ops:unknown[]){
    setBusy(true)
    const lines=await Promise.all(ops.map(request))
    show(lines);setBusy(false);refresh()
  }
  function generate(n:number){
    const start=crypto.getRandomValues(new Uint32Array(1))[0]%999999900
    void run(...Array.from({length:n},(_,i)=>({kind:'generate',fail,lead:{
      name:'Demo '+(start+i),mobile:String(9000000000+start+i),city:'Chennai',serviceId,description:'Synthetic test enquiry'
    }})))
  }
  return <fieldset disabled={busy} className="grid gap-5 min-w-0">
    <div className="grid gap-5 md:grid-cols-2">
      <section className="panel"><h2>Synthetic enquiries</h2>
        <label>Test service<select value={serviceId} onChange={e=>setService(Number(e.target.value))}>{[1,2,3].map(i=><option key={i} value={i}>Service {i}</option>)}</select></label>
        <label><input type="checkbox" checked={fail} onChange={e=>setFail(e.target.checked)}/> Simulate notification failure</label>
        <div className="flex flex-wrap gap-2">{[1,10,20].map(n=><button key={n} onClick={()=>generate(n)}>Generate {n}</button>)}</div>
      </section>
      <section className="panel"><h2>Payment · Provider {provider}</h2><p>Simulated only. Success restores 10 leads.</p>
        <div className="flex flex-wrap gap-2 mt-5">{Object.entries({success:'Successful payment',failed:'Failed payment',replay:'Replay success',invalid:'Invalid signature'}).map(([mode,title])=><button key={mode} onClick={()=>run({kind:'payment',providerId:provider,mode})}>{title}</button>)}</div>
      </section>
    </div>
    <section role="status" className="panel"><h2>{busy?'Processing…':'Operation results'}</h2>
      {results.length>1 && <strong>{results.filter(s=>s.includes('Assigned')).length} assigned · {results.filter(s=>s.includes('Pending')).length} pending · {results.filter(s=>/Rejected|Network/.test(s)).length} errors</strong>}
      {results.length?results.map((line,i)=><p key={i}>{line}</p>):<p>Run a simulation to see its outcome.</p>}
    </section>
    <section className="panel"><h2>Pending allocations ({data.pending.length})</h2>
      {data.pending.map(l=><div className="row border-t border-slate-200 py-3" key={l.id}><span>{l.name} · Service {l.serviceId} · {l.reason}</span><button onClick={()=>run({kind:'allocate',id:l.id})}>Retry allocation</button></div>)}
    </section>
    <section className="panel"><h2>Unsent notifications ({data.notices.length})</h2>
      {data.notices.map(n=><div className="row border-t border-slate-200 py-3" key={n.assignmentId}><span>{n.assignmentId.slice(0,8)} · {n.error??'Waiting'} · Attempts {n.attempts}</span><button onClick={()=>run({kind:'notify',id:n.assignmentId})}>Retry delivery</button></div>)}
    </section>
    <section className="panel"><h2>Recent verified events</h2>
      {!data.events.length && <p>No events yet.</p>}
      {data.events.map(e=><p key={e.id}>Provider {e.payment.providerId} · {e.outcome} · {e.applied?'Applied':'Ignored'} · {new Date(e.createdAt).toLocaleString()}</p>)}
    </section>
  </fieldset>
}
