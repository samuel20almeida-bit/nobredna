#!/bin/sh
set -eu
test "$VERCEL_ENV" = preview
npm test
mkdir app/admin-code-qa
cat >app/admin-code-qa/page.tsx <<'PAGE'
import {AdminLogin} from "@/components/admin-login";
export default function Demo(){
  return <section className="admin-login grid min-h-screen place-items-center px-4 py-10"><div className="w-full max-w-md min-w-0 p-6"><h1 className="text-5xl">Painel da Casa</h1><AdminLogin/></div></section>;
}
PAGE
npm run build
npm i --prefix /tmp/qa --ignore-scripts --no-audit playwright-core@1.55.0 @sparticuz/chromium@140.0.0
cp tests/admin-code-mobile.cjs /tmp/qa/
npm start -- -p 3050 &
sleep 3
node /tmp/qa/admin-code-mobile.cjs
