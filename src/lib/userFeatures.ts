import {apiUrl,getAuthorizationHeaders} from './apiClient';
import type {ChatMessage} from './types';
export type SavedMessage = ChatMessage & {conversationId:string; title:string;starred:boolean;reaction:string|null};
export type NotificationPreferences = {checkInPush:boolean;capabilities:{checkInPush:boolean;email:boolean;missedCalls:boolean;streaks:boolean;weeklyReview:boolean;planner:boolean;morningSummary:boolean}};
export async function featureRequest<T>(path:string,method='GET',body?:unknown):Promise<T> {
  const response=await fetch(apiUrl('/api/v1/features'+path),{method,headers:{...getAuthorizationHeaders(),'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  if(!response.ok){const data=await response.json().catch(()=>null);throw new Error(data?.error||'Unable to load or save. Please try again.');}
  return response.json();
}
export async function downloadUserExport() {
  const response=await fetch(apiUrl('/api/v1/features/export'),{headers:getAuthorizationHeaders()});
  if(!response.ok)throw new Error('Export failed. Please try again.');
  const blob=await response.blob(); const url=URL.createObjectURL(blob);
  const link=document.createElement('a');link.href=url;link.download='betteryou-data.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
