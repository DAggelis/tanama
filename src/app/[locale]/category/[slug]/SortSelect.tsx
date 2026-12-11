"use client";

import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";

// Αλλάζει το ?sort= στη διεύθυνση. Η ταξινόμηση γίνεται στον server.
export default function SortSelect({
  value,
  options,
  label,
  className,
  wrapperClassName,
}: {
  value: string;
  options: { value: string; label: string }[];
  label: string;
  className?: string;
  wrapperClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onChange = (next: string) => {
    const q = new URLSearchParams(searchParams.toString());
    if (next === "az") q.delete("sort");
    else q.set("sort", next);
    const qs = q.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  };

  return (
    <label className={wrapperClassName}>
      <span>{label}</span>
      <select className={className} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
