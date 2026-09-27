import {mkdir,copyFile,readdir,readFile,writeFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.resolve(process.argv[2]||path.join(root,'.local','HoneyAgent-Web'));
try{await stat(out);throw new Error('Output already exists; choose a new empty path: '+out)}catch(e){if(e.code!=='ENOENT')throw e;}
await mkdir(out,{recursive:true});
// Allowlist source types and roots. Never copy profiles, credentials, git or binaries.
async function copyTree(relative){
 for(const entry of await readdir(path.join(root,relative),{withFileTypes:true})){
  if(entry.name.startsWith('.')||entry.name==='node_modules')continue;
  const name=path.join(relative,entry.name);
  if(entry.isDirectory())await copyTree(name);
  else if(entry.isFile()&&/\.(tsx?|mjs|css|md|html)$/.test(entry.name)){
   await mkdir(path.dirname(path.join(out,name)),{recursive:true});await copyFile(path.join(root,name),path.join(out,name));
  }
 }
}
await copyTree('packages');await copyTree('apps/browser');
const original=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
const devDependencies=Object.fromEntries(Object.entries(original.devDependencies).filter(([name])=>!name.startsWith('electron')));
const manifest={name:'honeyagent-web',version:original.version,private:true,type:'module',scripts:{dev:'vite --config apps/browser/vite.config.mjs',build:'tsc --noEmit && vite build --config apps/browser/vite.config.mjs',preview:'vite preview --config apps/browser/vite.config.mjs'},dependencies:original.dependencies,devDependencies,engines:original.engines};
await writeFile(path.join(out,'package.json'),JSON.stringify(manifest,null,2)+'\n');
await writeFile(path.join(out,'tsconfig.json'),JSON.stringify({compilerOptions:JSON.parse(await readFile(path.join(root,'tsconfig.json'),'utf8')).compilerOptions,include:['packages','apps/browser/src']},null,2)+'\n');
await copyFile(path.join(root,'apps/browser/README.md'),path.join(out,'README.md'));
await copyFile(path.join(root,'apps/browser/package-lock.web.json'),path.join(out,'package-lock.json'));
await writeFile(path.join(out,'.gitignore'),'node_modules/\ndist-web/\n.local/\n.env\n.env.*\n*.log\n');
console.log('Exported browser source to '+out);
