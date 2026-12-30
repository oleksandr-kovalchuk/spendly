import { Suspense, type ReactNode } from "react";

import { ThemeToggle } from "@/features/theme-toggle/theme-toggle";

import { Copyright } from "./copyright";
import { HomeLink } from "./home-link";
import { LanguageControl } from "./language-control";
import { PrivacyLink } from "./privacy-link";
import { ScreenMain } from "./screen-main";
import { SessionSignOut } from "./session-sign-out";

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <>
      {/* standalone: below iOS's edge blur */}
      <header>
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 lg:px-8 max-lg:standalone:pt-6">
          <HomeLink />
          <div className="ms-auto flex items-center gap-2">
            {/* Keep it dynamic: a static shell loses the 404 page's title */}
            <Suspense fallback={null}>
              <SessionSignOut />
            </Suspense>
            <LanguageControl />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <ScreenMain className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-2 pb-10 outline-none lg:px-8 lg:pt-4">
        {children}
      </ScreenMain>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-4 lg:px-8">
          <PrivacyLink />
          <Copyright />
        </div>
      </footer>
    </>
  );
}
