const test=require('node:test');
const assert=require('node:assert/strict');
const {searchURL,safeApi,printsURL,paper,finishRows,matches}=require('../price-search.js');
test('catalogue search uses names, English and paper without list context',()=>{
 const url=new URL(searchURL('Sol Ring'));assert.equal(url.origin,'https://api.scryfall.com');assert.equal(url.searchParams.get('q'),'game:paper lang:en name:"Sol Ring"');
 assert.equal(new URL(searchURL('Island"')).searchParams.get('q'),'game:paper lang:en name:"Island"');
});
test('printing query retains oracle identity and restricts English paper',()=>{
 const u=new URL(printsURL({name:'Island',prints_search_uri:'https://api.scryfall.com/cards/search?q=oracleid%3A123&unique=prints'}));
 assert.equal(u.searchParams.get('q'),'oracleid:123 game:paper lang:en');assert.equal(u.searchParams.get('unique'),'prints');
 assert.throws(()=>safeApi('https://bad.example/cards/search'));assert.equal(new URL(printsURL({name:'Island',prints_search_uri:'https://bad.example/'})).origin,'https://api.scryfall.com');
});
test('price finishes stay aligned and unavailable is not priced',()=>{
 const d={lang:'en',games:['paper'],finishes:['foil'],prices:{eur:'1.00',eur_foil:'2.50'}};
 assert.ok(paper(d));assert.deepEqual(finishRows(d,10),[{label:'Nonfoil',value:null},{label:'Foil',value:25}]);
 assert.deepEqual(finishRows(d,null),[{label:'Nonfoil',value:null},{label:'Foil',value:2.5}]);
 assert.equal(paper({...d,lang:'ja'}),false);assert.equal(paper({...d,games:['arena']}),false);
 assert.deepEqual(finishRows({...d,finishes:['nonfoil','foil','etched'],prices:{eur:null,eur_foil:'0',eur_etched:'4'}},10),[{label:'Nonfoil',value:null},{label:'Foil',value:0},{label:'Etched foil',value:40}]);
});
test('filter can match set name, collector number and release year',()=>{const d={set_name:'Dominaria United',set:'dmu',collector_number:'278',released_at:'2022-09-09'};assert.ok(matches(d,'dmu #278'));assert.ok(matches(d,'Dominaria 2022'));assert.ok(!matches(d,'dmu 279'));});

test('read-only dialog flow works without an active list and makes only GET requests',async()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 class Element {
   constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.value='';this.hidden=false;this.open=false;this.events={};}
   append(...children){this.children.push(...children);}
   replaceChildren(){this.children=[];}
   addEventListener(name,callback){this.events[name]=callback;}
   showModal(){this.open=true;}
   close(){this.open=false;this.events.close?.();}
   focus(){}
 }
 const ids=['priceSearchDialog','priceResults','priceSearchNotice','priceTools','priceMore','priceFilter','openPriceSearch','priceName','priceSearchForm','priceBack','closePriceSearch'];
 const elements=Object.fromEntries(ids.map(id=>[id,new Element(id)])),calls=[];
 const p={id:'a',name:'Island',type_line:'Basic Land',lang:'en',games:['paper'],finishes:['foil'],set:'dmu',set_name:'Dominaria United',collector_number:'278',prices:{eur_foil:'2.50'},prints_search_uri:'https://api.scryfall.com/cards/search?q=oracleid%3A123&unique=prints'};
 const context={document:{getElementById:id=>elements[id],createElement:tag=>new Element(tag)},URL,AbortController,Intl,setTimeout,getArt:()=>null,getHighArt:()=>null,bindArtPreview(){},hideArtPreview(){},marketURL:()=> 'https://scryfall.com/card/dmu/278',fetch:async(url,options)=>{calls.push({url:String(url),method:options?.method||'GET'});return {ok:true,status:200,json:async()=>String(url).includes('frankfurter')?{rates:{NOK:10},date:'2026-12-24'}:{data:[p],has_more:false}};}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../price-search.js'),'utf8'),context);
 const wait=()=>new Promise(r=>setImmediate(r));
 elements.openPriceSearch.onclick();elements.priceName.value='Island';elements.priceSearchForm.onsubmit({preventDefault(){}});await wait();
 assert.equal(elements.priceResults.children.length,1);
 elements.priceResults.children[0].children.at(-1).onclick();await wait();
 assert.match(elements.priceSearchNotice.textContent,/NOK/);
 const printing=elements.priceResults.children[0],prices=printing.children[0].children[2];
 assert.equal(prices.children[0].children[1].textContent,'Unavailable');
 assert.match(prices.children[1].children[1].textContent,/25\.00/);
 elements.priceFilter.value='different set';elements.priceFilter.oninput();assert.equal(elements.priceResults.children.length,0);
 elements.priceBack.onclick();assert.equal(elements.priceResults.children.length,1);
 elements.closePriceSearch.onclick();assert.equal(elements.priceSearchDialog.open,false);
 assert.ok(calls.every(c=>c.method==='GET'&&/https:\/\/(api\.scryfall\.com|api\.frankfurter\.dev)/.test(c.url)));
});
