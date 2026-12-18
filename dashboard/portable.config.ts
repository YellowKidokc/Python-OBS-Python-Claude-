import {defineConfig} from 'vite'
export default defineConfig({
  publicDir:false,
  build:{outDir:'dist/local',lib:{entry:'src/portable.tsx',formats:['iife'],name:'FIS',fileName:()=> 'files.js',cssFileName:'files'}},
  define:{'process.env.NODE_ENV':'"production"'}
})
