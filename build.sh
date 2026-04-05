#!/usr/bin/env sh

npm install
npm t
npm run build
mkdir -p build
npm run deploy
