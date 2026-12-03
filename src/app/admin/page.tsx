import type { Metadata } from "next";
import { AdminView } from "./admin-view";

export const metadata: Metadata = {
  title: "Site numbers",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
      <h1 className="font-display text-4xl text-ink">Site numbers</h1>
      <AdminView />
    </div>
  );
}
