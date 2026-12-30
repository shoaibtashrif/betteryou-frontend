import { apiUrl, getAuthorizationHeaders } from './apiClient';
export type CallSchedule = {id:string; title:string; reason?:string; goalId:string|null; dueAt:string; timezone:string; status:string;ruleId:string|null;weekdays:number[]|null};
export type CallSchedules = {enabled:boolean;notifyCheckIn?:boolean;schedules:CallSchedule[];serverTime:string};
export async function callSchedulesApi<T = CallSchedules>(path='',method='GET',body?:unknown):Promise<T> {
 const res=await fetch(apiUrl('/api/v1/outbound-calls'+path),{method,headers:{'Content-Type':'application/json',...getAuthorizationHeaders()},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await res.json();if(!res.ok)throw new Error(data.error||'Unable to update calls');return data;
}
