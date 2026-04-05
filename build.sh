#!/usr/bin/env sh

npm install
npm i --save-dev @types/jest
npm t
npm run build
