(function(){
var DATA=JSON.parse(document.getElementById('bwData').textContent),T=DATA.T;
var $=function(id){return document.getElementById(id)};
function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function sn(n){return n==='Qwen3.8-Flash-Next'?'Flash-Next':n==='Qwen3.8-27B'?'27B':n==='Qwen4-35B-A3B'?'Qwen4':n==='Inkling2 Mini'?'Inkling':n.split('-')[0]}
function estimate(t,q,metric){var m=DATA.models.filter(function(x){return x.name===q.model})[0];if(!m)return null;var base=metric.elo?(m.elo.brief||null):(m.scores[metric.key]!=null?m.scores[metric.key]:null);if(base==null)return null;return {base:base,val:base*q.fidelity/100}}
function plot(host,metric,models,panels,vram,small){
var qs=DATA.tiers.filter(function(q){return models.indexOf(q.model)>=0&&panels.indexOf(q.panel)>=0&&(!vram||q.gb<=vram)}).map(function(q){var e=estimate(0,q,metric);return e?{q:q,e:e,c:(DATA.models.filter(function(m){return m.name===q.model})[0]||{}).color||'#888'}:null}).filter(Boolean);
var W=small?420:920,H=small?260:520,m={l:small?54:66,r:small?20:26,t:small?30:36,b:small?46:64},iw=W-m.l-m.r,ih=H-m.t-m.b;
var cls='bw-plot'+(small?' mini':'');
if(!qs.length)return '<svg class="'+cls+'" viewBox="0 0 '+W+' '+H+'" role="img"></svg>';
/* 轴自适应：按当前可见数据的 min/max 留边距，避免点挤在顶部或大片空白 */
var xs=qs.map(function(p){return p.q.gb}),ys=qs.map(function(p){return p.e.val});
var xlo=Math.min.apply(null,xs),xhi=Math.max.apply(null,xs),ylo=Math.min.apply(null,ys),yhi=Math.max.apply(null,ys);
var xr=(xhi-xlo)||Math.max(xhi*.2,1),yr=(yhi-ylo)||Math.max(yhi*.1,1);
var xmin=Math.max(0,xlo-xr*.10),xmax=xhi+xr*.10,ymin=Math.max(0,ylo-yr*.18),ymax=yhi+yr*.18;
var X=function(v){return m.l+((v-xmin)/(xmax-xmin||1))*iw},Y=function(v){return H-m.b-((v-ymin)/(ymax-ymin||1))*ih};
var fx=function(v){return v.toFixed((xmax-xmin)<10?1:0)},fy=function(v){return v.toFixed((ymax-ymin)<10?1:0)};
var EN=!!DATA.en;
var s='<svg class="'+cls+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+(EN?'Estimated quality versus model size':'估算质量分对模型体积')+'">';
var gid='pg'+(small?'s':'l');
s+='<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--brand)" stop-opacity=".20"/><stop offset="100%" stop-color="var(--brand)" stop-opacity="0"/></linearGradient></defs>';
for(var g=0;g<=4;g++){var gy=m.t+g*ih/4;s+='<line class="gl" x1="'+m.l+'" x2="'+(W-m.r)+'" y1="'+gy+'" y2="'+gy+'"/><text class="tk" x="'+(m.l-8)+'" y="'+(gy+4)+'" text-anchor="end">'+fy(ymax-g*(ymax-ymin)/4)+'</text>'}
s+='<line class="gv" x1="'+m.l+'" x2="'+(W-m.r)+'" y1="'+(H-m.b)+'" y2="'+(H-m.b)+'"/>';
[0,.25,.5,.75,1].forEach(function(f){var gx=m.l+f*iw;s+='<line class="gv" x1="'+gx+'" x2="'+gx+'" y1="'+m.t+'" y2="'+(H-m.b)+'"/><text class="tk" x="'+gx+'" y="'+(H-m.b+(small?14:18))+'" text-anchor="middle">'+fx(xmin+f*(xmax-xmin))+'</text>'});
s+='<text class="ax" x="'+m.l+'" y="'+(small?15:19)+'">'+(EN?'Estimated score ↑':'估算分 ↑')+'</text>';
s+='<text class="ax" x="'+(W-m.r)+'" y="'+(H-(small?5:9))+'" text-anchor="end">'+(EN?'Model size GB →':'体积 GB →')+'</text>';
var sorted=qs.slice().sort(function(a,b){return a.q.gb-b.q.gb}),hi=-1e9,front=[];
sorted.forEach(function(p){if(p.e.val>hi){front.push(p);hi=p.e.val}});
if(front.length>1){var fp=front.map(function(p){return X(p.q.gb)+','+Y(p.e.val)}).join(' ');s+='<polygon class="fa" fill="url(#'+gid+')" points="'+fp+' '+X(front[front.length-1].q.gb)+','+(H-m.b)+' '+X(front[0].q.gb)+','+(H-m.b)+'"/><polyline class="fr" points="'+fp+'"/>'}
if(vram&&vram>=xmin&&vram<=xmax){var vx=X(vram);s+='<line class="vline" x1="'+vx+'" x2="'+vx+'" y1="'+m.t+'" y2="'+(H-m.b)+'"/><text class="vlab" x="'+(vx+4)+'" y="'+(m.t+12)+'">'+vram+'GB</text>'}
qs.forEach(function(p){var isF=front.indexOf(p)>=0;s+='<circle class="'+(isF?'pt fp':'pt')+'" cx="'+X(p.q.gb)+'" cy="'+Y(p.e.val)+'" r="'+(small?(isF?5.5:4):(isF?7:5.5))+'" fill="'+p.c+'"><title>'+esc(p.q.model+' · '+p.q.q+' · '+p.q.gb+'GB · est '+p.e.val.toFixed(1)+' · fidelity '+p.q.fidelity+'%')+'</title></circle>'});
if(front.length){var fp2=front[front.length-1],fx2=X(fp2.q.gb),fy2=Y(fp2.e.val),anchor=fx2>W-m.r-70?'end':'start',ox=anchor==='end'?-7:7;s+='<text class="vl" x="'+(fx2+ox)+'" y="'+(fy2-(small?7:9))+'" text-anchor="'+anchor+'">'+fp2.e.val.toFixed(1)+'</text>'}
s+='</svg>';return s;
}
function chips(host,items,selected,onChange,withAll){
host.textContent='';
if(withAll){var a=document.createElement('button');a.className='bw-btn';a.textContent=T.selectAll;a.setAttribute('aria-pressed',selected.length===items.length?'true':'false');a.onclick=function(){onChange(selected.length===items.length?[]:items.map(function(x){return x.id}))};host.appendChild(a)}
items.forEach(function(it){var b=document.createElement('button');b.className='bw-btn';b.textContent=it.label;b.setAttribute('aria-pressed',selected.indexOf(it.id)>=0?'true':'false');b.onclick=function(){var i=selected.indexOf(it.id);if(i>=0)selected.splice(i,1);else selected.push(it.id);onChange(selected)};host.appendChild(b)})
}
/* 汇总页 */
function initIndex(){
var vr=$('idxVram'),v=0;
function draw(){var host=$('idxGrid');host.innerHTML='';DATA.metrics.forEach(function(metric){
var card=document.createElement('div');card.className='bw-metric';
var best=[];DATA.models.forEach(function(m){var cand=DATA.tiers.filter(function(q){return q.model===m.name&&(!v||q.gb<=v)}).map(function(q){var e=estimate(0,q,metric);return e?{q:q,val:e.val}:null}).filter(Boolean).sort(function(a,b){return b.val-a.val})[0];if(cand)best.push({m:m,c:cand})});
var mini=plot({innerHTML:''},metric,DATA.models.map(function(m){return m.name}),DATA.panels,v,true);
var top=best.slice().sort(function(a,b){return b.c.val-a.c.val})[0];
var leg=DATA.models.map(function(m){return '<span><i style="background:'+m.color+'"></i>'+esc(sn(m.name))+'</span>'}).join('');
card.innerHTML='<h3><span class="bw-name">'+esc(metric.name)+'</span>'+(top?'<em>'+T.best+' <b>'+top.c.val.toFixed(1)+'</b></em>':'<em>'+T.noFit+'</em>')+'</h3><div>'+mini+'</div><div class="bw-legend">'+leg+'</div><div class="bw-foot">'+(best.length?best.map(function(b){return esc(sn(b.m.name))+' '+b.c.val.toFixed(1)+' ('+b.c.q.q+')'}).join('<br>'):T.noFit)+'</div><a href="./'+metric.slug+'.html'+(DATA.en?'':'')+'">'+T.open+' →</a>';host.appendChild(card)});
drawMatrix();}
function drawMatrix(){var h=$('idxMatrix');var head='<tr><th>'+T.colMetric+'</th>'+DATA.models.map(function(m){return '<th>'+esc(m.name)+'</th>'}).join('')+'</tr>';var body=DATA.metrics.map(function(metric){var cells=DATA.models.map(function(m){var cand=DATA.tiers.filter(function(q){return q.model===m.name&&(!v||q.gb<=v)}).map(function(q){var e=estimate(0,q,metric);return e?{q:q,val:e.val}:null}).filter(Boolean).sort(function(a,b){return b.val-a.val})[0];return '<td>'+(cand?cand.val.toFixed(1)+'<br><span style="opacity:.7;font-size:.8em">'+esc(cand.q.q)+'</span>':T.noFit)+'</td>'}).join('');return '<tr><td>'+esc(metric.name)+'</td>'+cells+'</tr>'}).join('');h.innerHTML=head+body}
if(vr){[0,8,12,16,24].forEach(function(x){var b=document.createElement('button');b.className='bw-btn';b.textContent=x?x+'GB':T.all;b.setAttribute('aria-pressed',x===v?'true':'false');b.onclick=function(){v=x;Array.prototype.forEach.call(vr.children,function(c){c.setAttribute('aria-pressed',c===b?'true':'false')});draw()};vr.appendChild(b)})}
var cm=$('commonRows');if(cm){cm.innerHTML=DATA.common.orgs.map(function(o){var cells=DATA.common.tests.map(function(t){var lv=o.tests[t.id]||0;return '<td class="lv'+lv+'" title="'+esc(t.name)+': '+lv+'">'+lv+'</td>'}).join('');return '<tr><td><span class="bw-org">'+esc(o.name)+'</span></td>'+cells+'</tr><tr><td colspan="'+(DATA.common.tests.length+1)+'" class="bw-detail">'+esc(o.note)+' · '+esc(o.protocol.slice(0,180))+'</td></tr>'}).join('')}
draw();
}
/* 单指标页 */
function initMetric(){
var metric=DATA.metrics[0],selModels=DATA.models.map(function(m){return m.name}),selPanels=DATA.panels.slice(),v=0;
function draw(){
$('mtChart').outerHTML=plot({innerHTML:''},metric,selModels,selPanels,v,false).replace('<svg class="bw-plot"','<svg id="mtChart" class="bw-plot"');
var arr=DATA.tiers.filter(function(q){return selModels.indexOf(q.model)>=0&&selPanels.indexOf(q.panel)>=0&&(!v||q.gb<=v)}).map(function(q){var e=estimate(0,q,metric);return e?{q:q,e:e}:null}).filter(Boolean).sort(function(a,b){return b.e.val-a.e.val});
$('mtRows').innerHTML=arr.map(function(o,i){return '<tr'+(i===0?' class="best"':'')+'><td>'+esc(o.q.q)+'</td><td>'+esc(o.q.model)+'</td><td>'+esc(o.q.provider)+'</td><td class="num">'+o.q.gb+'</td><td class="num">'+o.q.fidelity+'%</td><td class="num">'+o.e.val.toFixed(1)+'</td><td class="num">'+(o.e.val/o.e.base*100).toFixed(1)+'%</td></tr>'}).join('');
var lg=$('mtLegend');lg.textContent='';DATA.models.forEach(function(m){if(selModels.indexOf(m.name)<0)return;var i=document.createElement('i');i.style.background=m.color;lg.appendChild(i);lg.appendChild(document.createTextNode(m.name+' '))});
}
chips($('mtModels'),DATA.models.map(function(m){return {id:m.name,label:m.name}}),selModels,function(){draw()},true);
chips($('mtPanels'),DATA.panels.map(function(p){return {id:p,label:p}}),selPanels,function(){draw()},true);
var vr=$('mtVram');[0,8,12,16,24].forEach(function(x){var b=document.createElement('button');b.className='bw-btn';b.textContent=x?x+'GB':T.all;b.setAttribute('aria-pressed',x===v?'true':'false');b.onclick=function(){v=x;Array.prototype.forEach.call(vr.children,function(c){c.setAttribute('aria-pressed',c===b?'true':'false')});draw()};vr.appendChild(b)});
draw();
}
if($('idxGrid'))initIndex();else if($('mtChart'))initMetric();
})();
