export function selectProviders(offers,cursor){
    const required=offers.filter(x=>x.mandatory)
    const pool=offers.filter(x=>!x.mandatory)
    const eligible=({provider:p})=>p.active && p.remaining>0
    const missing=required.find(x=>!eligible(x))
    const selected=required.map(x=>x.providerId)
    for(let i=0;i<pool.length && selected.length<3;i++){
      const offer=pool[cursor]
      cursor=(cursor+1)%pool.length
      if(eligible(offer)) selected.push(offer.providerId)
    }
    return {selected,missing,cursor}
}
