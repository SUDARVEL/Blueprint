import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-700.css';
import './styles.css';

export const metadata: Metadata = { title: 'DigiAssess Blueprint', description: 'Working prototype of the Blueprint module.' };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
