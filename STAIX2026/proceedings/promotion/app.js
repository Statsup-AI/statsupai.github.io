'use strict';
const $ = (selector, root=document) => root.querySelector(selector);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
// Author intake accepts anonymous submissions. All review data stays in private Drive.
// This is a public web app URL. Never put a Drive folder ID or an access token here.
const intakeURL = 'https://script.google.com/macros/s/AKfycby9meiPjup_Wh56pktWBeDdMlry2kUfw9SubREXhrco5IYEQ--geBV7OTFQVR7oG3DfrA/exec';
const accepting = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(intakeURL);
const form = $('#submission');
const modal = $('#modal');
const words = {
  eyebrow: 'Author portal', heading: 'Paper spotlight',
  intro: 'Share a short summary and an image to help us promote your paper from the STAI-X 2026 proceedings.',
  details: 'Paper details', paper_id: 'Paper ID', title: 'Paper title',
  author: 'Contact author', email: 'Email address',
  idHint: 'e.g. 042', titleHint: 'Enter the full paper title',
  nameHint: 'Full name', materials: 'Promotional materials',
  summary: 'Short summary', summaryHint: 'In plain English, what did you discover and why does it matter?',
  image: 'Featured image', formats: 'PNG or JPG · Up to 5 MB',
  choose: 'Choose an image', orDrop: 'or drag and drop it here',
  ratio: 'A 16:9 landscape image works best.',
  replace: 'Replace', remove: 'Remove image',
  alt: 'Image description (optional)', altHint: 'Describe the visual for readers using screen readers',
  consent: 'I have permission to submit these materials and authorize STAI-X 2026 to use them to promote this paper.',
  send: 'Submit materials', sending: 'Submitting…',
  save: 'Save draft', discard: 'Delete draft',
  saved: 'Draft saved in this browser, including any image.',
  restored: 'Draft restored. Please review the materials and confirm permission again.',
  discarded: 'Saved draft deleted. The current form is unchanged.',
  saveError: 'This browser could not store the draft. Keep a copy of your text and image.',
  preview: 'Live preview', expand: 'Enlarge preview',
  previewTitle: 'Your paper title', previewSummary: 'Your short summary will appear here as you type.',
  guidelines: 'Submission guidelines',
  guidePaper: 'Use the ID and full title from your acceptance notice. Enter one contact author and their email for the review team. Contact details stay off the spotlight card.',
  guideSummary: 'Write in English. Use up to 500 characters, including spaces. Explain the main finding and its significance to a general reader. Avoid jargon, citations and unpublished details.',
  guideImage: 'Upload one still PNG or JPEG up to 5 MB, 24 megapixels and 12,000 pixels per side. Use an original figure or a visual you have permission to share. A wide image works best. Remove sensitive data, including location metadata.',
  guideProcess: 'After submission',
  guidePrivacy: 'Keep your receipt number. The organizers review submissions in the order they arrive. If a revision is requested, submit again with the same paper ID and email. Your submission is stored in a private Google Drive folder accessible only to the designated reviewer. Only materials approved by the organizers may be used for promotion. Saving a draft does not submit it.',
  close: 'Close', received: 'Materials received',
  success: 'Keep your receipt number for reference. Your materials are in the review queue.',
  another: 'Submit another paper', number: 'Receipt', time: 'Received',
  required: 'Please complete this field.',invalid: 'Check this value and try again.',
  tooLong: 'This entry exceeds the character limit.',
  badId: 'Start with a letter or digit. Use only letters, digits, dots, hyphens, slashes or underscores.',
  badEmail: 'Enter a valid contact email.',
  badImage: 'Choose one valid, still PNG or JPEG image.',
  imageMissing: 'Please choose an image.',tooBig: 'The maximum image size is 5 MB.',
  tooManyPixels: 'Use up to 24 megapixels and 12,000 pixels per side.',
  consentMissing: 'Confirm permission before submitting.',
  closed: 'Submissions are currently closed. Save your draft and contact staix.contact@gmail.com if you need help.',
  duplicate: 'This paper ID is already on file. For a requested revision, use the original email.',
  serverError: 'We could not confirm receipt. Save your draft and retry with the same details, or contact staix.contact@gmail.com.',
};
const t = key => Object.hasOwn(words,key) ? words[key] : words.serverError;
const receiptNumber = n => '#' + String(n).padStart(4,'0');
const dateText = value => new Date(value).toLocaleString('en-US',
  {year:'numeric', month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const count = value => [...value].length;
const input = name => form.elements.namedItem(name);
function message(target, value='', error=false) {
  const box=$(target);
  box.textContent=value;
  box.classList.toggle('error',error);
}
async function submitMaterials(data) {
  if(!accepting) throw {error:'serverError'};
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),60000);
  try {
    // ContentService returns the actual JSON receipt through a Google redirect.
    const response=await fetch(intakeURL,{
      method:'POST', credentials:'omit', redirect:'follow', referrerPolicy:'no-referrer',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body:JSON.stringify(data), signal:controller.signal
    });
    if(!response.ok) throw {error:'serverError'};
    const result=await response.json();
    if(result && Object.hasOwn(words,result.error)) {
      const field=[...textFields,'image','consent'].includes(result.field) ? result.field : null;
      throw {error:result.error,field};
    }
    if(!result || !Number.isSafeInteger(result.id) || result.id<1 ||
       result.paper_id!==data.paper_id || typeof result.received!=='string' ||
       !Number.isFinite(Date.parse(result.received))) throw {error:'serverError'};
    return result;
  } finally {clearTimeout(timeout);}
}
function openModal(panel, title, wide=false) {
  $('#modal-heading').textContent=title;
  for(const section of ['#guide','#expanded']) $(section).hidden=section!==panel;
  modal.classList.toggle('wide', wide);
  modal.showModal();
  modal.scrollTop=0;
}
$('#close-modal').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  const r=modal.getBoundingClientRect();
  if(e.target===modal && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) modal.close();
});
modal.onclose=()=>$('#expanded').replaceChildren();
$('#top-guide').onclick=()=>openModal('#guide',t('guidelines'));
$('#expand-preview').onclick=()=>{
  const clone=$('#preview').cloneNode(true);
  clone.removeAttribute('id');
  all('[id]',clone).forEach(n=>n.removeAttribute('id'));
  const canvas=$('canvas',clone);
  canvas.getContext('2d').drawImage($('#knot'),0,0);
  $('#expanded').replaceChildren(clone);
  openModal('#expanded', t('preview'));
};

let selectedImage=null, receipt=null, fileVersion=0, submitting=false;
const textFields=['paper_id','title','author','email','summary','alt'];
function renderPreview() {
  const values={title:input('title').value.trim(),summary:input('summary').value.trim()};
  $('#live-title').textContent=values.title||t('previewTitle');
  $('#live-summary').textContent=values.summary||t('previewSummary');
  $('#live-summary').classList.toggle('placeholder',!values.summary);
  $('#live-id').textContent=t('paper_id')+'  '+(input('paper_id').value.trim()||'—');
  $('#feature').alt=input('alt').value;
  const size=count(input('summary').value);
  $('#count').textContent=size+' / 500';
  $('#count').classList.toggle('over',size>500);
}
function clearError(name) {
  const el=input(name);
  el.removeAttribute('aria-invalid');
  el.setAttribute('aria-describedby',name==='summary'?'count':'');
  $('.error-text',el.closest('.field'))?.remove();
}
function showError(name,key) {
  const el=input(name);
  clearError(name);
  el.setAttribute('aria-invalid','true');
  const box=document.createElement('p');
  box.id='error-'+name; box.className='error-text'; box.setAttribute('role','alert');
  box.dataset.t=key; box.textContent=t(key);
  el.closest('.field').append(box);
  el.setAttribute('aria-describedby',(name==='summary'?'count ':'')+box.id);
}
function focusField(name) {
  const target=name==='image' && selectedImage ? $('#replace') : input(name);
  target.focus({preventScroll:true});
  target.closest('.field').scrollIntoView({block:'center',behavior:'smooth'});
}
function fileReader(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(new Error('read'));
    reader.readAsDataURL(file);
  });
}
function showFile(item) {
  selectedImage=item;
  $('#drop').hidden=!!item;
  $('#image').tabIndex=item ? -1 : 0;
  $('.chosen').hidden=$('#alt-field').hidden=!item;
  $('#knot').hidden=!!item;
  $('#feature').hidden=!item;
  if(item) {
    $('#feature').src=$('#thumbnail').src=item.data;
    $('#filename').textContent=item.file.name;
    $('#fileinfo').textContent=item.width+' × '+item.height+' · '+Math.ceil(item.file.size/1024)+' KB';
  } else {
    $('#feature').removeAttribute('src');
    $('#thumbnail').removeAttribute('src');
    input('alt').value='';
  }
}
function setFileBusy(busy) {
  $('#send').disabled=busy || !accepting;
  $('#save').disabled=busy;
}
async function chooseImage(files) {
  if(!files.length || submitting) return;
  const run=++fileVersion, file=files[0];
  clearError('image');
  $('#image').value='';
  message('#form-notice');
  setFileBusy(true);
  try {
    if(files.length!==1 || !['image/png','image/jpeg'].includes(file.type)) throw 'badImage';
    if(file.size>5*1024*1024) throw 'tooBig';
    const data=await fileReader(file);
    if(file.type==='image/png') {
      const header=new DataView(await file.arrayBuffer());
      for(let offset=8;offset+12<=file.size;offset+=header.getUint32(offset)+12) {
        const type=header.getUint32(offset+4);
        if(type===0x6163544c) throw 'badImage'; // acTL (animated PNG)
        if(type===0x49444154) break; // IDAT
      }
    }
    const picture=new Image();
    picture.src=data;
    await picture.decode();
    const width=picture.naturalWidth, height=picture.naturalHeight;
    if(Math.max(width,height)>12000 || width*height>24000000) throw 'tooManyPixels';
    if(run===fileVersion) {
      if(selectedImage) input('alt').value='';
      showFile({data,file,width,height});
      renderPreview();
    }
  } catch(error) {
    if(run===fileVersion) {
      if(selectedImage) showFile(null);
      showError('image',typeof error==='string'?error:'badImage');
    }
  } finally {
    if(run===fileVersion) setFileBusy(false);
  }
}
$('#image').onchange=e=>chooseImage(Array.from(e.target.files));
$('#replace').onclick=()=>$('#image').click();
$('#remove').onclick=()=>{
  fileVersion++; showFile(null); clearError('image');
  setFileBusy(false); $('#image').focus();
};
for(const event of ['dragover','dragleave','drop']) {
  $('#image-field').addEventListener(event,e=>{
    e.preventDefault(); $('#drop').classList.toggle('dragging',event==='dragover');
    if(event==='drop') chooseImage(Array.from(e.dataTransfer.files));
  });
}
form.addEventListener('input',event=>{
  clearError(event.target.name);
  message('#form-notice');
  renderPreview();
});
function fieldValues() {
  return Object.fromEntries(textFields.map(name=>[name,input(name).value]));
}
function validate() {
  const data=fieldValues(), errors={};
  for(const key of textFields) {
    data[key]=data[key].trim();
    if(key!=='alt' && !data[key]) errors[key]='required';
  }
  if(!errors.paper_id && !/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,63}$/.test(data.paper_id)) errors.paper_id='badId';
  if(!errors.email && !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(data.email)) errors.email='badEmail';
  if(count(input('summary').value)>500) errors.summary='tooLong';
  if(!selectedImage) errors.image='imageMissing';
  if(!input('consent').checked) errors.consent='consentMissing';
  for(const field of [...textFields,'image','consent']) {
    clearError(field);
    if(errors[field]) showError(field,errors[field]);
  }
  const first=all('[aria-invalid=true]',form)[0];
  if(first) {focusField(first.name); return null;}
  return {...data,consent:true,image:selectedImage.data.split(',')[1]};
}
// Only a deliberate save persists an unfinished submission on this browser.
function draft(operation, value) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('staix-2026-spotlight',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      const tx=db.transaction('drafts',operation==='get'?'readonly':'readwrite');
      const store=tx.objectStore('drafts');
      const task=operation==='put'?store.put(value,'form'):store[operation]('form');
      tx.oncomplete=()=>{db.close();resolve(task.result)};
      tx.onabort=()=>{db.close();reject(tx.error)};
    };
  });
}
const discard=document.createElement('button');
discard.type='button'; discard.dataset.t='discard'; discard.hidden=true; discard.className='text-action';
$('#save').after(discard);
discard.onclick=async()=>{
  try {
    await draft('delete'); discard.hidden=true; message('#form-notice',t('discarded'));
  } catch {message('#form-notice',t('saveError'),true)}
};
$('#save').onclick=async()=>{
  try {
    await draft('put',{...fieldValues(),file:selectedImage?.file});
    discard.hidden=false; message('#form-notice',t('saved'));
  } catch {message('#form-notice',t('saveError'),true)}
};
async function restore() {
  try {
    const saved=await draft('get');
    if(!saved || selectedImage || textFields.some(key=>input(key).value)) return;
    for(const key of textFields) input(key).value=saved[key]||'';
    input('consent').checked=false;
    if(saved.file) await chooseImage([saved.file]);
    renderPreview(); discard.hidden=false; message('#form-notice',t('restored'));
  } catch { /* Private browsing may disable IndexedDB. */ }
}
function renderReceipt() {
  $('#confirmation').textContent=receiptNumber(receipt.id);
  $('#confirmation-time').textContent=dateText(receipt.received);
  $('#confirmation-paper').textContent=receipt.paper_id;
}
form.onsubmit=async e=>{
  e.preventDefault();
  if(!accepting || submitting || $('#send').disabled) return;
  message('#form-notice');
  const data=validate();
  if(!data) return;
  submitting=true;
  form.inert=true;
  $('#send span').textContent=t('sending');
  try {
    receipt=await submitMaterials(data);
    renderReceipt();
    $('#author').hidden=true; $('#receipt').hidden=false;
    $('#receipt h2').focus({preventScroll:true}); window.scrollTo(0,0);
    form.reset(); showFile(null); renderPreview();
    if(!discard.hidden) {
      try {
        const draftData=await draft('get');
        if(draftData && draftData.paper_id.trim().toLowerCase()===data.paper_id.toLowerCase()) {
          await draft('delete'); discard.hidden=true;
        }
      } catch {message('#form-notice',t('saveError'),true)}
    }
  } catch(error) {
    form.inert=false;
    if(error.field && input(error.field)) {
      showError(error.field,error.error); focusField(error.field);
    } else message('#form-notice',t(error.error),true);
  } finally {
    submitting=false; form.inert=false; $('#send span').textContent=t('send');
  }
};
$('#another').onclick=()=>{
  receipt=null; $('#receipt').hidden=true; $('#author').hidden=false;
  window.scrollTo(0,0); input('paper_id').focus({preventScroll:true});
};

function initializePage() {

  all('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
  all('[data-placeholder]').forEach(el=>el.placeholder=t(el.dataset.placeholder));
  all('[data-label]').forEach(el=>{
    el.title=t(el.dataset.label); el.setAttribute('aria-label',el.title);
  });

  $('#eyebrow').textContent=t('eyebrow');
  $('#hero-title').textContent=t('heading');
  $('#hero-description').textContent=t('intro');
  $('#availability').hidden=accepting;
  $('#author').hidden=false;
  $('#send').disabled=!accepting;
  renderPreview();
  restore();
}
initializePage();
