import type {Offer, Provider} from '@prisma/client'
type Candidate=Offer & {provider:Provider}
export function selectProviders(offers:Candidate[],cursor:number):{selected:number[],missing:Candidate|undefined,cursor:number}
