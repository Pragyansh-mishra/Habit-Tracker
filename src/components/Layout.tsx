import { Navigation } from "./Navigation";
import { BadgeUnlockModal } from "./BadgeUnlockModal";

interface LayoutProps {
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const Layout = ({ children, maxWidthClass = "max-w-6xl" }: LayoutProps) => {
  return (
    <div className="flex min-h-screen bg-background">
      <Navigation />
      <main className="flex-1 min-w-0 pb-20 md:pb-8">
        <div className={`${maxWidthClass} mx-auto px-4 py-5 md:px-8 md:py-7`}>
          {children}
        </div>
      </main>
      <BadgeUnlockModal />
    </div>
  );
};
