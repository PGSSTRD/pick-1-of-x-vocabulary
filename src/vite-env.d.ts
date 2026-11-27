/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CONTENT_PREVIEW?: string;
  readonly VITE_PREVIEW_SETS?: string;
  readonly VITE_PREVIEW_TRIALS_PER_SET?: string;
  readonly VITE_PREVIEW_PASSES?: string;
  readonly VITE_PREVIEW_EASY_CHOICES?: string;
  readonly VITE_PREVIEW_EXTENDED_CHOICES?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
