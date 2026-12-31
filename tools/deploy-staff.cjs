#!/usr/bin/env node
// Build the staff calculator as a static site for Cloudflare Pages (behind Cloudflare Access), and deploy it.
//
//   node tools/deploy-staff.cjs --build            # dist/staff/ only; nothing leaves the computer
//   node tools/deploy-staff.cjs --zip              # dist/1-placeholder.zip and dist/2-staff.zip for drag-and-drop upload
//   node tools/deploy-staff.cjs --placeholder      # first time: deploy an empty page, then turn on Access (SECURITY.md)
//   node tools/deploy-staff.cjs                    # test, build and deploy with Wrangler
//
// Options: --api https://calculator-oofl.onrender.com (where quotes, payment links and receipts are served)
//          --project victoria-diamonds-staff (Cloudflare Pages project name)
// The upload does not check who can read the site. Turn on Cloudflare Access before the first real deploy.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),dist=path.join(root,'dist'),out=path.join(dist,'staff');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0?process.argv[i+1]:fallback;};
const flag=name=>process.argv.includes('--'+name);
const api=arg('api','https://calculator-oofl.onrender.com').replace(/\/+$/,''),project=arg('project','victoria-diamonds-staff');
const FILES=['index.html','style.css','ever-shop.js','natural-diamonds-data.js','natural-selector.js','prism-controls.js'];
const PLACEHOLDER='<!doctype html><title>Victoria Diamonds</title><meta name="robots" content="noindex"><p>Coming soon.</p>\n';

function build(){
 if(!/^(?:https:\/\/[^/]+|http:\/\/(?:127\.0\.0\.1|localhost):\d+)$/.test(api))throw new Error('--api must be an https origin (or a local http://127.0.0.1:port for testing)');
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 for(const file of FILES)fs.copyFileSync(path.join(root,file),path.join(out,file));
 const indexPath=path.join(out,'index.html');
 let html=fs.readFileSync(indexPath,'utf8');
 const meta='<meta name="calculator-api" content="" />';
 if(!html.includes(meta))throw new Error('index.html no longer has the calculator-api meta tag');
 html=html.replace(meta,`<meta name="calculator-api" content="${api}" />`).replace('<head>','<head>\n  <meta name="robots" content="noindex, nofollow" />');
 fs.writeFileSync(indexPath,html);
 // Allow exactly this build's inline scripts, by hash; no 'unsafe-inline'.
 const hashes=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>`'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
 const csp=["default-src 'self'",`script-src 'self' ${hashes.join(' ')}`,"style-src 'self' 'unsafe-inline'","img-src 'self' data:",`connect-src 'self' ${api}`,"frame-ancestors 'none'","base-uri 'none'","form-action 'self'"].join('; ');
 fs.writeFileSync(path.join(out,'_headers'),`/*\n  Content-Security-Policy: ${csp}\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Cache-Control: no-store\n`);
 console.log(`Built ${path.relative(root,out)}/ for API ${api} (${hashes.length} inline scripts allowed by hash).`);
}
function placeholderDir(){const dir=path.join(dist,'placeholder');fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),PLACEHOLDER);return dir;}
const run=(cmd,args,cwd=root)=>{console.log('$',cmd,args.join(' '));execFileSync(cmd,args,{cwd,stdio:'inherit'});};
const deploy=dir=>run('npx',['wrangler','pages','deploy',dir,'--project-name',project,'--branch','main','--commit-dirty=true']);

if(flag('placeholder'))deploy(placeholderDir());
else{
 if(!flag('build')&&!flag('zip'))run('npm',['test']);
 build();
 if(flag('zip')){
  for(const [name,dir] of [['1-placeholder',placeholderDir()],['2-staff',out]]){const zip=path.join(dist,name+'.zip');fs.rmSync(zip,{force:true});run('zip',['-qr',zip,'.'],dir);}
 }else if(!flag('build'))deploy(out);
}
