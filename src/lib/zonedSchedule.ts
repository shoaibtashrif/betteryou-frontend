/** Convert a wall-clock selection in an IANA zone, rejecting nonexistent DST times. */
export function zonedSchedule(date:string,time:string,timeZone:string):Date|null {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return null;
  const target=Date.parse(date+'T'+time+':00Z');if(!Number.isFinite(target))return null;
  const formatter=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const wall=(value:number)=>{const parts=Object.fromEntries(formatter.formatToParts(value).map(p=>[p.type,p.value]));return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00Z`;};
  let candidate=target;
  for(let i=0;i<4;i++){const offset=target-Date.parse(wall(candidate));if(!offset)return new Date(candidate);candidate+=offset;}
  return wall(candidate)===date+'T'+time+':00Z'?new Date(candidate):null;
}
