import Image from 'next/image';

/** Original brand artwork exported from the approved V3 Figma file. */
export function BetterYouMark({ size = 28 }: { size?: number }) {
  return <Image src="/images/figma/brand-mark.png" width={size} height={Math.round(size * 1199 / 1312)} alt="" aria-hidden="true" className="v3-brand-mark" />;
}

export function V3AuthMountainPanel() {
  return (
    <section className="v3-auth-visual" aria-hidden="true">
      <Image src="/images/figma/auth-mountain.png" alt="" fill priority sizes="(max-width: 860px) 0px, 50vw" className="v3-auth-artwork" />
      <div className="v3-auth-artwork-shade" />
      <div className="v3-auth-brand-top">
        <BetterYouMark size={51} />
        <span>BetterYou</span>
      </div>
    </section>
  );
}
