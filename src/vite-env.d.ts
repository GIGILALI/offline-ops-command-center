/// <reference types="vite/client" />

interface Window {
  opsApi?: {
    loadKnowledgeBase: () => Promise<import("./shared/types").LoadResult>;
    copyText: (text: string) => Promise<boolean>;
  };
}
