import {initial,items,shape,move,scan,angle,labels,station,homeStep,reserve} from './lab-world.mjs'
const $=id=>document.getElementById(id)
const map=$('map').getContext('2d'),eye=$('eye').getContext('2d')
let s=initial(),path=[],history=[],run=null
function paint(){
 const {columns,view}=scan(s)
 $('view').textContent=view
 $('state').textContent='Шаг '+s.steps+' · Курс '+s.yaw+'° · '+s.energy.toFixed(1)+'%'
 eye.fillStyle='#345070';eye.fillRect(0,0,804,448)
 const horizon=4*(56+angle(s.pitch)*130)
 eye.fillStyle='#222e43';eye.fillRect(0,horizon,804,448-horizon)
 map.fillStyle='#0a1324';map.fillRect(0,0,800,500)
 map.fillStyle='#19283d'
 for(let x=0;x<800;x+=50)map.fillRect(x,0,1,500)
 for(let y=0;y<500;y+=50)map.fillRect(0,y,800,1)
 map.beginPath();map.moveTo(s.x,s.y)
 columns.forEach((spans,i)=>{
   for(const hit of spans){
     eye.fillStyle=hit.color;eye.fillRect(i*4,hit.top*4,4,(hit.bottom-hit.top)*4)
     eye.fillStyle='rgba(0,10,24,'+Math.min(.72,hit.d/850)+')'
     eye.fillRect(i*4,hit.top*4,4,(hit.bottom-hit.top)*4)
   }
   const a=angle(s.yaw+s.pan)+Math.atan((i-100)/130),d=spans[0]?.d||180
   map.lineTo(s.x+Math.cos(a)*d,s.y+Math.sin(a)*d)
 })
 map.fillStyle='#55dfff33';map.fill()
 map.font='bold 14px system-ui';map.textAlign='center'
 for(const [x,y,w,h,,name,color] of items){
   map.fillStyle=color||'#425a78';map.fillRect(x,y,w,h)
   if(color){map.fillStyle='#071422';map.fillText(name,x+w/2,y+h/2+5,w-3)}
 }
 map.fillStyle='#184939';map.fillRect(station.x-24,station.y-24,48,48)
 map.strokeStyle='#85ffc4';map.strokeRect(station.x-24,station.y-24,48,48)
 map.fillStyle='#85ffc4';map.fillText('⚡ Зарядка',station.x,station.y-32)
 map.beginPath();map.strokeStyle='#60c7ab';map.lineWidth=2
 for(const [x,y] of path)map.lineTo(x,y)
 map.stroke()
 for(const [x,y,r] of shape(s)){
   map.fillStyle=r===18?'#76ebd5':'#f7c471';map.beginPath();map.arc(x,y,r,0,7);map.fill()
 }
 map.save();map.translate(s.x,s.y);map.rotate(angle(s.yaw))
 map.fillStyle='#092535';map.beginPath();map.moveTo(14,0);map.lineTo(-6,-9);map.lineTo(-6,9);map.fill();map.restore()
 return view
}
function act(key,comment=''){
 const result=move(s,key)
 path.push([s.x,s.y]);if(path.length>500)path.shift()
 const line=labels[key]+' · '+result
 log(line,comment)
 paint()
}
function log(line,comment=''){
 history.push(line+' · '+$('view').textContent.slice(0,230));history=history.slice(-8)
 const li=document.createElement('li')
 li.textContent=line+(comment?' — '+comment:'')
 $('log').prepend(li);if($('log').children.length>40)$('log').lastChild.remove()
 $('status').textContent=s.energy?line:'Заряд исчерпан. Сбрось мир.'
}
function lock(){
 for(const el of document.querySelectorAll('#manual button,#auto,#dock'))el.disabled=true
 $('stop').disabled=false
 return run=new AbortController()
}
async function dock(reason,controller=lock()){
 log(reason+' · Возврат на станцию')
 while(homeStep(s)){
   const n=s.trail.length
   act(homeStep(s))
   if(s.trail.length>=n){stop('Маршрут прерван. Зарядка недоступна.');return}
   $('status').textContent=reason+' · До станции '+s.trail.length+' шагов'
   await new Promise(resolve=>setTimeout(resolve,110))
   if(run!==controller)return
 }
 while(s.energy<100){
   $('status').textContent=reason+' · Зарядка…'
   await new Promise(resolve=>setTimeout(resolve,120))
   if(run!==controller)return
   s.energy=Math.min(100,(Math.round(s.energy*10)+20)/10)
   paint()
 }
 log(reason+' · Заряжен до 100 %. Серия завершена.')
 stop()
}
function stop(message){
 run?.abort();run=null
 for(const el of document.querySelectorAll('#manual button,#auto,#dock'))el.disabled=false
 $('stop').disabled=true
 if(message)$('status').textContent=message
}
for(const key of ['left','forward','back','right','lookLeft','up','down','lookRight','center']){
 const button=document.createElement('button')
 button.textContent=labels[key];button.onclick=()=>{
   if(!reserve(s))act(key)
   if(reserve(s))dock('Автовозврат')
 };$('manual').append(button)
}
$('auto').onclick=async()=>{
  $('reset').click()
  const controller=lock()
  const route=['lookLeft','lookRight',...Array(24).fill('forward'),'lookRight','center']
  for(const key of route){
    if(run!==controller)return
    act(key)
    await new Promise(resolve=>setTimeout(resolve,210))
  }
  if(run===controller)await dock('Демо',controller)
}
$('dock').onclick=()=>dock('Оператор')
$('stop').onclick=()=>stop('Остановлено')
$('reset').onclick=()=>{
 stop('Начало нового опыта');s=initial();history=[];path=[[s.x,s.y]]
 $('log').replaceChildren();paint()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)stop('Вкладка скрыта · остановлено')})
window.addEventListener('pagehide',()=>stop())
$('reset').click()
