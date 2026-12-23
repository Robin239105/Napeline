import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Napeline admin", template: "%s | Napeline admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
