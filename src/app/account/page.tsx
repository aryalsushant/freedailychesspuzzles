import type { Metadata } from "next";
import { AccountView } from "./account-view";

export const metadata: Metadata = {
  title: "Account",
  description: "Sign in or make a free account to keep your streak on any device and get on the leaderboard.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/account" },
};

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <AccountView />
    </div>
  );
}
