import Link from 'next/link';
import JeniosDock from '../../components/JeniosDock';
import CryptoValidator from '../../components/CryptoValidator';

export const metadata={title:'Validador de criptoativos | Jenios'};

export default function CriptoPage(){
  return <main className="jn-directory">
    <div className="jn-directory-wrap">
      <Link className="jn-directory-back" href="/market">← Finance</Link>
      <CryptoValidator />
    </div>
    <JeniosDock active="Finance" />
  </main>;
}
