import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { Footer, Header } from "@/components/Header";
import { PageBackground } from "@/components/PageBackground";

export const metadata: Metadata = {
  title: "Login — TrustMind AI",
  description: "Log in to TrustMind AI or continue anonymously.",
};

export default function LoginPage() {
  return (
    <div className="page-shell">
      <Header />
      <main className="relative overflow-hidden">
        <PageBackground />
        <div className="relative mx-auto max-w-md px-6 py-12 lg:px-8 lg:py-16">
          <div className="mb-8 text-center">
            <h1>
              Welcome back
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Log in with any valid email and a password of at least 8
              characters to open the dashboard. Saved history needs the API
              server; you can still check in anonymously.
            </p>
          </div>
          <AuthForm mode="login" />
        </div>
      </main>
      <Footer />
    </div>
  );
}
