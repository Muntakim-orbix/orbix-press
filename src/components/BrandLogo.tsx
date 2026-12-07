export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return <img src="/orbix-logo.svg" alt="ORBIX Press Management System" className={compact ? "h-11 w-auto" : "h-14 w-auto"} />;
}
