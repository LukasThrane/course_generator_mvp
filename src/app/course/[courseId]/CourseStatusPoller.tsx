"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface Props {
  courseId: string;
  targetStatus?: string;
  redirectTo?: string;
}

export default function CourseStatusPoller({ courseId, targetStatus, redirectTo }: Props) {
  const router = useRouter();

  useEffect(() => {
    const finishedStatuses = targetStatus
      ? [targetStatus, "error"]
      : ["ready", "schedule_review", "error"];

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/course-status?courseId=${courseId}`);
        const data = await res.json();
        if (finishedStatuses.includes(data.status)) {
          clearInterval(interval);
          if (redirectTo) {
            router.push(redirectTo);
          } else if (data.status === "schedule_review") {
            router.push(`/course/${courseId}/review`);
          } else {
            router.refresh();
          }
        }
      } catch {
        // ignore transient network errors
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [courseId, router, targetStatus, redirectTo]);

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-4 border-indigo-900" />
        <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 animate-spin" />
      </div>
      <div className="text-center">
        <p className="text-white text-xl font-semibold mb-2">
          {targetStatus === "schedule_review" ? "Generating schedule..." : "Generating your course..."}
        </p>
        <p className="text-gray-500 text-sm">
          AI is producing content. This may take a minute or two.
        </p>
      </div>
    </div>
  );
}
