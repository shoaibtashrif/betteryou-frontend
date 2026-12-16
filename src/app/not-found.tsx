import Image from 'next/image';
import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="v3-404-page">
      <div className="v3-404-content">
        <span className="v3-404-eyebrow">ERROR 404</span>
        <h1>
          This trail doesn&apos;t exist.
          <br />
          Let&apos;s get you back on track.
        </h1>
        <p>
          The page you&apos;re looking for was moved or never existed. Your plan, streaks and calls are safe.
        </p>
        <div className="v3-404-actions">
          <Link href="/coach" className="v3-404-primary">
            ⌂ Back to Coach
          </Link>
          <Link href="/help" className="v3-404-ghost">
            💬 Contact support
          </Link>
        </div>
      </div>

      <div className="v3-404-artwork-wrap" aria-hidden="true">
        <Image
          src="/images/figma/auth-mountain.png"
          alt=""
          fill
          priority
          sizes="100vw"
          style={{ objectFit: 'contain', objectPosition: 'bottom center' }}
        />
      </div>
    </main>
  );
}
