"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface Props {
  courseId: string;
}

export default function CourseStatusPoller({ courseId }: Props) {
  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(async () => {
      const res = await fetch(`/api/course-status?courseId=${courseId}`);
      const data = await res.json();
      if (data.status === "ready" || data.status === "error") {
        clearInterval(interval);
        router.refresh();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [courseId, router]);

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-4 border-indigo-900" />
        <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 animate-spin" />
      </div>
      <div className="text-center">
        <p className="text-white text-xl font-semibold mb-2">
          Generating your course…
        </p>
        <p className="text-gray-500 text-sm">
          AI is writing scripts, generating voice and building slides. This takes ~60 seconds.
        </p>
      </div>
    </div>
  );
}
