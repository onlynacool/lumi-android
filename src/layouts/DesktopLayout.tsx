import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  overlays?: ReactNode;
  player?: ReactNode;
  floating?: ReactNode;
};

export default function DesktopLayout({ children, overlays, player, floating }: Props) {
  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col font-sans overflow-hidden">
      <div className="flex-1 relative overflow-hidden">{children}</div>
      {overlays}
      {player}
      {floating}
    </div>
  );
}
