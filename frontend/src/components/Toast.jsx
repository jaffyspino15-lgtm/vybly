import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Info } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function Toast() {
  const { toast } = useApp();

  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2 border border-vybly-charcoal bg-vybly-ink px-5 py-2.5 text-[12px] tracking-[0.04em] text-vybly-ivory shadow-lg"
          >
            {toast.tone === 'info' ? (
              <Info className="h-3.5 w-3.5 text-vybly-champagne" strokeWidth={1.6} />
            ) : (
              <Check className="h-3.5 w-3.5 text-vybly-blush-deep" strokeWidth={1.8} />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
