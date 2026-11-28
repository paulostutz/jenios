import Link from 'next/link';

const sections = [
  ['Início','/inicio','m3 10 9-7.5L21 10m-16-1v11h5v-6h4v6h5V9'],
  ['Social','/social','M3 5h18v14H3z M8 8.5l7 3.5-7 3.5z'],
  ['Chat',null,'M20.5 11a7.5 7.5 0 0 1-7.5 7.5h-3.5l-4 2v-4A7.5 7.5 0 0 1 10 3.5h3a7.5 7.5 0 0 1 7.5 7.5Z M9 11h6'],
  ['Atlas',null,'M12 3c.9 5.5 3.5 8.1 9 9-5.5.9-8.1 3.5-9 9-.9-5.5-3.5-8.1-9-9 5.5-.9 8.1-3.5 9-9Z'],
  ['Finance','/market','M4 19h16M7 15v-3m5 3V8m5 7V5'],
];

export default function JeniosDock({active}) {
  return <>
    <link rel="stylesheet" href="/mobile/entry.css" />
    <nav className="jn-start-nav jn-inner-dock" aria-label="Navegação principal" style={{zIndex:100, '--line':'#e3e9f3','--brand':'#165ee8'}}>
      {sections.map(([label,href,path]) => {
        const icon=<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>;
        return href
          ? <Link key={label} href={href} style={{textDecoration:'none'}} aria-current={active===label?'page':undefined}>{icon}<span>{label}</span></Link>
          : <span key={label} className="jn-start-unavailable" aria-disabled="true">{icon}<span>{label}</span><small>Em breve</small></span>;
      })}
    </nav>
  </>;
}
