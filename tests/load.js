'use strict';
// Runs js/data.js and js/model.js together, as the page does, and returns what the tests need.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..','js',f),'utf8');
module.exports=()=>vm.runInNewContext(read('data.js')+'\n'+read('model.js')+`
;({MAT,FLORA,HARD,DEF,LIDS,LIGHT,MODEL,VESSELS,TEMPLATES,MOIST,GROUPS,
  satP,satD,dewPoint,addWater,mist,recompute,resetEnv,stepMinute,envelope,plantScore,dliProj,ppfdLED,
  load(k){build=buildFrom(TEMPLATES[k]);recompute();resetEnv();},
  run(h){for(let i=0;i<h*60;i++)stepMinute();},
  get build(){return build},get geo(){return geo},get env(){return env}})`);
