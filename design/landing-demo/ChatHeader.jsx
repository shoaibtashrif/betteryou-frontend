/* eslint-disable @next/next/no-img-element */
const imgCoachAvatar = "/images/figma/landing-demo/2545bd9a-4960-495c-abbe-894d0b8762bc.png";
const imgEllipse = "/images/figma/landing-demo/97a9f3c5-8fc7-4223-a304-3d8fdd6a6928.svg";
const imgV2IconPhone = "/images/figma/landing-demo/00ac8b98-f284-4e60-a926-284475486221.svg";

export default function ChatHeader() {
  return (
    <div className="content-stretch flex gap-[5.513px] items-center p-[7.351px] relative size-full" data-node-id="776:30790" data-name="Chat header">
      <div className="relative shrink-0 size-[20.215px]" data-node-id="776:30791" data-name="Avatar">
        <div className="absolute content-stretch flex items-start left-0 rounded-[10.107px] size-[20.215px] top-0" data-node-id="776:30792" data-name="Coach/Avatar">
          <img alt="" className="absolute inset-0 max-w-none object-cover pointer-events-none rounded-[10.107px] size-full" src={imgCoachAvatar} />
        </div>
        <div className="absolute left-[15.16px] size-[5.513px] top-[14.7px]" data-node-id="776:30793" data-name="Ellipse">
          <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgEllipse} />
        </div>
      </div>
      <div className="content-stretch flex flex-[1_0_0] flex-col gap-[0.919px] items-start min-w-px relative" data-node-id="776:30794" data-name="Frame">
        <p className="[word-break:break-word] font-['Geist:Medium'] font-medium leading-[1.3] relative shrink-0 text-[8.27px] text-[color:var(--color-white,white)] tracking-[-0.124px] whitespace-nowrap" data-node-id="776:30795">
          BetterYou
        </p>
      </div>
      <div className="bg-[var(--color-teal-500,#2a9dbf)] content-stretch drop-shadow-[0px_0.459px_0.459px_rgba(13,27,42,0.04),0px_0.919px_1.838px_rgba(13,27,42,0.06)] flex gap-[4.594px] h-[20.215px] items-center justify-center px-[8.27px] relative rounded-[458.969px] shrink-0" data-node-id="776:30797" data-name="V2/Button">
        <p className="[word-break:break-word] font-['Geist:Medium'] font-medium leading-[1.3] relative shrink-0 text-[6.432px] text-[color:var(--color-text-inverse,white)] tracking-[-0.0322px] whitespace-nowrap" data-node-id="I776:30797;132:662">
          Voice call
        </p>
        <div className="relative shrink-0 size-[8.27px]" data-node-id="I776:30797;132:663" data-name="V2/Icon/Phone">
          <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgV2IconPhone} />
        </div>
      </div>
    </div>
  );
}