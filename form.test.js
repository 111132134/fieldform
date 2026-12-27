'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const fixture = require('./examples/玉兰路.json');
const {verify,evaluate} = require('./form.js')();
const render = require('./paper.js');

test('设计文件与独立样表一致',()=>{
  assert.deepEqual(verify(fixture),fixture);
  assert.equal(render(fixture),fs.readFileSync(path.join(__dirname,'examples/玉兰路.html'),'utf8'));
});

test('空表可作草稿，不接收非设计和错误版本',()=>{
  assert.deepEqual(verify({...fixture,fields:[]}).fields,[]);
  for (const raw of [null,[],{answers:[]},{...fixture,version:2},{...fixture,title:' '}]) {
    assert.throws(()=>verify(raw));
  }
});

test('字段编号、类型和数字范围',()=>{
  for (const diff of [{type:'toString'},{min:100,max:99},{min:'0'},{id:'f1'},
    {id:'__proto__'},{required:'false'},{label:'\n'}]) {
    const draft=structuredClone(fixture);
    Object.assign(draft.fields[1],diff);
    assert.throws(()=>verify(draft));
  }
});

test('不接受重复选项或被删除的条件值',()=>{
  for (const options of [['是','是'],['树皮破损'],['无','有'],['有\n无','树皮破损']]) {
    const draft=structuredClone(fixture);
    draft.fields[2].options=options;
    assert.throws(()=>verify(draft));
  }
});
test('前向引用、自循环、非单选来源均被拒绝',()=>{
  for (const id of ['f1','f4','f6','missing']) {
    const draft=structuredClone(fixture);
    draft.fields[3].when.id=id;
    assert.throws(()=>verify(draft));
  }
});
test('隐藏子项和孙项不会随答案导出',()=>{
  const draft=structuredClone(fixture);
  draft.fields[2].when={id:'f7',value:'是'};
  draft.fields.unshift({id:'f7',type:'radio',label:'是否记录树干',hint:'',options:['是','否'],required:true});
  const form=verify(draft);
  const base={f1:'YL-004',f2:30,f3:'树皮破损',f6:'2024-02-29'};
  const hidden=evaluate(form,{...base,f7:'否',f4:'先前填的答案'});
  assert.deepEqual(hidden.errors,{});
  assert.ok(!hidden.answers.some(a=>a.id==='f3'||a.id==='f4'));
  assert.ok(evaluate(form,{...base,f7:'是'}).errors.f4);
});
test('有界数字、空白文本、日历和多选值校验',()=>{
  const bad=evaluate(fixture,{f1:'    ',f2:'301',f3:'未见异常',f5:['护栏','护栏'],f6:'2026-02-29'});
  assert.deepEqual(Object.keys(bad.errors),['f1','f2','f5','f6']);
  for (const n of [1,300,'23.5']) {
    const result=evaluate(fixture,{f1:'YL-02',f2:n,f3:'未见异常',f5:['护栏'],f6:'2024-02-29'});
    assert.deepEqual(result.errors,{});
    assert.equal(result.answers.find(x=>x.id==='f2').value,Number(n));
  }
  assert.ok(evaluate(fixture,{f2:0}).errors.f2);
  assert.ok(evaluate(fixture,{f2:NaN}).errors.f2);
});
test('嵌入设计不会提前闭合脚本',()=>{
  const html=render({...fixture,title:'</script><img src=x>'});
  assert.equal(html.split('</script>').length,2);
  assert.ok(!html.includes('<img src=x>'));
  assert.ok(html.includes("form-action 'none'"));
});
