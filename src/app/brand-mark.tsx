import Image from "next/image";

export function BrandMark({
  className = "",
}: {
  className?: string;
}) {
  return (
    <Image
      alt=""
      className={className}
      height={168}
      src="/brand-logo.png"
      width={263}
    />
  );
}
