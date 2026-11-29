import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {BRANCH,FALSE_CAPABILITIES,git,paths,verifyReversoRevpub002} from './check-reverso-revpub002.mjs';
import {checkReversoRevpub002Environment} from './check-reverso-revpub002-deployment.mjs';

const BASE='1ce7fb1baa42ad3dfb919f10fc8e06e0adbfdd48';
const BASE_TREE='e45c0287e52321fe9d7c9f765eab1533d04290f4';
const MANIFEST='docs/release/JENIOS-PILOT-SUCCESSOR.json';
const SELF='scripts/check-jenios-pilot-successor.mjs';
const pin='fe1bbfa04e452b0ba7d90c5ef189a226d29f32461af5faca1ac55c1427e79e12';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const planEnv=(env,head)=>{
 const scope=checkReversoRevpub002Environment(env);
 assert.equal(scope.ok,true,scope.reason);
 if(env.VERCEL_ENV)assert.equal(env.VERCEL_GIT_COMMIT_SHA,head,'PILOT_CHECKOUT_SHA_MISMATCH');
 if(env.VERCEL_ENV!=='preview')assert.notEqual(env.JENIOS_LOJAS_PILOTO,'true','PILOT_FIXTURES_REQUIRE_PREVIEW');
 return scope;
};

export function verifySuccessor(env=process.env) {
 const head=git('rev-parse','HEAD').toString().trim();
 const scope=planEnv(env,head);
 assert.equal(git('rev-parse',BASE+'^{tree}').toString().trim(),BASE_TREE,'PILOT_BASE_TREE_MISMATCH');
 assert.equal(git('diff','--name-status','--no-renames','-z','HEAD').length,0,'PILOT_DIRTY_CHECKOUT');
 assert.equal(git('ls-files','--others','--exclude-standard','-z').length,0,'PILOT_UNTRACKED_SOURCE');
 const bytes=readFileSync(MANIFEST);
 assert.equal(digest(bytes),pin,'PILOT_MANIFEST_MISMATCH');
 const m=JSON.parse(bytes);
 assert.equal(m.baseline,BASE);
 assert.equal(m.scope,'web-only-disabled-finance');
 assert.equal(m.releaseBranch,BRANCH);
 const historical=paths(git('ls-tree','-r','--name-only','-z',BASE));
 const result=verifyReversoRevpub002({tracked:historical,read:name=>git('show',BASE+':'+name)});
 assert.equal(result.exactSource,true);
 assert.equal(result.publicationScope,m.scope);
 for(const flag of FALSE_CAPABILITIES)assert.equal(result[flag],false);
 const changed=paths(git('diff','--name-only','--no-renames','-z',BASE,head)).sort();
 assert.deepEqual(changed,[...Object.keys(m.delta),SELF,MANIFEST].sort(),'PILOT_DELTA_MISMATCH');
 for(const path of changed){
  const stat=lstatSync(path);
  assert.ok(stat.isFile()&&!stat.isSymbolicLink()&&!(stat.mode&0o111),'PILOT_INVALID_FILE_MODE');
  const index=git('ls-tree',head,'--',path).toString();
  assert.ok(index.startsWith('100644 blob '),'PILOT_INDEX_MODE_MISMATCH');
  if(path!==SELF&&path!==MANIFEST)assert.equal(digest(readFileSync(path)),m.delta[path],path);
 }
 const self=readFileSync(SELF,'utf8');
 const normalized=self.replace(/^const pin='[0-9a-f]{64}';$/m,"const pin='PIN_TO_SET';");
 assert.notEqual(self,normalized,'PILOT_PIN_MISSING');
 assert.equal(digest(normalized),m.checker,'PILOT_CHECKER_MISMATCH');
 return {ok:true,head,mode:scope.mode,realBillingAllowed:false};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 console.log('JENIOS_PILOT_SUCCESSOR_PASS',verifySuccessor());
}
