/* eslint-disable @next/next/no-img-element */
const imgAvatar = "/images/figma/landing-demo/77804507-14a6-48ac-933f-19f25f90465f.png";
const imgV2IconMessage = "/images/figma/landing-demo/4b899968-ca35-4eeb-b338-5a81a42cfdf5.svg";
const imgV2IconCalendar = "/images/figma/landing-demo/5bb4e6b8-2ea8-486f-b098-abb31f44f85c.svg";
const imgV2IconChart = "/images/figma/landing-demo/88745dea-6291-4aeb-b7bd-b1b98d0aa204.svg";
const imgV2IconPhone = "/images/figma/landing-demo/ce1a218b-d4a9-41c9-a1de-5c395e2f8a4d.svg";

export default function BottomNav() {
  return (
    <div className="content-stretch flex flex-col gap-[4.135px] items-center pb-[6.432px] px-[5.513px] relative size-full" data-node-id="776:30978" data-name="M/Bottom Nav">
      <div className="bg-[#15304a] border-[0.459px] border-[var(--color-white-a08,rgba(255,255,255,0.08))] border-solid content-stretch flex items-center overflow-clip p-[2.757px] relative rounded-[11.945px] shadow-[0px_5.513px_14.702px_-1.838px_rgba(13,27,42,0.07),0px_0.459px_0.919px_0px_rgba(13,27,42,0.04)] shrink-0 w-full" data-node-id="I776:30978;326:1003" data-name="Bar">
        <div className="content-stretch flex flex-[1_0_0] flex-col gap-[1.378px] items-center justify-center min-w-px py-[2.757px] relative" data-node-id="I776:30978;326:1004" data-name="Tab / Coach">
          <div className="bg-gradient-to-r border-[0.459px] border-[rgba(42,157,191,0.08)] border-solid content-stretch flex from-[rgba(42,157,191,0.24)] h-[13.783px] items-center justify-center relative rounded-[458.969px] shrink-0 to-[rgba(42,157,191,0.04)] w-[23.89px]" data-node-id="I776:30978;326:1004;326:995" data-name="Icon wrap">
            <div className="relative shrink-0 size-[10.107px]" data-node-id="I776:30978;326:1004;326:996" data-name="V2/Icon/Message">
              <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgV2IconMessage} />
            </div>
          </div>
          <p className="[word-break:break-word] font-['Geist:Medium'] font-medium leading-[normal] relative shrink-0 text-[5.054px] text-[color:var(--color-white,white)] whitespace-nowrap" data-node-id="I776:30978;326:1004;326:1000">
            Coach
          </p>
        </div>
        <div className="content-stretch flex flex-[1_0_0] flex-col gap-[1.378px] items-center justify-center min-w-px py-[2.757px] relative" data-node-id="I776:30978;326:1012" data-name="Tab / Planner">
          <div className="content-stretch flex h-[13.783px] items-center justify-center relative rounded-[458.969px] shrink-0 w-[23.89px]" data-node-id="I776:30978;326:1012;326:988" data-name="Icon wrap">
            <div className="relative shrink-0 size-[10.107px]" data-node-id="I776:30978;326:1012;326:989" data-name="V2/Icon/Calendar">
              <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgV2IconCalendar} />
            </div>
          </div>
          <p className="[word-break:break-word] font-['Geist:Medium'] font-medium leading-[normal] relative shrink-0 text-[5.054px] text-[color:var(--color-white-a75,rgba(255,255,255,0.75))] whitespace-nowrap" data-node-id="I776:30978;326:1012;326:993">
            Planner
          </p>
        </div>
        <div className="content-stretch flex flex-[1_0_0] flex-col gap-[1.378px] items-center justify-center min-w-px py-[2.757px] relative" data-node-id="I776:30978;326:1021" data-name="Tab / Tracker">
          <div className="content-stretch flex h-[13.783px] items-center justify-center relative rounded-[458.969px] shrink-0 w-[23.89px]" data-node-id="I776:30978;326:1021;326:988" data-name="Icon wrap">
            <div className="relative shrink-0 size-[10.107px]" data-node-id="I776:30978;326:1021;326:989" data-name="V2/Icon/Chart">
              <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgV2IconChart} />
            </div>
          </div>
          <p className="[word-break:break-word] font-['Geist:Medium'] font-medium leading-[normal] relative shrink-0 text-[5.054px] text-[color:var(--color-white-a75,rgba(255,255,255,0.75))] whitespace-nowrap" data-node-id="I776:30978;326:1021;326:993">
            Tracker
          </p>
        </div>
        <div className="content-stretch flex flex-[1_0_0] flex-col gap-[1.378px] items-center justify-center min-w-px py-[2.757px] relative" data-node-id="I776:30978;326:1030" data-name="Tab / Calls">
          <div className="content-stretch flex h-[13.783px] items-center justify-center relative rounded-[458.969px] shrink-0 w-[23.89px]" data-node-id="I776:30978;326:1030;326:988" data-name="Icon wrap">
            <div className="relative shrink-0 size-[10.107px]" data-node-id="I776:30978;326:1030;326:989" data-name="V2/Icon/Phone">
              <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgV2IconPhone} />
            </div>
          </div>
          <p className="[word-break:break-word] font-['Geist:Medium'] font-medium leading-[normal] relative shrink-0 text-[5.054px] text-[color:var(--color-white-a75,rgba(255,255,255,0.75))] whitespace-nowrap" data-node-id="I776:30978;326:1030;326:993">
            Calls
          </p>
        </div>
        <div className="content-stretch flex flex-[1_0_0] flex-col gap-[1.378px] items-center justify-center min-w-px py-[2.757px] relative" data-node-id="I776:30978;476:25840" data-name="Tab / More">
          <div className="content-stretch flex h-[13.783px] items-center justify-center relative rounded-[458.969px] shrink-0 w-[23.89px]" data-node-id="I776:30978;476:25841" data-name="Icon wrap">
            <div className="relative shrink-0 size-[11.026px]" data-node-id="I776:30978;476:25870" data-name="Avatar">
              <img alt="" className="absolute block inset-0 max-w-none size-full" height="11.026" src={imgAvatar} width="11.026" />
            </div>
          </div>
          <p className="[word-break:break-word] font-['Geist:Medium'] font-medium leading-[normal] relative shrink-0 text-[5.054px] text-[color:var(--color-white-a75,rgba(255,255,255,0.75))] whitespace-nowrap" data-node-id="I776:30978;476:25845">
            More
          </p>
        </div>
      </div>
      <div className="bg-[var(--color-navy-900,#0d1b2a)] h-[2.297px] opacity-90 relative rounded-[1.378px] shrink-0 w-[61.563px]" data-node-id="I776:30978;326:1049" data-name="Home indicator" />
    </div>
  );
}