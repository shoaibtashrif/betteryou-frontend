'use client';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
export default function ChatMarkdown({children}:{children:string}) {
 return <div className="chat-markdown"><Markdown remarkPlugins={[remarkGfm]} skipHtml components={{table:({children})=><div className="chat-table-scroll" role="region" aria-label="Response table" tabIndex={0}><table>{children}</table></div>,a:({href,children})=><a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,img:({alt})=><span>{alt||''}</span>}}>{children}</Markdown></div>;
}
