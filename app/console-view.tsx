'use client'
import {useEffect,useState} from 'react'
import type {Overview} from '../lib/overview'
import Controls from './controls'

export default function ConsoleView({tools}:{tools:boolean}){
  const [data,setData]=useState<Overview>()
  const [error,setError]=useState('')
  const [revision,refresh]=useState(0)
  const [provider,choose]=useState(1)
  const [query,search]=useState('')
  const [service,filter]=useState(0)
  const [page,go]=useState(0)
  useEffect(()=>{
    let stopped=false
    let timer:ReturnType<typeof setTimeout>
    async function poll(){
      try{
        const r=await fetch('/api/providers'+(tools?'?tools':''),{cache:'no-store'})
        if(r.status===401){location.reload();return}
        if(!r.ok) throw Error()
        const body=await r.json()
        if(!stopped){setData(body);setError('')}
      }catch{if(!stopped)setError('Unable to refresh. Retrying…')}
      if(!stopped)timer=setTimeout(poll,3000)
    }
    void poll()
    return ()=>{stopped=true;clearTimeout(timer)}
  },[tools,revision])
  const rows=data?.records.filter(a=>a.providerId===provider && (!service||a.lead.serviceId===service) &&
    [a.lead.name,a.lead.city,a.lead.mobile,a.lead.description].join(' ').toLowerCase().includes(query.toLowerCase()))??[]
  return <>
    <div className="row"><div><small>Operations / {error?'Offline':data?'Live · 3s refresh':'Connecting'}</small>
      <h1>{tools?'Test tools':'Provider dashboard'}</h1></div>
      <button className="secondary" onClick={async()=>{await fetch('/api/session',{method:'DELETE'});location.reload()}}>Sign out</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {!data?<p>Loading providers…</p>:<>
      <p>Choose a provider to {tools?'simulate a payment':'view received leads'}. Quota is shared across services.</p>
      <div className="grid grid-cols-2 gap-3 my-6 lg:grid-cols-4">
        {data.providers.map(p=><button key={p.id} className="card" aria-pressed={provider===p.id} onClick={()=>{choose(p.id);go(0)}}>
          <strong>{p.name} {!p.active && '· Inactive'}</strong>
          <span>Services {p.offers.map(o=>o.serviceId).join(' & ')}</span>
          <progress value={p.remaining} max={p.monthly} aria-label="Remaining quota"/>
          <span>{p.remaining}/{p.monthly} left monthly</span>
          <span>{p._count.assignments} leads received</span>
        </button>)}
      </div>
      {tools?<Controls data={data} provider={provider} refresh={()=>refresh(n=>n+1)}/>:<section className="panel">
        <div className="row"><h2>Provider {provider} · Received leads</h2>
          <div className="row"><input aria-label="Search leads" placeholder="Search leads…" value={query} onChange={e=>{search(e.target.value);go(0)}}/>
          <select aria-label="Filter by service" value={service} onChange={e=>{filter(Number(e.target.value));go(0)}}><option value={0}>All services</option>{[1,2,3].map(i=><option key={i} value={i}>Service {i}</option>)}</select></div>
        </div>
        <div className="overflow-x-auto"><table><thead><tr>{['Customer','Mobile','City','Service','Requirement','Received'].map(t=><th key={t}>{t}</th>)}</tr></thead>
          <tbody>{rows.slice(page*5,page*5+5).map(({id,lead:l,createdAt})=><tr key={id}><td>{l.name}</td><td>{l.mobile}</td><td>{l.city}</td><td>Service {l.serviceId}</td><td>{l.description}</td><td>{new Date(createdAt).toLocaleString()}</td></tr>)}</tbody>
        </table></div>
        {!rows.length && <p>No matching leads.</p>}
        <div className="row mt-4"><button disabled={!page} onClick={()=>go(page-1)}>Previous</button>Page {page+1} of {Math.ceil(rows.length/5)||1}<button disabled={(page+1)*5>=rows.length} onClick={()=>go(page+1)}>Next</button></div>
      </section>}
    </>}
  </>
}
