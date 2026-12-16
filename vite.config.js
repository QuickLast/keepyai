import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export default {base:'./',plugins:[{
 name:'keepi-offline-version',
 apply:'build',
 writeBundle(options,bundle){
   const hashes=Object.values(bundle).map(out=>createHash('sha256').update(out.type==='asset'?out.source:out.code).digest('hex')).sort().join();
   const version=createHash('sha256').update(hashes).digest('hex').slice(0,16);
   const p=(options.dir??'dist')+'/sw.js';
   writeFileSync(p,readFileSync(p,'utf8').replace('__KEEPI_BUILD__','keepi-shell-'+version));
 }
}]}
