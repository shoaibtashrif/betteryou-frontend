/* eslint-disable @next/next/no-img-element */
const imgV2IconPlus = "/images/figma/landing-demo/c8ad5c76-1600-4ab7-8517-1964709ac28a.svg";
const imgIconBtn = "/images/figma/landing-demo/3b64913b-4336-4bea-bcd7-83e447f07fc7.svg";

export default function Topbar() {
  return (
    <div className="content-stretch flex gap-[3.675px] items-center relative size-full" data-node-id="776:30780" data-name="Top bar">
      <div className="content-stretch flex flex-[1_0_0] flex-col gap-[1.378px] items-start min-w-px relative" data-node-id="776:30781" data-name="Title">
        <p className="[word-break:break-word] font-['Geist:Regular'] font-normal leading-[1.2] relative shrink-0 text-[11.026px] text-[color:var(--color-white,white)] tracking-[-0.2205px] w-full" data-node-id="776:30782">
          Coach
        </p>
      </div>
      <div className="bg-[var(--color-teal-500,#2a9dbf)] content-stretch flex items-center justify-center relative rounded-[458.969px] shrink-0 size-[18.377px]" data-node-id="776:30784" data-name="New session">
        <div className="relative shrink-0 size-[8.27px]" data-node-id="I776:30784;337:998" data-name="V2/Icon/Plus">
          <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgV2IconPlus} />
        </div>
      </div>
      <div className="relative shrink-0 size-[18.377px]" data-node-id="776:30785" data-name="Icon btn">
        <div className="absolute inset-[-40%_-70%_-100%_-70%]">
          <img alt="" className="block max-w-none size-full" src={imgIconBtn} />
        </div>
      </div>
    </div>
  );
}