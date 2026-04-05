#!/usr/bin/env sh

npm install
npm t
npm run build
npm run deploy
