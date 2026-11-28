import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import Script from 'next/script';

// The installed web app needs a static offline shell. Use its authored homepage
// body here too, so the same links and content ship on all entry routes.
const shell = readFileSync(join(process.cwd(), 'public', 'mobile.html'), 'utf8');
const home = shell.match(/<main class="jenios-start"[\s\S]*?<\/main>/)?.[0];
if (!home) throw new Error('JENIOS_HOME_MISSING');

export const metadata = {
  title: 'Jenios | Início',
  description: 'Encontre Social, Finance, a plataforma Jenios e os negócios em um só lugar.',
};

export const viewport = {themeColor: '#f3f6fb'};

export default function Home() {
  return (
    <>
      <link rel="stylesheet" href="/mobile/entry.css" />
      <div dangerouslySetInnerHTML={{__html: home}} />
      <Script id="jenios-home-entry" src="/mobile/entry.js" strategy="afterInteractive" />
    </>
  );
}
