import {authorized} from '../../lib/auth'
import Access from '../access'
import ConsoleView from '../console-view'
export default async function Page(){
  if(!await authorized()) return <Access/>
  return <ConsoleView tools={false}/>
}
