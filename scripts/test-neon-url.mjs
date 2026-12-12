import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
const base="postgresql://borrower_owner:test-secret@ep-example-pooler.c-5.ap-southeast-1.aws.neon.tech/borrower?channel_binding=require&sslmode=require";
for(const input of [base, "'"+base+"'", "psql '"+base+"'", base.replace("-pooler",""),base.replace("&sslmode=require","")]){
 const r=spawnSync(process.execPath,["scripts/neon-url.mjs","--stdin"],{input,encoding:"utf8"});
 assert.equal(r.status,0,r.stderr);
 const u=new URL(r.stdout);assert.equal(u.hostname,"ep-example.c-5.ap-southeast-1.aws.neon.tech");assert.equal(u.searchParams.get("sslmode"),"require");
}
for(const input of ["",base.replace("/borrower?","/neondb?"),base.replace(".neon.tech",".example.com")]){
 const r=spawnSync(process.execPath,["scripts/neon-url.mjs","--stdin"],{input,encoding:"utf8"});
 assert.notEqual(r.status,0);assert.equal(r.stdout,"");assert.ok(!r.stderr.includes("test-secret"));
}
console.log("Neon URI normalization tests passed.");
