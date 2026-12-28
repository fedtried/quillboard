export interface Version { version: string; commit: string; built: string }
export interface UpdateCheck { available: boolean; changes: string[] }

/** What the desktop app offers (see desktop/preload.cjs). Undefined when running in a browser. */
interface DesktopApp {
  version(): Promise<Version>;
  check(): Promise<UpdateCheck>;
  update(): Promise<{ updated: boolean }>;
  saveCopy(batch: string, bookId: string, json: string): Promise<{ saved: number }>;
  onClosing(finish: () => Promise<void>): void;
}
declare global { interface Window { quillboard?: DesktopApp } }

export const desktop = window.quillboard;
