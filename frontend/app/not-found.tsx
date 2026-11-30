import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="bg-[#FFFFFF] border border-[#DDE1E5] rounded-sm p-8 sm:p-10 max-w-2xl mx-auto text-center space-y-4">
      <p className="font-heading text-[12px] font-semibold uppercase tracking-[0.06em] text-[#596575]">
        404 · Record Not Found
      </p>
      <h1 className="font-heading text-[26px] font-semibold text-[#17212B]">
        Page or Recruitment Record Not Found
      </h1>
      <p className="text-[14px] text-[#596575]">
        The requested link does not exist or may have moved. Browse active verified notifications
        from the directory below.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2 font-heading text-[13px]">
        <Link
          href="/"
          className="px-4 py-2 bg-[#174A7E] text-white font-semibold rounded-sm hover:bg-[#10375E]"
        >
          Return Home
        </Link>
        <Link
          href="/jobs"
          className="px-4 py-2 border border-[#DDE1E5] bg-[#FFFFFF] text-[#17212B] font-medium rounded-sm hover:border-[#174A7E]"
        >
          Browse All Jobs
        </Link>
      </div>
    </div>
  );
}
