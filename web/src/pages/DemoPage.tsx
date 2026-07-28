import { SiteNav } from "../components/SiteNav";

type Props = {
  children: React.ReactNode;
};

/** Demo page: live auth only */
export function DemoLayout({ children }: Props) {
  return (
    <div className="page">
      <SiteNav />
      {children}
    </div>
  );
}
