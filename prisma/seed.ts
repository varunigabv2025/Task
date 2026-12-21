import {db,locked} from '../lib/db'

locked(async tx=>{
  for(let id=1;id<=8;id++){
    const name='Provider '+id
    await tx.provider.upsert({where:{id},create:{id,name},update:{name}})
  }
  for(const [id,required,pool] of [
    [1,[1],[2,3,4]], [2,[5],[6,7,8]], [3,[1,4],[2,3,5,6,7,8]]
  ] as [number,number[],number[]][]){
    const name='Service '+id
    await tx.service.upsert({where:{id},create:{id,name},update:{name}})
    await tx.rotation.upsert({where:{serviceId:id},create:{serviceId:id},update:{}})
    for(const providerId of [...required,...pool]){
      const key={serviceId:id,providerId}
      const mandatory=required.includes(providerId)
      await tx.offer.upsert({where:{providerId_serviceId:key},create:{...key,mandatory},update:{mandatory}})
    }
  }
}).finally(()=>db.$disconnect())
