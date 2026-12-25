'use strict';
const $=id=>document.getElementById(id), el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* Commander color themes: purely visual; no collection or auth changes. */
const themeColors={
 W:{tone:[157,128,68],light:[246,225,174],name:'White'},
 U:{tone:[48,111,191],light:[163,208,255],name:'Blue'},
 B:{tone:[100,82,122],light:[209,188,231],name:'Black'},
 R:{tone:[190,73,56],light:[255,179,158],name:'Red'},
 G:{tone:[62,134,77],light:[181,224,163],name:'Green'},
 C:{tone:[104,119,137],light:[208,219,230],name:'Colorless'}
};
const themeNames={WU:'Azorius',WB:'Orzhov',WR:'Boros',WG:'Selesnya',UB:'Dimir',UR:'Izzet',UG:'Simic',BR:'Rakdos',BG:'Golgari',RG:'Gruul',WUB:'Esper',WUR:'Jeskai',WUG:'Bant',WBR:'Mardu',WBG:'Abzan',WRG:'Naya',UBR:'Grixis',UBG:'Sultai',URG:'Temur',BRG:'Jund',WUBR:'Four-color (no green)',WUBG:'Four-color (no red)',WURG:'Four-color (no black)',WBRG:'Four-color (no blue)',UBRG:'Four-color (no white)',WUBRG:'Five-color'};
const themeCache=new Map();
const themeLabel=el('p','small');
themeLabel.hidden=true;
$('deckTitle').after(themeLabel);
const themeStyle=el('style');
themeStyle.textContent=`
@media screen {
body[data-mtg-theme]{background:var(--mtg-bg);color:#f0f1f3}
body[data-mtg-theme] #app header{background:linear-gradient(145deg,var(--mtg-header),var(--mtg-bg));border-bottom-color:var(--mtg-border);border-top:4px solid transparent;border-image:var(--mtg-stripe) 1}
body[data-mtg-theme] .tools{background:var(--mtg-bg)}
body[data-mtg-theme] .tile{background:var(--mtg-tile);border-color:var(--mtg-edge)}
body[data-mtg-theme] .tile.done{background:var(--mtg-owned);border-color:var(--mtg-accent);box-shadow:inset 0 0 0 1px var(--mtg-accent)}
body[data-mtg-theme] .art{background:var(--mtg-bg)}
body[data-mtg-theme] .metric,body[data-mtg-theme] button,body[data-mtg-theme] select,body[data-mtg-theme] input[type=number],body[data-mtg-theme] input[type=search]{background:var(--mtg-control);border-color:var(--mtg-border);color:#f0f1f3}
body[data-mtg-theme] dialog,body[data-mtg-theme] .pickerhead{background:var(--mtg-header);border-color:var(--mtg-border)}
body[data-mtg-theme] .option{border-color:var(--mtg-border)}
body[data-mtg-theme] .market,body[data-mtg-theme] .tag,body[data-mtg-theme] a,body[data-mtg-theme] .sync,body[data-mtg-theme] #deckThemeLabel{color:var(--mtg-accent)}
body[data-mtg-theme] p,body[data-mtg-theme] .metric span,body[data-mtg-theme] footer,body[data-mtg-theme] .versionline{color:#c9cdd3}
body[data-mtg-theme] progress,body[data-mtg-theme] input[type=checkbox]{accent-color:var(--mtg-accent)}
body[data-mtg-theme] button:focus-visible,body[data-mtg-theme] input:focus-visible,body[data-mtg-theme] select:focus-visible,body[data-mtg-theme] a:focus-visible{outline:2px solid var(--mtg-accent);outline-offset:2px}
body[data-mtg-theme] #deckThemeLabel{font-weight:600;margin:2px 0 9px}
}`;
document.head.append(themeStyle);
themeLabel.id='deckThemeLabel';
function themePalette(identity){
 const ids=['W','U','B','R','G'].filter(c=>identity.includes(c));
 const k=ids.join(''), used=ids.length?ids:['C'];
 const colored=used;
 const tones=(colored.length?colored:used).map(c=>themeColors[c].tone);
 const dominant=tones[tones.length-1];
 const secondary=tones[0];
 const rgb=(a)=>'rgb('+a.map(v=>Math.round(v)).join(',')+')';
 const mix=(a,b,t)=>rgb(a.map((v,i)=>v*(1-t)+b[i]*t));
 const black=ids.includes('B'), base=black?[12,12,17]:[14,16,20];
 const accent=themeColors[(colored.length?colored:used).slice(-1)[0]].light;
 const stripes=used.map(c=>c==='B'?'#44364e':rgb(themeColors[c].light));
 const gradient='linear-gradient(90deg,'+stripes.map((v,i)=>v+' '+Math.round(i/stripes.length*100)+'% '+Math.round((i+1)/stripes.length*100)+'%').join(',')+')';
 const name=ids.length===0?'Colorless':ids.length===1?themeColors[k].name:themeNames[k]||'Multicolor';
 return {name,key:k||'C',identity:ids,vars:{
 '--mtg-bg':mix(base,dominant,black?.065:.09),
 '--mtg-header':mix(base,secondary,black?.22:.24),
 '--mtg-tile':mix(base,dominant,.15),
 '--mtg-control':mix(base,dominant,.24),
 '--mtg-edge':mix(base,dominant,.32),
 '--mtg-border':mix(base,dominant,.47),
 '--mtg-owned':mix(base,dominant,.29),
 '--mtg-accent':rgb(accent),
 '--mtg-stripe':gradient
 }};
}
function clearDeckTheme(){
 document.body.removeAttribute('data-mtg-theme');
 themeLabel.hidden=true;themeLabel.textContent='';
}
function applyDeckTheme(identity){
 if(!Array.isArray(identity)){clearDeckTheme();return;}
 const t=themePalette(identity);
 for(const [name,value] of Object.entries(t.vars))document.body.style.setProperty(name,value);
 document.body.dataset.mtgTheme=t.key;
 themeLabel.textContent=t.name+' · '+(t.identity.length?t.identity.map(c=>themeColors[c].name).join(' / '):'No colors');
 themeLabel.hidden=false;
}
function listTheme(value){return typeof value==='string'&&(value==='main'||value==='auto'||value==='C'||(/^[W]?[U]?[B]?[R]?[G]?$/.test(value)&&value.length>0))?value:'main';}
function applyListTheme(){if(!active){clearDeckTheme();return;}const key=listTheme(active.state?.listTheme);if(key==='main'){clearDeckTheme();themeLabel.textContent='Main theme';themeLabel.hidden=false;return;}applyDeckTheme(key==='auto'?themeCache.get(active.id):key==='C'?[]:[...key]);if(!themeLabel.hidden)themeLabel.textContent+=' · '+(key==='auto'?'Auto':'Custom');}
function themeSelect(value='main'){const select=el('select');select.setAttribute('aria-label','List theme');const keys=['main','auto','C'];for(let count=1;count<=5;count++)for(let mask=1;mask<32;mask++){const key=[...'WUBRG'].filter((_,i)=>mask&(1<<i)).join('');if(key.length===count)keys.push(key);}for(const key of keys){const label=key==='main'?'Main theme':key==='auto'?'Automatic (card colors)':key==='C'?'Colorless':themeNames[key]?themeNames[key]+' · '+[...key].map(c=>themeColors[c].name).join(' / '):[...key].map(c=>themeColors[c].name).join(' / ');const option=el('option','',label);option.value=key;select.append(option);}select.value=listTheme(value);return select;}
async function renameListRecord(row,title){
 title=title.trim();if(!title||title.length>200)throw Error('Enter a name of 1 to 200 characters.');
 const previous=Date.parse(row.updated_at);if(!Number.isFinite(previous))throw Error('Invalid collection revision');
 const next=new Date(Math.max(Date.now(),previous+1)).toISOString();
 const result=check(await db.from('mtg_decks').update({title,updated_at:next}).eq('id',row.id).eq('updated_at',row.updated_at).select('id,title,cards,state,updated_at'));
 if(!Array.isArray(result)||result.length!==1)throw Error('Collection changed on another device. Sync and retry.');return result[0];
}
function renameList(){
 if(!wishlistAvailable()||!active)return;const target=active,dialog=el('dialog','deckCreate'),name=orderInput(dialog,'List name',target.title),notice=el('p','small'),save=el('button','','Save'),cancel=el('button','','Cancel');
 dialog.id='renameListDialog';dialog.prepend(el('h2','','Rename list'));notice.setAttribute('aria-live','polite');save.classList.add('primary');const actions=el('div','compactDialogActions');actions.append(cancel,save);dialog.append(notice,actions);
 name.maxLength=200;cancel.onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();name.focus();name.select();
 const submit=async()=>{if(!wishlistAvailable()||active?.id!==target.id){notice.textContent='Wait for sync, or reopen Rename list.';return;}const title=name.value.trim();if(!title||title.length>200){notice.textContent='Enter a name of 1 to 200 characters.';return;}if(active.title!==target.title){notice.textContent='The name changed on another device. Reopen Rename list.';return;}if(title===target.title){dialog.close();return;}
 const token=epoch,snapshot=active;orderSaving=true;save.disabled=true;cancel.disabled=true;name.disabled=true;try{const row=await renameListRecord(snapshot,title);if(token!==epoch||!user||active?.id!==target.id)return;
 active=row;rows=rows.map(r=>r.id===row.id?row:r).sort((a,b)=>a.title.localeCompare(b.title));renderDeckSelect();$('deckTitle').textContent=(isWishlist(row)?'Wishlist · ':'')+row.title;syncStatus('Synced · '+new Date(row.updated_at).toLocaleTimeString());dialog.close();
 }catch(e){notice.textContent=err(e);}finally{orderSaving=false;save.disabled=false;cancel.disabled=false;name.disabled=false;}};
 save.onclick=submit;name.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!save.disabled)submit();}});dialog.addEventListener('cancel',e=>{if(save.disabled)e.preventDefault();});
}
async function changeListTheme(){if(!wishlistAvailable()||!active)return;const target=active;const dialog=el('dialog','compactDialog'),select=themeSelect(target.state?.listTheme),save=el('button','','Save'),cancel=el('button','','Cancel');dialog.append(el('h2','','List theme'),select,save,cancel);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});cancel.onclick=()=>dialog.close();save.onclick=async()=>{if(!wishlistAvailable()||active?.id!==target.id){dialog.close();return;}orderSaving=true;try{const row=await conditionalDeckPatch(target,{listTheme:select.value});if(user&&active?.id===target.id){rows=rows.map(r=>r.id===row.id?row:r);active=row;state={...row.state};applyListTheme();}dialog.close();}catch(e){alert(err(e));}finally{orderSaving=false;}};dialog.showModal();}
function rememberCommanderTheme(identity){
 if(!active)return;
 themeCache.set(active.id,identity.slice());
 applyListTheme();
}

const config=window.MTG_CONFIG||{};
let recovery=null, db, user=null, active=null, rows=[], cards=[], state={}, pending=Object.create(null), saving=false, polling=false, blocked=false, epoch=0, authBusy=false, mfaChecking=false, mfaUserId=null, factorId=null, selection=null, pickerToken=0, options=[], market={prices:{},rate:null,at:null}, marketBusy=false, listView=false, tiles=[], detailCard=null, detailCopy=null, purchaseDraft=null, pickerReturn=null, scanToken=0;
const hasPending=()=>Object.keys(pending).length>0;
const key=(c,i)=>c.name+'#'+i, vk=(c,i)=>'version:'+key(c,i), pk=c=>'paid:'+c.name;
const actual=(c,i)=>({...c,...(state[vk(c,i)]||{})});
const mid=v=>v.set+'/'+v.number+'/'+(v.finish||'unspecified');
const api=v=>'https://api.scryfall.com/cards/'+encodeURIComponent(v.set)+'/'+encodeURIComponent(v.number);
const printURL=v=>'https://scryfall.com/card/'+encodeURIComponent(v.set)+'/'+encodeURIComponent(v.number);
const money=(v,cur='NOK')=>new Intl.NumberFormat('en-GB',{style:'currency',currency:cur,maximumFractionDigits:2}).format(v);
const fmt=v=>market.rate?money(v*market.rate):money(v,'EUR');
const purchaseCurrencies=['NOK','EUR','USD','GBP','SEK','DKK'],purchaseCurrencyKey=c=>'purchaseCurrency:'+c.name;
function preferredPurchaseCurrency(){try{const c=localStorage.getItem('mtg.purchaseCurrency');return purchaseCurrencies.includes(c)?c:'NOK';}catch(e){return 'NOK';}}
function rememberPurchaseCurrency(c){try{localStorage.setItem('mtg.purchaseCurrency',c);}catch(e){}}
function scaledDecimal(raw,places){const s=String(raw).trim().replace(',','.');if(!(places===2?/^[0-9]{1,9}(\.[0-9]{1,2})?$/:/^[0-9]{1,9}(\.[0-9]{1,6})?$/).test(s))throw Error('Enter a valid amount or exchange rate.');const [whole,fraction='']=s.split('.');return BigInt(whole)*10n**BigInt(places)+BigInt(fraction.padEnd(places,'0'));}
function purchaseEntry(raw,currency,rate){if(!purchaseCurrencies.includes(currency))throw Error('Unsupported currency');const a=scaledDecimal(raw,2),r=currency==='NOK'?1000000n:scaledDecimal(rate,6);if(r<=0n||r>100000000000n)throw Error('Enter a positive exchange rate.');const cents=(a*r+500000n)/1000000n;if(cents>99999999999n)throw Error('Converted amount is too large.');return {amount:(Number(a)/100).toFixed(2),currency,rate:(Number(r)/1000000).toFixed(6).replace(/0+$/,'').replace(/\.$/,''),nok:Number(cents)/100};}
function purchaseHistory(c,s){const raw=s[purchaseCurrencyKey(c)];if(!Array.isArray(raw)||!raw.length||raw.length>500||s[pk(c)]==null)return null;try{const clean=raw.map(e=>{const v=purchaseEntry(e.amount,e.currency,e.rate);if(typeof e.nok!=='number'||!Number.isFinite(e.nok)||Math.round(e.nok*100)!==Math.round(v.nok*100))throw Error('Invalid record');if(Number.isInteger(e.copy)&&e.copy>=0&&e.copy<c.qty)v.copy=e.copy;return v;});return clean.reduce((sum,e)=>sum+Math.round(e.nok*100),0)===Math.round(Number(s[pk(c)])*100)?clean:null;}catch(e){return null;}}
function replacePurchasePrice(c,entry){return {[pk(c)]:entry?.nok??null,[purchaseCurrencyKey(c)]:entry?[entry]:null};}
function appendPurchasePrice(c,s,entry,copy=null){if(!entry)return {};let h=purchaseHistory(c,s);if(!h){h=[];if(s[pk(c)]!=null)h.push(purchaseEntry(Number(s[pk(c)]).toFixed(2),'NOK','1'));}if(h.length>=500)throw Error('Purchase history is full. Edit the recorded total instead.');h.push(copy===null?entry:{...entry,copy});return {[pk(c)]:h.reduce((sum,e)=>sum+Math.round(e.nok*100),0)/100,[purchaseCurrencyKey(c)]:h};}
function newPurchaseDraft(){const currency=preferredPurchaseCurrency();return {amount:'',currency,rate:currency==='NOK'?'1':''};}
function fullPurchaseHistory(c,s){
 const history=purchaseHistory(c,s);if(history)return history;
 const total=recordedTotal(c,s);return total===null?[]:[purchaseEntry(total.toFixed(2),'NOK','1')];
}
function copyPurchaseHistory(c,s,i){return fullPurchaseHistory(c,s).filter(e=>e.copy===i);}
function historyTotal(entries){return entries.reduce((n,e)=>n+Math.round(e.nok*100),0)/100;}
function purchaseHistoryPatch(c,entries){
 if(entries.length>500)throw Error('Purchase history is full.');
 return {[pk(c)]:entries.length?historyTotal(entries):null,[purchaseCurrencyKey(c)]:entries.length?entries:null};
}
function replaceCopyPrice(c,s,i,entry){
 if(!Number.isInteger(i)||i<0||i>=c.qty)throw Error('Copy unavailable.');
 const history=fullPurchaseHistory(c,s).filter(e=>e.copy!==i);
 if(entry)history.push({...entry,copy:i});
 return purchaseHistoryPatch(c,history);
}
function copyPriceDraft(c,s,i){const entries=copyPurchaseHistory(c,s,i);if(entries.length===1){const e=entries[0];return {amount:e.amount,currency:e.currency,rate:e.rate};}return entries.length?{amount:historyTotal(entries).toFixed(2),currency:'NOK',rate:'1'}:newPurchaseDraft();}
function copyRemovalAllowed(c,s,i){
 if(!Number.isInteger(i)||i<0||i>=c.qty||s[key(c,i)]||s[orderKey(c,i)]===true||copyPurchaseHistory(c,s,i).length)return false;
 if(extra(s,extraOwnedKey(c))||extra(s,extraOrderedKey(c)))return false;
 if(vendorOrders(s).some(o=>o.lines.some(l=>l.name===c.name)))return false;
 const history=fullPurchaseHistory(c,s);
 // A legacy payment cannot be attributed to any specific copy.
 if(history.some(e=>e.copy===undefined))return false;
 return true;
}
function removeCopyPatch(list,s,c,i){
 if(!copyRemovalAllowed(c,s,i))throw Error('Only a copy without ownership, orders or recorded payments can be removed. Unassigned payments and linked vendor orders must be resolved first.');
 const patch={};
 const next=list.flatMap(x=>x.name!==c.name?[x]:x.qty===1?[]:[{...x,qty:x.qty-1}]);
 patch.wishlistCards=validateCards(next,true);
 for(let j=i;j<c.qty;j++){
  const k=key(c,j),o=orderKey(c,j),v=vk(c,j),last=j===c.qty-1;
  patch[k]=!last&&!!s[key(c,j+1)];
  patch[o]=!last&&!patch[k]&&s[orderKey(c,j+1)]===true;
  patch[v]=!last&&validVersion(s[vk(c,j+1)])?s[vk(c,j+1)]:null;
 }
 const history=fullPurchaseHistory(c,s).map(e=>Number.isInteger(e.copy)&&e.copy>i?{...e,copy:e.copy-1}:e);
 Object.assign(patch,purchaseHistoryPatch(c,history));
 if(c.qty===1){patch[extraOwnedKey(c)]=0;patch[extraOrderedKey(c)]=0;patch[orderCostKey(c)]=null;}
 // Counts and paid totals of remaining copies do not change, so a valid existing order allocation remains valid.
 return patch;
}
async function removeWishlistCopy(c,i){
 if(!wishlistAvailable()||!isWishlist(active)||!copyRemovalAllowed(c,state,i))return;
 const snapshot=active;
 const token=epoch;orderSaving=true;
 try{const v=actual(c,i),patch=removeCopyPatch(cards,state,c,i);if(collectionTileEntries(cards,true).find(t=>t.indices.includes(i)&&t.c.name===c.name)?.indices.length===1)patch.wishlistEmptyPrintings=retainEmptyPrinting(state,c,v);const row=await conditionalDeckPatch(snapshot,patch);if(token!==epoch||!user)return;closeCollectionDialogs();orderSaving=false;acceptStackRow(row);stackNotice('Removed 1 copy','success',printingIdentity(c.name,v));syncStatus('Synced · '+new Date(row.updated_at).toLocaleTimeString());}
 catch(e){stackNotice('Could not save: '+err(e),'error');}finally{orderSaving=false;}
}
function reconcileCopyPriceOrderCost(c,s,i,p){
 const old=knownOrderCost(c,s),after={...s,...p};
 if(!old){reconcileOrderCost(c,s,p);return;}
 const nextTotal=recordedTotal(c,after),delta=historyTotal(copyPurchaseHistory(c,after,i))-historyTotal(copyPurchaseHistory(c,s,i));
 const nok=Math.round((old.nok+(isOrderedInState(c,s,i)?delta:0))*100)/100;
 if(nextTotal!==null&&orderCounts(c,after).ordered&&nok>=0&&nok<=nextTotal)p[orderCostKey(c)]=orderAllocation(c,after,nok,old.complete);
 else p[orderCostKey(c)]=null;
}
function isOrderedInState(c,s,i){return !s[key(c,i)]&&s[orderKey(c,i)]===true;}
function showCopyPriceEditor(c,i,host){
 const group=el('div','paidEditor'),draft=copyPriceDraft(c,state,i),initial={...draft},entries=copyPurchaseHistory(c,state,i),legacy=fullPurchaseHistory(c,state).filter(e=>e.copy===undefined);
 group.append(el('div','','Recorded purchase price · this copy'));host.append(group);
 const fields=currencyFields(group,draft),notice=el('p','small',legacy.length?'Unassigned older payments: '+money(historyTotal(legacy))+' for this card name. They are preserved separately.':'Only this copy’s recorded price changes.'),save=el('button','','Save price');
 group.append(notice,save);
 save.onclick=async()=>{
  if(!wishlistAvailable()||!active||detailCard?.name!==c.name||detailCopy!==i){notice.textContent='Wait for sync and reopen this copy if needed.';return;}
  if(draft.amount===initial.amount&&draft.currency===initial.currency&&draft.rate===initial.rate)return;
  let entry;try{entry=fields.entry();}catch(e){notice.textContent=err(e);return;}
  if(!entry&&!entries.length)return;
  if(JSON.stringify(entries)!==JSON.stringify(copyPurchaseHistory(c,state,i))){notice.textContent='This copy’s payments changed on another device. Reopen it before editing.';return;}
  if((!entry||entries.length>1)&&!confirm(entry?'Replace the recorded payments for this copy?':'Clear the recorded purchase price for this copy?'))return;
  const snapshot=active,token=epoch;orderSaving=true;save.disabled=true;
  try{const p=replaceCopyPrice(c,state,i,entry);reconcileCopyPriceOrderCost(c,state,i,p);
   const row=await conditionalDeckPatch(snapshot,p);if(token!==epoch||!user)return;
   active=row;rows=rows.map(r=>r.id===row.id?row:r);state={...row.state};rememberPurchaseCurrency(draft.currency);syncTiles();update();openCard(c,i);
   syncStatus('Synced · '+new Date(row.updated_at).toLocaleTimeString());
  }catch(e){notice.textContent=err(e);}finally{orderSaving=false;save.disabled=false;}
 };
 if(entries.length>1){const breakdown=el('details','purchaseBreakdown');breakdown.append(el('summary','','View payments for this copy'));for(const e of entries)breakdown.append(el('p','small',e.amount+' '+e.currency+' × '+e.rate+' = '+money(e.nok)));group.append(breakdown);}
}
function recordedPurchaseDraft(c,s){const h=purchaseHistory(c,s);if(h?.length===1)return {amount:h[0].amount,currency:h[0].currency,rate:h[0].rate};return s[pk(c)]!=null?{amount:Number(s[pk(c)]).toFixed(2),currency:'NOK',rate:'1'}:newPurchaseDraft();}
function currencyFields(parent,draft,onEdit=()=>{}){
 const group=el('div','currencyFields'),row=el('div','currencyRow'),amount=el('input'),selector=el('select'),rateLabel=el('label','paidEditor'),rate=el('input'),preview=el('p','market currencyPreview');let serial=0,loading=false;
 amount.type='text';amount.inputMode='decimal';amount.placeholder='Amount paid';amount.value=draft.amount;amount.setAttribute('aria-label','Purchase amount');
 for(const c of purchaseCurrencies){const o=el('option','',c);o.value=c;selector.append(o);}selector.value=draft.currency;selector.setAttribute('aria-label','Purchase currency');row.append(amount,selector);
 rate.type='text';rate.inputMode='decimal';rate.placeholder='Enter exchange rate';rate.value=draft.rate;rate.setAttribute('aria-label','NOK per unit of purchase currency');const rateText=el('span');rateLabel.append(rateText,rate);group.append(row,rateLabel,preview);parent.append(group);
 const entry=()=>draft.amount.trim()===''?null:purchaseEntry(draft.amount,draft.currency,draft.rate);
 function render(){rateLabel.hidden=draft.currency==='NOK';rateText.textContent='Exchange rate · NOK per '+draft.currency;try{const e=entry();preview.textContent=e?'Recorded value: '+money(e.nok):loading?'Loading reference exchange rate…':'Leave blank if unknown.';}catch(e){preview.textContent=loading?'Loading reference exchange rate…':'Enter a valid amount and exchange rate.';}}
 async function load(){if(draft.currency==='NOK'||draft.rate.trim())return;const token=++serial,code=draft.currency,session=epoch;loading=true;render();try{const response=await fetch('https://api.frankfurter.dev/v1/latest?base='+code+'&symbols=NOK');if(!response.ok)throw Error('Rate unavailable');const data=await response.json(),n=data.rates?.NOK;if(token===serial&&session===epoch&&group.isConnected&&draft.currency===code&&!draft.rate.trim()&&Number.isFinite(n)&&n>0){draft.rate=n.toFixed(6).replace(/0+$/,'').replace(/\.$/,'');rate.value=draft.rate;}}catch(e){}finally{if(token===serial&&session===epoch&&group.isConnected){loading=false;render();}}}
 amount.oninput=()=>{draft.amount=amount.value;render();onEdit();};rate.oninput=()=>{draft.rate=rate.value;render();onEdit();};selector.onchange=()=>{serial++;loading=false;draft.currency=selector.value;draft.rate=draft.currency==='NOK'?'1':'';rate.value=draft.rate;render();onEdit();load();};
 render();load();return {entry,amount,render};
}
const orderCostKey=c=>'orderedCost:'+c.name;
function orderCounts(c,s){let owned=extra(s,extraOwnedKey(c)),ordered=extra(s,extraOrderedKey(c));for(let i=0;i<c.qty;i++){if(s[key(c,i)])owned++;else if(s[orderKey(c,i)]===true)ordered++;}return {owned,ordered};}
function recordedTotal(c,s){const n=s[pk(c)];return typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;}
function validOrderCost(c,s,e){const {owned,ordered}=orderCounts(c,s),total=recordedTotal(c,s);return !!e&&ordered>0&&total!==null&&e.owned===owned&&e.ordered===ordered&&e.total===total&&typeof e.nok==='number'&&Number.isFinite(e.nok)&&e.nok>=0&&e.nok<=total&&typeof e.complete==='boolean';}
function orderAllocation(c,s,nok,complete){const {owned,ordered}=orderCounts(c,s),total=recordedTotal(c,s);if(!ordered||total===null||!Number.isFinite(nok)||nok<0||nok>total)throw Error('Ordered cost must be within the recorded purchase total.');return {owned,ordered,total,nok,complete};}
function knownOrderCost(c,s){if(validOrderCost(c,s,s[orderCostKey(c)]))return s[orderCostKey(c)];if(Object.hasOwn(s,orderCostKey(c)))return null;const {owned,ordered}=orderCounts(c,s),n=recordedTotal(c,s);return ordered&&!owned&&n!==null?orderAllocation(c,s,n,true):null;}
function reconcileOrderCost(c,s,p){const k=orderCostKey(c);if(Object.hasOwn(p,k))return;const changed=Object.hasOwn(p,pk(c))||Object.hasOwn(p,extraOwnedKey(c))||Object.hasOwn(p,extraOrderedKey(c))||Array.from({length:c.qty},(_,i)=>Object.hasOwn(p,key(c,i))||Object.hasOwn(p,orderKey(c,i))).some(Boolean);if(!changed)return;const after={...s,...p},a=orderCounts(c,s),b=orderCounts(c,after),old=knownOrderCost(c,s);if(!b.ordered){if(Object.hasOwn(s,k))p[k]=null;return;}if(Object.hasOwn(p,pk(c))){const n=recordedTotal(c,after);p[k]=!b.owned&&n!==null?orderAllocation(c,after,n,true):null;return;}const slotChanged=Array.from({length:c.qty},(_,i)=>!!s[key(c,i)]!==!!after[key(c,i)]||(!s[key(c,i)]&&s[orderKey(c,i)]===true)!==(!after[key(c,i)]&&after[orderKey(c,i)]===true)).some(Boolean);if(a.owned===b.owned&&a.ordered===b.ordered&&!slotChanged)return;if(old&&a.owned===b.owned&&b.ordered>a.ordered){p[k]=orderAllocation(c,after,old.nok,false);return;}if(!a.owned&&!a.ordered&&!b.owned&&!Object.hasOwn(s,k))return;p[k]=null;}
function recordOrderCost(c,s,p,entry,ordered){const after={...s,...p},old=knownOrderCost(c,s),k=orderCostKey(c);if(!orderCounts(c,after).ordered){if(Object.hasOwn(s,k))p[k]=null;return;}if(!ordered){p[k]=old?orderAllocation(c,after,old.nok,old.complete):null;return;}if(!entry){p[k]=old?orderAllocation(c,after,old.nok,false):null;return;}p[k]=orderAllocation(c,after,Math.round((entry.nok+(old?.nok||0))*100)/100,!orderCounts(c,s).ordered||!!old?.complete);}
function orderedCardMarket(c){let sum=0,priced=0;for(let i=0;i<c.qty;i++)if(isOrdered(c,i)){const p=market.prices[mid(actual(c,i))];if(Number.isFinite(p?.eur)){sum+=p.eur;priced++;}}const count=totalOrdered(c);return {sum,priced,count,label:!priced&&count?'Unavailable':fmt(sum)+(priced<count?' (partial)':'')};}
function orderedCardPaid(c){const e=knownOrderCost(c,state);return e?money(e.nok)+(e.complete?'':' (partial)'):'Not recorded';}
function showOrderedCostEditor(c,parent){const box=el('div','paidEditor');box.append(el('div','','Ordered cost allocation'));const known=knownOrderCost(c,state),total=recordedTotal(c,state);box.append(el('p','small','Paid for ordered copies: '+orderedCardPaid(c)));if(total!==null){const input=el('input');input.type='text';input.inputMode='decimal';input.placeholder='Ordered amount paid (NOK)';input.value=known?String(known.nok):'';const note=el('p','small','Allocate part of the recorded '+money(total)+' total to copies still on order. Leave blank if unknown.');const save=el('button','','Save ordered cost');save.onclick=()=>{try{const val=input.value.trim();setPatch({[orderCostKey(c)]:val?orderAllocation(c,state,Number(scaledDecimal(val,2))/100,true):null});openCard(c);}catch(e){note.textContent=e.message;}};box.append(input,note,save);}else box.append(el('p','small','Record the purchase price first.'));parent.append(box);}
const orderKey=(c,i)=>'ordered:'+key(c,i), isOrdered=(c,i)=>!state[key(c,i)]&&state[orderKey(c,i)]===true, ordered=c=>Array.from({length:c.qty},(_,i)=>isOrdered(c,i)).filter(Boolean).length;
const extraOwnedKey=c=>'extraOwned:'+c.name,extraOrderedKey=c=>'extraOrdered:'+c.name;
const extra=(s,k)=>Number.isInteger(s[k])&&s[k]>=0&&s[k]<=999?s[k]:0;
const totalOwned=c=>own(c)+extra(state,extraOwnedKey(c)),totalOrdered=c=>ordered(c)+extra(state,extraOrderedKey(c));
function quantityPatch(c,s,ownedCount,orderedCount){
 if(![ownedCount,orderedCount].every(n=>Number.isInteger(n)&&n>=0&&n<=999))throw Error('Enter whole numbers from 0 to 999.');
 const qty=c.qty,wantOwned=Math.min(qty,ownedCount),wantOrdered=Math.min(qty-wantOwned,orderedCount),slots=Array(qty).fill(0);
 const old=i=>s[key(c,i)]?1:s[orderKey(c,i)]===true?2:0;
 for(const [status,want,priority] of [[1,wantOwned,[1,0,2]],[2,wantOrdered,[2,0,1]]]){
  let left=want;for(const p of priority)for(let i=0;i<qty&&left;i++)if(!slots[i]&&old(i)===p){slots[i]=status;left--;}
 }
 const patch={};for(let i=0;i<qty;i++)if(slots[i]!==old(i))Object.assign(patch,statusPatch(c,i,slots[i]===1?'owned':slots[i]===2?'ordered':'missing'));
 patch[extraOwnedKey(c)]=ownedCount-wantOwned;patch[extraOrderedKey(c)]=orderedCount-wantOrdered;return patch;
}
const statusPatch=(c,i,status)=>({[key(c,i)]:status==='owned',[orderKey(c,i)]:status==='ordered'});
const own=c=>Array.from({length:c.qty},(_,i)=>!!state[key(c,i)]).filter(Boolean).length;
const err=e=>e?.message||String(e);
function authStatus(s){$('authStatus').textContent=s;}
function syncStatus(s){$('syncStatus').textContent=s;}
function recoveryOnSignout(){if(active&&(saving||hasPending())){recovery={format:'mtg-cloud-v1',title:active.title,cards,state:{...state},market};$('recoveryGate').hidden=false;}hidePrivate();authStatus(recovery?'Session ended. Export your unsaved recovery backup before closing. Sign in again to continue.':'Signed out.');}
$('recoveryDownload').onclick=()=>{if(recovery)download('unsaved-recovery.json',JSON.stringify(recovery,null,2),'application/json');};$('recoveryDismiss').onclick=()=>{if(confirm('Discard this temporary recovery backup?')){recovery=null;$('recoveryGate').hidden=true;}};
function errorSave(e){blocked=true;$('saveError').hidden=false;$('saveErrorText').textContent='Not saved online: '+err(e)+'. Keep this page open, retry or export a recovery backup.';syncStatus('Unsaved changes — action required');}
function clearSaveError(){blocked=false;$('saveError').hidden=true;}
function hidePrivate(){clearStackNotice();stackListId=null;if(user)writeCollectionRoute(null,true);closeCollectionDialogs();clearDeckTheme();themeCache.clear();factorId=null;mfaUserId=null;$('otp').value='';mfaFeedback('');epoch++;user=null;active=null;rows=[];cards=[];state={};pending=Object.create(null);tiles=[];market={prices:{},rate:null,at:null};selection=null;options=[];pickerToken++;$('grid').replaceChildren();$('options').replaceChildren();$('decks').replaceChildren();$('deckTitle').textContent='';$('largeArt').removeAttribute('src');if($('picker').open)$('picker').close();if($('artDialog').open)$('artDialog').close();$('app').hidden=true;$('gate').hidden=false;$('mfa').hidden=true;$('qr').hidden=true;$('qr').removeAttribute('src');$('secret').hidden=true;$('secret').textContent='';$('login').hidden=false;clearSaveError();}
function isWishlist(row){return Array.isArray(row?.state?.wishlistCards);}
function normalizeListRow(row){return row&&Array.isArray(row.cards)&&isWishlist(row)?{...row,cards:validateCards(row.state.wishlistCards,true)}:row;}
function check(result){if(result.error)throw result.error;const d=result.data;return Array.isArray(d)?d.map(normalizeListRow):normalizeListRow(d);}
async function routeAuth(){if(authBusy||mfaChecking)return;authBusy=true;try{const session=check(await db.auth.getSession()).session;if(!session){if(active)recoveryOnSignout();else{hidePrivate();authStatus('Sign in with your private account.');}return;}const u=check(await db.auth.getUser()).user;if(!u)throw Error('No valid account');const aal=check(await db.auth.mfa.getAuthenticatorAssuranceLevel());if(aal.currentLevel!=='aal2'){if(factorId&&mfaUserId===u.id&&!$('mfa').hidden)return;hidePrivate();$('login').hidden=true;$('mfa').hidden=false;authStatus('Two-factor authentication is required.');mfaFeedback('Preparing authenticator…');$('mfaForm').querySelector('button').disabled=true;const f=check(await db.auth.mfa.listFactors());const verified=(f.totp||[]).find(x=>x.status==='verified');if(verified){factorId=verified.id;$('mfaMessage').textContent='Enter the current code from your authenticator app.';}else{const unverified=(f.all||[]).filter(x=>x.factor_type==='totp'&&x.status==='unverified');for(const old of unverified)check(await db.auth.mfa.unenroll({factorId:old.id}));const enroll=check(await db.auth.mfa.enroll({factorType:'totp',friendlyName:'MTG Collection'}));factorId=enroll.id;$('mfaMessage').textContent='Scan this QR code with your authenticator app, then enter its six-digit code. Keep your recovery options secure.';if(typeof enroll.totp.qr_code==='string'&&enroll.totp.qr_code.startsWith('data:image/')){$('qr').src=enroll.totp.qr_code;$('qr').hidden=false;}$('secret').textContent='Manual setup key: '+enroll.totp.secret;$('secret').hidden=false;}mfaUserId=u.id;$('mfaForm').querySelector('button').disabled=false;mfaFeedback('Enter the six-digit code from your authenticator app.');return;}if(user&&user.id===u.id&&!$('app').hidden)return;user=u;$('qr').removeAttribute('src');$('secret').textContent='';$('gate').hidden=true;$('app').hidden=false;await loadDecks();}catch(e){hidePrivate();authStatus('Authentication / setup error: '+err(e));}finally{authBusy=false;}}
$('login').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;authStatus('Signing in…');try{check(await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value}));$('password').value='';await routeAuth();}catch(e){authStatus(err(e));}finally{b.disabled=false;}};
const mfaNote=el('p','small');mfaNote.setAttribute('role','status');mfaNote.setAttribute('aria-live','polite');$('mfaForm').append(mfaNote);
function mfaFeedback(message){mfaNote.textContent=message;}
$('mfaForm').noValidate=true;
$('otp').maxLength=32;
$('otp').addEventListener('input',()=>{$('otp').value=$('otp').value.replace(/[^0-9]/g,'').slice(0,6);});
$('mfaForm').onsubmit=async e=>{
 e.preventDefault();
 if(mfaChecking)return;
 const b=$('mfaForm').querySelector('button[type="submit"]'),code=$('otp').value.trim();
 if(!/^[0-9]{6}$/.test(code)){mfaFeedback('Please enter all six digits shown in your authenticator app.');$('otp').focus();return;}
 if(!factorId||authBusy){mfaFeedback('Authenticator is not ready. If this persists, sign out and sign back in.');return;}
 mfaChecking=true;b.disabled=true;b.textContent='Verifying…';$('cancelAuth').disabled=true;mfaFeedback('Checking your code with Supabase…');authStatus('Verifying your authenticator…');
 try{
  check(await db.auth.mfa.challengeAndVerify({factorId,code}));
  $('otp').value='';mfaFeedback('Code accepted. Opening your collection…');mfaChecking=false;await routeAuth();
 }catch(e){const message='Verification failed: '+err(e)+'. Try the current code from your authenticator app.';mfaFeedback(message);authStatus(message);}
 finally{mfaChecking=false;b.disabled=false;b.textContent='Verify';$('cancelAuth').disabled=false;}
};
$('cancelAuth').onclick=async()=>{await db.auth.signOut();hidePrivate();authStatus('Signed out.');};
$('signout').onclick=async()=>{if(saving||hasPending()){alert('Wait for your edits to save or export and discard them before signing out.');return;}try{check(await db.auth.signOut());hidePrivate();authStatus('Signed out.');}catch(e){alert(err(e));}};
// Same-document navigation; history contains only a list ID, never private card data.
let collectionRoute=null;
function readCollectionRoute(value){return value?.mtgCollectionRoute===true&&Number.isSafeInteger(value.index)&&value.index>=0&&(value.id===null||typeof value.id==='string')?value:null;}
function writeCollectionRoute(id,replace=false){
 const current=readCollectionRoute(history.state);
 if(current&&current.id===id&&!replace){collectionRoute=current;return;}
 const next={mtgCollectionRoute:true,id,index:replace?(current?.index??0):((current?.index??-1)+1)};
 if(replace||!current)history.replaceState(next,'');else history.pushState(next,'');
 collectionRoute=next;
}
function navigationBusy(){return saving||hasPending()||blocked||orderSaving;}
function restoreCollectionRoute(value){
 const target=readCollectionRoute(value);
 const row=target?.id?rows.find(r=>r.id===target.id):null;
 if(row){collectionRoute=target;if(active?.id!==row.id)selectDeck(row,false);}
 else {if(!target||target.id!==null)writeCollectionRoute(null,true);else collectionRoute=target;if(active||$('home').hidden)showNoLists(false);}
}
window.addEventListener('popstate',event=>{
 if(!user)return;
 const target=readCollectionRoute(event.state),current=collectionRoute;
 if(target&&current&&target.index===current.index&&target.id===current.id)return;
 if(navigationBusy()){
  if(target&&current&&target.index!==current.index){history.go(current.index-target.index);}
  else if(current){history.pushState(current,'');}
  syncStatus('Finish saving or recover pending edits before leaving this list.');
  return;
 }
 restoreCollectionRoute(event.state);
});
async function loadDecks(){const token=epoch;syncStatus('Loading private decks…');const data=check(await db.from('mtg_decks').select('id,title,cards,state,updated_at').order('title'));if(token!==epoch||!user)return;rows=data||[];renderDeckSelect();
 // External links are only resolved against lists returned after authentication.
 const url=new URL(location.href);
 const linkParams=new URLSearchParams(url.hash.slice(1));
 if(linkParams.has('list')){
  const ids=linkParams.getAll('list'),id=ids.length===1&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ids[0])?ids[0].toLowerCase():null;
  const linked=id?rows.find(r=>r.id===id):null;
  linkParams.delete('list');url.hash=linkParams.toString();
  history.replaceState(history.state,'',url.href);
  writeCollectionRoute(null,true);
  if(linked){selectDeck(linked);return;}
  showNoLists(false);syncStatus('Requested list is unavailable. Choose a list below.');return;
 }
 const route=readCollectionRoute(history.state),selected=route?.id?rows.find(r=>r.id===route.id):null;if(selected){collectionRoute=route;selectDeck(selected,false);}else{writeCollectionRoute(null,true);showNoLists(false);}}
function renderHome(){const host=$('homeLists');host.replaceChildren();$('homeSummary').textContent=rows.filter(r=>!isWishlist(r)).length+' decks · '+rows.filter(isWishlist).length+' wishlists';for(const wish of [false,true]){const group=el('section','homeGroup');group.append(el('h2','',wish?'Wishlists':'Decks'));const list=rows.filter(r=>isWishlist(r)===wish);if(!list.length)group.append(el('p','small',wish?'No wishlists yet.':'No decks yet.'));for(const row of list){const button=el('button','homeList');button.append(el('strong','',row.title),el('span','small',listCardCountLabel(row)));button.onclick=()=>{if(saving||hasPending()||blocked||orderSaving)return;selectDeck(row);};group.append(button);}host.append(group);}}
function showNoLists(navigate=true){clearStackNotice();stackListId=null;tiles=[];if(navigate)writeCollectionRoute(null);closeCollectionDialogs();epoch++;active=null;clearDeckTheme();cards=[];state={};pending=Object.create(null);market={prices:{},rate:null,at:null};marketBusy=false;clearSaveError();$('empty').hidden=rows.length>0;$('home').hidden=false;$('homeButton').hidden=true;renderDeckSelect();renderHome();$('deckBody').hidden=true;$('deckHeader').hidden=true;$('deleteWishlist').hidden=true;$('grid').replaceChildren();syncStatus('Synced · '+new Date().toLocaleTimeString());}
function listCardCount(row){const list=isWishlist(row)?row.state.wishlistCards:row.cards;return (list||[]).reduce((sum,c)=>sum+Number(c.qty||0),0);}
function listCardCountLabel(row){const count=listCardCount(row);return count+' '+(count===1?'card':'cards');}
function listSelectLabel(row){return (isWishlist(row)?'Wishlist · ':'')+row.title+' ('+listCardCountLabel(row)+')';}
function listSelectSignature(list){return JSON.stringify(list.map(r=>[r.id,listSelectLabel(r)]));}
function renderDeckSelect(){const s=$('decks');s.replaceChildren();const home=el('option','','Home · All lists');home.value='';s.append(home);for(const r of rows){const o=el('option','',listSelectLabel(r));o.value=r.id;s.append(o);}s.value=active?.id||'';}
function selectDeck(row,navigate=true){if(!row)return;clearStackNotice();if(navigate)writeCollectionRoute(row.id);closeCollectionDialogs();epoch++;active=row;renderDeckSelect();$('home').hidden=true;$('homeButton').hidden=false;cards=row.cards;applyListTheme();state={...(row.state||{})};pending=Object.create(null);clearSaveError();market={prices:{},rate:null,at:null};marketBusy=false;$('refresh').disabled=false;$('refresh').textContent='Refresh market prices';$('fx').value='';$('decks').value=row.id;$('deckTitle').textContent=(isWishlist(row)?'Wishlist · ':'')+row.title;$('addWishlistCard').hidden=!isWishlist(row);$('deleteWishlist').hidden=false;$('deckHeader').hidden=false;$('deckBody').hidden=false;$('empty').hidden=true;$('search').value='';$('filter').value='all';buildTiles();syncStatus('Synced · '+new Date(row.updated_at).toLocaleTimeString());refreshMarket();}
$('decks').onchange=()=>{if(saving||hasPending()||blocked||orderSaving){alert('Save or recover your pending edits first.');$('decks').value=active?.id||'';return;}const row=rows.find(r=>r.id===$('decks').value);if(row)selectDeck(row);else showNoLists();};$('homeButton').onclick=()=>{if(saving||hasPending()||blocked||orderSaving){alert('Save or recover your pending edits first.');return;}showNoLists();};
function setPatch(patch){if(!active||!user)return false;if(orderSaving){alert('Wait for the order to finish saving.');syncTiles();update();return false;}try{guardVendorOrders(cards,state,patch);}catch(e){alert(e.message);syncTiles();update();return false;}for(const c of cards)reconcileOrderCost(c,state,patch);Object.assign(state,patch);Object.assign(pending,patch);syncStatus('Saving changes…');syncTiles();update();if(!blocked)flush();return true;}
async function flush(){if(saving||blocked||!active||!hasPending()||orderSaving)return;const id=active.id,token=epoch;const patch={...pending};pending=Object.create(null);saving=true;try{const fresh=check(await db.from('mtg_decks').select('id,title,cards,state,updated_at').eq('id',id).single());if(isWishlist(fresh)&&JSON.stringify(fresh.cards)!==JSON.stringify(cards))throw Error('Wishlist copies changed on another device. Export or discard unsaved edits, then sync and retry.');guardVendorOrders(fresh.cards,fresh.state||{},patch);const row=await conditionalDeckPatch(fresh,patch);if(!row||row.id!==id)throw Error('Unexpected response');if(token!==epoch||!user)return;active={...active,...row};$('deckTitle').textContent=(isWishlist(active)?'Wishlist · ':'')+active.title;const oldLabels=listSelectSignature(rows);rows=rows.map(r=>r.id===id?active:r);if(oldLabels!==listSelectSignature(rows))renderDeckSelect();state={...row.state,...pending};if(JSON.stringify(cards)!==JSON.stringify(row.cards)){cards=row.cards;buildTiles();refreshMarket();}else{syncTiles();update();}clearSaveError();syncStatus(hasPending()?'Saving changes…':'Synced · '+new Date(row.updated_at).toLocaleTimeString());}catch(e){if(token===epoch&&user){pending=Object.assign(Object.create(null),patch,pending);errorSave(e);}}finally{saving=false;if(user&&!blocked&&hasPending())flush();}}
$('retry').onclick=()=>{clearSaveError();flush();};$('downloadPending').onclick=()=>backup();$('discardPending').onclick=async()=>{if(saving||!confirm('Discard changes that have not saved to the cloud?'))return;pending=Object.create(null);clearSaveError();await poll(true);};
async function poll(force=false){if(!user||polling||saving||hasPending()||blocked||orderSaving)return;if(!force&&document.hidden)return;polling=true;const token=epoch,id=active?.id;try{const latest=check(await db.from('mtg_decks').select('id,title,cards,state,updated_at').order('title'));if(token!==epoch||saving||hasPending()||!user||orderSaving)return;const row=latest.find(r=>r.id===id);if(!row){rows=latest;if(active){writeCollectionRoute(null,true);showNoLists(false);}else{renderDeckSelect();renderHome();$('empty').hidden=rows.length>0;syncStatus('Synced · '+new Date().toLocaleTimeString());}return;}const changed=listSelectSignature(rows)!==listSelectSignature(latest);rows=latest;if(changed)renderDeckSelect();if(JSON.stringify(row.cards)!==JSON.stringify(cards)){if(isWishlist(row)){closeCollectionDialogs();acceptStackRow(row);applyListTheme();refreshMarket();}else selectDeck(row);return;}$('deckTitle').textContent=(isWishlist(row)?'Wishlist · ':'')+row.title;active=row;if(JSON.stringify(row.state)!==JSON.stringify(state)){const before=JSON.stringify([...cards.flatMap(c=>Array.from({length:c.qty},(_,i)=>mid(actual(c,i)))),...emptyPrintings(state).map(mid)]);active=row;rows=rows.map(r=>r.id===id?row:r);state={...row.state};applyListTheme();syncTiles();update();const after=JSON.stringify([...cards.flatMap(c=>Array.from({length:c.qty},(_,i)=>mid(actual(c,i)))),...emptyPrintings(state).map(mid)]);if(before!==after)refreshMarket();}syncStatus('Synced · '+new Date().toLocaleTimeString());}catch(e){if(token===epoch)syncStatus('Cloud connection unavailable · '+err(e));}finally{polling=false;}}
setInterval(poll,15000);window.addEventListener('focus',()=>poll(true));window.addEventListener('online',()=>{if(blocked){syncStatus('Connection restored · retry unsaved changes');}else{flush();poll(true);}});document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll(true);});window.addEventListener('beforeunload',e=>{if(navigationBusy()||recovery){e.preventDefault();e.returnValue='';}});
function validateCards(list,allowEmpty=false){if(!Array.isArray(list)||(!allowEmpty&&!list.length)||list.length>500)throw Error('Invalid card list');const seen=new Set();let total=0;return list.map(c=>{if(!c||typeof c.name!=='string'||!c.name.trim()||c.name.length>200||!Number.isInteger(c.qty)||c.qty<1||c.qty>250||!validVersion(c)||seen.has(c.name))throw Error('Invalid or duplicate card entry: '+String(c?.name));seen.add(c.name);total+=c.qty;if(total>1000)throw Error('Deck too large');return {name:c.name,qty:c.qty,set:c.set.toLowerCase(),number:String(c.number),finish:c.finish||'unspecified',commander:!!c.commander};});}
function validVersion(v){return v&&typeof v.set==='string'&&/^[a-z0-9]{2,12}$/i.test(v.set)&&typeof v.number==='string'&&v.number.length>0&&v.number.length<100&&/^[^\x00-\x1f<>]+$/.test(v.number)&&['unspecified','nonfoil','foil','etched'].includes(v.finish||'unspecified');}
function cleanState(input,list){if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid progress data');const out=Object.create(null);for(const c of list){for(let i=0;i<c.qty;i++){const k=key(c,i),v=vk(c,i);if(typeof input[k]==='boolean')out[k]=input[k];if(typeof input[orderKey(c,i)]==='boolean')out[orderKey(c,i)]=!input[k]&&input[orderKey(c,i)];if(validVersion(input[v]))out[v]={set:input[v].set.toLowerCase(),number:input[v].number,finish:input[v].finish||'unspecified'};}for(const k of [extraOwnedKey(c),extraOrderedKey(c)])if(Object.hasOwn(input,k))out[k]=extra(input,k);const p=input[pk(c)];if(p!==null&&p!==''&&p!==undefined&&Number.isFinite(Number(p))&&Number(p)>=0)out[pk(c)]=Number(p);const h=purchaseHistory(c,input);if(h)out[purchaseCurrencyKey(c)]=h;if(Object.hasOwn(input,orderCostKey(c)))out[orderCostKey(c)]=validOrderCost(c,input,input[orderCostKey(c)])?input[orderCostKey(c)]:null;}if(Object.hasOwn(input,VENDOR_ORDERS))out[VENDOR_ORDERS]=cleanVendorOrders(input,list);if(Array.isArray(input.wishlistCards)){out.wishlistCards=validateCards(list,true);out.wishlistEmptyPrintings=emptyPrintings(input);}if(Object.hasOwn(input,'listTheme'))out.listTheme=listTheme(input.listTheme);return out;}
function parseDck(text){let section='',title='',main=[],commanders=[];for(const line of text.split(/\r?\n/)){const s=line.trim();if(!s)continue;if(s.startsWith('[')&&s.endsWith(']')){section=s.toLowerCase();continue;}if(section==='[metadata]'&&s.startsWith('Name='))title=s.slice(5).trim();if(section==='[main]'||section==='[commander]'){const m=s.match(/^(\d+) (.+?)\|([^|]+)\|\[([^\]]+)\]$/);if(!m)throw Error('Forge entry needs an explicit set and collector number: '+s);const c={qty:Number(m[1]),name:m[2],set:m[3].toLowerCase(),number:m[4],finish:'unspecified',commander:section==='[commander]'};(c.commander?commanders:main).push(c);}}return {title:title||'Imported Commander deck',cards:validateCards([...commanders,...main]),state:{}};}
function parsePastedDeck(raw){
 if(raw.length>100000)throw Error('Deck list too large.');let commander=false,total=0;const entries=[];
 for(const source of raw.split(/\r?\n/)){const line=source.trim();if(!line||line.startsWith('//'))continue;const header=line.replace(/[\[\]:]/g,'').toLowerCase();if(['commander','commanders'].includes(header)){commander=true;continue;}if(['deck','main','mainboard'].includes(header)){commander=false;continue;}const m=line.match(/^(\d+)\s*[xX]?\s+(.+?)$/);if(!m)throw Error('Use quantity and card name: '+line);const qty=Number(m[1]);if(!Number.isInteger(qty)||qty<1||qty>250||(total+=qty)>1000||entries.length>=500)throw Error('Deck size or quantity invalid.');const p=m[2].match(/^(.+?)\s+\(([a-z0-9]{2,12})\)\s+(\S+)$/i);entries.push({name:(p?p[1]:m[2]).trim(),qty,commander,...(p?{set:p[2].toLowerCase(),number:p[3]}:{})});}
 if(!entries.length)throw Error('Paste at least one card.');return entries;
}
function resolvePastedEntry(entry,found){const card=found.find(c=>c.name.toLowerCase()===entry.name.toLowerCase()&&c.lang==='en'&&c.games?.includes('paper')&&(!entry.set||c.set===entry.set&&String(c.collector_number).toLowerCase()===entry.number.toLowerCase()));if(!card)throw Error('No exact English paper match: '+entry.name);return {name:card.name,qty:entry.qty,set:card.set,number:String(card.collector_number),finish:'unspecified',commander:entry.commander};}
function importDeckText(raw){
 raw=raw.replace(/^\uFEFF/,'').trim();if(raw.length>2000000)throw Error('File too large.');
 const norm=x=>String(x??'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const lines=[];
 const append=(qty,name,set='',number='',zone='')=>{qty=String(qty??'').trim();name=String(name??'').trim();set=String(set??'').trim();number=String(number??'').trim();const z=norm(zone);if(!/^\d{1,4}$/.test(qty)||!name||/[\r\n]/.test(name))throw Error('Invalid card row: '+name);if(z&&!['main','mainboard','deck','commander','commanders'].includes(z))throw Error('Unsupported deck zone: '+zone+'. Remove those cards first.');if(set&&number&&(!/^[a-z0-9]{2,12}$/i.test(set)||! /^\S+$/.test(number)))throw Error('Invalid printing: '+name);lines.push(z.startsWith('commander')?'Commander':'Deck',qty+' '+name+(set&&number?' ('+set+') '+number:''));};
 if(raw.startsWith('<')){if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('XML declarations are not supported.');const doc=new DOMParser().parseFromString(raw,'application/xml');if(doc.querySelector('parsererror'))throw Error('Invalid XML deck file.');if(doc.documentElement.tagName==='Deck'){for(const c of doc.querySelectorAll('Cards'))append(c.getAttribute('Quantity'),c.getAttribute('Name'),'','',String(c.getAttribute('Sideboard')).toLowerCase()==='true'?'sideboard':'main');}else if(doc.documentElement.tagName==='cockatrice_deck'){for(const z of doc.querySelectorAll('zone'))for(const c of z.querySelectorAll('card'))append(c.getAttribute('number'),c.getAttribute('name'),'','',z.getAttribute('name'));}else throw Error('Unsupported XML deck type.');if(!lines.length)throw Error('No supported cards found.');return lines.join('\n');}
 if(!raw.split(/\r?\n/,1)[0].includes(','))return raw;
 const rows=[];let row=[],field='',quoted=false;for(let i=0;i<raw.length;i++){const c=raw[i];if(c==='"'){if(quoted&&raw[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===','){row.push(field);field='';}else if(!quoted&&(c==='\r'||c==='\n')){if(c==='\r'&&raw[i+1]==='\n')i++;row.push(field);rows.push(row);row=[];field='';}else field+=c;}if(quoted)throw Error('Unclosed CSV quote.');row.push(field);rows.push(row);
 const header=rows[0].map(norm),col=(...names)=>{for(const n of names){const i=header.indexOf(n);if(i>=0)return i;}return -1;},n=col('name','cardname','card'),q=col('quantity','qty','count','amount'),s=col('setcode','editioncode','set'),num=col('collectornumber','cardnumber','number'),z=col('board','zone','section','category');
 if(n<0||q<0)return raw;for(const r of rows.slice(1)){if(r.every(x=>!x.trim()))continue;append(r[q],r[n],r[s],r[num],r[z]);}return lines.join('\n');
}
function makeDeckMenu(){if(!wishlistAvailable()){alert('Wait for cloud sync and save pending edits first.');return;}const dialog=el('dialog','deckCreate'),close=el('button','','Cancel');dialog.append(el('h2','','Make a deck'));for(const [label,action] of [['Paste deck list (Moxfield, Archidekt, Arena…)',()=>openPasteDeck()],['Import text (.txt, .dec)',()=>{$('deckFile').accept='.txt,.dec';$('deckFile').click();}],['Import CSV (.csv)',()=>{$('deckFile').accept='.csv';$('deckFile').click();}],['Import Magic Online (.dek)',()=>{$('deckFile').accept='.dek';$('deckFile').click();}],['Import Cockatrice (.cod)',()=>{$('deckFile').accept='.cod';$('deckFile').click();}],['Import Forge deck (.dck)',()=>{$('deckFile').accept='.dck';$('deckFile').click();}],['Import full backup (.json)',()=>{$('deckFile').accept='.json';$('deckFile').click();}]]){const b=el('button','',label);b.onclick=()=>{dialog.close();action();};dialog.append(b);}close.onclick=()=>dialog.close();dialog.append(close);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();}
function openPasteDeck(initial=''){if(!wishlistAvailable())return;const dialog=el('dialog','deckCreate'),title=orderInput(dialog,'Deck name'),theme=themeSelect(),lines=el('textarea'),note=el('p','small','Use quantity and card name. Optional printing: 1 Sol Ring (CMM) 396. Names without a printing use Scryfall’s returned English paper edition; change it later. Sideboards are not supported.'),status=el('p','small'),review=el('button','','Review deck'),cancel=el('button','','Cancel');lines.value=initial;lines.rows=9;lines.setAttribute('aria-label','Deck list');lines.placeholder='Commander\n1 Savra, Queen of the Golgari\nDeck\n1 Sol Ring\n24 Forest';dialog.prepend(el('h2','','Make a deck'));dialog.append(el('label','','List theme'),theme,el('label','','Deck list'),lines,note,status,review,cancel);cancel.onclick=()=>dialog.close();document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();review.onclick=async()=>{if(!wishlistAvailable())return;const token=epoch;let deck;try{const name=title.value.trim();if(!name||name.length>200)throw Error('Enter a deck name.');const entries=parsePastedDeck(lines.value);orderSaving=true;review.disabled=true;status.textContent='Matching cards…';const resolved=[];for(let i=0;i<entries.length;i+=75){const batch=entries.slice(i,i+75),ids=batch.map(e=>e.set?{set:e.set,collector_number:e.number}:{name:e.name});const r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({identifiers:ids})});if(!r.ok)throw Error('Scryfall HTTP '+r.status);const result=await r.json();if(!dialog.open||token!==epoch||!user)return;for(const entry of batch)resolved.push(resolvePastedEntry(entry,result.data||[]));if(i+75<entries.length)await sleep(200);}deck={title:name,cards:validateCards(resolved),state:{listTheme:listTheme(theme.value)}};if(!dialog.open||token!==epoch||!user)return;const count=deck.cards.reduce((n,c)=>n+c.qty,0);if(!confirm('Create '+name+' · '+count+' cards?\nAll names matched. Unspecified printings were selected by Scryfall. You can change them after saving.')){status.textContent='Deck list matched. Review or create when ready.';return;}const row=check(await db.from('mtg_decks').insert(deck).select('id,title,cards,state,updated_at').single());if(token!==epoch||!user)return;rows.push(row);dialog.close();renderDeckSelect();selectDeck(row);}catch(e){status.textContent=err(e);}finally{orderSaving=false;review.disabled=false;}};}
$('addDeck').onclick=makeDeckMenu;$('deckFile').onchange=async()=>{const f=$('deckFile').files[0];try{if(!f)return;if(f.size>2000000)throw Error('File too large');const raw=await f.text(),ext=f.name.toLowerCase().split('.').pop();if(!['dck','json'].includes(ext)){openPasteDeck(importDeckText(raw));return;}let d=ext==='dck'?parseDck(raw):JSON.parse(raw);d.cards=validateCards(d.cards,isWishlist(d));d.state=cleanState(d.state||{},d.cards);if(typeof d.title!=='string'||!d.title.trim()||d.title.length>200)throw Error('Invalid deck title');const chosen=await chooseImportTheme(d);if(chosen===null)return;d.state.listTheme=chosen;const row=check(await db.from('mtg_decks').insert({title:d.title,cards:d.cards,state:d.state}).select('id,title,cards,state,updated_at').single());rows.push(row);renderDeckSelect();selectDeck(row);}catch(e){alert('Import failed: '+err(e));}finally{$('deckFile').value='';}};
function chooseImportTheme(d){return new Promise(resolve=>{const dialog=el('dialog','compactDialog'),select=themeSelect(d.state?.listTheme),save=el('button','','Import'),cancel=el('button','','Cancel');let result=null;dialog.append(el('h2','','Import '+d.title),el('p','small','Choose a list theme. Existing lists are unchanged.'),select,save,cancel);document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.remove();resolve(result);},{once:true});save.onclick=()=>{result=select.value;dialog.close();};cancel.onclick=()=>dialog.close();dialog.showModal();});}
function download(name,content,type){const a=el('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);}
function backup(){if(active)download(active.title.replace(/[^a-z0-9-]+/gi,'_')+'-backup.json',JSON.stringify({format:'mtg-cloud-v1',title:active.title,cards,state,market},null,2),'application/json');}
$('restore').onclick=()=>$('importFile').click();$('importFile').onchange=async()=>{try{const f=$('importFile').files[0];if(!f||!active)return;if(f.size>2000000)throw Error('File too large');const d=JSON.parse(await f.text());const clean=cleanState(d.state,cards);delete clean.wishlistCards;if(!confirm('Replace progress for '+active.title+' with this backup? Existing ownership, orders and prices will be replaced.'))return;const patch=Object.create(null);for(const c of cards){for(let i=0;i<c.qty;i++){patch[key(c,i)]=false;patch[orderKey(c,i)]=false;patch[vk(c,i)]=null;}patch[pk(c)]=null;patch[purchaseCurrencyKey(c)]=null;patch[orderCostKey(c)]=null;patch[extraOwnedKey(c)]=0;patch[extraOrderedKey(c)]=0;}patch[VENDOR_ORDERS]=[];Object.assign(patch,clean);setPatch(patch);refreshMarket();}catch(e){alert('Import failed: '+err(e));}finally{$('importFile').value='';}};
$('reset').onclick=()=>{if(!confirm('Clear ownership, orders, purchase prices and printing changes for this deck?'))return;const p=Object.create(null);for(const c of cards){for(let i=0;i<c.qty;i++){p[key(c,i)]=false;p[orderKey(c,i)]=false;p[vk(c,i)]=null;}p[pk(c)]=null;p[purchaseCurrencyKey(c)]=null;p[orderCostKey(c)]=null;p[extraOwnedKey(c)]=0;p[extraOrderedKey(c)]=0;}p[VENDOR_ORDERS]=[];setPatch(p);refreshMarket();};
// Export a snapshot of the active list. Count intended copies, not extra owned copies.
function exportEntries(list,s,missing=false){
 const groups=new Map();
 for(const c of list)for(let i=0;i<c.qty;i++){
  if(missing&&(s[key(c,i)]||s[orderKey(c,i)]===true))continue;
  const v={...c,...(s[vk(c,i)]||{})};
  const row={name:c.name,set:v.set.toUpperCase(),number:String(v.number),finish:v.finish||'unspecified',commander:!!c.commander,qty:1};
  const id=JSON.stringify([row.name,row.set,row.number,row.finish,row.commander]);
  if(groups.has(id))groups.get(id).qty++;else groups.set(id,row);
 }
 return [...groups.values()];
}
function combineExport(entries,identity){
 const grouped=new Map();for(const e of entries){const id=JSON.stringify(identity(e));if(grouped.has(id))grouped.get(id).qty+=e.qty;else grouped.set(id,{...e});}return [...grouped.values()];
}
function exportText(entries,exact=false){
 const rows=combineExport(entries,e=>exact?[e.name,e.set,e.number,e.commander]:[e.name,e.commander]);
 const line=e=>e.qty+' '+e.name+(exact?' ('+e.set+') '+e.number:'');
 const commanders=rows.filter(e=>e.commander),main=rows.filter(e=>!e.commander);
 return [...(commanders.length?['Commander',...commanders.map(line),'','Deck']:[]),...main.map(line)].join('\n')+'\n';
}
function exportCsv(entries){
 const cell=x=>'"'+String(x).replace(/"/g,'""')+'"';
 return [['Quantity','Name','Set code','Collector number','Finish','Board'],...entries.map(e=>[e.qty,e.name,e.set,e.number,e.finish,e.commander?'Commander':'Main'])].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
function exportXmlEscape(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));}
function exportCockatrice(entries,title){
 const esc=exportXmlEscape,rows=combineExport(entries,e=>[e.name,e.commander]),zone=(name,items)=>items.length?['  <zone name="'+name+'">',...items.map(e=>'    <card number="'+e.qty+'" name="'+esc(e.name)+'"/>'),'  </zone>']:[];
 return ['<?xml version="1.0" encoding="UTF-8"?>','<cockatrice_deck version="1">','  <deckname>'+esc(title)+'</deckname>','  <comments></comments>',...zone('main',rows.filter(e=>!e.commander)),...zone('side',rows.filter(e=>e.commander)),'</cockatrice_deck>'].join('\n')+'\n';
}
function exportForge(entries,title){
 const rows=combineExport(entries,e=>[e.name,e.set,e.number,e.commander]);
 if(rows.some(e=>/[\r\n|]/.test(e.name)||/[\r\n|\[\]]/.test(e.number)))throw Error('A card cannot be represented in the Forge format.');
 const line=e=>e.qty+' '+e.name+'|'+e.set+'|['+e.number+']';
 return ['[metadata]','Name='+title.replace(/[\r\n]/g,' '),...(rows.some(e=>e.commander)?['[Commander]',...rows.filter(e=>e.commander).map(line)]:[]),'[Main]',...rows.filter(e=>!e.commander).map(line)].join('\n')+'\n';
}
function exportMtgoXml(entries){
 const rows=combineExport(entries,e=>[e.catId,e.commander]),esc=exportXmlEscape;
 if(rows.some(e=>!Number.isSafeInteger(e.catId)||e.catId<=0))throw Error('Missing Magic Online catalog ID.');
 return ['<?xml version="1.0" encoding="utf-8"?>','<Deck xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">','  <NetDeckID>0</NetDeckID>','  <PreconstructedDeckID>0</PreconstructedDeckID>',...rows.map(e=>'  <Cards CatID="'+e.catId+'" Quantity="'+e.qty+'" Sideboard="'+(e.commander?'true':'false')+'" Name="'+esc(e.name)+'" />'),'</Deck>'].join('\n')+'\n';
}
async function mtgoExportEntries(entries,stillCurrent,onStatus){
 const ids=new Map();const unique=[...new Map(entries.map(e=>[e.set+'/'+e.number,{set:e.set.toLowerCase(),collector_number:e.number}])).values()];
 for(let i=0;i<unique.length;i+=75){if(!stillCurrent())throw Error('Export cancelled.');onStatus('Looking up Magic Online catalog IDs…');const d=await fetchMarketBatch(unique.slice(i,i+75));for(const c of d.data||[])ids.set(c.set.toUpperCase()+'/'+c.collector_number,c);if(i+75<unique.length)await sleep(200);}
 const fallback=new Map(),out=[],unavailable=[];
 for(const e of entries){
  if(!stillCurrent())throw Error('Export cancelled.');
  const exact=ids.get(e.set+'/'+e.number);
  let catId=e.finish==='foil'?exact?.mtgo_foil_id:exact?.mtgo_id;
  if(!Number.isSafeInteger(catId)||catId<=0){
   if(!fallback.has(e.name)){
    onStatus('Finding a digital edition: '+e.name);
    const url='https://api.scryfall.com/cards/search?'+new URLSearchParams({q:'!"'+e.name.replace(/["\\]/g,'')+'" game:mtgo',unique:'prints',order:'released',dir:'desc'});
    await sleep(150);if(!stillCurrent())throw Error('Export cancelled.');const res=await fetch(url,{headers:{Accept:'application/json'}});
    if(!res.ok&&res.status!==404)throw Error('Scryfall HTTP '+res.status);
    const data=res.ok?(await res.json()).data||[]:[];
    fallback.set(e.name,data.find(c=>c.name.toLowerCase()===e.name.toLowerCase()&&Number.isSafeInteger(c.mtgo_id)&&c.mtgo_id>0)?.mtgo_id||null);
   }
   catId=fallback.get(e.name);
  }
  if(!catId)unavailable.push(e.name);else out.push({...e,catId});
 }
 if(unavailable.length)throw Error('No Magic Online edition found for: '+[...new Set(unavailable)].join(', ')+'. No incomplete file was downloaded; try text instead.');
 return out;
}
function exportListMenu(){
 if(!active||!user)return;
 const target=active.id,token=epoch,title=active.title,base=title.replace(/[^a-z0-9-]+/gi,'_')||'deck';
 const list=exportEntries(cards,state),missing=exportEntries(cards,state,true);
 const snapshot=JSON.stringify({format:'mtg-cloud-v1',title,cards,state,market},null,2);
 const dialog=el('dialog','deckCreate exportDialog'),note=el('p','small'),close=el('button','','Done');
 dialog.id='exportListDialog';dialog.setAttribute('aria-labelledby','exportListTitle');const heading=el('h2','','Export '+(isWishlist(active)?'list':'deck'));heading.id='exportListTitle';
 const status=el('p','small');status.setAttribute('role','status');status.setAttribute('aria-live','polite');note.textContent=title+' · '+list.reduce((n,e)=>n+e.qty,0)+' cards';
 dialog.append(heading,note);
 const current=()=>dialog.open&&user&&active?.id===target&&epoch===token;
 const saveFile=(ext,text,type='text/plain',suffix='')=>download(base+suffix+'.'+ext,text,type);
 const actions=[
  ['Copy deck list',async()=>{try{await navigator.clipboard.writeText(exportText(list,true));status.textContent='Copied to clipboard with set codes and collector numbers.';}catch{const area=el('textarea');area.value=exportText(list,true);area.readOnly=true;area.setAttribute('aria-label','Copy deck list manually');dialog.insertBefore(area,status);area.select();status.textContent='Select and copy the text.';}}],
  ['Export text (.txt)',()=>saveFile('txt',exportText(list,true))],
  ['Export plain text (.dec)',()=>saveFile('dec',exportText(list))],
  ['Export CSV (.csv)',()=>saveFile('csv',exportCsv(list),'text/csv;charset=utf-8')],
  ['Export Magic Online (.dek)',async()=>{status.textContent='Resolving digital printings…';const resolved=await mtgoExportEntries(list,current,t=>{status.textContent=t;});if(current())saveFile('dek',exportMtgoXml(resolved),'application/xml');}],
  ['Export Cockatrice (.cod)',()=>saveFile('cod',exportCockatrice(list,title),'application/xml')],
  ['Export Forge deck (.dck)',()=>saveFile('dck',exportForge(list,title))],
  ['Export full list backup (.json)',()=>saveFile('json',snapshot,'application/json','-backup')],
  ['Export missing cards (.txt)',()=>saveFile('txt',exportText(missing,true),'text/plain','-missing')]
 ];
 for(const [label,action] of actions){const b=el('button','',label);b.type='button';if(!list.length&&!label.includes('backup')&&!label.includes('missing')||!missing.length&&label.includes('missing'))b.disabled=true;b.onclick=async()=>{if(!current())return;const enabled=[...dialog.querySelectorAll('button')].filter(x=>!x.disabled&&x!==close);enabled.forEach(x=>x.disabled=true);status.textContent='';try{await action();if(current()&&!status.textContent.startsWith('Copied')&&!status.textContent.startsWith('Select and copy'))status.textContent=label.startsWith('Copy')?'Copied.':'Export downloaded.';}catch(e){if(current())status.textContent='Export failed: '+err(e);}finally{if(current())enabled.forEach(x=>x.disabled=false);}};dialog.append(b);}
 dialog.append(el('p','small','JSON preserves this list, exact printings, finishes, progress and prices. CSV retains printing and finish; text and simulator formats may not. Magic Online may use an equivalent digital edition. Cockatrice and Magic Online place commanders in the sideboard; review after importing. Zero-quantity cards are kept only in JSON.'),status,close);
 close.onclick=()=>dialog.close();document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
}
$('exportMenu').onclick=exportListMenu;$('print').onclick=()=>window.print();
function priceFrom(d,v){if(!d.games?.includes('paper'))return {digital:true};const fins=d.finishes||[],f=v.finish&&v.finish!=='unspecified'?v.finish:fins.includes('nonfoil')?'nonfoil':fins.includes('foil')?'foil':'etched',raw=d.prices?.[f==='nonfoil'?'eur':'eur_'+f];return raw!=null&&raw!==''&&Number.isFinite(Number(raw))?{eur:Number(raw),finish:f}:null;}
function getArt(d){return d.image_uris?.normal||d.card_faces?.[0]?.image_uris?.normal||null;}
function getHighArt(d){const images=d.image_uris||d.card_faces?.[0]?.image_uris;return images?.png||images?.large||images?.normal||getArt(d);}
let hoverOwner=null,hoverPanel=null,hoverTimer=null,hoverGeneration=0;
function hideArtPreview(){hoverGeneration++;clearTimeout(hoverTimer);hoverTimer=null;hoverOwner=null;if(hoverPanel){hoverPanel.remove();hoverPanel=null;}}
function previewPosition(anchor,width,height){const r=anchor.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight,pad=12,gap=14;let left=r.right+gap;if(left+width>vw-pad){left=r.left-gap-width;if(left<pad)left=Math.max(pad,Math.min(vw-pad-width,r.right+gap));}return {left:Math.max(pad,left),top:Math.max(pad,Math.min(vh-pad-height,r.top+(r.height-height)/2))};}
function bindArtPreview(anchor,source){
 anchor.addEventListener('pointerenter',event=>{if(event.pointerType!=='mouse'&&event.pointerType!=='pen')return;hideArtPreview();hoverOwner=anchor;const generation=hoverGeneration;hoverTimer=setTimeout(()=>{
  if(generation!==hoverGeneration||hoverOwner!==anchor||!anchor.isConnected||!user||!active)return;
  const data=source();if(!data?.normal&&!data?.high)return;const width=Math.floor(Math.min(440,window.innerWidth-24,(window.innerHeight-24)*488/680));if(width<100)return;const height=Math.round(width*680/488);const pos=previewPosition(anchor,width,height);
  const panel=el('div','hoverPreview'),image=el('img');panel.setAttribute('aria-hidden','true');panel.style.width=width+'px';panel.style.height=height+'px';panel.style.left=pos.left+'px';panel.style.top=pos.top+'px';image.alt='';image.src=data.normal||data.high;panel.append(image);const parent=anchor.closest('dialog[open]')||document.body;parent.append(panel);hoverPanel=panel;
  if(data.high&&data.high!==data.normal){const high=new Image();high.onload=()=>{if(generation===hoverGeneration&&hoverPanel===panel&&anchor.isConnected)image.src=data.high;};high.src=data.high;}
 },180);});
 anchor.addEventListener('pointerleave',()=>{if(hoverOwner===anchor)hideArtPreview();});
 anchor.addEventListener('pointerdown',()=>{if(hoverOwner===anchor)hideArtPreview();});
}
window.addEventListener('resize',hideArtPreview);
window.addEventListener('blur',hideArtPreview);
document.addEventListener('scroll',hideArtPreview,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideArtPreview();});
document.addEventListener('close',hideArtPreview,true);
function cardPreviewData(v){const p=market.prices[mid(v)];return {normal:p?.art,high:p?.highArt||p?.art};}
function marketURL(d,v){if(d&&d.set===v.set&&String(d.collector_number).toLowerCase()===String(v.number).toLowerCase()){try{const u=new URL(d.purchase_uris?.cardmarket);if(u.protocol==='https:'&&['www.cardmarket.com','cardmarket.com'].includes(u.hostname)&&!u.port&&!u.username&&!u.password&&u.pathname.includes('/Products/'))return u.href;}catch(e){}}return printURL(v);}
function addPrice(d,v){market.prices[mid(v)]={...(priceFrom(d,v)||{}),art:getArt(d),highArt:getHighArt(d),url:marketURL(d,v)};}
function linkFor(v,label='Current printing',d=null){const a=el('a','printingLink',label);a.href=d?marketURL(d,v):market.prices[mid(v)]?.url||printURL(v);a.target='_blank';a.rel='noopener noreferrer';return a;}
async function fetchMarketBatch(batch){
 const endpoint='https://api.scryfall.com/cards/';
 const get=async id=>{const r=await fetch(endpoint+encodeURIComponent(id.set)+'/'+encodeURIComponent(id.collector_number),{headers:{Accept:'application/json'}});if(r.status===404)return null;if(!r.ok)throw Error('Scryfall HTTP '+r.status);return r.json();};
 if(batch.length===1){const card=await get(batch[0]);return {data:card?[card]:[]};}
 let r;
 try{r=await fetch(endpoint+'collection',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({identifiers:batch})});}
 catch(e){if(batch.length>10)throw Error('Scryfall batch connection failed. Try refreshing again.');const data=[];for(const id of batch){await sleep(150);const card=await get(id);if(card)data.push(card);}return {data};}
 if(!r.ok)throw Error('Scryfall HTTP '+r.status);
 return r.json();
}
async function refreshMarketRate(token){try{const r=await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=NOK');if(r.ok){const j=await r.json();if(token===epoch&&j.rates?.NOK>0){market.rate=j.rates.NOK;$('fx').value=market.rate.toFixed(4);update();}}}catch(e){}}
async function refreshMarket(){if(!active||marketBusy)return;marketBusy=true;const token=epoch;const rateTask=refreshMarketRate(token);const b=$('refresh');b.disabled=true;b.textContent='Loading prices…';$('marketStatus').textContent='Retrieving exact printings…';try{const all=Array.from(new Map([...cards.flatMap(c=>Array.from({length:c.qty},(_,i)=>actual(c,i))),...(isWishlist(active)?emptyPrintings(state):[])].map(v=>[mid(v),v])).values());const unique=Array.from(new Map(all.map(v=>[v.set+'/'+v.number,{set:v.set,collector_number:v.number}])).values());const commanders=cards.map(c=>actual(c,0));const identities=new Map();if(!commanders.length){themeCache.delete(active.id);applyListTheme();}for(let i=0;i<unique.length;i+=75){const batch=unique.slice(i,i+75),j=await fetchMarketBatch(batch);if(token!==epoch)return;for(const [ci,c] of commanders.entries()){const d=(j.data||[]).find(d=>d.set===c.set&&String(d.collector_number).toLowerCase()===c.number.toLowerCase());if(d&&Array.isArray(d.color_identity)&&d.color_identity.every(x=>['W','U','B','R','G'].includes(x)))identities.set(ci,d.color_identity);}if(commanders.length&&identities.size===commanders.length)rememberCommanderTheme([...new Set([...identities.values()].flat())]);for(const v of all.filter(v=>batch.some(x=>x.set===v.set&&x.collector_number===v.number))){const d=(j.data||[]).find(d=>d.set===v.set&&String(d.collector_number).toLowerCase()===v.number.toLowerCase());if(d)addPrice(d,v);else delete market.prices[mid(v)];}await sleep(550);}market.at=new Date().toISOString();await rateTask;if(token!==epoch)return;$('fx').value=market.rate?market.rate.toFixed(4):'';syncTiles();update();}catch(e){await rateTask;if(token===epoch){syncTiles();update();$('marketStatus').textContent+=' · Scryfall refresh failed: '+err(e);}}finally{if(token===epoch){marketBusy=false;b.disabled=false;b.textContent='Refresh market prices';}}}
$('refresh').onclick=refreshMarket;$('fx').onchange=()=>{const n=Number($('fx').value);market.rate=n>0?n:null;update();};
function displayCopy(c){const f=$('filter').value;if(f==='ordered')for(let i=0;i<c.qty;i++)if(isOrdered(c,i))return i;if(f==='owned')for(let i=0;i<c.qty;i++)if(state[key(c,i)])return i;for(let i=0;i<c.qty;i++)if(!state[key(c,i)]&&!isOrdered(c,i))return i;for(let i=0;i<c.qty;i++)if(isOrdered(c,i))return i;return 0;}
function reveal(c){const f=$('filter').value,o=own(c);if(f==='missing'&&o+ordered(c)===c.qty||f==='owned'&&!o||f==='ordered'&&!totalOrdered(c))$('filter').value='all';syncTiles();update();}
let wishlistLookupToken=0;
function wishlistAvailable(){return user&&!saving&&!hasPending()&&!blocked&&!orderSaving&&!polling;}
function wishlistCard(d,qty){if(!d||d.lang!=='en'||!d.games?.includes('paper')||!Array.isArray(d.finishes)||!d.finishes.length)throw Error('Choose an English paper printing.');const finish=d.finishes.includes('nonfoil')?'nonfoil':d.finishes.includes('foil')?'foil':d.finishes.includes('etched')?'etched':'unspecified';return validateCards([{name:d.name,qty,set:d.set,number:String(d.collector_number),finish,commander:false}])[0];}
function addWishlistStackPatch(list,s,c){
 const existing=list.find(x=>x.name===c.name);
 if(!existing)return {wishlistCards:validateCards([...list,c]),wishlistEmptyPrintings:forgetEmptyPrinting(s,printingIdentity(c.name,c))};
 const patch={wishlistCards:validateCards(list.map(x=>x.name===c.name?{...x,qty:x.qty+c.qty}:x)),wishlistEmptyPrintings:forgetEmptyPrinting(s,printingIdentity(c.name,c))};
 const version={set:c.set,number:c.number,finish:c.finish||'unspecified'};
 for(let i=existing.qty;i<existing.qty+c.qty;i++){patch[key(existing,i)]=false;patch[orderKey(existing,i)]=false;patch[vk(existing,i)]=version;}
 return patch;
}
function canRemoveWish(c,s){return !orderOwned(c,s)&&!orderCounted(c,s)&&s[pk(c)]==null&&!vendorOrders(s).some(o=>o.lines.some(l=>l.name===c.name));}
async function saveWishlistCard(d,qty,title,notice,button,theme='main'){
 if(!wishlistAvailable()){notice.textContent='Wait for cloud sync and try again.';return;}const token=epoch,id=active?.id,create=title!==null;orderSaving=true;button.disabled=true;
 try{const c=d===null&&create?null:wishlistCard(d,qty);let row;
 if(create){if(!title.trim()||title.trim().length>200)throw Error('Enter a wishlist name.');row=check(await db.from('mtg_decks').insert({title:title.trim(),cards:c?[c]:[],state:{wishlistCards:c?[c]:[],listTheme:listTheme(theme)}}).select('id,title,cards,state,updated_at').single());}
 else{const fresh=check(await db.from('mtg_decks').select('id,title,cards,state,updated_at').eq('id',id).single());if(token!==epoch||!user||!isWishlist(fresh))throw Error('Wishlist unavailable.');row=await conditionalDeckPatch(fresh,addWishlistStackPatch(fresh.cards,fresh.state,c));}
 if(token!==epoch||!user)return;rows=rows.filter(r=>r.id!==row.id).concat(row);renderDeckSelect();selectDeck(row);
 }catch(e){notice.textContent=err(e);}finally{orderSaving=false;button.disabled=false;}
}
function openWishlist(create){if(!wishlistAvailable()||!create&&!isWishlist(active)){alert('Wait for cloud sync before editing a wishlist.');return;}const host=$('wishlistContent');host.replaceChildren();$('wishlistTitle').textContent=create?'Create wishlist':'Add card to wishlist';const title=create?orderInput(host,'Wishlist name','Wishlist'):null;const theme=create?themeSelect():null;if(create){host.append(el('p','small','List theme'),theme);}const input=orderInput(host,'Card name');input.placeholder='e.g. Sol Ring';const search=el('button','primary','Search Scryfall'),note=el('p','small','Find a card, then choose a printing.'),results=el('div','wishResults');if(create){const empty=el('button','','Save empty wishlist');empty.onclick=()=>saveWishlistCard(null,0,title.value,note,empty,theme.value);host.append(empty);}host.append(search,note,results);
 const find=async()=>{const q=input.value.trim();if(!q)return;const token=++wishlistLookupToken,session=epoch;search.disabled=true;results.replaceChildren();note.textContent='Searching…';try{const r=await fetch('https://api.scryfall.com/cards/search?unique=cards&order=name&q='+encodeURIComponent('game:paper lang:en '+q.replace(/["]/g,'')));if(!r.ok){if(r.status===404){note.textContent='No matching cards.';return;}throw Error('Scryfall HTTP '+r.status);}const j=await r.json();if(token!==wishlistLookupToken||session!==epoch||!user||!$('wishlistDialog').open)return;note.textContent='Choose a card. You can change its printing later.';for(const d of (j.data||[]).slice(0,30)){if(d.lang!=='en'||!d.games?.includes('paper'))continue;const row=el('div','wishResult'),name=el('strong','',d.name),meta=el('p','small',d.set.toUpperCase()+' #'+d.collector_number),add=el('button','','Add'),qty=el('input');qty.type='number';qty.min='1';qty.max='250';qty.step='1';qty.value='1';qty.setAttribute('aria-label',d.name+' desired quantity');const art=d.image_uris?.small||d.card_faces?.[0]?.image_uris?.small;if(art&&art.startsWith('https://')){const im=el('img');im.src=art;im.alt='';row.append(im);}const labels=el('div');labels.append(name,meta);row.append(labels,qty,add);if(!create&&cards.some(c=>c.name===d.name)){add.disabled=true;add.textContent='Already added';}add.onclick=()=>saveWishlistCard(d,qty.valueAsNumber,create?title.value:null,note,add,theme?.value);results.append(row);}}catch(e){if(token===wishlistLookupToken)note.textContent=err(e);}finally{if(token===wishlistLookupToken)search.disabled=false;}};
 search.onclick=find;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();find();}};$('wishlistDialog').showModal();
}
async function deleteWishlist(){if(!wishlistAvailable()||!active)return;const target=active;if(!confirm('Are you sure?\n\nPermanently delete the list "'+target.title+'"? All cards, ownership, purchase and order history in this list will be deleted on every device. This cannot be undone.'))return;const token=epoch;orderSaving=true;try{const deleted=check(await db.from('mtg_decks').delete().eq('id',target.id).eq('updated_at',target.updated_at).select('id'));if(!Array.isArray(deleted)||deleted.length!==1)throw Error('Wishlist changed or unavailable. Sync and retry.');if(token!==epoch||!user)return;rows=rows.filter(r=>r.id!==target.id);writeCollectionRoute(null,true);showNoLists(false);}catch(e){alert(err(e));}finally{orderSaving=false;}}
$('deleteWishlist').onclick=deleteWishlist;$('listTheme').onclick=changeListTheme;$('renameList').onclick=renameList;
$('newWishlist').onclick=()=>openWishlist(true);$('addWishlistCard').onclick=()=>openWishlist(false);$('closeWishlist').onclick=()=>{wishlistLookupToken++;$('wishlistDialog').close();};
async function removeWishlistCard(c){if(!wishlistAvailable()||!isWishlist(active)||!canRemoveWish(c,state)){alert('Only unowned, unordered cards without purchase or order history can be removed.');return;}const token=epoch,id=active.id;orderSaving=true;try{const fresh=check(await db.from('mtg_decks').select('id,title,cards,state,updated_at').eq('id',id).single()),target=fresh.cards.find(x=>x.name===c.name);if(token!==epoch||!user||!isWishlist(fresh)||!target||!canRemoveWish(target,fresh.state))throw Error('Wishlist changed. Sync and retry.');const patch={wishlistCards:validateCards(fresh.cards.filter(x=>x.name!==c.name),true)};for(let i=0;i<target.qty;i++){patch[key(target,i)]=false;patch[orderKey(target,i)]=false;patch[vk(target,i)]=null;}patch[extraOwnedKey(target)]=0;patch[extraOrderedKey(target)]=0;patch[orderCostKey(target)]=null;patch[purchaseCurrencyKey(target)]=null;patch[pk(target)]=null;const row=await conditionalDeckPatch(fresh,patch);if(token!==epoch||!user)return;rows=rows.map(x=>x.id===id?row:x);selectDeck(row);}catch(e){alert(err(e));}finally{orderSaving=false;}}

const VENDOR_ORDERS='vendorOrders';
const vendorOrders=s=>Array.isArray(s[VENDOR_ORDERS])?s[VENDOR_ORDERS]:[];
const orderPending=o=>o.cancelled?0:o.lines.reduce((n,l)=>n+l.qty-l.received,0);
const orderStatus=o=>o.cancelled?'Unlinked':!orderPending(o)?'Received':o.lines.some(l=>l.received>0)?'Partially received':'Ordered';
function reservedOrders(s,name){return vendorOrders(s).filter(o=>!o.cancelled).reduce((n,o)=>n+o.lines.filter(l=>l.name===name).reduce((a,l)=>a+l.qty-l.received,0),0);}
function orderOwned(c,s){return Array.from({length:c.qty},(_,i)=>!!s[key(c,i)]).filter(Boolean).length+extra(s,extraOwnedKey(c));}
function orderCounted(c,s){return Array.from({length:c.qty},(_,i)=>!s[key(c,i)]&&s[orderKey(c,i)]===true).filter(Boolean).length+extra(s,extraOrderedKey(c));}
function guardVendorOrders(list,s,p){const after={...s,...p};for(const c of list){const n=orderCounted(c,after);if(reservedOrders(after,c.name)>n&&(Object.hasOwn(p,VENDOR_ORDERS)||n<orderCounted(c,s)))throw Error(c.name+' is linked to an active vendor order. Receive or unlink it in Orders.');}}
function cleanVendorOrder(o,list){const field=(k,max,req=false)=>{const v=String(o[k]??'').trim();if(v.length>max||req&&!v)throw Error('Invalid '+k);return v;};const id=field('id',80,true),vendor=field('vendor',120,true),reference=field('reference',120),date=field('date',10,true);if(!/^[A-Za-z0-9_-]+$/.test(id)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid order ID or date');
 if(!Array.isArray(o.lines)||!o.lines.length||o.lines.length>500)throw Error('Select cards for the order');const names=new Set(),lines=o.lines.map(l=>{if(!list.some(c=>c.name===l.name)||names.has(l.name)||!Number.isInteger(l.qty)||l.qty<1||l.qty>999||!Number.isInteger(l.received)||l.received<0||l.received>l.qty)throw Error('Invalid order quantity');names.add(l.name);return {name:l.name,qty:l.qty,received:l.received};});const out={id,vendor,reference,date,lines,cancelled:o.cancelled===true};for(const k of ['goods','shipping'])if(o[k]!=null){const e=o[k],v=purchaseEntry(e.amount,e.currency,e.rate);if(!Number.isFinite(e.nok)||Math.abs(v.nok-e.nok)>.000001)throw Error('Invalid order amount');out[k]=v;}return out;
}
function cleanVendorOrders(s,list){const all=vendorOrders(s);if(all.length>300)throw Error('Order history exceeds limit');const ids=new Set();return all.map(o=>{const x=cleanVendorOrder(o,list);if(ids.has(x.id))throw Error('Duplicate order');ids.add(x.id);return x;});}
function createVendorPatch(list,s,draft,link){const o=cleanVendorOrder(draft,list),all=cleanVendorOrders(s,list),p={};if(o.cancelled||o.lines.some(l=>l.received)||all.some(a=>a.id===o.id)||all.length>=300)throw Error('Invalid new order');for(const l of o.lines){const c=list.find(c=>c.name===l.name),n=orderCounted(c,s),free=Math.max(0,n-reservedOrders(s,c.name));if(link){if(l.qty>free)throw Error(c.name+': only '+free+' unassigned ordered copies.');}else Object.assign(p,quantityPatch(c,s,orderOwned(c,s),n+l.qty));}p[VENDOR_ORDERS]=[...all,o];guardVendorOrders(list,s,p);return p;}
function receiveVendorPatch(list,s,id,quantities){const all=cleanVendorOrders(s,list),o=all.find(o=>o.id===id),p={};if(!o||o.cancelled)throw Error('Order unavailable');let changed=false;for(const l of o.lines){const n=Object.hasOwn(quantities,l.name)?quantities[l.name]:0;if(!Number.isInteger(n)||n<0||n>l.qty-l.received)throw Error('Receipt exceeds remaining quantity');if(!n)continue;const c=list.find(c=>c.name===l.name),ord=orderCounted(c,s);if(ord<reservedOrders(s,c.name)||n>ord)throw Error(c.name+': ordered count changed. Unlink or correct the count before receiving.');Object.assign(p,quantityPatch(c,s,orderOwned(c,s)+n,ord-n));l.received+=n;changed=true;}if(!changed)throw Error('Select copies to receive');p[VENDOR_ORDERS]=all;guardVendorOrders(list,s,p);return p;}
function unlinkVendorPatch(list,s,id){const all=cleanVendorOrders(s,list),o=all.find(o=>o.id===id);if(!o||!orderPending(o))throw Error('Order is no longer active');o.cancelled=true;return {[VENDOR_ORDERS]:all};}
function vendorMoney(e){return e?e.amount+' '+e.currency+' · '+money(e.nok):'Not recorded';}
function openOrders(){hideArtPreview();if(!active||!user)return;const dialog=$('ordersDialog'),host=$('ordersContent');host.replaceChildren();$('ordersTitle').textContent='Orders · '+active.title;const all=vendorOrders(state),activeOrders=all.filter(o=>orderPending(o)>0),unassigned=cards.reduce((n,c)=>n+Math.max(0,orderCounted(c,state)-reservedOrders(state,c.name)),0);
 host.append(el('h3','',activeOrders.length+' active · '+activeOrders.reduce((n,o)=>n+orderPending(o),0)+' copies on the way'),el('p','small',unassigned+' ordered copies not linked to a vendor'));
 const create=el('button','primary','Create order');create.onclick=createVendorOrder;host.append(create);
 if(!all.length)host.append(el('p','small','No vendor orders yet. Group existing ordered cards or register a new order.'));
 for(const o of [...all].reverse()){const group=el('div','vendorOrder'),top=el('div','vendorHeading');top.append(el('strong','',o.vendor),el('span',orderPending(o)?'orderCheck':'small',orderStatus(o)));group.append(top,el('p','small',o.date+(o.reference?' · '+o.reference:'')),el('p','',orderPending(o)+' outstanding'));if(o.goods||o.shipping)group.append(el('p','small','Cards: '+vendorMoney(o.goods)),el('p','small','Shipping: '+vendorMoney(o.shipping)));const view=el('button','','View order');view.onclick=()=>viewVendorOrder(o.id);group.append(view);host.append(group);}
 if(!dialog.open)dialog.showModal();
}
function orderInput(host,label,value='',type='text'){const l=el('label','paidEditor',label),input=el('input');input.type=type;input.value=value;l.append(input);host.append(l);return input;}
function orderStepper(host,label,max=999,onChange=()=>{}){
 const group=el('div','orderStepper'),minus=el('button','','−'),input=el('input'),plus=el('button','','+');
 input.type='number';input.min='0';input.max=String(max);input.step='1';input.value='0';input.inputMode='numeric';input.setAttribute('aria-label',label);
 minus.type=plus.type='button';minus.setAttribute('aria-label','Decrease '+label);plus.setAttribute('aria-label','Increase '+label);
 const read=()=>input.value===''?0:input.valueAsNumber;
 function update(){const n=read(),limit=Number(input.max);minus.disabled=!(n>0);plus.disabled=!(n<limit);onChange();}
 function set(n){input.value=String(Math.max(0,Math.min(Number(input.max),n)));update();}
 minus.onclick=()=>set((Number.isFinite(read())?read():0)-1);plus.onclick=()=>set((Number.isFinite(read())?read():0)+1);
 input.oninput=update;input.onblur=()=>{const n=read();if(Number.isInteger(n))set(n);};
 group.append(minus,input,plus);host.append(group);update();return {input,set,update,setMax(n){input.max=String(n);set(Number.isInteger(read())?read():0);}};
}
function bulkOrderQty(c,s,link){const ordered=orderCounted(c,s),owned=orderOwned(c,s);return link?Math.max(0,ordered-reservedOrders(s,c.name)):Math.max(0,c.qty-owned-ordered);}
function readOrderQty(input){if(input.value==='')return 0;const n=input.valueAsNumber;if(!Number.isInteger(n)||n<0||n>Number(input.max))throw Error('Enter a quantity from 0 to '+input.max+'.');return n;}
let orderSaving=false;
async function conditionalDeckPatch(row,patch){const previous=Date.parse(row.updated_at);if(!Number.isFinite(previous))throw Error('Invalid collection revision');const next=new Date(Math.max(Date.now(),previous+1)).toISOString();const result=check(await db.from('mtg_decks').update({state:{...row.state,...patch},updated_at:next}).eq('id',row.id).eq('updated_at',row.updated_at).select('id,title,cards,state,updated_at'));if(!Array.isArray(result)||result.length!==1)throw Error('Collection changed on another device. Sync and retry.');return result[0];}
async function commitVendorOrder(make,notice,button){if(!active||!user||orderSaving||saving||hasPending()||polling||blocked){notice.textContent='Wait for cloud sync before saving the order.';return;}const id=active.id,token=epoch;orderSaving=true;button.disabled=true;try{const fresh=check(await db.from('mtg_decks').select('id,title,cards,state,updated_at').eq('id',id).single());if(token!==epoch||!user||!$('ordersDialog').open)return;if(saving||hasPending()||blocked)throw Error('Other edits are syncing. Try again.');const p=make(fresh.cards,fresh.state||{});for(const c of fresh.cards)reconcileOrderCost(c,fresh.state||{},p);const row=await conditionalDeckPatch(fresh,p);if(!row||row.id!==id)throw Error('Unexpected response');if(token!==epoch||!user)return;active={...fresh,...row};rows=rows.map(r=>r.id===id?active:r);state={...row.state};$('filter').value='all';syncTiles();update();syncStatus('Synced · '+new Date().toLocaleTimeString());if($('ordersDialog').open)openOrders();}catch(e){notice.textContent=err(e);}finally{orderSaving=false;button.disabled=false;}}
function createVendorOrder(){const host=$('ordersContent');host.replaceChildren();$('ordersTitle').textContent='Create order';const back=el('button','','Back to orders');back.onclick=()=>{if(confirm('Discard this order draft?'))openOrders();};host.append(back);const vendor=orderInput(host,'Vendor'),reference=orderInput(host,'Order reference (optional)'),date=orderInput(host,'Order date',new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10),'date');
 host.append(el('h3','','Optional order costs'),el('p','small','Vendor totals are separate from recorded card prices to avoid double-counting.'));
 host.append(el('div','','Card subtotal'));const goods=currencyFields(host,newPurchaseDraft());host.append(el('div','','Shipping'));const shipping=currencyFields(host,newPurchaseDraft());
 const modeLabel=el('label','orderMode'),link=el('input');link.type='checkbox';link.checked=true;modeLabel.append(link,document.createTextNode('Link cards already marked Ordered'));host.append(el('h3','','Cards'),modeLabel);const hint=el('p','small'),search=el('input');search.type='search';search.placeholder='Find card…';host.append(hint,search);const list=el('div','vendorLines'),entries=[],toolbar=el('div','orderBulk'),addAll=el('button','primary','Add all unassigned'),clear=el('button','','Clear selection'),selected=el('p','orderSelection');toolbar.append(addAll,clear);host.append(toolbar,selected,list);
 const selection=()=>{const n=entries.reduce((sum,e)=>sum+(Math.max(0,e.input.valueAsNumber)||0),0),names=entries.filter(e=>e.input.valueAsNumber>0).length;selected.textContent=n+' copies selected · '+names+' different cards';clear.disabled=n===0;};
 for(const c of cards){const row=el('div','vendorLine'),labels=el('div','vendorLineLabels'),free=bulkOrderQty(c,state,true),missing=bulkOrderQty(c,state,false),status=el('p','small',free+' unassigned ordered');labels.append(el('strong','',c.name),status);row.append(labels);const stepper=orderStepper(row,c.name+' quantity',free,selection);list.append(row);entries.push({c,row,input:stepper.input,stepper,free,missing,status});}
 const filter=()=>{hint.textContent=link.checked?'Link existing ordered copies. Add all includes the entire deck, even when searching.':'Add new orders. Add all selects only copies still needed for the deck.';addAll.textContent=link.checked?'Add all unassigned':'Add all missing';addAll.disabled=!entries.some(e=>link.checked?e.free>0:e.missing>0);const q=search.value.toLowerCase();for(const e of entries)e.row.hidden=!(e.c.name.toLowerCase().includes(q)&&(!link.checked||e.free>0));};search.oninput=filter;
 link.onchange=()=>{for(const e of entries){e.stepper.set(0);e.stepper.setMax(link.checked?e.free:Math.max(0,999-orderCounted(e.c,state)));e.status.textContent=link.checked?e.free+' unassigned ordered':e.missing+' still needed';}filter();selection();};
 addAll.onclick=()=>{for(const e of entries)e.stepper.set(link.checked?e.free:e.missing);selection();};clear.onclick=()=>{for(const e of entries)e.stepper.set(0);selection();};filter();selection();
 const note=el('p','small'),save=el('button','primary','Save order');host.append(note,save);save.onclick=()=>{try{const lines=entries.map(e=>({name:e.c.name,qty:readOrderQty(e.input),received:0})).filter(l=>l.qty>0),draft={id:crypto.randomUUID(),vendor:vendor.value,reference:reference.value,date:date.value,lines,cancelled:false},g=goods.entry(),sh=shipping.entry(),existing=link.checked;if(g)draft.goods=g;if(sh)draft.shipping=sh;createVendorPatch(cards,state,draft,existing);commitVendorOrder((c,s)=>createVendorPatch(c,s,draft,existing),note,save);}catch(e){note.textContent=e.message;}};
}
function viewVendorOrder(id){const o=vendorOrders(state).find(o=>o.id===id);if(!o){openOrders();return;}const host=$('ordersContent');host.replaceChildren();$('ordersTitle').textContent=o.vendor;const back=el('button','','Back to orders');back.onclick=openOrders;host.append(back,el('h3','',orderStatus(o)),el('p','small',o.date+(o.reference?' · '+o.reference:'')),el('p','','Cards: '+vendorMoney(o.goods)),el('p','','Shipping: '+vendorMoney(o.shipping)));if(o.goods&&o.shipping)host.append(el('strong','','Total: '+money(o.goods.nok+o.shipping.nok)));
 const editable=orderPending(o)>0,entries=[],selected=el('p','orderSelection'),lineList=el('div','vendorReceiptLines');
 const selection=()=>{selected.textContent=entries.reduce((n,e)=>n+(Math.max(0,e.input.valueAsNumber)||0),0)+' of '+orderPending(o)+' copies selected to receive';};
 if(editable){const toolbar=el('div','orderBulk'),all=el('button','primary','Select all remaining'),clear=el('button','','Clear selection');all.onclick=()=>{for(const e of entries)e.stepper.set(e.l.qty-e.l.received);selection();};clear.onclick=()=>{for(const e of entries)e.stepper.set(0);selection();};toolbar.append(all,clear);host.append(toolbar,selected);}
 for(const l of o.lines){const row=el('div','vendorLine receiptLine'),labels=el('div','vendorLineLabels');labels.append(el('strong','',l.name),el('p','small',l.received+' / '+l.qty+' received'));row.append(labels);if(editable&&l.qty>l.received){const stepper=orderStepper(row,'Receive '+l.name,l.qty-l.received,selection);entries.push({l,input:stepper.input,stepper});}else row.append(el('span','small',l.received===l.qty?'Received':'—'));lineList.append(row);}host.append(lineList);selection();
 if(editable){const save=el('button','primary','Confirm receipt'),unlink=el('button','','Unlink order'),note=el('p','small');save.onclick=()=>{try{const q=Object.fromEntries(entries.map(e=>[e.l.name,readOrderQty(e.input)]));receiveVendorPatch(cards,state,id,q);commitVendorOrder((c,s)=>{const latest=vendorOrders(s).find(x=>x.id===id);if(!latest||JSON.stringify(latest)!==JSON.stringify(o))throw Error('Order changed. Reopen and try again.');return receiveVendorPatch(c,s,id,q);},note,save);}catch(e){note.textContent=e.message;}};unlink.onclick=()=>{if(confirm('Unlink this order? Cards stay Ordered and can be assigned to another vendor.'))commitVendorOrder((c,s)=>unlinkVendorPatch(c,s,id),note,unlink);};host.append(save,unlink,note);}
}
$('orders').onclick=openOrders;$('closeOrders').onclick=()=>$('ordersDialog').close();

function editQuantities(c,a=totalOwned(c),b=totalOrdered(c)){
 if(!active||!user)return;hideArtPreview();const token=epoch,dialog=$('quantityDialog');$('quantityTitle').textContent=c.name+' · Quantities';$('quantityRequired').textContent='Deck requires '+c.qty+' · Extra copies do not increase deck completion.';
 const ownedInput=$('qtyOwned'),orderedInput=$('qtyOrdered');ownedInput.value=String(a);orderedInput.value=String(b);$('quantityError').textContent='';
 $('receiveCopy').onclick=()=>{const x=ownedInput.valueAsNumber,y=orderedInput.valueAsNumber;if(Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<999&&y>0&&y<=999){ownedInput.value=String(x+1);orderedInput.value=String(y-1);}};
 $('quantityForm').onsubmit=e=>{e.preventDefault();if(!user||!active||epoch!==token){dialog.close();return;}try{const patch=quantityPatch(c,state,ownedInput.valueAsNumber,orderedInput.valueAsNumber);if(setPatch(patch)===false)return;dialog.close();reveal(c);if($('cardDialog').open)openCard(c);}catch(err){$('quantityError').textContent=err.message;}};
 dialog.showModal();
}
$('closeQuantity').onclick=()=>$('quantityDialog').close();
function quickQuantity(c,i,status,wanted){
 const a=totalOwned(c),b=totalOrdered(c),wasOwned=!!state[key(c,i)],wasOrdered=isOrdered(c,i);syncTiles();
 if(status==='ordered'&&wanted&&!wasOrdered){editQuantities(c,a,Math.min(999,b+1));return;}
 if(c.qty>1||a>1||b>1||extra(state,extraOwnedKey(c))||extra(state,extraOrderedKey(c))){editQuantities(c,status==='owned'&&wanted&&!wasOwned?Math.min(999,a+1):a,status==='owned'&&wanted&&!wasOwned&&wasOrdered?Math.max(0,b-1):b);return;}
 setPatch(quantityPatch(c,state,status==='owned'&&wanted?1:0,status==='ordered'&&wanted?1:0));reveal(c);
}
// Wishlist stacks are presentation only: keep original per-copy indices and records.
function printingIdentity(name,v){return JSON.stringify([name,mid(v)]);}
function emptyPrintings(s){
 const rows=Array.isArray(s.wishlistEmptyPrintings)?s.wishlistEmptyPrintings:[],seen=new Set(),out=[];
 for(const r of rows){if(!r||typeof r.name!=='string'||!r.name.trim()||r.name.length>200||!validVersion(r))continue;const v={name:r.name,set:r.set.toLowerCase(),number:r.number,finish:r.finish||'unspecified',commander:!!r.commander},id=printingIdentity(v.name,v);if(seen.has(id))continue;seen.add(id);out.push(v);if(out.length>=1000)break;}
 return out;
}
function collectionTileEntries(list,wishlist,s=state){
 if(!wishlist)return list.map(c=>({c,copy:null,indices:null}));
 const groups=new Map();for(const c of list)for(let i=0;i<c.qty;i++){const v={...c,...(s[vk(c,i)]||{})},id=printingIdentity(c.name,v);if(!groups.has(id))groups.set(id,{id,c,copy:i,indices:[],version:v});groups.get(id).indices.push(i);}
 for(const v of emptyPrintings(s)){const id=printingIdentity(v.name,v);if(!groups.has(id))groups.set(id,{id,c:{...v,qty:0},copy:null,indices:[],version:v});}
 return [...groups.values()];
}
function tileStructure(entries){return JSON.stringify(entries.map(t=>[t.id,t.c.name,t.c.qty,t.indices]));}
let currentTileStructure='',stackFeedback=null,stackListId=null;
function stackNotice(message,kind='success',identity=null){
 stackFeedback={message,kind,identity};const notice=$('stackNotice');notice.textContent=message;notice.dataset.kind=kind;notice.hidden=!message;
 for(const t of tiles){if(!t.indices)continue;const matched=identity===t.id;t.tile.classList.toggle('stackSaving',matched&&kind==='saving');t.tile.classList.toggle('stackUpdated',matched&&kind==='success');t.tile.setAttribute('aria-busy',String(matched&&kind==='saving'));t.minus.disabled=kind==='saving'||!t.indices.some(i=>copyRemovalAllowed(t.c,state,i));t.plus.disabled=kind==='saving';t.remove.disabled=kind==='saving'||!t.indices.every(i=>copyRemovalAllowed(t.c,state,i));}
}
function clearStackNotice(){stackFeedback=null;$('stackNotice').hidden=true;$('stackNotice').textContent='';for(const t of tiles){t.tile.classList.remove('stackUpdated','stackSaving');}}
function visibleStackIndices(t,f){return t.indices.filter(i=>copyTileVisible(t.c,i,f));}
function stackPriceVersion(v,n){const p=market.prices[mid(v)];return Number.isFinite(p?.eur)?'Each: '+fmt(p.eur)+'\nTotal: '+fmt(p.eur*n):'Each: Unavailable\nTotal: '+(n===0?fmt(0):'Unavailable');}
function retainEmptyPrinting(s,c,v){const id=printingIdentity(c.name,v),existing=emptyPrintings(s);if(existing.some(x=>printingIdentity(x.name,x)===id))return existing;if(existing.length>=1000)throw Error('Too many saved zero-quantity printings. Remove unused entries first.');return [...existing,{name:c.name,set:v.set,number:v.number,finish:v.finish||'unspecified',commander:!!c.commander}];}
function forgetEmptyPrinting(s,id){return emptyPrintings(s).filter(v=>printingIdentity(v.name,v)!==id);}
function removeStackPatch(list,s,c,indices,n){
 const eligible=indices.filter(i=>copyRemovalAllowed(c,s,i)).sort((a,b)=>b-a);
 if(!Number.isInteger(n)||n<1||n>eligible.length)throw Error('Only unowned, unordered copies without payments or linked history can be removed.');
 let nextList=list,nextState={...s},patch={};
 for(const i of eligible.slice(0,n)){const target=nextList.find(x=>x.name===c.name),p=removeCopyPatch(nextList,nextState,target,i);Object.assign(patch,p);nextList=p.wishlistCards;Object.assign(nextState,p);}
 return patch;
}
function acceptStackRow(row){active=row;rows=rows.map(r=>r.id===row.id?row:r);cards=row.cards;state={...row.state};renderDeckSelect();buildTiles();}
async function changeStackQuantity(t,delta,forget=false){
 if(!wishlistAvailable()||!isWishlist(active)){if(!orderSaving)stackNotice('Wait for sync before changing quantities.','error');return;}
 const {c,indices,version:v,id:identity}=t,snapshot=active,token=epoch;
 if(!Number.isInteger(delta)||(!delta&&!forget)){stackNotice('Enter a whole number of copies.','error');return;}
 if(t.revision&&t.revision!==snapshot.updated_at){stackNotice('The list changed. Reopen this stack.','error');return;}
 if(delta<0&&-delta>indices.filter(i=>copyRemovalAllowed(c,state,i)).length){stackNotice('Owned, ordered or paid copies are protected.','error',identity);return;}
 orderSaving=true;stackNotice(delta>0?'Adding copies…':'Removing copies…','saving',identity);
 try{
 const count=indices.length+delta,n=Math.abs(delta);
 const patch=delta>0?addWishlistStackPatch(cards,state,{...c,...v,name:c.name,qty:delta}):delta<0?removeStackPatch(cards,state,c,indices,-delta):{};
 if(forget)patch.wishlistEmptyPrintings=forgetEmptyPrinting(state,identity);
 else if(count===0)patch.wishlistEmptyPrintings=retainEmptyPrinting(state,c,v);
 else if(delta>0)patch.wishlistEmptyPrintings=forgetEmptyPrinting(state,identity);
 const row=await conditionalDeckPatch(snapshot,patch);if(token!==epoch||!user)return;
 if($('cardDialog').open)closeCollectionDialogs();
 orderSaving=false;acceptStackRow(row);stackNotice(forget?'Card removed':(delta>0?'Added ':'Removed ')+n+' '+(n===1?'copy':'copies')+' · '+count+' '+(count===1?'copy':'copies')+' now in stack','success',identity);
 syncStatus('Synced · '+new Date(row.updated_at).toLocaleTimeString());
 }catch(e){if(token===epoch)stackNotice('Could not save: '+err(e),'error',identity);}finally{orderSaving=false;}
}
function removeStack(t){return changeStackQuantity(t,-t.indices.length,true);}
function openStack(t){
 if(!active||!user)return;
 t={...t,revision:active.updated_at};const {c,indices,version:v}=t;hideArtPreview();detailCard=null;detailCopy=null;
 const host=$('cardContent');host.replaceChildren();$('cardTitle').textContent=c.name+' · '+indices.length+' '+(indices.length===1?'copy':'copies');
 host.append(el('p','small',v.set.toUpperCase()+' #'+v.number+' · '+v.finish),el('p','market',stackPriceVersion(v,indices.length)));
 const qty=orderInput(host,'Quantity to add or remove','1','number');qty.min='1';qty.max='250';qty.step='1';
 const controls=el('div','stackControls'),add=el('button','','Add copies'),remove=el('button','','Remove copies');
 add.onclick=()=>changeStackQuantity(t,Number(qty.value));remove.onclick=()=>changeStackQuantity(t,-Number(qty.value));remove.disabled=!indices.some(i=>copyRemovalAllowed(c,state,i));controls.append(add,remove);host.append(controls);
 const forget=el('button','stackRemove','Remove card');forget.disabled=!indices.every(i=>copyRemovalAllowed(c,state,i));forget.onclick=()=>removeStack(t);host.append(forget);
 host.append(el('p','small','Reducing quantity to zero keeps this printing in the wishlist. Remove card deletes the entry. Owned, ordered and paid copies are protected.'));
 for(const i of indices){const button=el('button','', 'Copy '+(i+1)+' · '+(state[key(c,i)]?'Owned':isOrdered(c,i)?'Ordered':'Needed')+(copyPurchaseHistory(c,state,i).length?' · Paid '+money(historyTotal(copyPurchaseHistory(c,state,i))):''));button.onclick=()=>{if(active?.updated_at!==t.revision){stackNotice('The list changed. Reopen this stack.','error');return;}openCard(c,i);};host.append(button);}
 if(!$('cardDialog').open)$('cardDialog').showModal();
}
function tileCopy(t){return t.copy===null?displayCopy(t.c):t.copy;}
function copyMarketLabel(c,i){const p=market.prices[mid(actual(c,i))];return marketEstimateLabel({qty:1},Number.isFinite(p?.eur)?[p]:[],!!p?.digital);}
function toggleTileCopy(c,i,status,wanted){const was=status==='owned'?!!state[key(c,i)]:isOrdered(c,i);if(wanted===was){syncTiles();return;}if(setPatch(statusPatch(c,i,wanted?status:'missing')))reveal(c);}
function copyTileVisible(c,i,f){return f==='all'||f==='missing'&&!state[key(c,i)]&&!isOrdered(c,i)||f==='owned'&&!!state[key(c,i)]||f==='ordered'&&isOrdered(c,i);}
function buildWishlistTiles(){
 const grid=$('grid'),entries=collectionTileEntries(cards,true);
 const reusable=stackListId===active.id?new Map(tiles.filter(t=>t.indices).map(t=>[t.id,t])):new Map();
 if(stackListId!==active.id){hideArtPreview();grid.replaceChildren();}
 const next=[];for(const entry of entries){let t=reusable.get(entry.id);if(t){Object.assign(t,entry);reusable.delete(entry.id);}else{
 t={...entry};const tile=el('article','tile wishlistStack'),art=el('button','art'),img=el('img'),name=el('button','name',entry.c.name),edition=el('div','small'),marketLabel=el('div','market'),paidLabel=el('div','small paidLabel'),checks=el('div','checks statusChecks stackFooter'),quantity=el('div','stackQuantity'),minus=el('button','','−'),plus=el('button','','+'),count=el('div','stackCount'),countNumber=el('strong'),countText=el('span'),stackStatus=el('div','stackStatus'),ownership=el('button','ownership','Manage copies'),remove=el('button','stackRemove','Remove card'),link=linkFor(entry.version);
 Object.assign(t,{tile,art,img,name,edition,marketLabel,paidLabel,minus,plus,countNumber,countText,stackStatus,ownership,remove,link});
 art.type='button';art.setAttribute('aria-label','Open '+entry.c.name+' details');img.alt=entry.c.name;img.loading='lazy';img.hidden=true;img.onerror=()=>{img.hidden=true;art.dataset.failed='1';};img.onload=()=>{img.hidden=false;delete art.dataset.failed;delete art.dataset.waiting;};art.dataset.waiting='1';art.append(img);art.onclick=name.onclick=ownership.onclick=()=>openStack(t);bindArtPreview(art,()=>cardPreviewData(t.version));
 minus.type=plus.type=remove.type='button';minus.setAttribute('aria-label','Remove one copy of '+entry.c.name);plus.setAttribute('aria-label','Add one copy of '+entry.c.name);minus.onclick=()=>changeStackQuantity(t,-1);plus.onclick=()=>changeStackQuantity(t,1);remove.onclick=()=>removeStack(t);
 count.append(countNumber,countText);quantity.append(minus,count,plus);checks.append(quantity,stackStatus,ownership,remove);link.className='tilePrintingLink small';tile.append(art,name,edition,marketLabel,link,paidLabel,checks);grid.append(tile);
 }next.push(t);}
 for(const t of reusable.values())t.tile.remove();
 const oldOrder=new Map(stackListId===active.id?tiles.map((t,i)=>[t.id,i]):[]);next.sort((a,b)=>(oldOrder.get(a.id)??Number.MAX_SAFE_INTEGER)-(oldOrder.get(b.id)??Number.MAX_SAFE_INTEGER));next.forEach((t,i)=>t.idx=i);
 tiles=next;stackListId=active.id;currentTileStructure=tileStructure(entries);syncTiles();update();if(stackFeedback)stackNotice(stackFeedback.message,stackFeedback.kind,stackFeedback.identity);
}
function syncWishlistTile(t){
 const v=t.version,src=market.prices[mid(v)]?.art;
 t.link.href=market.prices[mid(v)]?.url||printURL(v);t.link.textContent='View on '+(t.link.href.includes('cardmarket.com/')?'Cardmarket':'Scryfall');
 if(src){delete t.art.dataset.waiting;if(t.img.getAttribute('src')!==src){if(hoverOwner===t.art)hideArtPreview();t.img.src=src;t.img.hidden=false;}}else{t.img.hidden=true;t.img.removeAttribute('src');t.art.dataset.waiting=market.at?'0':'1';}
 t.countNumber.textContent=t.indices.length;t.countText.textContent=t.indices.length===1?'copy':'copies';t.stackStatus.textContent=t.indices.filter(i=>state[key(t.c,i)]).length+' owned · '+t.indices.filter(i=>isOrdered(t.c,i)).length+' ordered';
 t.minus.disabled=orderSaving||!t.indices.some(i=>copyRemovalAllowed(t.c,state,i));t.plus.disabled=orderSaving;t.remove.disabled=orderSaving||!t.indices.every(i=>copyRemovalAllowed(t.c,state,i));t.tile.classList.toggle('zeroStack',!t.indices.length);
}
function buildTiles(){if(isWishlist(active)){buildWishlistTiles();return;}stackListId=null;hideArtPreview();tiles=[];$('grid').replaceChildren();const entries=collectionTileEntries(cards,isWishlist(active));currentTileStructure=tileStructure(entries);for(const [idx,{c,copy,indices}] of entries.entries()){const currentCopy=()=>copy===null?displayCopy(c):copy;const tile=el('article',indices?'tile wishlistStack':'tile'),art=el('button','art'),img=el('img');art.type='button';art.setAttribute('aria-label','Open '+c.name+' details');img.alt=c.name;img.loading='lazy';img.hidden=true;img.onerror=()=>{img.hidden=true;art.dataset.failed='1';};img.onload=()=>{img.hidden=false;delete art.dataset.failed;delete art.dataset.waiting;};art.dataset.waiting='1';art.append(img);art.onclick=()=>indices?openStack({c,copy,indices}):openCard(c,copy);bindArtPreview(art,()=>cardPreviewData(actual(c,currentCopy())));const name=el('button','name',c.name),edition=el('div','small'),marketLabel=el('div','market'),paidLabel=el('div','small paidLabel'),checks=el('div','checks statusChecks'),box=el('input'),orderBox=el('input'),ownership=el('button','ownership');name.onclick=()=>indices?openStack({c,copy,indices}):openCard(c,copy);box.type='checkbox';box.setAttribute('aria-label',c.name+' owned');const label=el('label'),labelText=el('span','','Owned'),orderLabel=el('label','orderCheck');label.append(box,labelText);orderBox.type='checkbox';const orderText=el('span','','Ordered'),pendingText=el('button','pendingQuantity');orderLabel.append(orderBox,orderText);pendingText.onclick=()=>editQuantities(c);box.onchange=()=>copy===null?quickQuantity(c,currentCopy(),'owned',box.checked):toggleTileCopy(c,copy,'owned',box.checked);orderBox.onchange=()=>copy===null?quickQuantity(c,currentCopy(),'ordered',orderBox.checked):toggleTileCopy(c,copy,'ordered',orderBox.checked);ownership.onclick=()=>indices?openStack({c,copy,indices}):openCard(c,copy);const orderSlot=el('div','orderSlot');orderSlot.append(orderLabel,pendingText);let minus=null,plus=null,stackMessage=null,stackStatus=null;if(indices){checks.classList.add('stackFooter');const quantity=el('div','stackQuantity');minus=el('button','','−');plus=el('button','','+');const count=el('div','stackCount');count.append(el('strong','',String(indices.length)),el('span','',indices.length===1?'copy':'copies'));minus.type=plus.type='button';minus.setAttribute('aria-label','Remove one copy of '+c.name);plus.setAttribute('aria-label','Add one copy of '+c.name);minus.onclick=()=>changeStackQuantity({c,copy,indices},-1);plus.onclick=()=>changeStackQuantity({c,copy,indices},1);quantity.append(minus,count,plus);stackStatus=el('div','stackStatus');stackMessage=el('div','stackMessage');stackMessage.hidden=true;ownership.textContent='Manage copies';checks.append(quantity,stackStatus,ownership,stackMessage);}else{checks.append(label,orderSlot);if(c.qty>1)checks.append(ownership);}const link=linkFor(actual(c,currentCopy()));link.className='tilePrintingLink small';tile.append(art,name,edition,marketLabel,link,paidLabel,checks);$('grid').append(tile);tiles.push({c,copy,indices,tile,art,img,edition,marketLabel,paidLabel,box,orderBox,labelText,orderText,orderLabel,pendingText,ownership,link,idx,minus,plus,stackStatus,stackMessage});}syncTiles();update();if(stackFeedback)stackNotice(stackFeedback.message,stackFeedback.kind,stackFeedback.identity);}
function syncTiles(){if(isWishlist(active)&&currentTileStructure!==tileStructure(collectionTileEntries(cards,true))){buildTiles();return;}for(const t of tiles){if(t.indices){syncWishlistTile(t);continue;}const {c,img,edition,box,orderBox,labelText,orderText,orderLabel,pendingText,ownership,paidLabel,link}=t,i=tileCopy(t),v=actual(c,i),src=market.prices[mid(v)]?.art;link.href=market.prices[mid(v)]?.url||printURL(v);const destination=link.href.startsWith('https://www.cardmarket.com/')||link.href.startsWith('https://cardmarket.com/')?'Cardmarket':'Scryfall';link.textContent='View on '+destination;link.setAttribute('aria-label','View current printing of '+c.name+' on '+destination);if(src){delete t.art.dataset.waiting;if(img.getAttribute('src')!==src){if(hoverOwner===t.art)hideArtPreview();img.hidden=false;img.src=src;}}else{img.hidden=true;img.removeAttribute('src');t.art.dataset.waiting=market.at?'0':'1';}edition.textContent=v.set.toUpperCase()+' #'+v.number+(v.finish!=='unspecified'?' · '+v.finish:'')+(t.indices?' · '+t.indices.length+' ×':c.qty>1?' · copy '+(i+1):'');const a=t.copy===null?totalOwned(c):Number(!!state[key(c,i)]),b=t.copy===null?totalOrdered(c):Number(isOrdered(c,i)),full=t.copy===null?own(c)>=c.qty:!!state[key(c,i)];box.checked=!!state[key(c,i)];orderBox.checked=isOrdered(c,i);labelText.textContent=a>1?'Owned ('+a+')':'Owned';orderText.textContent=b>1?'Ordered ('+b+')':'Ordered';orderLabel.style.visibility=full?'hidden':'visible';pendingText.hidden=t.copy!==null||!full||!b;pendingText.textContent='Ordered ('+b+')';const copyLabel=c.qty>1?' copy '+(i+1):'';box.setAttribute('aria-label',c.name+copyLabel+' owned');orderBox.setAttribute('aria-label',c.name+copyLabel+' ordered');if(t.indices){t.stackStatus.textContent=t.indices.filter(i=>state[key(c,i)]).length+' owned · '+t.indices.filter(i=>isOrdered(c,i)).length+' ordered';ownership.textContent='Manage copies';t.minus.disabled=orderSaving||!t.indices.some(i=>copyRemovalAllowed(c,state,i));t.plus.disabled=orderSaving;}else ownership.textContent=totalOwned(c)+' owned · '+totalOrdered(c)+' ordered · edit';const paid=state[pk(c)];paidLabel.textContent=paid!=null?'Paid'+(c.qty>1?' total':'')+': '+money(Number(paid)):'';paidLabel.hidden=t.copy!==null||paid==null;}}
function marketEstimateLabel(c,vals,digital){return digital?'Digital printing — choose a paper version':vals.length?(c.qty===1?'Est. '+fmt(vals[0].eur)+' ('+vals[0].finish+')':'Est. total: '+fmt(vals.reduce((a,p)=>a+p.eur,0))+' · '+vals.length+'/'+c.qty+' priced'):'Market price unavailable';}
function cardMarketEstimate(c){const prices=Array.from({length:c.qty},(_,i)=>market.prices[mid(actual(c,i))]);return marketEstimateLabel(c,prices.filter(p=>Number.isFinite(p?.eur)),prices.some(p=>p?.digital));}
function updateDetailMarket(){if(!detailCard||!$('cardDialog').open)return;const estimate=$('cardContent').querySelector('.detailMarket');if(estimate)estimate.textContent=detailCopy===null?cardMarketEstimate(detailCard):copyMarketLabel(detailCard,detailCopy);}
function isBasicLand(c){return /^(?:(?:Snow-Covered )?(?:Plains|Island|Swamp|Mountain|Forest|Wastes))$/i.test(c.name.trim());}
function filteredTotals(list,s,mode,query,priceFor,orderCostFor){
 const t={copies:0,names:0,basics:0,priced:0,extra:0,eur:0,paid:0,known:0,complete:0};
 for(const c of list){if(!c.name.toLowerCase().includes(query.toLowerCase()))continue;let count=0;
 for(let i=0;i<c.qty;i++){const owned=!!s[key(c,i)],ordered=!owned&&s[orderKey(c,i)]===true;if(!(mode==='all'||mode==='owned'&&owned||mode==='ordered'&&ordered||mode==='missing'&&!owned&&!ordered))continue;count++;const p=priceFor(c,i);if(Number.isFinite(p)){t.priced++;t.eur+=p;}}
 const extras=(mode==='all'||mode==='owned'?extra(s,extraOwnedKey(c)):0)+(mode==='all'||mode==='ordered'?extra(s,extraOrderedKey(c)):0);t.extra+=extras;count+=extras;if(!count)continue;t.copies+=count;t.names++;if(isBasicLand(c))t.basics+=count;
 if(mode==='ordered'){const e=orderCostFor(c,s);if(e){t.known++;t.paid+=e.nok;if(e.complete)t.complete++;}}
 }return t;
}
function renderFilteredTotals(f,q){const t=filteredTotals(cards,state,f,q,(c,i)=>market.prices[mid(actual(c,i))]?.eur,knownOrderCost);const label={all:'All',missing:'Missing',owned:'Owned',ordered:'Ordered'}[f];$('orderedSummary').hidden=false;$('orderedSummary').classList.toggle('orderedMode',f==='ordered');$('orderedSummaryMarketLabel').textContent=f==='missing'?'Estimated cost to finish':'Market value';$('orderedSummaryMarket').textContent=!t.priced&&t.copies?'Unavailable':fmt(t.eur)+(t.priced<t.copies?' (partial)':'');$('orderedSummaryPaidLabel').textContent=f==='ordered'?'Amount paid':'Cards';$('orderedSummaryPaid').textContent=f==='ordered'?(!t.names?money(0):!t.known?'Not recorded':money(t.paid)+(t.complete<t.names?' (partial)':'')):String(t.copies);
 $('orderedSummaryNote').textContent=(f==='ordered'?t.copies+' cards · ':'')+(t.copies-t.basics)+' other cards · '+t.basics+' basic '+(t.basics===1?'land':'lands')+(q?' · Search results':'')+(t.extra?' · '+t.extra+' extra copies not priced':'')+(t.priced<t.copies?' · '+t.priced+'/'+t.copies+' priced':'')+(f==='ordered'&&t.complete<t.names?' · Paid cost incomplete':'');
}
function updateStatsProgress(total,owned,ordered){
 const missing=Math.max(0,total-owned-ordered),percent=n=>total?Math.max(0,Math.min(100,n/total*100)):0;
 $('statsListTitle').textContent=active?.title||'';
 $('statsCompletion').textContent=Math.round(percent(owned))+'%';
 $('statsOwnedCount').textContent=owned;$('statsOrderedCount').textContent=ordered;$('statsMissingCount').textContent=missing;
 $('statsBarOwned').style.width=percent(owned)+'%';$('statsBarOrdered').style.width=percent(ordered)+'%';
 $('statsBar').setAttribute('aria-label',owned+' owned, '+ordered+' ordered, '+missing+' still needed out of '+total+' cards');
}
function update(){const total=cards.reduce((a,c)=>a+c.qty,0),owned=cards.reduce((a,c)=>a+own(c),0),onOrder=cards.reduce((a,c)=>a+ordered(c),0),spent=cards.reduce((a,c)=>a+(Number(state[pk(c)])||0),0);$('count').textContent=`${owned} / ${total} cards owned · ${total?Math.round(owned/total*100):0}%`;$('progress').max=total||1;$('progress').value=owned;$('status').textContent=onOrder+' ordered · '+(total-owned-onOrder)+' still needed';$('spent').textContent=money(spent);updateStatsProgress(total,owned,onOrder);let sum=0,have=0,missing=0,covered=0,hc=0,mc=0,orderedValue=0,oc=0,orderNames=0,knownNames=0,completeNames=0,orderPaid=0,allOrdered=0;const q=$('search').value.toLowerCase(),f=$('filter').value;for(const c of cards){for(let i=0;i<c.qty;i++){const p=market.prices[mid(actual(c,i))];if(Number.isFinite(p?.eur)){covered++;sum+=p.eur;if(state[key(c,i)]){hc++;have+=p.eur;}else if(isOrdered(c,i)){oc++;orderedValue+=p.eur;}else{mc++;missing+=p.eur;}}}if(totalOrdered(c)>0){allOrdered+=totalOrdered(c);orderNames++;const e=knownOrderCost(c,state);if(e){knownNames++;orderPaid+=e.nok;if(e.complete)completeNames++;}}}
for(const t of tiles){const c=t.c,o=own(c);if(t.indices){const v=t.version,p=market.prices[mid(v)],visible=visibleStackIndices(t,f),ownedCount=t.indices.filter(i=>state[key(c,i)]).length,orderedCount=t.indices.filter(i=>isOrdered(c,i)).length;t.tile.hidden=!(c.name.toLowerCase().includes(q)&&(visible.length||(!t.indices.length&&f==='all')));t.tile.classList.toggle('done',t.indices.length>0&&ownedCount===t.indices.length);t.tile.classList.toggle('ordered',orderedCount>0);t.sortPrice=Number.isFinite(p?.eur)?p.eur:null;t.marketLabel.textContent=stackPriceVersion(v,visible.length);const payments=t.indices.length?fullPurchaseHistory(c,state).filter(e=>visible.includes(e.copy)):[];t.paidLabel.textContent=payments.length?'Paid: '+money(historyTotal(payments)):'';t.paidLabel.hidden=!payments.length;t.edition.textContent=v.set.toUpperCase()+' #'+v.number+' · '+v.finish+(visible.length!==t.indices.length?' · '+visible.length+' of '+t.indices.length:'');continue;}
let vals=[],digital=false;t.tile.hidden=!(c.name.toLowerCase().includes(q)&&(f==='all'||f==='missing'&&o+ordered(c)<c.qty||f==='owned'&&totalOwned(c)>0||f==='ordered'&&totalOrdered(c)>0));t.tile.classList.toggle('done',o===c.qty);t.tile.classList.toggle('ordered',o<c.qty&&ordered(c)>0);for(let i=0;i<c.qty;i++){const p=market.prices[mid(actual(c,i))];if(p?.digital)digital=true;if(Number.isFinite(p?.eur))vals.push(p);}t.sortPrice=vals.length?vals[0].eur:null;t.marketLabel.textContent=f==='ordered'?'Est. '+orderedCardMarket(c).label:marketEstimateLabel(c,vals,digital);if(f==='ordered'){t.paidLabel.textContent='Paid: '+orderedCardPaid(c);t.paidLabel.hidden=false;}else{const paid=state[pk(c)];t.paidLabel.textContent=paid!=null?'Paid'+(c.qty>1?' total':'')+': '+money(Number(paid)):'';t.paidLabel.hidden=paid==null;}}updateDetailMarket();const val=(n,c,expected)=>!c&&expected?'—':fmt(n)+(c<expected?' (partial)':'');$('deckValue').textContent=val(sum,covered,total);$('ownedValue').textContent=val(have,hc,owned);$('remainingValue').textContent=val(missing,mc,total-owned-onOrder);const orderMarketLabel=val(orderedValue,oc,allOrdered),orderPaidLabel=!orderNames?money(0):!knownNames?'Not recorded':money(orderPaid)+(completeNames<orderNames?' (partial)':'');$('orderedValue').textContent=orderMarketLabel;$('orderedPaid').textContent=orderPaidLabel;renderFilteredTotals(f,q);$('marketStatus').textContent=(market.at?'Retrieved '+new Date(market.at).toLocaleString()+' · ':'')+covered+'/'+total+' copies priced · Scryfall EUR'+(market.rate?' · EUR/NOK '+market.rate.toFixed(4):' · NOK rate unavailable');const xo=cards.reduce((n,c)=>n+extra(state,extraOwnedKey(c)),0),xr=cards.reduce((n,c)=>n+extra(state,extraOrderedKey(c)),0);$('statsCoverage').textContent=covered+'/'+total+' deck copies priced. Estimates exclude shipping and fees.'+(xo+xr?' Extra copies: '+xo+' owned · '+xr+' ordered (excluded from deck market values).':'');const sort=$('sort').value,sorted=[...tiles].sort((a,b)=>sort==='name'?a.c.name.localeCompare(b.c.name):sort==='original'?a.idx-b.idx:a.sortPrice===null?b.sortPrice===null?a.idx-b.idx:1:b.sortPrice===null?-1:sort==='priceHigh'?b.sortPrice-a.sortPrice:a.sortPrice-b.sortPrice);if(sorted.some((t,i)=>$('grid').children[i]!==t.tile))for(const t of sorted)$('grid').append(t.tile);}
$('search').oninput=update;$('filter').onchange=()=>{syncTiles();update();};$('sort').onchange=update;$('layout').onclick=()=>{listView=!listView;$('deckBody').classList.toggle('compact',listView);$('layout').textContent=listView?'Grid':'List';$('layout').setAttribute('aria-pressed',String(listView));};$('closeArt').onclick=()=>$('artDialog').close();$('statistics').onclick=()=>$('statsDialog').showModal();$('closeStats').onclick=()=>$('statsDialog').close();
function closeCollectionDialogs(){if($('exportListDialog')?.open)$('exportListDialog').close();if($('renameListDialog')?.open)$('renameListDialog').close();hideArtPreview();wishlistLookupToken++;$('wishlistContent').replaceChildren();$('wishlistTitle').textContent='';$('ordersContent').replaceChildren();$('ordersTitle').textContent='';pickerToken++;scanToken++;selection=null;pickerReturn=null;purchaseDraft=null;detailCard=null;detailCopy=null;for(const id of ['cardDialog','purchaseDialog','scanDialog','statsDialog','picker','artDialog','quantityDialog','ordersDialog','wishlistDialog','priceSearchDialog']){if($(id).open)$(id).close();}for(const id of ['cardContent','purchaseContent','scanResults','options'])$(id).replaceChildren();$('qtyOwned').value='';$('qtyOrdered').value='';$('quantityTitle').textContent='';$('quantityRequired').textContent='';$('quantityError').textContent='';$('quantityForm').onsubmit=null;$('receiveCopy').onclick=null;$('scanPhoto').value='';$('scanText').value='';$('scanStatus').textContent='';$('largeArt').removeAttribute('src');}
function exitPicker(){hideArtPreview();const back=pickerReturn;pickerReturn=null;selection=null;pickerToken++;$('picker').close();if(back&&user&&active)back();}
$('closePicker').onclick=exitPicker;$('picker').addEventListener('cancel',e=>{e.preventDefault();exitPicker();});
$('original').onclick=()=>{if(!selection)return;const {c,i,purchase}=selection;if(purchase){return;}setPatch({[vk(c,i)]:null});exitPicker();refreshMarket();};
function openCard(c,copy=null){hideArtPreview();if(!active||!user)return;detailCard=c;detailCopy=copy;const host=$('cardContent');host.replaceChildren();$('cardTitle').textContent=c.name+(copy!==null&&c.qty>1?' · copy '+(copy+1):'');const v=actual(c,copy===null?displayCopy(c):copy),src=market.prices[mid(v)]?.art;if(src){const im=el('img','detailArt');im.src=src;im.alt=c.name;bindArtPreview(im,()=>cardPreviewData(v));im.onclick=()=>{hideArtPreview();$('largeArt').src=market.prices[mid(v)]?.highArt||src;$('largeArt').alt=c.name;$('artDialog').showModal();};host.append(im);}host.append(el('p','market detailMarket',copy===null?cardMarketEstimate(c):copyMarketLabel(c,copy)));if(copy!==null)host.append(el('p','small',v.set.toUpperCase()+' #'+v.number+' · '+v.finish));const quantities=el('button','quantitySummary','Owned: '+totalOwned(c)+' · Ordered: '+totalOrdered(c)+' · Edit quantities');quantities.onclick=()=>editQuantities(c);host.append(quantities);if(isWishlist(active)&&copy!==null){if(copyRemovalAllowed(c,state,copy)){const remove=el('button','','Remove this copy');remove.onclick=()=>removeWishlistCopy(c,copy);host.append(remove);}else host.append(el('p','small','Removal is protected while this copy has ownership, orders, payments or unassigned purchase history.'));}else if(isWishlist(active)&&canRemoveWish(c,state)){const remove=el('button','',c.qty>1?'Remove all '+c.qty+' copies from wishlist':'Remove from wishlist');remove.onclick=()=>removeWishlistCard(c);host.append(remove);}if(copy===null?own(c)+ordered(c)<c.qty:!state[key(c,copy)]&&!isOrdered(c,copy)){const buy=el('button','primary','Record purchase');buy.onclick=()=>{$('cardDialog').close();startPurchase(c,copy);};host.append(buy);}for(let i=0;i<c.qty;i++){if(copy!==null&&i!==copy)continue;const a=actual(c,i),row=el('div','detailCopy'),lab=el('label'),box=el('input');box.type='checkbox';box.checked=!!state[key(c,i)];lab.append(box,document.createTextNode((c.qty===1?'Owned':'Copy '+(i+1)+' owned')+' · '+a.set.toUpperCase()+' #'+a.number+' · '+a.finish));const orderLab=el('label','orderCheck'),orderBox=el('input');orderBox.type='checkbox';orderBox.checked=isOrdered(c,i);orderLab.append(orderBox,document.createTextNode('Ordered'));box.onchange=()=>{setPatch(statusPatch(c,i,box.checked?'owned':'missing'));orderBox.checked=false;reveal(c);};orderBox.onchange=()=>{setPatch(statusPatch(c,i,orderBox.checked?'ordered':'missing'));box.checked=false;reveal(c);};const change=el('button','','Change printing');change.onclick=()=>{$('cardDialog').close();openPicker(c,i,()=>openCard(c,copy));};const statuses=el('div','detailStatuses');if(copy===null&&(c.qty===1||extra(state,extraOwnedKey(c))||extra(state,extraOrderedKey(c))))statuses.append(el('span','small',a.set.toUpperCase()+' #'+a.number));else statuses.append(lab,orderLab);row.append(statuses,linkFor(a),change);host.append(row);}if(isWishlist(active)&&copy!==null){showCopyPriceEditor(c,copy,host);if(totalOrdered(c)>0)showOrderedCostEditor(c,host);if(!$('cardDialog').open)$('cardDialog').showModal();return;}const priceGroup=el('div','paidEditor');priceGroup.append(el('div','',c.qty>1?'Recorded purchase price · all copies of this card':'Recorded purchase price'));host.append(priceGroup);const history=purchaseHistory(c,state),draft=recordedPurchaseDraft(c,state),initial={...draft},fields=currencyFields(priceGroup,draft);const notice=el('p','small',history?.length>1?'Total from '+history.length+' purchase entries. Saving a new total replaces the recorded currency history.':'Total paid for this card. NOK value is fixed when saved.');const savePrice=el('button','','Save price');savePrice.onclick=()=>{try{const entry=fields.entry();if(draft.amount===initial.amount&&draft.currency===initial.currency&&draft.rate===initial.rate)return;if(!draft.amount.trim()&&!initial.amount.trim())return;if(history?.length>1&&!confirm('Replace the existing purchase total and its currency history?'))return;setPatch(replacePurchasePrice(c,entry));rememberPurchaseCurrency(draft.currency);openCard(c,copy);}catch(e){notice.textContent=e.message;}};priceGroup.append(notice,savePrice);if(history?.length>1){const breakdown=el('details','purchaseBreakdown');breakdown.append(el('summary','','View purchase breakdown'));for(const e of history)breakdown.append(el('p','small',e.amount+' '+e.currency+' × '+e.rate+' = '+money(e.nok)));priceGroup.append(breakdown);}if(totalOrdered(c)>0)showOrderedCostEditor(c,host);if(!$('cardDialog').open)$('cardDialog').showModal();}
$('closeCard').onclick=()=>$('cardDialog').close();
function startPurchase(c,copy=null){if(!active||!user)return;const i=copy===null?Array.from({length:c.qty},(_,i)=>i).find(i=>!state[key(c,i)]&&!isOrdered(c,i)):!state[key(c,copy)]&&!isOrdered(c,copy)?copy:undefined;if(i===undefined){openCard(c);return;}purchaseDraft={c,i,deck:active.id,epoch,version:actual(c,i),meta:null,money:newPurchaseDraft(),busy:false};showPurchase();}
function showPurchase(){hideArtPreview();const d=purchaseDraft;if(!d||d.epoch!==epoch)return;const host=$('purchaseContent');host.replaceChildren();host.append(el('h3','',d.c.name));const copies=el('select');for(let i=0;i<d.c.qty;i++){if(state[key(d.c,i)]||isOrdered(d.c,i))continue;const v=actual(d.c,i),o=el('option','', 'Copy '+(i+1)+' · '+v.set.toUpperCase()+' #'+v.number);o.value=String(i);copies.append(o);}if(!copies.options.length){host.append(el('p','','All copies are owned.'));if(!$('purchaseDialog').open)$('purchaseDialog').showModal();return;}copies.value=String(d.i);copies.onchange=()=>{d.i=Number(copies.value);d.version=actual(d.c,d.i);d.meta=null;showPurchase();};const lab=el('label','paidEditor','Missing copy');lab.append(copies);host.append(lab);const src=d.meta?getArt(d.meta):market.prices[mid(d.version)]?.art;if(src){const im=el('img','detailArt');im.src=src;im.alt=d.c.name;bindArtPreview(im,()=>d.meta?{normal:src,high:getHighArt(d.meta)}:cardPreviewData(d.version));host.append(im);}host.append(el('p','',d.version.set.toUpperCase()+' #'+d.version.number+' · '+d.version.finish));const p=d.meta?priceFrom(d.meta,d.version):market.prices[mid(d.version)];host.append(el('p','market',Number.isFinite(p?.eur)?'Market estimate: '+fmt(p.eur):'Market estimate unavailable'));const change=el('button','','Change printing');change.onclick=()=>{$('purchaseDialog').close();openPicker(d.c,d.i,showPurchase,true);};host.append(linkFor(d.version,'View printing',d.meta),change);const priceLabel=el('div','paidEditor');priceLabel.append(el('div','','Amount paid for this copy'));host.append(priceLabel);const amount=currencyFields(priceLabel,d.money);const orderLabel=el('label','orderCheck'),orderInput=el('input');orderInput.type='checkbox';orderInput.checked=!!d.ordered;orderInput.onchange=()=>{d.ordered=orderInput.checked;};orderLabel.append(orderInput,document.createTextNode('Ordered'));host.append(orderLabel);const note=el('p','small','Records the selected status and adds the price to the recorded total.');const save=el('button','primary','Save purchase');host.append(note,save);save.onclick=async()=>{if(d.busy||!active||!user||epoch!==d.epoch)return;let entry;try{entry=amount.entry();}catch(e){note.textContent=e.message;return;}if(saving||hasPending()||polling||blocked){note.textContent='Wait for cloud sync before recording a purchase.';return;}d.busy=true;save.disabled=true;change.disabled=true;copies.disabled=true;try{const row=check(await db.from('mtg_decks').select('id,title,cards,state,updated_at').eq('id',d.deck).single());if(epoch!==d.epoch||purchaseDraft!==d||!$('purchaseDialog').open||!user)return;if(saving||hasPending()||blocked)throw Error('Other edits are syncing. Try again.');if(row.state?.[key(d.c,d.i)]||row.state?.[orderKey(d.c,d.i)])throw Error('This copy is already owned or ordered. Close and reopen the card.');const freshCard=row.cards.find(c=>c.name===d.c.name);if(!freshCard||freshCard.qty!==d.c.qty||row.updated_at!==active.updated_at)throw Error('Collection changed. Reopen the card and retry.');const pricePatch=appendPurchasePrice(d.c,row.state||{},entry,isWishlist(row)?d.i:null);const version={set:d.version.set,number:String(d.version.number),finish:d.version.finish||'unspecified'};if(!validVersion(version))throw Error('Invalid printing');active=row;rows=rows.map(r=>r.id===row.id?row:r);state={...row.state};if(d.meta)addPrice(d.meta,version);const patch={...statusPatch(d.c,d.i,d.ordered?'ordered':'owned'),...pricePatch,[vk(d.c,d.i)]:version};recordOrderCost(d.c,row.state||{},patch,entry,!!d.ordered);if(isWishlist(row)){orderSaving=true;try{guardVendorOrders(row.cards,row.state,patch);const saved=await conditionalDeckPatch(row,patch);if(epoch!==d.epoch||!user)return;active=saved;rows=rows.map(r=>r.id===saved.id?saved:r);state={...saved.state};}finally{orderSaving=false;}}else if(!setPatch(patch))return;rememberPurchaseCurrency(d.money.currency);reveal(d.c);$('purchaseDialog').close();purchaseDraft=null;openCard(d.c,isWishlist(row)?d.i:null);refreshMarket();}catch(e){note.textContent=err(e);}finally{d.busy=false;save.disabled=false;change.disabled=false;copies.disabled=false;}};if(!$('purchaseDialog').open)$('purchaseDialog').showModal();}
function backPurchase(){const d=purchaseDraft;purchaseDraft=null;$('purchaseDialog').close();if(d&&d.epoch===epoch)openCard(d.c);}
$('closePurchase').onclick=backPurchase;$('purchaseDialog').addEventListener('cancel',e=>{e.preventDefault();backPurchase();});
async function openPicker(c,i,back=null,purchase=false){selection={c,i,purchase};pickerReturn=back;$('original').hidden=purchase;const token=++pickerToken;options=[];$('options').replaceChildren();$('printSearch').value='';$('pickerTitle').textContent=c.name+(c.qty>1?' · copy '+(i+1):'');$('pickerStatus').textContent='Loading English paper printings…';$('picker').showModal();try{let r=await fetch(api(c));let url;if(r.ok){const original=await r.json();url=original.prints_search_uri;}else{url='https://api.scryfall.com/cards/search?unique=prints&q='+encodeURIComponent('!"'+c.name.replaceAll('"','')+'" game:paper');}while(url){const u=new URL(url);if(u.origin!=='https://api.scryfall.com')throw Error('Unexpected API address');r=await fetch(u);if(!r.ok)throw Error('Printing lookup HTTP '+r.status);const j=await r.json();if(token!==pickerToken||!$('picker').open)return;options.push(...(j.data||[]).filter(d=>d.lang==='en'&&d.games?.includes('paper')));drawOptions();$('pickerStatus').textContent=options.length+' paper printings found'+(j.has_more?' · loading more…':'');url=j.has_more?j.next_page:null;if(url)await sleep(150);}}catch(e){if(token===pickerToken)$('pickerStatus').textContent=err(e)+' · Try again online.';}}
function drawOptions(){hideArtPreview();if(!selection)return;const q=$('printSearch').value.toLowerCase();$('options').replaceChildren();const current=selection.purchase?purchaseDraft?.version:actual(selection.c,selection.i);for(const d of options.filter(d=>[d.set,d.set_name,d.collector_number,d.released_at].join(' ').toLowerCase().includes(q))){const t=el('div','option'),img=el('img');img.loading='lazy';img.alt=d.name;img.src=getArt(d)||api({set:d.set,number:d.collector_number})+'?format=image&version=normal';bindArtPreview(img,()=>({normal:img.src,high:getHighArt(d)||img.src}));const selected=current?.set===d.set&&current.number===String(d.collector_number),original=selection.c.set===d.set&&selection.c.number===String(d.collector_number);if(selected)t.classList.add('selectedPrinting');const label=el('div','',d.set_name+' · '+d.set.toUpperCase()+' #'+d.collector_number+' · '+(d.released_at||''));const fin=el('select');for(const f of (d.finishes||[]).filter(f=>['nonfoil','foil','etched'].includes(f))){const p=priceFrom(d,{finish:f}),o=el('option','',f+' · '+(Number.isFinite(p?.eur)?fmt(p.eur):'price unavailable'));o.value=f;fin.append(o);}if(!fin.options.length)continue;if(selected&&[...fin.options].some(o=>o.value===current.finish))fin.value=current.finish;const b=el('button','','Use printing');b.onclick=()=>{if(!selection||!active||!user)return;const {c,i,purchase}=selection,v={set:d.set,number:String(d.collector_number),finish:fin.value};if(!validVersion(v))return;if(purchase){if(!purchaseDraft)return;purchaseDraft.version=v;purchaseDraft.meta=d;}else{addPrice(d,v);setPatch({[vk(c,i)]:v});}exitPicker();};t.append(img,label);if(selected||original)t.append(el('div','tag',[selected?'Current':'',original?'Original':''].filter(Boolean).join(' · ')));t.append(fin,linkFor({set:d.set,number:String(d.collector_number)},'View printing',d),b);$('options').append(t);}}
$('printSearch').oninput=drawOptions;
function scanMatches(){const input=$('scanText').value.trim().toLowerCase(),results=$('scanResults');results.replaceChildren();if(!input||!user)return;const norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),q=norm(input);if(!q)return;const matches=[];for(const row of rows)for(const c of row.cards||[]){const n=norm(c.name);if(!n)continue;const score=n===q?0:q.includes(n)?1:n.includes(q)?2:99;if(score<99)matches.push({row,c,score});}matches.sort((a,b)=>a.score-b.score||a.c.name.localeCompare(b.c.name));for(const {row,c} of matches.slice(0,40)){const b=el('button','scanResult',c.name+' · '+row.title);b.onclick=()=>{if(saving||hasPending()||blocked){$('scanStatus').textContent='Wait for edits to save before switching decks.';return;}$('scanDialog').close();if(active?.id!==row.id)selectDeck(rows.find(r=>r.id===row.id));const found=cards.find(x=>x.name===c.name);if(found){$('search').value='';$('filter').value='all';update();openCard(found);}};results.append(b);}if(!matches.length)results.append(el('p','small','No matching cards. Try part of the name.'));}
$('scan').onclick=()=>{scanToken++;$('scanText').value='';$('scanPhoto').value='';$('scanResults').replaceChildren();$('scanStatus').textContent=typeof window.TextDetector==='function'?'Photo recognition available on this browser.':'Photo recognition is not supported by this browser. Enter a card name instead.';$('scanPhoto').disabled=typeof window.TextDetector!=='function';$('scanDialog').showModal();};$('closeScan').onclick=()=>{scanToken++;$('scanDialog').close();};$('scanDialog').addEventListener('close',()=>{scanToken++;$('scanPhoto').value='';});$('scanText').oninput=scanMatches;$('scanPhoto').onchange=async()=>{const f=$('scanPhoto').files[0],token=++scanToken;if(!f||typeof window.TextDetector!=='function')return;let bmp;try{if(f.size>15000000)throw Error('Choose a photo under 15 MB');$('scanStatus').textContent='Recognizing text locally…';bmp=await createImageBitmap(f);const found=await new window.TextDetector().detect(bmp);if(token!==scanToken||!$('scanDialog').open||!user)return;$('scanText').value=found.map(x=>x.rawValue).join(' ');$('scanStatus').textContent='Check the matches or edit the recognized text.';scanMatches();}catch(e){if(token===scanToken)$('scanStatus').textContent='Photo recognition unavailable. Enter the card name manually.';}finally{bmp?.close();$('scanPhoto').value='';}};

(async()=>{if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.url||'')||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(config.publishableKey||'')){authStatus('Setup required. Add your Supabase project URL and publishable key in config.js. Do not use a secret key.');return;}if(!window.supabase){authStatus('Authentication library could not load. Check your internet connection.');return;}db=window.supabase.createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});db.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'){recoveryOnSignout();}else if(event==='SIGNED_IN'&&!user&&$('mfa').hidden&&!mfaChecking){setTimeout(routeAuth,0);}});await routeAuth();if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});})();
