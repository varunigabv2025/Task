import {selectProviders} from '../lib/rotation.mjs'
let checks=0
for(const [mandatory,pool] of [[[1],[2,3,4]],[[5],[6,7,8]],[[1,4],[2,3,5,6,7,8]]]){
  const ids=[...mandatory,...pool]
  for(let mask=0;mask<2**ids.length;mask++){
    const offers=ids.map((providerId,i)=>({providerId,mandatory:mandatory.includes(providerId),provider:{active:!!(mask & (1<<i)),remaining:1}}))
    for(let start=0;start<pool.length;start++){
      const r=selectProviders(offers,start)
      const active=offers.filter(o=>o.provider.active).map(o=>o.providerId)
      const expected=pool.slice(start).concat(pool.slice(0,start)).filter(p=>active.includes(p)).slice(0,3-mandatory.length)
      if(Boolean(r.missing)!==mandatory.some(p=>!active.includes(p)) || r.selected.join()!==mandatory.concat(expected).join()) throw Error('Eligibility mismatch')
      if(expected.length===3-mandatory.length && r.cursor!==(pool.indexOf(expected.at(-1))+1)%pool.length) throw Error('Cursor mismatch')
      checks++
    }
  }
}
console.log(checks+' rotation cases passed')
