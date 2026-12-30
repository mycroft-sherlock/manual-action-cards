'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ManualCards=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
const FORMAT='ManualActionCards',VERSION=3,MAX_FILE=6*1024*1024,TEMPLATE_FORMAT='ManualActionTemplate',MAX_TEMPLATE=1024*1024,TYPES=['check','action','timer','branch'];
const fail=m=>{throw Error(m)},obj=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
function str(x,name,max=1000,optional=false){if(typeof x!=='string'||x.trim().length>max||(!optional&&!x.trim()))fail(name+'格式不正确');return x.trim()}
function int(x,name,min,max){if(!Number.isInteger(x)||x<min||x>max)fail(name+'须为 '+min+'–'+max+' 的整数');return x}
function ident(x){if(typeof x!=='string'||!/^[a-z0-9-]{8,72}$/.test(x))fail('ID 无效');return x}
const id=()=>globalThis.crypto.randomUUID(), ts=x=>int(x,'时间戳',0,8640000000000000);
function plan(x){if(!obj(x)||!Array.isArray(x.steps)||x.steps.length<1||x.steps.length>100)fail('计划需要 1–100 个步骤');
const n=x.steps.length,source=x.source??'',preparation=x.preparation??[];if(!Array.isArray(preparation)||preparation.length>20)fail('准备清单最多 20 项');const prep=preparation.map(t=>str(t,'准备事项',200));if(new Set(prep).size!==prep.length)fail('准备事项不可重复');if(typeof source!=='string'||source.length>30000)fail('原文最多 30000 字符');return {title:str(x.title,'名称',100),source,preparation:prep,steps:x.steps.map((s,i)=>{if(!obj(s)||!TYPES.includes(s.type))fail('第 '+(i+1)+' 步类型无效');let out={type:s.type,text:str(s.text,'第 '+(i+1)+' 步内容',1200)};if(s.type==='timer')out.seconds=int(s.seconds,'计时秒数',1,86400);if(s.type==='branch'){out.yes=int(s.yes,'是的去向',i+1,n);out.no=int(s.no,'否的去向',i+1,n);}return out})}}
function split(source){str(source,'教程原文',30000);let lines=source.split(/\r?\n/).map(l=>l.trim().replace(/^\s*(?:[-*•▪]|\d{1,3}[.)、．：:]|[一二三四五六七八九十]+[、.．])\s*/u,'').trim()).filter(Boolean);if(lines.length>100)fail('拆分超过 100 步，请先缩短原文或分成多个计划');return lines.map(t=>({type:'action',text:t}));}
function template(x){if(!obj(x))fail('模板无效');return {id:ident(x.id),updatedAt:ts(x.updatedAt),plan:plan(x.plan)}}
function createTemplate(p,{key=id(),now=Date.now()}={}){return template({id:key,updatedAt:now,plan:p})}
function basicRun(x){if(!obj(x)||!Array.isArray(x.events)||x.events.length>3000)fail('执行记录无效或太长');return {id:ident(x.id),templateId:x.templateId===null?null:ident(x.templateId),startedAt:ts(x.startedAt),reviewedAt:x.reviewedAt==null?null:ts(x.reviewedAt),plan:plan(x.plan),events:x.events.map(e=>{if(!obj(e)||!['start','pause','resume','complete','skip','yes','no','note','prep-check','prep-uncheck','undo','interrupt','evidence'].includes(e.action))fail('无效记录动作');return {at:ts(e.at),index:int(e.index,'步骤',0,99),action:e.action,note:str(e.note??'','备注',1200,true),reference:e.action==='evidence'?str(e.reference??'','证据来源',300,true):''}})}}
function replay(r,now=Date.now()){let index=0,timer=null,last=r.startedAt,visited=[],notes=[],evidence=[],prepared=new Set(),begun=false,stopped=false,previous=null;const ready=()=>prepared.size===r.plan.preparation.length;
 const canUndo=()=>previous?.action==='complete'&&['check','action'].includes(r.plan.steps[previous.index]?.type);
 for(const e of r.events){if(e.at<last)fail('记录时间倒序');last=e.at;const a=e.action;if(stopped)fail('已中断的执行不能追加动作');
 if(['prep-check','prep-uncheck'].includes(a)){if(begun||e.index>=r.plan.preparation.length)fail('准备清单已锁定或索引无效');if(a==='prep-check'){if(prepared.has(e.index))fail('准备项已确认');prepared.add(e.index)}else{if(!prepared.has(e.index))fail('准备项尚未确认');prepared.delete(e.index)}previous=e;continue}
 if(a==='undo'){if(!canUndo()||e.index!==previous.index||!e.note)fail('只能撤回最后一次普通操作/检查的完成，需要理由');index=previous.index;visited.pop();previous=e;timer=null;continue}
 if(index>=r.plan.steps.length||e.index!==index)fail('步骤记录与分支路径不一致');
 if(a==='interrupt'){if(!e.note)fail('请提供中断原因');stopped=true;timer=null;previous=e;continue}
 if(!ready())fail('请先确认全部准备事项');
 begun=true;const step=r.plan.steps[index];previous=e;
 if(a==='note'){if(!e.note)fail('备注不能为空');notes.push(e);continue}
 if(a==='evidence'){if(!e.note)fail('证据描述不能为空');evidence.push(e);continue}
 if(['start','pause','resume'].includes(a)){if(step.type!=='timer')fail('仅计时步骤可计时');if(a==='start'){if(timer)fail('计时已启动');timer={elapsed:0,since:e.at}}else if(a==='pause'){if(!timer||timer.since===null)fail('计时未运行');timer={elapsed:timer.elapsed+e.at-timer.since,since:null}}else{if(!timer||timer.since!==null)fail('计时未暂停');timer={elapsed:timer.elapsed,since:e.at}}continue}
 if(step.type==='branch'&&!['yes','no','skip'].includes(a))fail('分支必须选择是或否（或跳过）');
 if(step.type!=='branch'&&['yes','no'].includes(a))fail('非分支步骤不能选择是/否');
 if(!['complete','skip','yes','no'].includes(a))fail('无效执行动作');
 if(a==='complete'&&step.type==='timer'){let elapsed=timer?timer.elapsed+(timer.since===null?0:e.at-timer.since):0;if(elapsed<step.seconds*1000)fail('计时尚未结束，可暂停或明确跳过')}
 visited.push({index,action:a,at:e.at,note:e.note});index=a==='yes'?step.yes:a==='no'?step.no:index+1;timer=null;
 }
 const step=r.plan.steps[index],elapsed=timer?timer.elapsed+(timer.since===null?0:Math.max(0,now-timer.since)):0,remaining=!stopped&&step?.type==='timer'?Math.max(0,step.seconds*1000-elapsed):null;
 return {index,finished:index===r.plan.steps.length,stopped,closed:stopped||index===r.plan.steps.length,timer,remaining,visited,notes,evidence,last,prepared:[...prepared],ready:ready(),begun,canUndo:!stopped&&canUndo(),undoIndex:canUndo()?previous.index:null};
}
function run(x){let r=basicRun(x);if(r.reviewedAt!==null&&r.reviewedAt>r.startedAt)fail('复核时间不能晚于执行开始');replay(r,r.startedAt);return r}
function newRun(p,{templateId=null,key=id(),now=Date.now(),reviewed=false}={}){return run({id:key,templateId,startedAt:now,reviewedAt:reviewed===true?now:null,plan:p,events:[]})}
function state(raw,now=Date.now()){return replay(run(raw),now)}
function act(raw,action,{note='',now=Date.now(),prepIndex=null,reference=''}={}){let r=run(raw),s=replay(r,now);if(s.stopped||(s.finished&&action!=='undo'))fail('执行已结束');if(['skip','undo','interrupt'].includes(action)&&!note.trim())fail('请填写原因');let index=action==='undo'?s.undoIndex:['prep-check','prep-uncheck'].includes(action)?prepIndex:s.index;return run({...r,events:[...r.events,{at:now,index,action,note,reference}]})}
function archive(x){if(!obj(x)||x.format!==FORMAT||![1,2,VERSION].includes(x.version)||!Array.isArray(x.templates)||!Array.isArray(x.runs)||x.templates.length>300||x.runs.length>500)fail('备份格式或数量无效');let templates=x.templates.map(template),runs=x.runs.map(run);for(const rows of [templates,runs])if(new Set(rows.map(r=>r.id)).size!==rows.length)fail('备份有重复 ID');return {format:FORMAT,version:VERSION,templates,runs}}
const blank=()=>({format:FORMAT,version:VERSION,templates:[],runs:[]});
function pack(a){let s=JSON.stringify(archive(a),null,2);if(new TextEncoder().encode(s).byteLength>MAX_FILE)fail('备份超过 6 MiB');return s}
function unpack(s){if(typeof s!=='string'||new TextEncoder().encode(s).byteLength>MAX_FILE)fail('备份超过 6 MiB');let x;try{x=JSON.parse(s)}catch{fail('备份不是有效 JSON')}return archive(x)}
function merge(a,b){a=archive(a);b=archive(b);let added=0,duplicates=0;for(const key of ['templates','runs']){let map=new Map(a[key].map(r=>[r.id,r]));for(const r of b[key]){if(map.has(r.id)){if(JSON.stringify(map.get(r.id))!==JSON.stringify(r))fail('同一 ID 内容冲突，不覆盖任何记录');duplicates++}else{map.set(r.id,r);added++}}a[key]=[...map.values()]}return {archive:archive(a),added,duplicates}}
function demo(){return createTemplate({title:'桌面整理 · 虚构示例',source:'1. 准备两个空文件夹\n2. 检查是否有待归档文件\n3. 将待归档文件放进文件夹\n4. 计时 5 秒检查标签\n5. 确认完成并记录',steps:[{type:'check',text:'准备两个空文件夹'},{type:'branch',text:'是否有待归档文件？',yes:2,no:3},{type:'action',text:'将待归档文件放进文件夹'},{type:'timer',text:'用 5 秒检查标签',seconds:5},{type:'check',text:'确认整理结果'}]},{key:'demo-tpl-001',now:0})}
function report(raw){const r=run(raw),s=replay(r),labels={start:'开始计时',pause:'暂停计时',resume:'继续计时',complete:'完成',skip:'跳过',yes:'选择是',no:'选择否',note:'备注','prep-check':'准备确认','prep-uncheck':'取消准备确认',undo:'撤回完成',interrupt:'中断执行',evidence:'证据记录'},lines=['说明书行动卡 · 执行日志','模板：'+r.plan.title,'开始：'+new Date(r.startedAt).toISOString(),'执行前人工复核：'+(r.reviewedAt===null?'旧档案未记载':new Date(r.reviewedAt).toISOString()),'状态：'+(s.stopped?'已中断':s.finished?'已结束':'进行中'),'已处理 '+s.visited.length+' 步（不含未经过的分支）','',...r.events.map(e=>new Date(e.at).toISOString()+' · '+(e.action.startsWith('prep-')?'准备项 '+(e.index+1):'第 '+(e.index+1)+' 步')+' · '+labels[e.action]+(e.note?' · '+e.note:'')+(e.reference?' · 参考：'+e.reference:''))];return lines.join('\n')}
function templateFile(p,{includeSource=false}={}){p=plan(p);return JSON.stringify({format:TEMPLATE_FORMAT,version:1,plan:{...p,source:includeSource?p.source:''}},null,2)}
function readTemplateFile(s){if(typeof s!=='string'||new TextEncoder().encode(s).byteLength>MAX_TEMPLATE)fail('模板文件超过 1 MiB');let x;try{x=JSON.parse(s)}catch{fail('模板不是有效 JSON')}if(!obj(x)||x.format!==TEMPLATE_FORMAT||x.version!==1||Object.keys(x).some(k=>!['format','version','plan'].includes(k))||!obj(x.plan)||Object.keys(x.plan).some(k=>!['title','source','preparation','steps'].includes(k)))fail('不是单独的模板文件；完整备份请使用导入 JSON');return plan(x.plan)}
function compareRuns(rows,templateId){if(!templateId)return [];return rows.map(run).filter(r=>r.templateId===templateId).sort((a,b)=>b.startedAt-a.startedAt||a.id.localeCompare(b.id)).slice(0,12).map(r=>{const s=replay(r),closed=s.closed;return{id:r.id,title:r.plan.title,startedAt:r.startedAt, status:s.stopped?'stopped':s.finished?'completed':'active',steps:r.plan.steps.length,complete:s.visited.filter(e=>e.action==='complete').length,skip:s.visited.filter(e=>e.action==='skip').length,branches:s.visited.filter(e=>e.action==='yes'||e.action==='no').length,evidence:s.evidence.length,undo:r.events.filter(e=>e.action==='undo').length,wallMs:closed?r.events.at(-1).at-r.startedAt:null}})}
return {FORMAT,VERSION,MAX_FILE,TYPES,plan,split,template,createTemplate,newRun,run,state,act,archive,blank,pack,unpack,merge,demo,report,templateFile,readTemplateFile,compareRuns,MAX_TEMPLATE};
});
