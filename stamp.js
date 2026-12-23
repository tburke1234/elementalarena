// Run before every release: node stamp.js
// Puts a fingerprint of each script behind its name in index.html, so a browser can never mix old and new files.
const fs=require('fs'),h=require('crypto');
fs.writeFileSync('index.html',fs.readFileSync('index.html','utf8').replace(/<script src="([\w.]+)(\?v=\w+)?"/g,(m,f)=>`<script src="${f}?v=${h.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0,8)}"`));
// The real guy has his own page: one fingerprint for all his files.
const g=fs.readdirSync('guy').filter(f=>/\.(js|json|bin|webp)$/.test(f)).sort(),k=h.createHash('sha1');for(const f of g)k.update(fs.readFileSync('guy/'+f));const v=k.digest('hex').slice(0,8),t=h.createHash('sha1').update(fs.readFileSync('three.min.js')).digest('hex').slice(0,8);
fs.writeFileSync('guy/index.html',fs.readFileSync('guy/index.html','utf8').replace(/(guy\.(?:js|bin))(\?\w+)?"/g,(m,f)=>`${f}?${v}"`).replace(/three\.min\.js(\?v=\w+)?"/,`three.min.js?v=${t}"`));
