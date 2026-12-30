import Image from "next/image";
import Link from "next/link";

export function BrandLogo({ footer = false }: { footer?: boolean }) {
  return (
    <Link
      className={footer ? "footer-logo" : "logo"}
      href="/"
      aria-label="ALNTRA Technologies home"
    >
      <Image
        alt="ALNTRA Technologies LLC"
        src="/brand/alntra-logo.png"
        width={1280}
        height={291}
        unoptimized
        loading={footer ? "lazy" : "eager"}
      />
    </Link>
  );
}
