const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const scripts = [...fs.readFileSync('index.html','utf8').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
assert.equal(scripts.length,2); scripts.forEach(s => new vm.Script(s));
for (const [pass, msg] of vm.runInNewContext(scripts[0]+';verify()')) {console.log(pass?'PASS':'FAIL',msg); assert.ok(pass,msg)}
