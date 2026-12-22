// Run before every release: node stamp.js
// Puts a fingerprint of each script behind its name in index.html, so a browser can never mix old and new files.
const fs=require('fs'),h=require('crypto');
fs.writeFileSync('index.html',fs.readFileSync('index.html','utf8').replace(/<script src="([\w.]+)(\?v=\w+)?"/g,(m,f)=>`<script src="${f}?v=${h.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0,8)}"`));
