'use client'
import {useState} from 'react'
export default function Access(){
  const [error,setError]=useState('')
  return <form className="panel mx-auto max-w-md" onSubmit={async e=>{
    e.preventDefault()
    const key=new FormData(e.currentTarget).get('key')
    try{
      const res=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})})
      if(res.ok) location.reload()
      else setError((await res.json()).error)
    }catch{setError('Unable to connect')}
  }}>
    <small>Restricted area</small><h2>Reviewer sign in</h2>
    <label>Access key<input name="key" type="password" autoComplete="current-password" required/></label>
    <button>Sign in</button><p role="alert">{error}</p>
  </form>
}
