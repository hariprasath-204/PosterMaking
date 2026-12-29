import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PosterSheet } from "@/components/ui/PosterSheet";
import { StudentLoginForm } from "@/components/auth/StudentLoginForm";

export default function StudentLoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-plum hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to event page</span>
        </Link>
      </div>

      <PosterSheet>
        <div className="mb-5">
          <p className="text-xs font-semibold tracking-wider text-plum uppercase">
            Student Entry
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">
            Enter Your Roll Number
          </h1>
          <p className="mt-1 text-sm text-ink/75">
            Your name and class will appear automatically.
          </p>
        </div>

        <StudentLoginForm autoFocus />
      </PosterSheet>
    </main>
  );
}
