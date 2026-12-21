import {z} from 'zod'
export const enquiry=z.object({
  name:z.string().trim().min(2).max(80),
  city:z.string().trim().min(2).max(80),
  mobile:z.string().max(24).transform(s=>s.replace(/[ ()-]/g,'').replace(/^(?:[+]91|91|0)(?=[0-9]{10}$)/,''))
    .pipe(z.string().regex(/^[6-9][0-9]{9}$/,'Enter a 10-digit Indian mobile number')),
  serviceId:z.number().int().min(1).max(3),
  description:z.string().trim().min(5).max(1000)
})
export const provider=z.object({providerId:z.number().int().min(1).max(8)})
export const event=provider.extend({paymentId:z.string().uuid(),id:z.string().uuid(),outcome:z.enum(['success','failed'])})
