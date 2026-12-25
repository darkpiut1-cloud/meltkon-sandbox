// Centimetres. Positive yaw turns right, positive pitch looks up.
export const items = [
  [0,0,800,10,260,'стена'],[0,490,800,10,260,'стена'],
  [0,0,10,500,260,'стена'],[790,0,10,500,260,'стена'],
  [390,0,15,180,260,'стена'],[390,300,15,200,260,'стена'],
  [35,30,170,70,85,'диван','#7b86cb'],[185,365,120,85,75,'стол','#c49062'],
  [690,175,80,155,210,'шкаф','#cc945e'],[475,35,105,60,95,'комод','#719bc5'],
  [550,375,35,35,35,'куб','#ef867c'],[275,110,45,45,110,'растение','#52ac90']
]
export const station={x:83,y:240,yaw:0}
const inverse={forward:'back',back:'forward',left:'right',right:'left'}
export function initial(){
 const s={...station,pan:0,pitch:0,energy:100,steps:0,trail:[]}
 // Known clear departure lane, four steps from the charging pad.
 for(let i=0;i<4;i++)move(s,'forward')
 s.energy=100;s.steps=0
 return s
}
export const reserve=s=>Math.round(s.energy*10)<=s.trail.length+5
export function homeStep(s){
 const previous=s.trail.at(-1)
 if(!previous)return null
 return previous.undo
}
function remember(s,next,key){
 // Each saved pose is the exact start of one collision-checked action.
 const i=s.trail.findIndex(p=>p.yaw===next.yaw&&Math.hypot(p.x-next.x,p.y-next.y)<1e-7)
 if(i>=0){
   const {x,y,yaw}=s.trail[i]
   Object.assign(next,{x,y,yaw})
   s.trail.length=i
 }else s.trail.push({x:s.x,y:s.y,yaw:s.yaw,undo:inverse[key]})
}
export const angle=a=>a*Math.PI/180
export const labels={forward:'Вперёд',back:'Назад',left:'Влево',right:'Вправо',
 lookLeft:'Взгляд влево',lookRight:'Взгляд вправо',up:'Выше',down:'Ниже',center:'Прямо',rest:'Пауза'}
export function shape(s) {
 const a=angle(s.yaw)
 return [[s.x,s.y,18],...Array.from({length:17},(_,i)=>{
   const d=17+i*2
   return [s.x-d*Math.cos(a),s.y-d*Math.sin(a),3]
 })]
}
export function collision(s){
 for(const [x,y,r] of shape(s)) for(const [X,Y,w,h,,name] of items){
   if(Math.hypot(Math.max(X-x,0,x-X-w),Math.max(Y-y,0,y-Y-h))<=r)return name
 }
}
export function move(s,key){
 if(!Object.hasOwn(labels,key)||key==='rest')return 'Пауза'
 if(s.energy<=0)return 'Батарея разряжена'
 s.steps++
 const drive=['forward','back','left','right'].includes(key)
 s.energy=(Math.round(s.energy*10)-1)/10
 if(!drive){
   const pan=s.pan,pitch=s.pitch
   if(key==='center')s.pan=s.pitch=0
   else if(key==='up'||key==='down')s.pitch=Math.max(-40,Math.min(60,s.pitch+(key==='up'?20:-20)))
   else s.pan=Math.max(-60,Math.min(60,s.pan+(key==='lookLeft'?-30:30)))
   return pan===s.pan&&pitch===s.pitch?'Без изменения':'Голова повёрнута'
 }
 const d=key==='forward'?1:key==='back'?-1:0
 // Sweep the rear extension as well as the base. Reject the whole unsafe step.
 const next={...s}
 for(let i=1;i<=30;i++){
   next.x=s.x+d*i*.6*Math.cos(angle(s.yaw))
   next.y=s.y+d*i*.6*Math.sin(angle(s.yaw))
   next.yaw=(s.yaw+(d?0:key==='right'?i:-i)+360)%360
   const hit=collision(next)
   if(hit)return 'Шаг отменён, препятствие: '+hit
 }
 remember(s,next,key)
 Object.assign(s,next)
 return d?'Проехал 18 см':'Поворот на 30°'
}
// Ray against a rectangular footprint. Visible vertical spans account for occlusion.
export function scan(s){
 const columns=[],seen=new Map()
 for(let i=0;i<201;i++){
   const offset=Math.atan((i-100)/130),a=angle(s.yaw+s.pan)+offset
   const u=Math.cos(a)||1e-10,v=Math.sin(a)||1e-10
   const hits=[]
   for(const [x,y,w,h,z,name,color] of items){
     const l=(x-s.x)/u,r=(x+w-s.x)/u,t=(y-s.y)/v,b=(y+h-s.y)/v
     const d=Math.max(Math.min(l,r),Math.min(t,b))
     if(d<=0||d>Math.min(Math.max(l,r),Math.max(t,b)))continue
     const row=height=>56-(Math.atan2(height-38,d*Math.cos(offset))-angle(s.pitch))*130
     hits.push({d,name,color:color||'#577899',top:row(z),bottom:row(0)})
   }
   hits.sort((a,b)=>a.d-b.d)
   let ceiling=112
   const spans=[]
   for(const hit of hits){
     const top=Math.max(0,hit.top),bottom=Math.min(ceiling,hit.bottom)
     if(bottom<=top)continue
     spans.push({...hit,top,bottom})
     ceiling=top
     const sector=i<67?'слева':i>133?'справа':'впереди'
     const id=sector+' '+hit.name
     seen.set(id,Math.min(seen.get(id)??Infinity,Math.round(hit.d)))
   }
   columns.push(spans)
 }
 return {columns,view:'Заряд '+s.energy.toFixed(1)+'%. '+(s.trail.length?
   'До зарядки по следу '+s.trail.length+' шагов ('+(s.trail.length/10).toFixed(1)+'%).':'На станции.')+
   ' Для зарядки доступно action="dock" (весь путь и зарядка). forward едет прямо по курсу корпуса.'+
   ' Голова относительно корпуса '+s.pan+'°, наклон '+s.pitch+'°. Относительно взгляда: '+
   ([...seen].map(([k,v])=>k+' '+v+' см').join(', ')||'ориентиров нет')}
}
