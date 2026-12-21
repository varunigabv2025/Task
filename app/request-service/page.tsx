'use client'
import {useState} from 'react'
import {enquiry} from '../../lib/input'

export default function RequestService(){
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  return <div className="request">
    <aside>
      <small>Book My Packers &nbsp; / &nbsp; Demo</small>
      <h1>Request a <br/>service.</h1>
      <p>Tell us what you need. We’ll match your enquiry with three providers who offer your service.</p>
      <svg viewBox="0 0 320 145" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M34 72H78C145 72 111 22 180 22H266M78 72H266M78 72C145 72 111 122 180 122H266" strokeDasharray="5 5"/>
        {[22,72,122].map(y=><g key={y}><circle cx="270" cy={y} r="17" fill="#dcf6ea"/><path d={'M263 '+y+'l5 5 9 -10'}/></g>)}
        <rect x="9" y="47" width="50" height="50" rx="13" fill="#126349"/><path stroke="white" d="M20 63h28v19H20zM20 63l14 11 14 -11"/>
      </svg>
    </aside>
    <form className="panel" onSubmit={async e=>{
      e.preventDefault()
      const form=e.currentTarget
      const fields=Object.fromEntries(new FormData(form))
      const result=enquiry.safeParse({...fields,serviceId:Number(fields.serviceId)})
      if(!result.success){const issue=result.error.issues[0];setMessage(issue.path.join(' ')+' — '+issue.message);return}
      setBusy(true);setMessage('')
      try{
        const response=await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(result.data)})
        const body=await response.json()
        if(!response.ok){setMessage(body.error);return}
        form.reset()
        setMessage(body.status==='allocated'?'Request received and matched with three providers.':'Request saved. Matching is pending until providers are available.')
      }catch{setMessage('Connection lost. Check your connection and try again.')}
      finally{setBusy(false)}
    }}>
      <h2>Enquiry details</h2>
      <p>Use fictional details only. All fields are required.</p>
      <label>Customer name<input required name="name" placeholder="Sample customer" minLength={2} maxLength={80}/></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Mobile number<input required type="tel" name="mobile" placeholder="10 digits · India" maxLength={24}/></label>
        <label>City<input required name="city" placeholder="Chennai" minLength={2} maxLength={80}/></label>
      </div>
      <label>Service type<select name="serviceId" required defaultValue=""><option value="" disabled>Choose a service</option>{[1,2,3].map(i=><option value={i} key={i}>Service {i}</option>)}</select></label>
      <label>Requirement<textarea name="description" placeholder="Describe what you need…" required rows={4} minLength={5} maxLength={1000}/></label>
      <button className="w-full" disabled={busy}>{busy?'Submitting…':'Submit request →'}</button>
      {message && <p role="status">{message}</p>}
    </form>
  </div>
}
