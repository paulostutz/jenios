export default function PilotoLayout({ children }) {
  return <>
    <style>{`
.jn-head,.jn-home,.jn-finance,.jn-footer {font-family:Inter,system-ui,sans-serif;color:#201c30}
.jn-head {background:#fff;border-bottom:1px solid #e6e1ef;position:relative;z-index:20}
.jn-head-inner,.jn-home,.jn-finance {max-width:920px;margin:auto}
.jn-head-inner {display:flex;align-items:center;justify-content:space-between;padding:10px 18px}
.jn-brand,.jn-account summary {display:flex;align-items:center;gap:9px}
.jn-brand {color:#241638;text-decoration:none;font-size:24px;font-weight:750;letter-spacing:-1px}
.jn-account {position:relative}
.jn-account summary {cursor:pointer;min-height:44px;font-weight:600}
.jn-account summary::-webkit-details-marker {display:none}
.jn-avatar {position:relative;width:29px;height:29px;border-radius:50%;background:#ebe4fa;overflow:hidden}
.jn-avatar:before,.jn-avatar:after {content:"";position:absolute;background:#70559a;border-radius:50%;left:50%;transform:translateX(-50%)}
.jn-avatar:before {width:8px;height:8px;top:5px}
.jn-avatar:after {width:17px;height:13px;top:16px}
.jn-account-panel {position:absolute;right:0;top:100%;width:min(265px,82vw);padding:6px 18px 14px;background:white;border:1px solid #ddd6e8;border-radius:14px;box-shadow:0 12px 28px #25133820}
.jn-account-panel p {font-weight:650;margin:13px 0 3px}
.jn-account-panel small,.jn-footer small,.jn-fin-links small {display:block;font-weight:400}
.jn-account-panel small,.jn-fin-links small {color:#61596d}
.jn-account-panel a {display:block;padding:8px 0}
.jn-home a,.jn-finance a,.jn-account-panel a {color:#50228b}
body:has(.jn-home) {background:#f7f6fa !important}
body:has(.jn-footer):after {content:"";display:block;height:calc(78px + env(safe-area-inset-bottom))}
.jn-home {padding:20px 18px 0;box-sizing:border-box}
.jn-home h1,.jn-home h2,.jn-finance h2 {letter-spacing:-.045em;line-height:1.1;margin:0}
.jn-search {padding:clamp(20px,5vw,40px);color:#fff;border-radius:19px}
.jn-search h1 {font-size:clamp(2rem,6vw,3.2rem);margin-bottom:18px}
.jn-search p {margin:0}.jn-search p span {color:#eee4ff}
.jn-search label {display:block;font-weight:650;margin-bottom:7px}
.jn-search-row {display:flex;gap:6px;max-width:590px}
.jn-search input,.jn-search button {font:inherit;border:0;border-radius:8px;padding:12px}
.jn-search input {flex:1;min-width:0}.jn-search button {background:#efe8ff;color:#352055;font-weight:700;cursor:pointer}
.jn-home .jn-search a {display:inline-block;color:white;margin-top:14px}
.jn-section {margin:25px 0}.jn-section h2,.jn-finance h2 {font-size:1.45rem;margin-bottom:12px}
.jn-pins,.jn-fin-links {display:flex;gap:8px;flex-wrap:wrap}
.jn-pins a,.jn-fin-links>* {background:white;border:1px solid #ded8e7;border-radius:10px;padding:12px 14px;text-decoration:none;font-weight:600}
.jn-services,.jn-business {background:white;border:1px solid #ded8e7;border-radius:12px;padding:0 15px}
.jn-services {margin-top:12px}
.jn-home summary,.jn-finance summary {padding:14px 0;cursor:pointer;font-weight:650}
.jn-services p,.jn-business p {margin:0 0 12px;color:#5b5366;line-height:1.5}
.jn-services ul {margin:0;padding:0;list-style:none}
.jn-services li {display:flex;justify-content:space-between;gap:12px;align-items:center;border-top:1px solid #efeaf5}
.jn-services li a,.jn-services label {padding:12px 0}
.jn-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:8px;align-items:start}
.jn-finance {background:#f7f6fa;padding:18px;box-sizing:border-box}
.jn-finance details p {margin-top:0}
.jn-footer {position:fixed;bottom:0;left:0;right:0;z-index:25;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));background:#fff;border-top:1px solid #ddd6e8;padding:4px max(4px,calc((100% - 920px)/2)) calc(4px + env(safe-area-inset-bottom))}
.jn-footer>a,.jn-footer>button {display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-height:48px;color:#493858;font:600 .92rem/1.15 system-ui;text-decoration:none;border:none;background:none}
.jn-footer [aria-current] {color:#5924a0;border-radius:8px;background:#f0eafa}
.jn-footer>button:disabled {color:#70697a}
.jn-footer small {font-size:.65rem;margin-top:3px}
@media(max-width:380px){.jn-footer small{max-width:62px}.jn-fin-links>*{padding:10px}}
    `}</style>
    {children}
  </>;
}
