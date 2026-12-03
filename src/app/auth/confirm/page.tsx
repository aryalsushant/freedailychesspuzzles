import type { Metadata } from "next";
import { ConfirmView } from "./confirm-view";

export const metadata: Metadata = {
  title: "Signing in",
  robots: { index: false, follow: false },
};

export default function ConfirmPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <ConfirmView />
    </div>
  );
}
