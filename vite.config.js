import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const publicFileHashes=(dir)=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
 const path=join(dir,entry.name);
 return entry.isDirectory()?publicFileHashes(path):[createHash('sha256').update(path).update(readFileSync(path)).digest('hex')];
});
export default {base:'./',plugins:[{
 name:'keepi-offline-version',
 apply:'build',
 writeBundle(options,bundle){
   // Stable URLs in public/ may change without changing the app bundle.
   const hashes=[...Object.values(bundle).map(out=>createHash('sha256').update(out.type==='asset'?out.source:out.code).digest('hex')),...publicFileHashes('public')].sort().join();
   const version=createHash('sha256').update(hashes).digest('hex').slice(0,16);
   const p=(options.dir??'dist')+'/sw.js';
   writeFileSync(p,readFileSync(p,'utf8').replace('__KEEPI_BUILD__','keepi-shell-'+version));
 }
}]}
