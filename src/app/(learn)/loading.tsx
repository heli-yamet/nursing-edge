export default function LearnLoading() {
  return (
    <div
      className="animate-pulse space-y-4 rounded-[10px] border border-[#D9E1E5] bg-[#F7F9FA] p-6"
      aria-hidden
    >
      <div className="h-8 w-56 rounded bg-[#D9E1E5]" />
      <div className="h-4 w-full max-w-xl rounded bg-[#D9E1E5]" />
    </div>
  );
}