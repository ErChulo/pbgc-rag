/* Workplace runtime: local classic scripts. Never execute imported content. */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const API = globalThis.PBGCRag;
  const MAX_FILE = 16 * 1024 * 1024;
  const MAX_FILE_MB = MAX_FILE / 1024 / 1024;
  // First page window for a long PDF in the main workspace. Later pages are
  // listed as skipped, never silently dropped. A full long PDF belongs in
  // the large case workspace.
  const PDF_PARTIAL_WINDOW = Object.freeze({start: 1, end: 200});
  const MAX_CASE = 20 * 1024 * 1024;
  const MAX_PACKAGE = 40 * 1024 * 1024;
  const MAX_CATALOG = 80 * 1024 * 1024;
  const LIBRARY = 'reference-library';
  let catalog = {schemaVersion: 2, activeId: null, cases: [], library: null};
  let recovery, recoveryBlocked = false, busy = false, abortRequested = false, operationAbort;
  let pageReadJob = null;
  let sourceView = null, lastResults = [], review = null;
  let reportLayout = {schemaVersion:1,title:'Source-linked case review',sections:['inventory','evidence','timeline'],maxEvidence:200,timeline:[]};
  // Kept results survive a save that changes nothing they show. The key is the
  // data they were built from, so a real data change still clears them.
  // Sources are immutable, and a rebuilt source (for example after reading
  // scanned pages) is a new object even when its id and file hash are
  // unchanged, so the key uses source identity, not the file hash.
  let reportPreviewCache = new Map(), searchResultsKey = null, reviewResultsKey = null, graphResultsKey = null;
  let selectedEvidence = null, selectedGraphRecordId = null, graphAssertions = [];
  const viewStates = new Map();
  const sourceMetrics = new WeakMap(), flatCache = new WeakMap(), flatSourceCache = new WeakMap(), sourceSerials = new WeakMap();
  let nextSourceSerial = 1;
  let sourcesPage = 0, sourcesWorkspace = null, preparedGraph = null;
  function immutable(value) { if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const key of Object.keys(value))immutable(value[key]);Object.freeze(value);}return value; }
  function metrics(source) { let found=sourceMetrics.get(source);if(found&&Object.isFrozen(source))return found;found={bytes:decode(source.bytesBase64).length,records:source.records.length,jsonBytes:new Blob([JSON.stringify(source)]).size};if(Object.isFrozen(source))sourceMetrics.set(source,found);return found; }
  let caseReviewUI, tableGuideUI, ragUI, flowUI, pdfPreview;
  const status = message => { $('status').textContent = message; };
  const el = (tag, text) => { const node = document.createElement(tag); node.textContent = text; return node; };
  const workspace = () => catalog.activeId === LIBRARY ? catalog.library : catalog.cases.find(c => c.id === catalog.activeId);
  function requireCase() { const active = workspace(); if (!active) throw Error('Create or select a workspace first.'); return active; }
  function newCase(name, id = crypto.randomUUID()) { return {schemaVersion: 1, id, name, sources: []}; }
  function base64(bytes) {
    let str = '';
    for (let i = 0; i < bytes.length; i += 8192) str += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(str);
  }
  function decode(str) {
    if (typeof str !== 'string' || str.length > Math.ceil(MAX_FILE / 3) * 4 + 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(str)) throw Error('Invalid source byte encoding.');
    const bytes = Uint8Array.from(atob(str), ch => ch.charCodeAt(0));
    if (bytes.length > MAX_FILE) throw Error(`Source exceeds the ${MAX_FILE_MB} MB limit.`);
    return bytes;
  }
  async function hash(bytes) {
    if (!globalThis.crypto?.subtle) throw Error('SHA-256 is unavailable. Use a browser with local cryptography.');
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
  }
  function download(name, contents, type) {
    const url = URL.createObjectURL(new Blob([contents], {type}));
    const link = document.createElement('a'); link.href = url; link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function sourceDetails(hash,locator,parserVersion) {
    const details=el('details','');details.className='source-details';details.append(el('summary','Source details'));
    if(hash)details.append(el('p','File fingerprint (SHA-256)'),el('code',hash));
    if(parserVersion)details.append(el('p',`Parser version: ${parserVersion}`));
    if(locator)details.append(el('p','Exact source locator'),el('pre',JSON.stringify(locator,null,2)));
    return details;
  }
  const yieldUI = () => new Promise(resolve => setTimeout(resolve, 0));
  function checkCancelled() { if (abortRequested) throw Error('Operation cancelled. Existing sources were kept unchanged.'); }
  async function operation(fn, cancelable = false) {
    if (busy) return;
    busy = true; abortRequested = false; operationAbort = new AbortController();
    document.querySelectorAll('button,input,select,textarea').forEach(node => { node.disabled = true; });flowUI?.refresh(workspace(),busy);
    document.querySelectorAll('#theme-toggle,[data-view],#large-close,#large-cancel').forEach(node=>{node.disabled=false;});
    $('cancel-operation').hidden = !cancelable; $('cancel-operation').disabled = false;
    $('progress').hidden = !cancelable;
    try { await fn(); } catch (error) { status(error.message || 'Operation failed.'); }
    finally {
      busy = false; operationAbort = null;
      document.querySelectorAll('button,input,select,textarea').forEach(node => { node.disabled = false; });
      $('cancel-operation').hidden = true; $('progress').hidden = true;
      updateViewerButtons(); updateSourcePageButtons(); pdfPreview?.refreshControls(); renderCheckpoint();flowUI?.refresh(workspace(),busy);
    }
  }
  $('cancel-operation').addEventListener('click', () => { abortRequested = true; operationAbort?.abort(); status('Cancellation requested. Waiting for the current file check to finish.'); });
  function checkSources(sources) {
    if (sources.length > 200) throw Error('Maximum 200 sources per workspace.');
    const measures=sources.map(metrics);
    if (measures.reduce((sum, s) => sum + s.bytes, 0) > MAX_CASE) throw Error('This portable workspace exceeds 20 MB. Use the large case workspace for a larger collection.');
    if (measures.reduce((sum, s) => sum + s.records, 0) > 50000) throw Error('Workspace exceeds the 50,000 record limit.');
    if (measures.reduce((sum,s)=>sum+s.jsonBytes+1,2) > 39 * 1024 * 1024) throw Error('Parsed workspace exceeds the portable package budget. Use the large case workspace.');
  }
  function checkCatalog(candidate) {
    if (candidate.cases.length > 8) throw Error('Maximum eight cases in local recovery. Export and close a case first.');
    if (new Blob([JSON.stringify(candidate)]).size > MAX_CATALOG) throw Error('Recovery catalog exceeds the 80 MB limit. Export and close a case first.');
  }
  async function save() {
    if (!recovery || recoveryBlocked) return;
    try {
      const info = await recovery.save(catalog);
      $('storage').textContent = info.persistent ? `${info.kind} recovery saved. Export a portable backup before closing the browser.` : 'Memory only. Export your case before you close this tab.';
    } catch (error) {
      recoveryBlocked = true;
      $('storage').textContent = `Recovery write failed: ${error.message} Your current work is in memory. Export it before reloading. The last durable snapshot was kept.`;
    }
  }
  async function commit(candidate,rememberView=true) {
    const versioned=entry=>entry?.sources.some(source=>source.processing)?{...entry,schemaVersion:3}:entry;
    candidate={...candidate,cases:candidate.cases.map(versioned),library:versioned(candidate.library)};
    checkCatalog(candidate);
    if(rememberView&&catalog.activeId)viewStates.set(catalog.activeId,{layout:currentLayout(),assertions:graphAssertions.slice()});
    const priorCase=catalog.activeId,priorEvidence=selectedEvidence,priorRecordId=selectedGraphRecordId;
    catalog=candidate;await save();render();
    if(priorCase===catalog.activeId&&priorEvidence){
      const canonical=value=>JSON.stringify(value,function(key,item){return item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(k=>[k,item[k]])):item;});
      const source=workspace()?.sources.find(s=>s.hash===priorEvidence.sourceHash);
      if(source?.records.some(r=>canonical(r.locator)===canonical(priorEvidence.locator))){selectedEvidence=priorEvidence;selectedGraphRecordId=priorRecordId;}
    }
  }
  async function updateWorkbench(patch) {
    const active=requireCase();
    const state=API.validateWorkbench({...API.emptyWorkbench(),...(active.workbench||{}),...patch},active);
    const updated={...active,schemaVersion:active.sources.some(source=>source.processing)?3:2,workbench:state};
    if(new Blob([JSON.stringify(updated)]).size>MAX_PACKAGE)throw Error('Case and review state exceed the 40 MB portable budget.');
    await commit(active.id===LIBRARY?{...catalog,library:updated}:{...catalog,cases:catalog.cases.map(c=>c.id===active.id?updated:c)});
  }
  async function saveCurrentReviewView(){await updateWorkbench({reportLayout:currentLayout(),graphAssertions});}
  function sourceProcessing(value, name) {
    if (value === undefined) return undefined;
    if (/\.(png|jpe?g|webp)$/i.test(name) && typeof API.validateImageOcrProfile === 'function') return API.validateImageOcrProfile(value);
    if (!name.toLowerCase().endsWith('.pdf') || typeof API.validatePdfOcrProfile !== 'function') throw Error('Unsupported or changed OCR processing profile. Keep the original package and engine version.');
    return API.validatePdfOcrProfile(value);
  }
  function unprocessedPdfPages(source) {
    if (!source || !Array.isArray(source.pageCoverage)) return [];
    if (Array.isArray(source.extractionCoverage?.unprocessedPages)) return source.extractionCoverage.unprocessedPages.filter(page => Number.isInteger(page));
    return source.pageCoverage.filter(page => page.nativeText === 'none' && !page.ocrRecords).map(page => page.page);
  }
  const PDF_PARTIAL_ERROR = /PDF exceeds the 200-page extraction window|PDF text exceeds the extraction budget/;
  function withSkippedPages(parsed) {
    if (!parsed || typeof API.describePdfSkippedPages !== 'function') return parsed;
    const note = API.describePdfSkippedPages(parsed);
    if (!note || (parsed.warnings || []).includes(note)) return parsed;
    return {...parsed, warnings: [...(parsed.warnings || []), note]};
  }
  // Main-workspace PDF import. A PDF over 200 pages, or over the text
  // budget, imports its first 200 pages with the exact skipped pages
  // listed. The OCR-checked path does the same for its bounded profile.
  // A selected-page OCR read of a long PDF cannot take a page window, so
  // it keeps the original refusal (see LARGE-CASE-GUIDE.md).
  async function parsePdfSource(bytes, profile, name) {
    const signal = operationAbort?.signal;
    const onProgress = progress => { const message = `Reading scanned PDF text${progress.page ? ` · page ${progress.page}` : ''}. You can cancel.`; status(message); if (pageReadJob) $('source-read-page-status').textContent = message; };
    if (!profile) {
      try {
        return {parsed: withSkippedPages(await API.parsePdfBytes(bytes, {signal, maxInputBytes: MAX_FILE})), profile};
      } catch (error) {
        if (!PDF_PARTIAL_ERROR.test(error.message)) throw error;
        const parsed = await API.parsePdfBytes(bytes, {signal, maxInputBytes: MAX_FILE, pages: {...PDF_PARTIAL_WINDOW}, allowPartial: true});
        return {parsed: withSkippedPages(parsed), profile};
      }
    }
    // A stored selected range is a window of a longer document, so page
    // inspection must accept the full document page count on every re-parse
    // (restore, backup, export verification, recovery reload), not only on
    // the partial-import retry below.
    const ocrOptions = {signal, mode: profile.pdfOcr, maxInputBytes: MAX_FILE, ...(profile.schemaVersion === 2 ? {base: profile.base, pages: profile.pages} : profile.schemaVersion === 3 ? {maxPages: profile.maxPages, ...(profile.selectedRange ? {selectedRange: profile.selectedRange, maxDocumentPages: API.PDF_OCR_LIMITS?.largeDocumentPages || 10000} : {})} : {}), onProgress};
    try {
      return {parsed: withSkippedPages(await API.parsePdfWithOcr(bytes, ocrOptions)), profile};
    } catch (error) {
      if (!PDF_PARTIAL_ERROR.test(error.message) || profile.schemaVersion !== 3) throw error;
      const native = await API.parsePdfBytes(bytes, {signal, maxInputBytes: MAX_FILE, pages: {...PDF_PARTIAL_WINDOW}, allowPartial: true});
      const partialProfile = sourceProcessing({...profile, selectedRange: {...PDF_PARTIAL_WINDOW}}, name);
      // The document has over 200 pages, so page inspection must accept the
      // full document page count; only the first window is imported.
      const parsed = await API.parsePdfWithOcr(bytes, {...ocrOptions, nativeExtraction: native, selectedRange: {...PDF_PARTIAL_WINDOW}, maxDocumentPages: API.PDF_OCR_LIMITS?.largeDocumentPages || 10000});
      return {parsed: withSkippedPages(parsed), profile: partialProfile};
    }
  }
  async function sourceFromBytes(name, bytes, id, knownHash, processing) {
    if (typeof name !== 'string' || !name.trim() || name.length > 255) throw Error('Invalid source name.');
    if (!(bytes instanceof Uint8Array) || bytes.length > MAX_FILE) throw Error(`Source exceeds the ${MAX_FILE_MB} MB limit for this workspace. Use the large case workspace for a larger file.`);
    let profile=sourceProcessing(processing,name);
    let parsed;
    if (/\.(png|jpe?g|webp)$/i.test(name)) parsed = await API.parseImageBytes(name,bytes,{signal:operationAbort?.signal,maxInputBytes:MAX_FILE});
    else if (name.toLowerCase().endsWith('.pdf') && API.parsePdfBytes) ({parsed, profile} = await parsePdfSource(bytes, profile, name));
    else if (API.parseIsolatedBytes) parsed = await API.parseIsolatedBytes(name,bytes,{signal:operationAbort?.signal,maxInputBytes:MAX_FILE});
    else parsed = await API.parseBytes(name, bytes);
    const {sourceProcessing:parsedProfile,...content}=parsed;
    if(profile && JSON.stringify(sourceProcessing(parsedProfile,name))!==JSON.stringify(profile))throw Error('OCR output does not match the requested processing profile.');
    const finalProfile=profile||(parsedProfile?sourceProcessing(parsedProfile,name):undefined);
    return immutable({id: id || crypto.randomUUID(), name, hash: knownHash || await hash(bytes), bytesBase64: base64(bytes), byteLength:bytes.length, ...content,...(finalProfile?{processing:finalProfile}:{})});
  }
  const validId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value) && value !== LIBRARY;
  async function validatePackage(data) {
    if (!data || ![1,2,3].includes(data.schemaVersion) || typeof data.name !== 'string' || !data.name.trim() || data.name.length > 100 || !Array.isArray(data.sources) || data.sources.length > 200) throw Error('Invalid case package schema.');
    const clean = newCase(data.name, validId(data.id) ? data.id : undefined);
    const seenHashes = new Set(), seenIds = new Set(); let total = 0;
    for (let index = 0; index < data.sources.length; index++) {
      checkCancelled();
      const source = data.sources[index];
      if (!source || typeof source !== 'object') throw Error('Invalid source record.');
      if(source.processing!==undefined&&data.schemaVersion!==3)throw Error('OCR sources require case package version 3.');
      const bytes = decode(source.bytesBase64); total += bytes.length;
      if (total > MAX_CASE) throw Error('Workspace exceeds the 20 MB limit.');
      const id = validId(source.id) && !seenIds.has(source.id) ? source.id : crypto.randomUUID();
      const rebuilt = await sourceFromBytes(source.name, bytes, id, undefined, source.processing);
      if (rebuilt.hash !== source.hash) throw Error(`Integrity check failed: ${source.name}`);
      if (seenHashes.has(rebuilt.hash)) throw Error('Duplicate source in package.');
      seenHashes.add(rebuilt.hash); seenIds.add(rebuilt.id); clean.sources.push(rebuilt);
      $('progress').max = Math.max(1, data.sources.length); $('progress').value = index + 1;
      await yieldUI();
    }
    checkSources(clean.sources);
    if(data.schemaVersion===3)clean.schemaVersion=3;
    if(data.schemaVersion===2||data.schemaVersion===3&&data.workbench!==undefined){clean.schemaVersion=data.schemaVersion;clean.workbench=API.validateWorkbench(data.workbench,clean);}
    if(new Blob([JSON.stringify(clean)]).size>MAX_PACKAGE)throw Error('Case package exceeds the 40 MB limit.');
    return clean;
  }
  async function validateCatalog(data) {
    if ([1,2,3].includes(data?.schemaVersion)&&Array.isArray(data?.sources)) { const migrated = await validatePackage(data); return {schemaVersion:2,activeId:migrated.id,cases:[migrated],library:null}; }
    if (!data || data.schemaVersion !== 2 || !Array.isArray(data.cases) || data.cases.length > 8) throw Error('Invalid recovery catalog.');
    checkCatalog(data);
    const clean = {schemaVersion:2,activeId:null,cases:[],library:null};
    for (const item of data.cases) { const c = await validatePackage(item); if (clean.cases.some(other => other.id === c.id)) throw Error('Duplicate case ID in recovery.'); clean.cases.push(c); }
    if (data.library) { clean.library = await validatePackage(data.library); clean.library.id = LIBRARY; clean.library.name = 'Reference library'; }
    if (data.activeId === LIBRARY && clean.library || clean.cases.some(c => c.id === data.activeId)) clean.activeId = data.activeId;
    if(data.pending){
      if(typeof data.pending.targetId!=='string'||!(data.pending.targetId===LIBRARY&&clean.library||clean.cases.some(c=>c.id===data.pending.targetId)))throw Error('Import checkpoint has no target workspace.');
      clean.pending={targetId:data.pending.targetId,package:await validatePackage(data.pending.package)};
      const target=clean.pending.targetId===LIBRARY?clean.library:clean.cases.find(c=>c.id===clean.pending.targetId);checkSources(target.sources.concat(clean.pending.package.sources.filter(s=>!target.sources.some(x=>x.hash===s.hash))));
    }
    return clean;
  }
  function renderCheckpoint(){
    const pending=catalog.pending, count=pending?.package?.sources?.length||0;
    $('checkpoint-status').textContent=count?`${count} checked sources are held in an import checkpoint. Reselect remaining files to continue, or keep this checked subset. Sources are not active until committed.`:'';
    $('resume-import').hidden=!count; $('discard-import').hidden=!count;
  }
  async function keepCheckpoint(){
    const pending=catalog.pending;if(!pending)throw Error('No import checkpoint is available.');
    if(pending.targetId!==catalog.activeId)throw Error('Select the checkpoint target workspace first.');
    const active=requireCase(), additions=pending.package.sources.filter(s=>!active.sources.some(x=>x.hash===s.hash));
    const sources=active.sources.concat(additions);checkSources(sources);const updated={...active,sources};
    const next=active.id===LIBRARY?{...catalog,library:updated,pending:null}:{...catalog,cases:catalog.cases.map(c=>c.id===active.id?updated:c),pending:null};
    await commit(next);return additions.length;
  }
  $('resume-import').addEventListener('click',()=>operation(async()=>{const count=await keepCheckpoint();status(`Kept ${count} checked sources. Reselect any remaining files to continue importing.`);}));
  $('discard-import').addEventListener('click',()=>operation(async()=>{await commit({...catalog,pending:null});status('Import checkpoint discarded. Active sources were unchanged.');}));
  function workspaceLabel(caseData) {
    const matches=catalog.cases.filter(c=>c.name===caseData.name);
    if(matches.length<2)return caseData.name;
    return `${caseData.name} (${matches.findIndex(c=>c.id===caseData.id)+1})`;
  }
  function showRestoreFeedback(state,message,fileName,caseData) {
    flowUI?.go('save',false);const panel=$('restore-feedback');panel.hidden=false;panel.dataset.state=state;
    panel.replaceChildren(el('h3',message));
    if(fileName)panel.append(el('p',`File: ${fileName}`));
    if(caseData){
      const count=caseData.sources.reduce((sum,source)=>sum+source.records.length,0);
      panel.append(el('p',`Active case: ${workspaceLabel(caseData)}`),el('p',`${caseData.sources.length} ${caseData.sources.length===1?'document':'documents'} · ${count} ${count===1?'excerpt':'excerpts'}`));
      const search=el('button','Search restored case');search.type='button';
      search.addEventListener('click',()=>{
        flowUI?.go('search',false);$('query').scrollIntoView({block:'center'});$('query').focus();
      });
      panel.append(search);
    }
    if(state!=='pending'){
      panel.focus({preventScroll:true});panel.scrollIntoView({block:'nearest'});
    }
  }
  function updateSourcePageButtons(){
    if($('sources-previous'))$('sources-previous').disabled=sourcesPage===0;
    if($('sources-next'))$('sources-next').disabled=(sourcesPage+1)*25>=(workspace()?.sources.length||0);
  }
  function renderSources(active) {
    const sources=active?.sources||[];
    if(sourcesWorkspace!==catalog.activeId){sourcesWorkspace=catalog.activeId;sourcesPage=0;}
    sourcesPage=Math.min(sourcesPage,Math.max(0,Math.ceil(sources.length/25)-1));
    $('sources').replaceChildren();
    for (const source of sources.slice(sourcesPage*25,(sourcesPage+1)*25)) {
      const item = el('li', `${source.name} · ${source.records.length} passages`);
      if(source.records.some(record=>['pdf-ocr-line','image-ocr-line'].includes(record.locator?.type)))item.append(el('p','Contains machine-read text (OCR). Check the original scanned pages, especially numbers.'));
      const details=sourceDetails(source.hash,null,source.parserVersion);
      for(const warning of source.warnings||[])details.append(el('p',String(warning)));
      item.append(details);

      const view = el('button', 'View source'); view.type = 'button'; view.addEventListener('click', () => openSource(source, 0));
      const original = el('button', 'Save original'); original.type = 'button';
      original.addEventListener('click', () => download(source.name, decode(source.bytesBase64), 'application/octet-stream'));
      item.append(el('div','')); item.lastChild.append(view, original);
      if(source.name.toLowerCase().endsWith('.pdf')){
        const unread=unprocessedPdfPages(source);
        const ocrLimitReached=source.processing?.schemaVersion===3&&(source.extractionCoverage?.ocrPages||[]).length>=(source.processing?.maxPages||20)&&unread.length>0;
        if(!source.records.length)item.append(el('p','No readable text was found. This may be a scanned PDF.'));
        else if(unread.length)item.append(el('p',`${unread.length} scanned ${unread.length===1?'page is':'pages are'} still unread.`));
        if(unread.length&&!ocrLimitReached&&source.processing?.schemaVersion!==2){
          const scan=el('button','Read scanned pages');scan.type='button';scan.className='secondary';
          scan.addEventListener('click',()=>operation(async()=>{
            const current=requireCase();const live=current.sources.find(s=>s.id===source.id&&s.hash===source.hash);
            if(!live)throw Error('This document is no longer in the active case.');
            if(live.processing?.schemaVersion===2)throw Error('This document already has pages read one at a time. Open the source to read more pages.');
            const before=live.records.length;
            const rebuilt=await sourceFromBytes(source.name,decode(source.bytesBase64),source.id,source.hash,{schemaVersion:3,pdfOcr:'bounded-missing-text',engineId:API.OCR_ENGINE.id,maxPages:20});
            checkCancelled();const sources=current.sources.map(s=>s.id===source.id?rebuilt:s);checkSources(sources);const updated={...current,schemaVersion:3,sources};
            await commit(current.id===LIBRARY?{...catalog,library:updated}:{...catalog,cases:catalog.cases.map(c=>c.id===current.id?updated:c)});
            const added=rebuilt.records.length-before,remaining=unprocessedPdfPages(rebuilt).length;
            status(!added?'No readable text was found in the scanned pages. The original file is unchanged.':remaining?`Scanned pages read. ${remaining} more scanned ${remaining===1?'page is':'pages are'} still unread. This app reads at most 20 scanned pages per document.`:'Scanned pages read. Check machine-read words and numbers against the original.');
          },true));item.append(scan);
        }else if(unread.length&&ocrLimitReached){
          item.append(el('p',`This app reads at most 20 scanned pages per document. ${unread.length} more scanned ${unread.length===1?'page is':'pages are'} still unread. Read them from the original file.`));
        }else if(unread.length&&source.processing?.schemaVersion===2){
          item.append(el('p','Some scanned pages are still unread. Open the source to read them one at a time.'));
        }
      }
      $('sources').append(item);
    }
    let pager=$('source-pages');
    if(!pager){pager=el('nav','');pager.id='source-pages';pager.setAttribute('aria-label','Source document pages');$('sources').after(pager);}
    pager.hidden=sources.length<=25;pager.replaceChildren();
    if(!pager.hidden){
      const previous=el('button','Previous documents'),next=el('button','Next documents'),range=el('span',`Documents ${sourcesPage*25+1}–${Math.min((sourcesPage+1)*25,sources.length)} of ${sources.length}`);
      previous.type=next.type='button';previous.id='sources-previous';next.id='sources-next';range.id='sources-range';range.setAttribute('role','status');
      previous.disabled=sourcesPage===0;next.disabled=(sourcesPage+1)*25>=sources.length;
      previous.addEventListener('click',()=>{if(busy||sourcesPage===0)return;sourcesPage--;renderSources(workspace());$('sources-next').focus();});
      next.addEventListener('click',()=>{if(busy||(sourcesPage+1)*25>=sources.length)return;sourcesPage++;renderSources(workspace());$('sources-previous').focus();});
      pager.append(previous,range,next);
    }
  }
  function canonical(value){return JSON.stringify(value,function(key,item){return item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(k=>[k,item[k]])):item;});}
  function sourceSerial(source){let serial=sourceSerials.get(source);if(!serial){serial=nextSourceSerial++;sourceSerials.set(source,serial);}return serial;}
  function workspaceDataKey(){const active=workspace();return canonical([active?.id,(active?.sources||[]).map(sourceSerial)]);}
  function reportPreviewKey(){return canonical([workspaceDataKey(),reportLayout]);}
  function graphDataKey(){return canonical([workspaceDataKey(),graphAssertions]);}
  function render() {
    const active = workspace();
    $('active-case').textContent = active ? `Active ${catalog.activeId === LIBRARY ? 'library' : 'case'}: ${workspaceLabel(active)}` : 'No active case';
    $('case-name').value = '';
    $('workspace-select').replaceChildren(new Option('Select a workspace', ''));
    for (const c of catalog.cases) $('workspace-select').append(new Option(workspaceLabel(c), c.id));
    $('workspace-select').append(new Option('Reference library (separate)', LIBRARY));
    $('workspace-select').value = catalog.activeId || '';
    $('restore-feedback').hidden=true;$('restore-feedback').replaceChildren();
    renderSources(active);
    $('graph-start').replaceChildren();$('graph-target').replaceChildren();
    for(const source of active?.sources||[]){
      $('graph-start').append(new Option(source.name,`document:${encodeURIComponent(source.id)}`));
      $('graph-target').append(new Option(source.name,`document:${encodeURIComponent(source.id)}`));
    }
    lastResults = []; review = null; selectedEvidence = null; selectedGraphRecordId=null;
    const savedView=viewStates.get(catalog.activeId)|| (active?.workbench?{layout:active.workbench.reportLayout,assertions:active.workbench.graphAssertions}:null);
    graphAssertions=savedView?.assertions||[];
    $('graph-link-count').textContent=graphAssertions.length?`${graphAssertions.length} proposed links. None approved.`:'No proposed links';
    reportLayout=savedView?.layout||{schemaVersion:1,title:'Source-linked case review',sections:['inventory','evidence','timeline'],maxEvidence:200,timeline:[]};
    $('report-title').value=reportLayout.title;
    $('report-sections').value=reportLayout.sections.join(',');
    if(!$('report-sections').value){const option=new Option(reportLayout.sections.join(', '),reportLayout.sections.join(','));$('report-sections').append(option);$('report-sections').value=option.value;}
    $('timeline-list').replaceChildren(...(reportLayout.timeline||[]).map(item=>el('li',`${item.date}: ${item.label} · Unverified annotation`)));
    const previewEntry=reportPreviewCache.get(catalog.activeId);
    if(previewEntry&&previewEntry.key===reportPreviewKey())$('report-preview').replaceChildren(...previewEntry.nodes);
    else{reportPreviewCache.delete(catalog.activeId);$('report-preview').replaceChildren();}
    if(searchResultsKey!==workspaceDataKey()){$('results').replaceChildren();searchResultsKey=null;}
    if(reviewResultsKey!==workspaceDataKey()){$('review-results').replaceChildren();reviewResultsKey=null;}
    if(graphResultsKey!==graphDataKey()){$('graph-results').replaceChildren();graphResultsKey=null;}
    renderCheckpoint();caseReviewUI?.refresh();tableGuideUI?.refresh();ragUI?.refresh();flowUI?.refresh(active,busy);
    if ($('source-view').open) $('source-view').close(); sourceView = null;
  }
  function openSource(source, index) {
    selectedEvidence = {sourceHash:source.hash,locator:source.records[index]?.locator};
    selectedGraphRecordId=`record:${encodeURIComponent(source.id)}:${index}`;
    sourceView = {source, index, page: Math.floor(index / 40)};
    renderSource();
    if (!$('source-view').open) $('source-view').showModal();
  }
  function updateViewerButtons() {
    if (!sourceView) return;
    $('source-prev').disabled = sourceView.page === 0;
    $('source-next').disabled = (sourceView.page + 1) * 40 >= sourceView.source.records.length;
  }
  function renderSource() {
    const {source,index,page} = sourceView;
    $('source-title').textContent = source.name;
    $('source-meta').textContent=source.records.some(record=>record.locator?.type==='pdf-ocr-line')?'This source includes machine-read text (OCR). Check words and numbers against Original PDF page.':/\.pdf$/i.test(source.name)?'Extracted text. Use Original PDF page to check the page layout.':'Extracted text. Use Save original to view the document’s original layout.';
    $('source-details').open=false;
    const verification=$('source-verification');verification.replaceChildren(el('p','File fingerprint (SHA-256)'),el('code',source.hash),el('p',`Parser version: ${source.parserVersion}`));
    for(const warning of source.warnings||[])verification.append(el('p',String(warning)));
    const selected=source.records[index];pdfPreview?.setSource(source,selected?.locator?.page);
    if(selected)verification.append(el('p',`Exact locator: ${API.formatLocation(selected.locator)}`),el('pre',JSON.stringify(selected.locator,null,2)));
    $('source-records').replaceChildren();
    for (let i = page * 40; i < Math.min(source.records.length, (page + 1) * 40); i++) {
      const record = source.records[i], article = el('article','');
      if (i === index) article.classList.add('selected');
      article.append(el('h3',API.formatLocation(record.locator,`Excerpt ${i+1}`)),el('pre',record.text));
      if(record.locator?.type==='pdf-ocr-line')article.append(el('p','Machine-read text. This is a transcription, not original PDF text.'));
      if (record.formula !== undefined) article.append(el('p', `Formula (not evaluated): ${record.formula}`));
      $('source-records').append(article);
    }
    $('source-page').textContent = `Records ${source.records.length ? page * 40 + 1 : 0}–${Math.min((page + 1) * 40, source.records.length)} of ${source.records.length}`;
    updateViewerButtons();
    requestAnimationFrame(() => { const selected = $('source-records').querySelector('.selected'); if (selected) selected.scrollIntoView({block:'nearest'}); else $('source-records').scrollTop = 0; });
  }
  function cancelPageRead() {
    if(!pageReadJob)return;
    abortRequested=true;operationAbort?.abort();
    const message='Reading cancelled. Existing text was kept unchanged.';
    status(message);$('source-read-page-status').textContent=message;
  }
  async function readPreviewPage() {
    const target=pdfPreview?.getReadTarget(),source=sourceView?.source;
    if(!target||!source)return;
    await operation(async()=>{
      const current=requireCase();
      if(current.sources.find(item=>item.id===target.sourceId)!==source||source.hash!==target.sourceHash)throw Error('This document is no longer in the active case.');
      const prior=source.processing,profile={schemaVersion:2,pdfOcr:'selected-pages',engineId:API.OCR_ENGINE.id,base:prior?.schemaVersion===1?'missing-text':prior?.base||'native',pages:[...(prior?.schemaVersion===2?prior.pages:[]),target.page]};
      pageReadJob={source,caseId:current.id,page:target.page};pdfPreview.setTextReadBusy(true);
      try{
        const rebuilt=await sourceFromBytes(source.name,decode(source.bytesBase64),source.id,source.hash,profile);
        checkCancelled();
        if(workspace()!==current||current.sources.find(item=>item.id===source.id)!==source)throw Error('The active source changed while its page was being read. Existing text was kept unchanged.');
        if(rebuilt.records.length<source.records.length||source.records.some((record,index)=>JSON.stringify(record)!==JSON.stringify(rebuilt.records[index])))throw Error('Earlier source text could not be reproduced exactly. Existing text was kept unchanged.');
        const sources=current.sources.map(item=>item.id===source.id?rebuilt:item);checkSources(sources);
        const updated={...current,schemaVersion:3,sources};
        if(current.workbench)updated.workbench=API.validateWorkbench(current.workbench,updated);
        API.validateWorkbench({...API.emptyWorkbench(),...(current.workbench||{}),reportLayout:currentLayout(),graphAssertions},updated);
        checkCancelled();pageReadJob=null;pdfPreview.setTextReadBusy(false);
        await commit(current.id===LIBRARY?{...catalog,library:updated}:{...catalog,cases:catalog.cases.map(item=>item.id===current.id?updated:item)});
        const index=rebuilt.records.findIndex((record,i)=>i>=source.records.length&&record.locator.page===target.page);
        openSource(rebuilt,index<0?0:index);await pdfPreview.showOriginalPage(target.page);
        const count=rebuilt.records.length-source.records.length,message=count?`Page ${target.page} read. Added ${count} machine-read ${count===1?'line':'lines'}. Check words and numbers against the original.`:`Page ${target.page} read. No additional text was found. Existing text was kept.`;
        status(message);$('source-read-page-status').textContent=message;
      }catch(error){$('source-read-page-status').textContent=error.message||'Reading failed. Existing text was kept unchanged.';throw error;}
      finally{pageReadJob=null;pdfPreview.setTextReadBusy(false);}
    },true);
  }
  $('source-read-page')?.addEventListener('click',readPreviewPage);
  $('source-view').addEventListener('cancel',cancelPageRead);
  $('source-save-original').addEventListener('click',()=>{if(sourceView)download(sourceView.source.name,decode(sourceView.source.bytesBase64),'application/octet-stream');});
  $('source-view').addEventListener('close',()=>{if(!$('source-view').open){cancelPageRead();sourceView=null;}});
  $('source-close').addEventListener('click', () => $('source-view').close());
  $('source-prev').addEventListener('click', () => { sourceView.page--; renderSource(); });
  $('source-next').addEventListener('click', () => { sourceView.page++; renderSource(); });
  $('workspace-select').addEventListener('change', event => operation(async () => {
    const id = event.target.value;
    const next = {...catalog,activeId:id || null};
    if (id === LIBRARY && !next.library) next.library = newCase('Reference library', LIBRARY);
    await commit(next); status('Workspace selected. Search is isolated to its own sources.');
  }));
  $('create-case').addEventListener('click', () => operation(async () => {
    const name = $('case-name').value.trim(); if (!name) throw Error('Enter a case name.');
    const c = newCase(name); await commit({...catalog,activeId:c.id,cases:[...catalog.cases,c]}); status('Case created. Add source documents.');
  }));
  $('close-case').addEventListener('click', () => operation(async () => {
    const active = requireCase();
    if (!confirm('Close this workspace and remove its current local recovery copy? Export first to keep your work. A prior recovery snapshot may still contain it.')) return;
    const next = {...catalog,activeId:null};
    if(catalog.pending?.targetId===active.id)next.pending=null;
    if (active.id === LIBRARY) next.library = null; else next.cases = catalog.cases.filter(c => c.id !== active.id);
    await commit(next); viewStates.delete(active.id); status('Case closed. Restore an exported package to reopen it.');
  }));
  $('files').addEventListener('change', event => {
    const files = Array.from(event.target.files); event.target.value='';
    operation(async () => {
      const active = requireCase();
      if(catalog.pending&&catalog.pending.targetId!==active.id)throw Error('Finish or discard the pending import in its target workspace first.');
      const additions = catalog.pending?.package.sources.slice() || [];
      if (files.length + active.sources.length > 200) throw Error('Maximum 200 sources per workspace.');
      let total = active.sources.concat(additions).reduce((sum, s) => sum + metrics(s).bytes, 0);
      $('progress').max = Math.max(1, files.length); $('progress').value = 0;
      for (let i = 0; i < files.length; i++) {
        checkCancelled(); const file = files[i];
        if (file.size > MAX_FILE) throw Error(`${file.name} exceeds the ${MAX_FILE_MB} MB limit for this workspace. Use the large case workspace for a larger file.`);
        status(`Checking source ${i + 1} of ${files.length}: ${file.name}`); await yieldUI();
        const bytes=new Uint8Array(await file.arrayBuffer()), sourceHash=await hash(bytes);checkCancelled();
        if(!active.sources.concat(additions).some(s=>s.hash===sourceHash)){
          if(total+file.size>MAX_CASE)throw Error('Workspace exceeds the 20 MB limit.');
          const processing=$('pdf-ocr').checked&&file.name.toLowerCase().endsWith('.pdf')?{schemaVersion:3,pdfOcr:'bounded-missing-text',engineId:API.OCR_ENGINE?.id,maxPages:20}:undefined;
          const source=await sourceFromBytes(file.name,bytes,undefined,sourceHash,processing);checkCancelled();total+=file.size;
          checkSources(active.sources.concat(additions,source));additions.push(source);
          const candidate={...catalog,pending:{targetId:active.id,package:{schemaVersion:additions.some(source=>source.processing)?3:1,id:crypto.randomUUID(),name:'Pending checked sources',sources:additions.slice()}}};
          checkCatalog(candidate);catalog=candidate;await save();
        }
        $('progress').value = i + 1; await yieldUI();
      }
      const sources = active.sources.concat(additions); checkSources(sources); checkCancelled();
      const updated = {...active,sources};
      const next = active.id === LIBRARY ? {...catalog,library:updated,pending:null} : {...catalog,cases:catalog.cases.map(c => c.id === active.id ? updated : c),pending:null};
      await commit(next); $('files').value = '';
      const partial = additions.filter(source => source.extractionCoverage && source.extractionCoverage.complete === false);
      status(`Imported ${additions.length} sources. Duplicate bytes were skipped.${partial.length ? ` ${partial.length} ${partial.length === 1 ? 'document was' : 'documents were'} partly imported. The exact skipped pages are listed under each document.` : ''}`);
    }, true);
  });
  $('demo').addEventListener('click', () => operation(async () => {
    const c = newCase('Synthetic example');
    c.sources.push(await sourceFromBytes('synthetic-plan.txt', new TextEncoder().encode('SYNTHETIC PLAN — test data only\nNormal retirement age is 65.\nThis example is not an official plan provision.\n')));
    await commit({...catalog,activeId:c.id,cases:[...catalog.cases,c]}); status('Synthetic example loaded. Search for retirement.');
  }));
  function flatRecords(active) {
    const prior=flatCache.get(active);if(prior&&prior.sources.length===active.sources.length&&prior.sources.every((s,i)=>s===active.sources[i]&&Object.isFrozen(s)))return prior.records;
    const records=active.sources.flatMap(source => {
      const cached=Object.isFrozen(source)&&flatSourceCache.get(source);if(cached)return cached;
      const rows=source.records.map((record,index) => Object.freeze({...record,sourceId:source.id,sourceName:source.name,sourceHash:source.hash,recordIndex:index}));
      if(Object.isFrozen(source))flatSourceCache.set(source,rows);return rows;
    });
    if(active.sources.every(Object.isFrozen))flatCache.set(active,{sources:active.sources.slice(),records});return records;
  }
  function resultArticle(record) {
    const article = el('article',''); article.append(el('h3',record.sourceName),el('p',API.formatLocation(record.locator)),el('pre',record.text));
    const view = el('button','View evidence');
    view.addEventListener('click', () => { const source = requireCase().sources.find(s => s.id === record.sourceId); if (source) openSource(source, record.recordIndex ?? source.records.findIndex(r => JSON.stringify(r.locator) === JSON.stringify(record.locator))); });
    article.append(view);
    const details=sourceDetails(record.sourceHash,record.locator);
    if(record.explanation)details.append(el('p',`BM25 lexical score ${record.score.toFixed(4)}; matching terms: ${record.explanation.matchedTerms.map(term=>term.term).join(', ')}`));
    article.append(details);return article;
  }
  $('search').addEventListener('click', () => operation(async () => {
    const records = flatRecords(requireCase()), mode = $('search-mode').value;
    status('Searching…'); await yieldUI();
    lastResults = mode==='ranked'?API.rankRecords(records,$('query').value,{limit:100}):['regex','sql'].includes(mode)?API.queryRecords(records,$('query').value,mode):API.search(records,$('query').value,mode);
    $('results').replaceChildren(el('p',`${lastResults.length} ${lastResults.length===1?'result':'results'}`));
    for (const record of lastResults.slice(0,100)) $('results').append(resultArticle(record));
    searchResultsKey=workspaceDataKey();
    status(lastResults.length > 100 ? 'Showing the first 100 results. Refine your query.' : 'Search complete. Verify evidence in the original source.');
  }));
  $('query').addEventListener('keydown', event => { if (event.key === 'Enter') $('search').click(); });
  $('graph-search').addEventListener('click', () => operation(async () => {
    const active = requireCase(), graph = currentGraph();
    const result = API.queryGraph(graph,{startId:$('graph-start').value,maxDepth:Number($('graph-depth').value),asOf:$('graph-date').value || undefined,maxNodes:100,direction:$('graph-direction').value});
    $('graph-results').replaceChildren(el('p',`${result.nodes.length} nodes · ${result.edges.length} links${result.truncated ? ' · Result limit reached' : ''}`));
    for (const node of result.nodes) {
      if (node.type === 'record') $('graph-results').append(resultArticle({...node,recordIndex:node.index}));
      else $('graph-results').append(el('h3',`${node.sourceName} · Source node`));
    }
    graphResultsKey=graphDataKey();
    status('Document graph checked against source records. Effective dates are unknown unless explicitly evidenced.');
  }));
  function currentGraph() {
    const active=requireCase(),signature=JSON.stringify(graphAssertions);
    if(preparedGraph&&preparedGraph.caseId===active.id&&preparedGraph.signature===signature&&preparedGraph.sources.length===active.sources.length&&preparedGraph.sources.every((s,i)=>s===active.sources[i]&&Object.isFrozen(s)))return preparedGraph.graph;
    const graph=API.buildGraph(active.sources);graph.edges.push(...graphAssertions);const checked=API.prepareGraph?API.prepareGraph(graph,active.sources):(API.validateGraph(graph,active.sources),graph);
    preparedGraph={caseId:active.id,signature,sources:active.sources.slice(),graph:checked};return checked;
  }
  $('graph-link').addEventListener('click', () => operation(async () => {
    const graph=currentGraph();
    if(!selectedEvidence?.locator)throw Error('Open a source record with View evidence first.');
    const node=graph.nodes.find(n=>n.type==='record'&&n.id===selectedGraphRecordId&&n.sourceHash===selectedEvidence.sourceHash);
    if(!node)throw Error('Selected evidence is not in the active workspace.');
    const edge=API.createGraphAssertion(graph,{id:crypto.randomUUID(),from:node.id,to:$('graph-target').value,evidenceRecordId:node.id,label:$('graph-label').value.trim(),author:$('graph-author').value.trim(),recordedOn:$('graph-recorded').value,validity:{from:$('graph-from').value||null,to:$('graph-to').value||null}});
    graphAssertions.push(edge);await saveCurrentReviewView(); $('graph-link-count').textContent=`${graphAssertions.length} proposed links. None approved.`;
    status('Proposed link added. Dates and interpretation remain unverified. Export the graph to keep it.');
  }));
  $('export-graph').addEventListener('click', () => operation(async () => { download('proposed-evidence-graph-v1.json',JSON.stringify(currentGraph()),'application/json'); status('Source-bound documentary graph and proposed links exported.'); }));
  $('import-graph').addEventListener('change',event=>{const file=event.target.files[0];if(!file)return;event.target.value='';operation(async()=>{
    if(file.size>MAX_PACKAGE)throw Error('Graph exceeds the 40 MB import limit.');const graph=JSON.parse(await file.text());API.validateGraph(graph,requireCase().sources);
    graphAssertions=graph.edges.filter(edge=>edge.type==='user-link');await saveCurrentReviewView();$('graph-link-count').textContent=`${graphAssertions.length} proposed links. None approved.`;$('import-graph').value='';status('Graph restored and checked against active source records. No link was approved.');
  });});
  function buildReview() {
    review = API.buildReview(API.caseForReview(requireCase()));
    $('review-results').replaceChildren(el('h3','Provisional review — official release blocked'), el('p',`${review.totalRecords} source records. ${review.blockers.length} release blockers.`), el('pre',review.r1Draft));
    reviewResultsKey=workspaceDataKey();
    return review;
  }
  $('build-review').addEventListener('click', () => operation(async () => { buildReview(); status('Draft built from source records. Review all evidence and unresolved items.'); }));
  $('export-review-package').addEventListener('click',()=>operation(async()=>{
    const verified=await validatePackage(requireCase());checkCancelled();
    const draft=API.buildReview(API.caseForReview(verified)),report=API.buildReport(API.caseForReview(verified),currentLayout()),graph=currentGraph();API.validateGraph(graph,verified.sources);
    const contents=[
      {name:'provisional-r1-draft.txt',type:'text/plain;charset=utf-8',text:draft.r1Draft},
      {name:'provisional-bsrs-internal.json',type:'application/json',text:JSON.stringify(draft.bsrs,null,2)},
      {name:'provisional-case-report.html',type:'text/html;charset=utf-8',text:API.renderReportHTML(report)},
      {name:'report-layout-v1.json',type:'application/json',text:JSON.stringify(report.layout,null,2)},
      {name:'proposed-evidence-graph-v1.json',type:'application/json',text:JSON.stringify(graph)}
    ];
    const artifacts=[];for(const file of contents){checkCancelled();const bytes=new TextEncoder().encode(file.text);artifacts.push({...file,bytes:bytes.length,sha256:await hash(bytes)});}
    const packageData={schemaVersion:1,kind:'provisional-reviewer-package',official:false,officialReleaseAllowed:false,case:verified,artifacts,manifest:{schemaVersion:1,sourceHashes:verified.sources.map(s=>({name:s.name,sha256:s.hash})),artifactHashes:artifacts.map(a=>({name:a.name,bytes:a.bytes,sha256:a.sha256})),validation:{sourceIntegrity:'PASS',derivedRecordsRebuilt:'PASS',graphSourceBinding:'PASS',reportSourceBinding:'PASS',officialRelease:'BLOCKED',actuarialNumericalValidation:'NOT_PERFORMED'},blockers:draft.blockers}};
    const json=JSON.stringify(packageData);if(new Blob([json]).size>MAX_CATALOG)throw Error('Reviewer package exceeds the 80 MB export limit. Export separate files.');
    download('provisional-reviewer-package-v1.json',json,'application/json');status('Reviewer package exported with verified sources, provisional artifacts, hashes and release blockers. No official output released.');
  },true));
  $('import-review-package').addEventListener('change',event=>{const file=event.target.files[0];if(!file)return;event.target.value='';operation(async()=>{
    if(file.size>MAX_CATALOG)throw Error('Reviewer package exceeds 80 MB.');
    const data=JSON.parse(await file.text());
    if(!data||data.schemaVersion!==1||data.kind!=='provisional-reviewer-package'||data.official!==false||data.officialReleaseAllowed!==false||!Array.isArray(data.artifacts)||data.artifacts.length!==5)throw Error('Invalid provisional reviewer package.');
    const restored=await validatePackage(data.case);checkCancelled();
    const files=new Map();
    for(const artifact of data.artifacts){
      if(!artifact||typeof artifact.name!=='string'||files.has(artifact.name)||typeof artifact.text!=='string'||artifact.text.length>MAX_PACKAGE)throw Error('Invalid reviewer artifact.');
      const bytes=new TextEncoder().encode(artifact.text);if(bytes.length!==artifact.bytes||await hash(bytes)!==artifact.sha256)throw Error('Reviewer artifact integrity check failed.');files.set(artifact.name,artifact);
    }
    if(!files.has('report-layout-v1.json')||!files.has('proposed-evidence-graph-v1.json'))throw Error('Reviewer package lacks its layout or graph.');
    const layout=JSON.parse(files.get('report-layout-v1.json').text),graph=JSON.parse(files.get('proposed-evidence-graph-v1.json').text);
    API.validateGraph(graph,restored.sources);const draft=API.buildReview(API.caseForReview(restored)),report=API.buildReport(API.caseForReview(restored),layout);
    const expected=new Map([['provisional-r1-draft.txt',draft.r1Draft],['provisional-bsrs-internal.json',JSON.stringify(draft.bsrs,null,2)],['provisional-case-report.html',API.renderReportHTML(report)]]);
    for(const [name,text]of expected)if(files.get(name)?.text!==text)throw Error('Reviewer artifact does not match rebuilt source evidence.');
    const sourceHashes=restored.sources.map(s=>({name:s.name,sha256:s.hash}));
    const artifactHashes=data.artifacts.map(a=>({name:a.name,bytes:a.bytes,sha256:a.sha256}));
    if(JSON.stringify(data.manifest?.sourceHashes)!==JSON.stringify(sourceHashes)||JSON.stringify(data.manifest?.artifactHashes)!==JSON.stringify(artifactHashes)||data.manifest?.validation?.officialRelease!=='BLOCKED'||data.manifest?.validation?.actuarialNumericalValidation!=='NOT_PERFORMED')throw Error('Reviewer manifest validation failed.');
    if(catalog.cases.some(c=>c.id===restored.id))restored.id=crypto.randomUUID();
    viewStates.set(restored.id,{layout,assertions:graph.edges.filter(e=>e.type==='user-link')});
    if(restored.workbench)viewStates.set(restored.id,{layout:restored.workbench.reportLayout,assertions:restored.workbench.graphAssertions});
        await commit({...catalog,activeId:restored.id,cases:[...catalog.cases,restored]});$('import-review-package').value='';status('Reviewer package restored. Original bytes, artifact hashes and rebuilt evidence verified. Official release stays blocked.');
  },true);});
  $('export-r1').addEventListener('click', () => operation(async () => { const data = buildReview(); download('provisional-r1-draft.txt',data.r1Draft,'text/plain;charset=utf-8'); status('Provisional R1 drafting aid exported. Not an official memo.'); }));
  $('export-bsrs').addEventListener('click', () => operation(async () => { const data = buildReview(); download('provisional-bsrs-internal.json',JSON.stringify(data.bsrs,null,2),'application/json'); status('Nonexecutable internal BSRS representation exported. Official syntax is unavailable.'); }));
  function currentLayout() {
    return {...reportLayout,title:$('report-title').value.trim(),sections:$('report-sections').value.split(',')};
  }
  function makeReport() {
    reportLayout = currentLayout();
    const report = API.buildReport(API.caseForReview(requireCase()),reportLayout);
    $('report-preview').replaceChildren(el('h3',report.title),el('p',`${report.inventory.length} sources; ${report.evidence.length} excerpts; ${report.timeline.length} explicit date annotations. Nonofficial report.`));
    if (report.inventory.length) {
      const table = document.createElement('table'), caption = el('caption','Source coverage'); table.append(caption);
      const head = document.createElement('thead'), row = document.createElement('tr');
      for (const text of ['Source','Records']) { const th=el('th',text); th.scope='col'; row.append(th); } head.append(row); table.append(head);
      const body = document.createElement('tbody');
      for (const source of report.inventory) { const tr=document.createElement('tr'); const count=source.recordCount??0;const cell=el('td',String(count));const meter=document.createElement('meter');meter.min=0;meter.max=Math.max(1,...report.inventory.map(s=>s.recordCount||0));meter.value=count;meter.setAttribute('aria-label',`${source.name}: ${count} records`);cell.append(document.createTextNode(' '),meter);tr.append(el('td',source.name||source.sourceRef),cell); body.append(tr); }
      table.append(body); $('report-preview').append(table);
    }
    reportPreviewCache.set(catalog.activeId,{key:reportPreviewKey(),nodes:[...$('report-preview').childNodes]});
    return report;
  }
  $('add-timeline').addEventListener('click', () => operation(async () => {
    requireCase(); if (!selectedEvidence?.locator) throw Error('Select View evidence on a source record first.');
    const next = {...currentLayout(),timeline:[...reportLayout.timeline,{date:$('timeline-date').value,label:$('timeline-label').value.trim(),...selectedEvidence}]};
    API.buildReport(API.caseForReview(requireCase()),next); reportLayout=next;
    const item=el('li',`${next.timeline.at(-1).date}: ${next.timeline.at(-1).label} · Unverified annotation`); $('timeline-list').append(item); makeReport();await saveCurrentReviewView();
    status('Date annotation linked to the selected source record. Export the layout to keep it.');
  }));
  $('export-report').addEventListener('click', () => operation(async () => { download('provisional-case-report.html',API.renderReportHTML(makeReport()),'text/html;charset=utf-8'); status('Nonofficial source-linked report exported.'); }));
  $('export-csv').addEventListener('click', () => operation(async () => { download('source-inventory.csv',API.reportToCSV(makeReport(),'inventory'),'text/csv;charset=utf-8'); status('Inventory CSV exported with formula-prefix protection.'); }));
  $('export-layout').addEventListener('click', () => operation(async () => { const report=makeReport(); download('report-layout-v1.json',JSON.stringify(report.layout,null,2),'application/json'); status('Report layout and source-linked annotations exported.'); }));
  $('import-layout').addEventListener('change', event => { const file=event.target.files[0]; if(!file)return; operation(async () => {
    if(file.size>1024*1024)throw Error('Report layout exceeds 1 MB.');
    const next=JSON.parse(await file.text()); API.buildReport(API.caseForReview(requireCase()),next); reportLayout=next;
    $('report-title').value=next.title; $('report-sections').value=next.sections.join(',');
    if(!$('report-sections').value) { const option=new Option(next.sections.join(', '),next.sections.join(',')); $('report-sections').append(option); $('report-sections').value=option.value; }
    $('timeline-list').replaceChildren(...(next.timeline||[]).map(item=>el('li',`${item.date}: ${item.label} · Unverified annotation`))); makeReport();await saveCurrentReviewView(); $('import-layout').value=''; status('Report layout restored; annotations resolve to current source records.');
  }); });
  $('export-case').addEventListener('click', () => operation(async () => {
    const verified = await validatePackage(requireCase()); checkCancelled();
    const json = JSON.stringify(verified); if (new Blob([json]).size > MAX_PACKAGE) throw Error('Case package exceeds the export budget.');
    download(`pbgc-rag-case-v${verified.schemaVersion}.json`,json,'application/json'); status('Case package verified and exported. This is not an official artifact.');
  }, true));
  $('import-case').addEventListener('change', event => {
    const file = event.target.files[0]; if (!file) return; event.target.value='';
    operation(async () => {
      showRestoreFeedback('pending','Restoring case…',file.name);
      try{
        if (file.size > MAX_PACKAGE) throw Error('Package exceeds the 40 MB limit.');
        const restored = await validatePackage(JSON.parse(await file.text())); checkCancelled();
        // Preserve the original case and make the restored copy independently selectable.
        if (catalog.cases.some(c => c.id === restored.id)) restored.id = crypto.randomUUID();
        if(restored.workbench)viewStates.set(restored.id,{layout:restored.workbench.reportLayout,assertions:restored.workbench.graphAssertions});
        await commit({...catalog,activeId:restored.id,cases:[...catalog.cases,restored]});
        showRestoreFeedback('success','Case restored — ready to search',file.name,restored);
        status('Case restored. Documents checked and ready to search.');
      }catch(error){
        const message=abortRequested?'Restore cancelled. Your active case was kept.':`Restore failed: ${error.message||'The package could not be read.'}`;
        showRestoreFeedback('error',message,file.name);throw error;
      }
    },true);
  });
  $('recover-previous').addEventListener('click', () => operation(async () => {
    if (!recovery) throw Error('Recovery storage is unavailable.');
    const previous = await recovery.load({previous:true}); if (!previous) throw Error('No previous recovery snapshot is available.');
    const checked = await validateCatalog(previous); checkCancelled();
    recoveryBlocked=false;await commit(checked); status('Previous recovery snapshot restored and source hashes verified.');
  },true));
  $('export-catalog').addEventListener('click',()=>operation(async()=>{
    const checked=await validateCatalog(catalog);checkCancelled();download('pbgc-rag-workspaces-v2.json',JSON.stringify(checked),'application/json');status('All-workspace backup exported after source verification. Keep this plaintext file under approved storage controls.');
  },true));
  $('import-catalog').addEventListener('change',event=>{const file=event.target.files[0];if(!file)return;event.target.value='';operation(async()=>{
    if(file.size>MAX_CATALOG)throw Error('Workspace backup exceeds 80 MB.');const checked=await validateCatalog(JSON.parse(await file.text()));checkCancelled();
    if(!confirm('Replace local workspaces with this verified backup? Export current work first. The previous recovery snapshot will remain available if storage permits.'))return;
    viewStates.clear();await commit(checked,false);$('import-catalog').value='';status('All-workspace backup restored and original source hashes verified.');
  },true);});
  $('erase-recovery').addEventListener('click',()=>operation(async()=>{
    if(!confirm('Clear every local case, reference library and recovery snapshot in this browser? Export first. Exported files remain on disk.'))return;
    if(!recovery)throw Error('Recovery storage could not be opened. Use browser controls to clear its site data.');
    await recovery.clear();recoveryBlocked=false;catalog={schemaVersion:2,activeId:null,cases:[],library:null};viewStates.clear();render();
    $('storage').textContent='Local recovery cleared. New work will use the available recovery store.';status('Local workspaces and recovery snapshots cleared.');
  }));
  $('theme-toggle').addEventListener('click', () => {
    const light = document.body.classList.toggle('light'); $('theme-toggle').textContent = light ? 'Use dark theme' : 'Use light theme';
  });
  function route() {
    const page=['#help','#case-review'].includes(location.hash)?location.hash:'#workspace';if(page!=='#workspace')flowUI?.exit();
    for(const id of ['workspace','case-review','help'])$(id).hidden='#'+id!==page;
    document.querySelectorAll('nav a').forEach(a=>{if(a.hash===page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  }
  pdfPreview=API.mountPdfPreview({readBytes:source=>decode(source.bytesBase64),cancelTextRead:cancelPageRead});
  flowUI=API.mountFlow({cancel:()=>{abortRequested=true;operationAbort?.abort();},start:async sample=>{
    if(workspace()&&!sample)return;
    await operation(async()=>{const c=newCase(sample?'Guided example':'My first case');if(sample)c.sources.push(await sourceFromBytes('synthetic-plan.txt',new TextEncoder().encode('SYNTHETIC PLAN — test data only\nNormal retirement age is 65.\nThis example is not an official plan provision.\n')));await commit({...catalog,activeId:c.id,cases:[...catalog.cases,c]});status(sample?'Example documents are ready.':'Your first case is ready. Add a document to continue.');});
  }});
  ragUI=API.mountRag({getWorkspace:workspace,operation,getSignal:()=>operationAbort.signal,cancel:()=>{abortRequested=true;operationAbort?.abort();},openSource});
  API.mountCaseCollection({getModel:()=>ragUI.getModel(),getEmbedding:signal=>ragUI.getEmbedding(signal),startModel:signal=>ragUI.startIncluded(signal),refreshModel:()=>ragUI.refresh()});
  tableGuideUI=API.mountTableGuide({getWorkspace:workspace,updateWorkbench,operation,status});
  caseReviewUI=API.mountCaseReview({getWorkspace:workspace,updateWorkbench,operation,status,getStatus:()=>$('status').textContent,openSource});
  addEventListener('hashchange',route); route();
  for (const text of [
    `SHA-256: ${globalThis.crypto?.subtle ? 'available' : 'unavailable — imports blocked'}`,
    `ZIP decompression: ${typeof DecompressionStream === 'function' ? 'native capability; format support checked on import' : 'unavailable — compressed Office files blocked'}`,
    `Isolated parsers: ${typeof Worker==='function'?'Blob-worker capability detected; policy checked on import':'workers unavailable — binary imports blocked'}`,
    `WebAssembly: ${typeof WebAssembly !== 'undefined' ? 'available; no semantic model loaded' : 'unavailable'}`,
    'Runtime network: blocked by content security policy',
    'Recovery is plaintext and best effort; keep portable exports'
  ]) $('capabilities').append(el('li',text));
  operation(async () => {
    try {
      recovery = await API.createRecoveryStore({maxCaseBytes:MAX_CATALOG});
      const info = recovery.info();
      $('storage').textContent = info.persistent ? `${info.kind} recovery available. Keep a portable backup.` : 'Memory only. Export your case before you close this tab.';
      const saved = await recovery.load();
      if (saved) { catalog = await validateCatalog(saved); status('Local recovery copy restored and verified.'); }
      render();
    } catch (error) {
      recoveryBlocked = true; $('storage').textContent = `Recovery unavailable: ${error.message} Current work will remain in memory. Export it before closing.`;
      status('Recovery validation failed. Restore a verified portable package or a previous snapshot.'); render();
    }
  }, true);
})();
