/* Read-only Scryfall lookup: no collection state or writes. */
(() => {
  const apiOrigin = 'https://api.scryfall.com';
  const cleanName = name => String(name).replace(/["\\]/g, ' ').trim();
  const searchURL = term => apiOrigin + '/cards/search?unique=cards&order=name&q=' + encodeURIComponent('game:paper lang:en name:"' + cleanName(term) + '"');
  const safeApi = raw => {
    const u = new URL(raw);
    if (u.origin !== apiOrigin || u.username || u.password || u.pathname !== '/cards/search') throw Error('Unexpected Scryfall address.');
    return u;
  };
  function printsURL(card) {
    let u;
    try { u = safeApi(card.prints_search_uri); }
    catch (_) { u = new URL(apiOrigin + '/cards/search?q=' + encodeURIComponent('!"' + cleanName(card.name) + '"')); }
    u.searchParams.set('q', (u.searchParams.get('q') || '') + ' game:paper lang:en');
    u.searchParams.set('unique', 'prints');
    u.searchParams.set('order', 'released');
    u.searchParams.set('dir', 'desc');
    u.searchParams.delete('page');
    return u.href;
  }
  const paper = d => d && d.lang === 'en' && d.games?.includes('paper') && d.finishes?.some(f => ['nonfoil','foil','etched'].includes(f));
  function finishRows(d, rate) {
    const finishes = ['nonfoil', 'foil', ...(d.finishes?.includes('etched') ? ['etched'] : [])];
    return finishes.map(f => {
      const raw = d.prices?.[f === 'nonfoil' ? 'eur' : 'eur_' + f];
      const value = d.finishes?.includes(f) && raw != null && String(raw).trim() !== '' && Number.isFinite(Number(raw)) && Number(raw) >= 0 ? Number(raw) : null;
      return {label: f === 'etched' ? 'Etched foil' : f === 'foil' ? 'Foil' : 'Nonfoil', value: value === null ? null : Number.isFinite(rate) && rate > 0 ? value * rate : value};
    });
  }
  const matches = (d, term) => term.toLowerCase().trim().split(/\s+/).every(t => [d.set_name,d.set,d.collector_number,'#'+d.collector_number,d.released_at].join(' ').toLowerCase().includes(t));
  if (typeof module === 'object' && module.exports) { module.exports = {searchURL, safeApi, printsURL, paper, finishRows, matches}; return; }

  const $ = id => document.getElementById(id);
  const node = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
  const dialog = $('priceSearchDialog'), results = $('priceResults'), notice = $('priceSearchNotice');
  let controller = null, cards = [], printings = [], selected = null, rate = null, rateDate = '', shown = 36, loading = false, lookupError = '';
  function resetRequest() { controller?.abort(); controller = new AbortController(); return controller; }
  function live(c) { return dialog.open && controller === c && !c.signal.aborted; }
  async function get(url, c) {
    const r = await fetch(safeApi(url), {signal:c.signal,headers:{Accept:'application/json'}});
    if (r.status === 404) return {data:[],has_more:false};
    if (!r.ok) throw Error('Scryfall HTTP ' + r.status);
    return r.json();
  }
  const currency = n => new Intl.NumberFormat('en-GB',{style:'currency',currency:rate?'NOK':'EUR',maximumFractionDigits:2}).format(n);
  function addArt(row,d) {
    const src = getArt(d);
    if (src) { const img = node('img'); img.src = src; img.alt = d.name; img.loading = 'lazy'; row.append(img); bindArtPreview(img,()=>({normal:src,high:getHighArt(d)||src})); }
  }
  function render() {
    hideArtPreview(); results.replaceChildren();
    $('priceTools').hidden = !selected;
    $('priceMore').hidden = true;
    if (!selected) {
      for (const d of cards.slice(0,shown)) {
        const row = node('div',undefined,'priceNameResult'); addArt(row,d);
        const label = node('div'); label.append(node('strong',d.name),node('p',d.type_line||'','small'));
        const check = node('button','View prices'); check.type='button'; check.onclick=()=>openPrintings(d);
        row.append(label,check); results.append(row);
      }
      $('priceMore').hidden = shown >= cards.length;
      notice.textContent = lookupError || (loading?'Searching…':cards.length?cards.length+' matching cards. Select one to compare printings.':'No matching cards.');
      return;
    }
    const filtered = printings.filter(d=>matches(d,$('priceFilter').value));
    for(const d of filtered.slice(0,shown)) {
      const row = node('article',undefined,'pricePrinting'); addArt(row,d);
      const details = node('div'); details.append(node('strong',d.name),node('p',d.set_name+' · '+d.set.toUpperCase()+' #'+d.collector_number,'small'));
      const prices = node('div',undefined,'lookupPrices');
      for(const v of finishRows(d,rate)) { const line=node('div');line.append(node('span',v.label),node('b',v.value===null?'Unavailable':currency(v.value)));prices.append(line); }
      const link=node('a','View printing','printingLink');link.href=marketURL(d,{set:d.set,number:String(d.collector_number)});link.target='_blank';link.rel='noopener noreferrer';
      details.append(prices,link);row.append(details);results.append(row);
    }
    $('priceMore').hidden = shown >= filtered.length;
    const units = rate ? 'NOK'+(rateDate?' · FX '+rateDate:'') : 'EUR';
    notice.textContent = selected.name+' · '+filtered.length+' of '+printings.length+' printings · '+units+(loading?' · Loading more…':'')+(lookupError?' · '+lookupError:'');
  }
  async function getRate(c) {
    try { const r=await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=NOK',{signal:c.signal});if(!r.ok)return;const j=await r.json();if(live(c)&&Number.isFinite(j.rates?.NOK)&&j.rates.NOK>0){rate=j.rates.NOK;rateDate=j.date||'';if(selected)render();} }
    catch (_) {}
  }
  async function search(term) {
    const c=resetRequest();cards=[];printings=[];selected=null;shown=36;lookupError='';loading=true;render();
    try {
      const j=await get(searchURL(term),c);
      if(!live(c))return;cards=(j.data||[]).filter(paper);
      if(j.has_more)lookupError='More matches exist. Enter a more specific name to narrow the search.';
    } catch(e){if(live(c))lookupError=e.message;}
    finally {if(live(c)){loading=false;render();}}
  }
  async function openPrintings(d) {
    const c=resetRequest();selected=d;printings=[];shown=36;lookupError='';loading=true;$('priceFilter').value='';render();if(!rate)getRate(c);
    try {
      let next=printsURL(d), seen=new Set(), pages=0;
      while(next&&pages++<12) {
        const j=await get(next,c);if(!live(c))return;
        for(const p of j.data||[])if(paper(p)&&!seen.has(p.id)){seen.add(p.id);printings.push(p);}
        next=j.has_more?j.next_page:null;render();
        if(next)await new Promise(r=>setTimeout(r,150));
      }
      if(next)lookupError='Result limit reached; some printings are not shown.';
    } catch(e){if(live(c))lookupError=e.message;}
    finally {if(live(c)){loading=false;render();}}
  }
  $('openPriceSearch').onclick=()=>{if(dialog.open)return;cards=[];printings=[];selected=null;rate=null;rateDate='';loading=false;lookupError='';shown=36;results.replaceChildren();notice.textContent='';$('priceName').value='';$('priceFilter').value='';$('priceTools').hidden=true;$('priceMore').hidden=true;dialog.showModal();$('priceName').focus();};
  $('priceSearchForm').onsubmit=e=>{e.preventDefault();const term=$('priceName').value.trim();if(cleanName(term))search(term);};
  $('priceBack').onclick=()=>{resetRequest();selected=null;printings=[];shown=36;loading=false;lookupError='';render();};
  $('priceFilter').oninput=()=>{shown=36;render();};
  $('priceMore').onclick=()=>{shown+=36;render();};
  $('closePriceSearch').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{controller?.abort();hideArtPreview();results.replaceChildren();});
})();
