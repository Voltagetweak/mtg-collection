const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const load=source.slice(source.indexOf('async function loadDecks()'),source.indexOf('function renderHome()'));
const routes=source.slice(source.indexOf('function readCollectionRoute('),source.indexOf('function navigationBusy('));
const id='12345678-1234-4234-9234-123456789abc', other='abcdefab-1234-4234-9234-123456789abc';
async function setup(query,options={}){
 const location={href:'https://voltagetweak.github.io/mtg-collection/'+query};
 const rows=[{id,title:'Shopping wishlist',state:{wishlistCards:[]}},{id:other,title:'Deck',state:{}}];
 const tracking={selected:null,home:false,status:'',pushes:0};
 const history={state:options.history||null,replaceState(state,_title,url){this.state=state;if(url)location.href=url;},pushState(state){this.state=state;tracking.pushes++;}};
 const ctx={URL,URLSearchParams,location,history,epoch:0,user:options.signedOut?null:{id:'user'},rows:[],collectionRoute:null,db:{from(){return {select(){return {order:async()=>rows};}};}},check:x=>x,syncStatus:s=>tracking.status=s,renderDeckSelect(){},showNoLists(){tracking.home=true;},selectDeck(row,navigate=true){if(navigate)ctx.writeCollectionRoute(row.id);tracking.selected=row.id;}};
 vm.createContext(ctx);vm.runInContext(routes+load,ctx);await ctx.loadDecks();
 return {tracking,history,location};
}
test('direct wishlist and deck links open exact authorized list and create Back to Home',async()=>{
 for(const target of [id,other]){
  const r=await setup('?keep=1#list='+target);assert.equal(r.tracking.selected,target);assert.equal(r.history.state.id,target);assert.equal(r.tracking.pushes,1);assert.equal(r.location.href,'https://voltagetweak.github.io/mtg-collection/?keep=1');
 }
});
test('unknown, invalid, empty and repeated list requests safely return to home',async()=>{
 for(const query of ['#list=11111111-1111-4111-8111-111111111111','#list=bad','#list=','#list='+id+'&list='+other]){
  const r=await setup(query);assert.equal(r.tracking.selected,null);assert.equal(r.tracking.home,true);assert.equal(r.history.state.id,null);assert.match(r.tracking.status,/unavailable/);assert.equal(new URLSearchParams(new URL(r.location.href).hash.slice(1)).has('list'),false);
 }
});
test('direct link stays pending until authentication and authorized lists are available',async()=>{
 const r=await setup('#list='+id,{signedOut:true});assert.equal(r.tracking.selected,null);assert.equal(r.history.state,null);assert.equal(new URLSearchParams(new URL(r.location.href).hash.slice(1)).get('list'),id);
});
test('normal navigation restores existing history without opening an unrelated list',async()=>{
 const r=await setup('',{history:{mtgCollectionRoute:true,id:other,index:2}});assert.equal(r.tracking.selected,other);assert.equal(r.tracking.pushes,0);assert.equal(r.history.state.index,2);
 const home=await setup('');assert.equal(home.tracking.home,true);assert.equal(home.history.state.id,null);
});
