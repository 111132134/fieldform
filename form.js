'use strict';

// Also embedded verbatim in the single-file form.
function Fieldform() {
  const types = {text:'短文本',number:'数字',radio:'单选',multi:'多选',date:'日期',memo:'长文本'};
  const choice = type => type==='radio' || type==='multi';
  function requireThat(ok, reason) {
    if (!ok) throw Error(reason);
  }
  function string(value,max,empty=false) {
    return typeof value==='string' && (empty || value.trim()) && value.length<=max;
  }
  const oneLine = (v,max)=>string(v,max) && !/[\r\n]/.test(v);
  const object = target => target && typeof target==='object' && !Array.isArray(target);
  function verify(raw) {
    requireThat(object(raw) && raw.version===1 && Array.isArray(raw.fields),'请选择 Fieldform 第一版设计 JSON。');
    requireThat(oneLine(raw.title,60),'表名限 1 到 60 字。');
    requireThat(string(raw.description,200,true),'填表说明限 200 字。');
    requireThat(raw.fields.length<=60,'每张表最多 60 个字段。');
    const fields = [];
    for (const item of raw.fields) {
      requireThat(object(item) && typeof item.id==='string' && /^f[1-9]\d{0,6}$/.test(item.id)
        && !fields.some(f=>f.id===item.id),'字段编号缺失或重复。');
      const {id,type,label,hint,required} = item;
      requireThat(typeof type==='string' && Object.hasOwn(types,type),'不支持的字段类型。');
      requireThat(oneLine(label,60) && string(hint,150,true) && typeof required==='boolean',
        '字段名限 1 到 60 字，提示限 150 字，请检查必填设置。');
      const field = {id,type,label,hint,required};
      if (choice(type)) {
        const opts = item.options;
        requireThat(Array.isArray(opts) && opts.length>=2 && opts.length<=20 &&
          opts.every(v=>oneLine(v,40)&&v===v.trim()) && new Set(opts).size===opts.length,
          '请写 2 到 20 个不同的选项，每个最多 40 字。');
        field.options = [...opts];
      }
      if (type==='number') {
        const {min,max} = item;
        requireThat([min,max].every(n=>n===null || Number.isFinite(n)) &&
          (min===null||max===null||min<=max),'请检查数字范围，最小值不能大于最大值。');
        Object.assign(field,{min,max});
      }
      if (item.when!==undefined) {
        const rule = item.when;
        const source = object(rule) && fields.find(f=>f.id===rule.id);
        requireThat(source && source.type==='radio' && source.options.includes(rule.value),
          '「'+label+'」依赖前面的单选题。请保留该题和对应选项，或先取消显示条件。');
        field.when = {id:rule.id,value:rule.value};
      }
      fields.push(field);
    }
    return {version:1,title:raw.title,description:raw.description,fields};
  }

  function evaluate(design,values) {
    const answers = [];
    const errors = {};
    const visible = new Set();
    for (const f of design.fields) {
      if (f.when && !(visible.has(f.when.id) && values[f.when.id]===f.when.value)) continue;
      visible.add(f.id);
      let value = values[f.id];
      if (typeof value==='string' && !choice(f.type)) value = value.trim();
      const blank = value===undefined || value===null || value==='' ||
        (f.type==='multi' && Array.isArray(value) && !value.length);
      if (blank) {
        if (f.required) errors[f.id] = '此项必填。';
        value = null;
      } else if (f.type==='number') {
        if (!['number','string'].includes(typeof value) || !Number.isFinite(Number(value))) {
          errors[f.id] = '请填写数字。';
        } else {
          value = Number(value);
          if (f.min!==null && value<f.min) errors[f.id] = '不得小于 '+f.min+'。';
          if (f.max!==null && value>f.max) errors[f.id] = '不得大于 '+f.max+'。';
        }
      } else if (f.type==='radio' && !f.options.includes(value)) {
        errors[f.id] = '请选择列表中的一项。';
      } else if (f.type==='multi' && (!Array.isArray(value) ||
          !value.every(v=>f.options.includes(v)) || new Set(value).size!==value.length)) {
        errors[f.id] = '请检查选项。';
      } else if (f.type==='date') {
        const time = Date.parse(value);
        if (!/^\d{4}-\d\d-\d\d$/.test(value) || !Number.isFinite(time) ||
            new Date(time).toISOString().slice(0,10)!==value) errors[f.id] = '请填写有效日期。';
      } else if (['text','memo'].includes(f.type) && !string(value,f.type==='text'?120:1500)) {
        errors[f.id] = '请检查文本长度。';
      }
      answers.push({id:f.id,label:f.label,value});
    }
    return {answers,errors,visible};
  }

  function element(tag,className,text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text!==undefined) node.textContent = text;
    return node;
  }
  function save(filename,contents,type) {
    const url = URL.createObjectURL(new Blob([contents],{type}));
    const link = element('a');
    link.download = filename.replace(/[\\/:*?"<>|]/g,'-');
    link.href = url;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  function draw(root,design,art,editing) {
    const form = element('form','sheet');
    form.noValidate = true;
    form.onsubmit = event=>event.preventDefault();
    const head = element('div','cover');
    head.innerHTML = art; // bundled SVG, never supplied by design data
    head.append(element('h1','',design.title),element('p','',design.description));
    form.append(head);
    const values = {};
    const rows = {};
    let submitted = false;
    function refresh() {
      const result = evaluate(design,values);
      let seq = 0;
      for (const f of design.fields) {
        const row = rows[f.id];
        row.hidden = !result.visible.has(f.id);
        if (!row.hidden) row.querySelector('.num').textContent = String(++seq).padStart(2,'0');
        const error = row.querySelector('.error');
        error.textContent = submitted && result.errors[f.id] || '';
        row.classList.toggle('invalid',!!error.textContent);
        row.querySelectorAll('input,textarea').forEach(node=>node.setAttribute('aria-invalid',!!error.textContent));
      }
      return result;
    }
    function selectable(box,id) {
      if (!editing) return;
      box.classList.add('pick');
      box.classList.toggle('selected',id===editing.id);
      const pick = element('button','pickArea');
      pick.type='button';
      pick.setAttribute('aria-label','编辑'+(id ? design.fields.find(f=>f.id===id).label : '表头'));
      pick.onclick=()=>editing.select(id);
      box.append(pick);
    }
    selectable(head,null);
    for (const [i,f] of design.fields.entries()) {
      const row = rows[f.id] = element('div','question');
      row.setAttribute('role','group');
      const label = element('div','fieldName');
      label.id = 'label-'+f.id;
      row.setAttribute('aria-labelledby',label.id);
      label.append(element('span','num',String(i+1).padStart(2,'0')),element('b','',f.label));
      if (f.required) label.append(element('span','star','*'));
      row.append(label);
      if (f.hint) row.append(element('div','help',f.hint));
      const controls = element('div','controls');
      const error = element('div','error');
      error.id = 'error-'+f.id;
      error.setAttribute('role','alert');
      if (choice(f.type)) {
        for (const option of f.options) {
          const item = element('label','option');
          const input = element('input');
          input.type = f.type==='radio'?'radio':'checkbox';
          input.name = f.id;
          input.value = option;
          input.onchange = () => {
            values[f.id] = f.type==='radio' ? input.value :
              [...controls.querySelectorAll('input:checked')].map(item=>item.value);
            refresh();
          };
          item.append(input,element('span','',option));
          controls.append(item);
        }
        if (f.type==='radio' && !f.required && !editing) {
          const clear = element('button','clear','清除选择');
          clear.type = 'button';
          clear.onclick = () => {
            controls.querySelectorAll('input').forEach(input=>input.checked=false);
            delete values[f.id];
            refresh();
          };
          controls.append(clear);
        }
      } else {
        const input = element(f.type==='memo'?'textarea':'input');
        if (f.type!=='memo') input.type=f.type;
        if (f.type==='number') {
          input.step='any';
          if (f.min!==null) input.min=f.min;
          if (f.max!==null) input.max=f.max;
          input.placeholder = f.min===null && f.max===null ? '输入数字' : (f.min??'不限')+' ～ '+(f.max??'不限');
        } else if (f.type!=='date') {
          input.maxLength = f.type==='memo'?1500:120;
          input.placeholder = f.type==='memo'?'记录现场情况':'请填写';
        }
        input.setAttribute('aria-labelledby',label.id);
        input.name=f.id;
        input.oninput=()=>{
          values[f.id] = input.validity.badInput ? NaN : input.value;
          refresh();
        };
        controls.append(input);
      }
      controls.querySelectorAll('input,textarea').forEach(node=>{
        node.disabled=!!editing;
        node.setAttribute('aria-describedby',error.id);
        node.setAttribute('aria-required',f.required);
      });
      row.append(controls,error);
      if (editing && f.when) {
        const source = design.fields.findIndex(field=>field.id===f.when.id)+1;
        row.append(element('div','condition','第 '+source+' 题选「'+f.when.value+'」时显示'));
      }
      selectable(row,f.id);
      form.append(row);
    }
    if (!editing) {
      refresh();
      const foot = element('div','sheetFoot');
      const download = element('button','download','保存答案 JSON');
      download.type='button';
      download.onclick = () => {
        submitted = true;
        const {errors,answers} = refresh();
        const first = Object.keys(errors)[0];
        if (first) {
          rows[first].querySelector('input,textarea').focus();
          return;
        }
        const timestamp = new Date().toISOString();
        const response = {form:design.title,savedAt:timestamp,answers};
        save(design.title+'-答案-'+timestamp+'.json',JSON.stringify(response,null,2),'application/json');
      };
      foot.append(download,element('p','','只保存在本机。关闭页面前请先保存，答案不会自动发送。'));
      form.append(foot);
    }
    root.replaceChildren(form);
  }
  return {types,choice,verify,evaluate,draw,save};
}
if (typeof module!=='undefined') module.exports = Fieldform;
