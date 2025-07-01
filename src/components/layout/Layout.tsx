import { ReactNode, useState } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import { AIChatbot } from '../features/AIChatbot';
import Wellness from '../../pages/Wellness';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [showWellness, setShowWellness] = useState(false);
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
      <AIChatbot />
      {/* Floating Mental Health Button */}
      <button
        className="fixed bottom-6 right-6 z-50 bg-accent-600 hover:bg-accent-700 text-white rounded-full shadow-lg w-16 h-16 flex items-center justify-center text-3xl focus:outline-none focus:ring-4 focus:ring-accent-300"
        onClick={() => setShowWellness(true)}
        aria-label="Open Mental Health Wellness"
      >
        🧘
      </button>
      {/* Simple Modal for Wellness */}
      {showWellness && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-lg w-full p-4 relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 text-2xl"
              onClick={() => setShowWellness(false)}
              aria-label="Close Wellness Modal"
            >
              &times;
            </button>
            <Wellness />
          </div>
        </div>
      )}
    </div>
  );
}