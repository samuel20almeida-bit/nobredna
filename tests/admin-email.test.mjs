import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowedAdminEmail, adminEmailCallback } from "../lib/admin-email.ts";

test("both the original and additional authorized addresses can request authentication",()=>{
  const env={NOBREDNA_ADMIN_EMAIL:"original@example.invalid",NOBREDNA_ADMIN_EMAILS:" additional@example.invalid, third@example.invalid "};
  assert.equal(isAllowedAdminEmail("original@example.invalid",env),true);
  assert.equal(isAllowedAdminEmail(" ADDITIONAL@EXAMPLE.INVALID ",env),true);
  assert.equal(isAllowedAdminEmail("third@example.invalid",env),true);
  assert.equal(isAllowedAdminEmail("other@example.invalid",env),false);
  assert.equal(isAllowedAdminEmail("",env),false);
  assert.equal(isAllowedAdminEmail("original@example.invalid",{}),false);
});
test("additional administrator can request access without replacing previous addresses",()=>{
 const env={NOBREDNA_ADMIN_EMAIL:"original@example.invalid",NOBREDNA_ADMIN_EMAILS:"second@example.invalid",NOBREDNA_ADMIN_EXTRA_EMAILS:"editor@example.invalid"};
 assert.equal(isAllowedAdminEmail("editor@example.invalid",env),true);
 assert.equal(isAllowedAdminEmail("original@example.invalid",env),true);
 assert.equal(isAllowedAdminEmail("second@example.invalid",env),true);
 assert.equal(isAllowedAdminEmail("other@example.invalid",env),false);
});
test("PKCE callback matches the trusted domain where the user requested the link",()=>{
 assert.equal(adminEmailCallback("https://nobredna.com.br"),"https://nobredna.com.br/auth/callback");
 assert.equal(adminEmailCallback("https://nobredna.vercel.app"),"https://nobredna.vercel.app/auth/callback");
 for(const origin of [null,"http://nobredna.com.br","https://nobredna.com.br.example.invalid","https://example.invalid","https://nobredna.com.br/another"])assert.equal(adminEmailCallback(origin),null);
});

