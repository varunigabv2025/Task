import Link from 'next/link'
import './style.css'
export const metadata={title:'Prowider | Service requests',description:'Request a service and manage provider leads.'}
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en"><body>
    <header><nav>
      <Link className="brand" href="/"><span aria-hidden="true">P</span>Prowider</Link>
      <Link href="/request-service">Request service</Link>
      <Link href="/dashboard">Dashboard</Link>
      <Link href="/test-tools">Test tools</Link>
    </nav></header>
    <main>{children}</main>
  </body></html>
}
