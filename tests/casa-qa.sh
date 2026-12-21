#!/bin/sh
set -eu
test "$VERCEL_ENV" = preview
npm test
npm run build
npm i --prefix /tmp/qa --ignore-scripts --no-audit playwright-core@1.55.0 @sparticuz/chromium@140.0.0
cp tests/casa-mobile.cjs tests/shop-mobile.cjs /tmp/qa/
npm start -- -p 3050 &
sleep 3
node /tmp/qa/casa-mobile.cjs
node /tmp/qa/shop-mobile.cjs
