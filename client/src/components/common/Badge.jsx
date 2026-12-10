const VARIANTS = {
  blue: 'border-[#BFDBFE] bg-[#F8FAFF] text-[#0056D2]',
  green: 'border-[#BBF7D0] bg-[#F7FEF9] text-[#15803D]',
  amber: 'border-[#FDE68A] bg-[#FFFDF5] text-[#B45309]',
  red: 'border-[#FECACA] bg-[#FEF7F7] text-[#B91C1C]',
  purple: 'border-[#E5E7EB] bg-[#F9FAFB] text-[#374151]',
  slate: 'border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563]',
};

export default function Badge({ children, variant = 'slate', className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${
        VARIANTS[variant] || VARIANTS.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}
