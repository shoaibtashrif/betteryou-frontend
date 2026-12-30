'use client';
import {useAppContext} from '@/context/AppContext';
export default function SaveStatus(){const {saveStatus}=useAppContext();return <span className="v3-saved-pill" role={saveStatus==='error'?'alert':'status'}>{saveStatus==='saving'?'Saving…':saveStatus==='error'?'Changes not saved. Check your connection.':'✓ All changes saved'}</span>;}
