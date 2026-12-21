import Image from "next/image";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Image
      src="/orbix-logo.svg"
      alt="ORBIX Press Management System"
      width={1672}
      height={940}
      unoptimized
      className={compact ? "h-11 w-auto" : "h-14 w-auto"}
    />
  );
}
