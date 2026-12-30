'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import type { VoiceCallStatus } from '@/hooks/useVoiceCall';
import FullscreenCall from './FullscreenCall';

export default function VoiceCallStage({ status, muted, error, onMute, onEnd, onRetry }: {
  status: VoiceCallStatus; muted: boolean; error: string; onMute: () => void; onEnd: () => void; onRetry?:()=>void;
}) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  const label = status === 'error' ? 'Unable to connect' : status === 'connecting' ? 'Connecting…' : muted ? 'Microphone muted' : status === 'speaking' ? 'Speaking · speak to interrupt' : status === 'thinking' ? 'Thinking…' : 'Listening · take your time';
  return <FullscreenCall label="Voice call with BetterYou"><section className={`voice-call-stage is-${status}`} aria-label="Voice call with BetterYou">
    <time className="voice-call-timer" aria-label="Call duration">{String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}</time>
    <div className="voice-call-person">
      <Image src="/images/figma/coach-avatar.png" alt="BetterYou coach" width={200} height={200} priority />
      <div className="voice-call-caption" role="status" aria-live="polite"><span className="voice-call-level" aria-hidden="true">{[6,12,20,14,24,10,16,8,4].map((height,i)=><i key={i} style={{height,animationDelay:`${i * 90}ms`}} />)}</span>{label}</div>
    </div>
    {error && <p className="voice-call-error" role="alert">{error}</p>}
    <div className="voice-call-waves" aria-hidden="true">{[1,2,3].map(n=><span key={n} style={{backgroundImage:`url(/images/figma/call-wave-${n}.svg)`}} />)}</div>
    <div className="voice-call-dock">
      {status==='error'?<><button type="button" onClick={onRetry} className="v4-call-retry">Try again</button><button type="button" onClick={onEnd} className="v4-call-retry">Back to chat</button></>:<><button type="button" onClick={onMute} aria-label={muted?'Unmute microphone':'Mute microphone'} aria-pressed={muted} className={muted?'is-muted':''}><span style={{maskImage:`url(/images/figma/${muted?'call-mic-off':'admin-speech'}.svg)`}} /></button><button type="button" onClick={onEnd} className="voice-call-end" aria-label="End call"><span style={{maskImage:'url(/images/figma/call-end.svg)'}} /></button></>}
    </div>
  </section></FullscreenCall>;
}
