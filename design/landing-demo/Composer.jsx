/* Generated from Figma 776:29511; decorative landing demo only. */
/* eslint-disable @next/next/no-img-element */
const imgV2IconPaperclip = "/images/figma/landing-demo/a65f2a12-6e44-4fb0-b4f3-c346c964a61d.svg";
const imgV2IconMic = "/images/figma/landing-demo/4382c79f-bcd1-45fa-b7cb-1b347a051f00.svg";
const imgV2IconSend = "/images/figma/landing-demo/69a11ca5-f9b4-45cb-b6f2-4222a595cb56.svg";
const imgTapSend = "/images/figma/landing-demo/75d2be6c-1eec-4bc3-b069-e4ce5b346d9a.svg";

export default function Composer() {
  return (
    <div className="bg-[var(--color-navy-800,#15304a)] content-stretch flex flex-col gap-[5.513px] items-start pb-[9.189px] pt-[6.432px] px-[7.351px] relative size-full" data-node-id="776:30976" data-name="Composer area">
      <div className="bg-[var(--color-white-a04,rgba(255,255,255,0.04))] border-[0.459px] border-[var(--color-white-a08,rgba(255,255,255,0.08))] border-solid content-stretch drop-shadow-[0px_1.838px_2.757px_rgba(13,27,42,0.05),0px_9.189px_11.026px_rgba(13,27,42,0.12)] flex gap-[2.757px] h-[29.403px] items-center p-[4.594px] relative rounded-[458.969px] shrink-0 w-full" data-node-id="776:30977" data-name="V2/Composer">
        <div className="bg-[var(--color-white,white)] content-stretch flex items-center justify-center relative rounded-[458.969px] shrink-0 size-[18.377px]" data-node-id="I776:30977;138:3706" data-name="V2/Icon Button">
          <div className="relative shrink-0 size-[8.27px]" data-node-id="I776:30977;138:3706;133:748" data-name="V2/Icon/Paperclip">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgV2IconPaperclip} />
          </div>
        </div>
        <p className="[word-break:break-word] flex-[1_0_0] font-['Geist:Regular'] font-normal leading-[1.6] min-w-px relative text-[7.351px] text-[color:var(--color-white,white)] tracking-[-0.0735px]" data-node-id="I776:30977;138:3712">
          Message BetterYou…
        </p>
        <div className="content-stretch flex items-center justify-center relative rounded-[458.969px] shrink-0 size-[18.377px]" data-node-id="I776:30977;138:3713" data-name="V2/Icon Button">
          <div className="relative shrink-0 size-[8.27px]" data-node-id="I776:30977;138:3713;133:688" data-name="V2/Icon/Mic">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgV2IconMic} />
          </div>
        </div>
        <div className="bg-[var(--color-teal-500,#2a9dbf)] content-stretch drop-shadow-[0px_0.459px_0.459px_rgba(13,27,42,0.04),0px_0.919px_1.838px_rgba(13,27,42,0.06)] flex items-center justify-center relative rounded-[458.969px] shrink-0 size-[18.377px]" data-node-id="I776:30977;138:3721" data-name="V2/Icon Button">
          <div className="relative shrink-0 size-[8.27px]" data-node-id="I776:30977;138:3721;133:718" data-name="V2/Icon/Send">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgV2IconSend} />
          </div>
        </div>
      </div>
      <div className="absolute h-[15px] left-[31px] opacity-0 top-[13px] w-[150px]" data-node-id="937:54094" style={{ backgroundImage: "linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.04) 100%), linear-gradient(90deg, rgb(21, 48, 74) 0%, rgb(21, 48, 74) 100%)", "--motion-design-transform": "initial", "--motion-design-transform-inverse": "initial", "--motion-layout-transform": "translate(0px)" }} data-name="Composer cover" />
      <div className="absolute h-[12px] left-[33px] opacity-0 overflow-clip top-[15px] w-[148px]" data-node-id="937:54100" style={{ "--motion-design-transform": "initial", "--motion-design-transform-inverse": "initial", "--motion-layout-transform": "translate(0px)" }} data-name="Typed text (clip)">
        <p className="[word-break:break-word] absolute font-['Geist:Regular'] font-normal leading-[normal] left-0 text-[7.35px] text-white top-px whitespace-nowrap" data-node-id="937:54101">
          Yes please, 10 min 🙌
        </p>
      </div>
      <div className="absolute left-[204px] size-[20px] top-[11px]" data-node-id="937:54110" style={{ "--motion-design-transform": "initial", "--motion-design-transform-inverse": "initial", "--motion-layout-transform": "translate(0px)" }} data-name="Tap (send)">
        <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgTapSend} />
      </div>
    </div>
  );
}