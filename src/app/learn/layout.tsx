import { LearnProgressProvider } from "@/lib/learn/progress";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <LearnProgressProvider>{children}</LearnProgressProvider>;
}
