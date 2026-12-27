'use strict';

const kit = Fieldform();
const $ = id => document.getElementById(id);
const style = document.createElement('style');
style.textContent = paper;
document.head.append(style);
let design = kit.verify(street);
let active = 'f4';
let dirty = false;
let testing = false;
let timer;

function announce(text) {
  clearTimeout(timer);
  $('notice').textContent = text;
  $('notice').hidden = false;
  timer = setTimeout(()=>$('notice').hidden=true,4500);
}

function panel(name) {
  if (matchMedia('(max-width:940px)').matches && document.body.dataset.panel!==name) {
    window.scrollTo(0,0);
  }
  document.body.dataset.panel = name;
  document.querySelectorAll('[data-to]').forEach(b=>b.classList.toggle('on',name===b.dataset.to));
}
document.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>panel(b.dataset.to));

const icons = {
  text:'M3 6V4h18v2M12 4v16M8 20h8',
  number:'M9 3 6 21M18 3l-3 18M3 9h18M2 15h18',
  radio:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
  multi:'M21 12v8H3V3h14M8 10l4 4L22 4',
  memo:'M3 5h18M3 10h18M3 15h18M3 20h11',
  date:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 14h1m3 0h1m3 0h1',
  rule:'M5 3v13a3 3 0 0 0 3 3h10M5 6h13M15 3l3 3-3 3m0 7 3 3-3 3'
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.innerHTML = '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="'+icons[name]+'"/>';
  return svg;
}
function node(tag,text) {
  const n = document.createElement(tag);
  if (text!==undefined) n.textContent=text;
  return n;
}
function action(text,handler,title) {
  const b = node('button',text);
  b.type = 'button';
  b.onclick = handler;
  if (title) b.setAttribute('aria-label',title);
  return b;
}
function discard() {
  return !dirty || confirm('放弃尚未应用的设置？');
}
function saved() {
  if (!dirty) return true;
  panel('editor');
  announce('请先应用设置，再试填或导出。');
  return false;
}
function update(candidate,id,target='paper') {
  try {
    design = kit.verify(candidate);
  } catch (err) {
    announce(err.message);
    return false;
  }
  active = id;
  render();
  panel(target);
  return true;
}
function reveal() {
  $('preview').querySelector('.selected')?.scrollIntoView({block:'nearest'});
}
function select(id) {
  if (!discard()) return;
  active = id;
  render();
  panel('editor');
  reveal();
}
function append(type) {
  if (!discard()) return;
  const next = Math.max(0,...design.fields.map(f=>Number(f.id.slice(1))))+1;
  const field = {id:'f'+next,type,label:'新'+kit.types[type],hint:'',required:false};
  if (kit.choice(type)) field.options=['选项一','选项二'];
  if (type==='number') Object.assign(field,{min:null,max:null});
  if (update({...design,fields:[...design.fields,field]},field.id,'editor')) {
    reveal();
    $('label').select();
  }
}
for (const [type,title] of Object.entries(kit.types)) {
  const b=action(title,()=>append(type));
  b.dataset.type=type;
  b.prepend(icon(type));
  $('palette').append(b);
}

function move(index,by) {
  if (!discard()) return;
  const fields = design.fields.slice();
  fields.splice(index+by,0,...fields.splice(index,1));
  if (update({...design,fields},active,'outline')) {
    $('list').children[index+by].scrollIntoView({block:'nearest'});
  }
}

function outline() {
  $('list').replaceChildren();
  $('count').textContent=design.fields.length+' 项';
  design.fields.forEach((f,i)=>{
    const item = node('li');
    const pick = action('',()=>select(f.id));
    pick.append(node('i',String(i+1).padStart(2,'0')),node('span',f.label));
    if (f.when) pick.append(icon('rule'));
    item.classList.toggle('active',f.id===active);
    item.append(pick);
    for (const by of [-1,1]) {
      const arrow=action(by===1?'↓':'↑',()=>move(i,by),(by===1?'下移':'上移')+f.label);
      arrow.className='move';
      arrow.disabled = i+by<0 || i+by>=design.fields.length;
      item.append(arrow);
    }
    $('list').append(item);
  });
}

function setting(name,id,value,tag='input',parent=$('properties')) {
  const label=node('label',name);
  const input=node(tag);
  input.id=id;
  input.value=value;
  label.append(input);
  parent.append(label);
  return input;
}
function optionBox(label,id,options,selected,parent) {
  const select=setting(label,id,'','select',parent);
  for (const [id,name] of options) select.add(new Option(name,id));
  select.value=selected;
  return select;
}
function inspector() {
  const props=$('properties');
  props.replaceChildren();
  $('ruleInfo').replaceChildren();
  $('remove').hidden = !active;
  $('cover').hidden = !active;
  $('dirty').textContent='';
  $('apply').disabled=true;
  dirty=false;
  const field=design.fields.find(f=>f.id===active);
  if (!field) {
    $('editorTitle').textContent='表头';
    setting('表名','title',design.title).maxLength=60;
    setting('填表说明','description',design.description,'textarea').maxLength=200;
    return;
  }
  $('editorTitle').textContent=kit.types[field.type]+'设置';
  setting('字段名称','label',field.label).maxLength=60;
  setting('填写提示','hint',field.hint,'textarea').maxLength=150;
  if (kit.choice(field.type)) {
    const options=setting('选项，每行一个','options',field.options.join('\n'),'textarea');
    options.rows = Math.min(7,field.options.length+1);
  }
  if (field.type==='number') {
    const bounds=node('div');
    bounds.className='bounds';
    props.append(bounds);
    for (const id of ['min','max']) {
      const input=setting(id==='min'?'最小值':'最大值',id,field[id]??'','input',bounds);
      input.type='number';
      input.step='any';
      input.placeholder='不限';
    }
  }
  const required=setting('必填','required','');
  required.type='checkbox';
  required.checked=field.required;
  required.parentElement.className='check';
  required.parentElement.prepend(required);
  props.append(node('hr'));
  const prior=design.fields.slice(0,design.fields.indexOf(field));
  const choices=prior.flatMap((f,i)=>f.type==='radio'?[[f.id,'第 '+(i+1)+' 题 · '+f.label]]:[]);
  const source=optionBox('显示条件','source',[['','始终显示'],...choices],field.when?.id||'');
  const target=node('div');
  props.append(target);
  function ruleValue() {
    target.replaceChildren();
    const ref=prior.find(f=>f.id===source.value);
    if (!ref) return;
    optionBox('选中以下答案时显示','equals',ref.options.map(v=>[v,v]),
      ref.id===field.when?.id?field.when.value:ref.options[0],target);
  }
  source.onchange=ruleValue;
  ruleValue();
  $('ruleInfo').append(icon('rule'),node('span',choices.length?
    '条件只能引用前面的单选题。隐藏的题目无需填写，保存答案时会跳过。':
    '在这题前面放一道单选题，就能根据答案决定是否显示这题。'));
}
$('attrs').oninput=()=>{
  dirty=true;
  $('apply').disabled=false;
  $('dirty').textContent='设置尚未应用';
};
$('attrs').onsubmit=event=>{
  event.preventDefault();
  let candidate;
  if (!active) {
    candidate={...design,title:$('title').value.trim(),description:$('description').value.trim()};
  } else {
    const original = design.fields.find(f=>f.id===active);
    const next = {...original,label:$('label').value.trim(),hint:$('hint').value.trim(),required:$('required').checked};
    if ($('options')) next.options=$('options').value.split('\n').map(s=>s.trim()).filter(Boolean);
    if ($('min')) {
      next.min=$('min').value===''?null:$('min').valueAsNumber;
      next.max=$('max').value===''?null:$('max').valueAsNumber;
    }
    if ($('source').value) next.when={id:$('source').value,value:$('equals').value};
    else delete next.when;
    candidate={...design,fields:design.fields.map(f=>f.id===active?next:f)};
  }
  if (update(candidate,active)) {
    reveal();
    announce('已应用，记得保存设计文件。');
  }
};

$('remove').onclick=()=>{
  if (confirm('从表单移除该字段及未应用的修改？')) {
    const fields=design.fields.filter(f=>f.id!==active);
    update({...design,fields},fields[0]?.id||null);
  }
};
$('cover').onclick=()=>select(null);

function render() {
  kit.draw($('preview'),design,artwork,testing?null:{id:active,select});
  if (!testing) {
    outline();
    inspector();
  }
}
$('try').onclick=()=>{
  if (!saved()) return;
  if (!testing && !design.fields.length) return announce('请先添加字段。');
  if (testing && !confirm('返回设计会清除本次试填，继续吗？')) return;
  testing=!testing;
  document.body.classList.toggle('testing',testing);
  $('mode').textContent=testing?'试填':'设计';
  $('try').textContent=testing?'返回设计':'试填';
  $('guide').textContent=testing?'按实际条件显示题目，试填内容不会写进设计。':'点表头或题目编辑 · 必填项标有 *';
  panel('paper');
  render();
  $('paper').scrollTop=0;
};
$('empty').onclick=()=>{
  if (!confirm('新建空白表单会替换当前设计。要继续吗？')) return;
  update({version:1,title:'未命名巡查表',description:'',fields:[]},null,'editor');
};
$('load').onclick=()=>$('file').click();
$('file').onchange=async event=>{
  const file=event.target.files[0];
  if (!file) return;
  event.target.value='';
  try {
    if (file.size>1024*1024) throw Error('设计文件不能超过 1 MB。');
    const parsed=kit.verify(JSON.parse(await file.text()));
    if (testing || !confirm('用导入的设计替换当前表单？')) return;
    update(parsed,parsed.fields[0]?.id||null);
    $('paper').scrollTop=0;
  } catch (err) {
    announce(err instanceof SyntaxError?'无法解析设计 JSON，请检查文件。':err.message);
  }
};
$('save').onclick=()=>{
  if (saved()) kit.save(design.title+'-设计.json',JSON.stringify(design,null,2),'application/json');
};
$('export').onclick=()=>{
  if (!saved()) return;
  if (!design.fields.length) return announce('请先添加字段。');
  kit.save(design.title+'.html',standalone(design),'text/html;charset=utf-8');
};

panel('paper');
render();
