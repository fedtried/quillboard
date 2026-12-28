// Minimal File System Access API typings (not all present in the TS DOM lib).
export {};

declare global {
  type FsPermissionMode = 'read' | 'readwrite';

  interface FileSystemHandle {
    queryPermission(descriptor?: { mode?: FsPermissionMode }): Promise<PermissionState>;
    requestPermission(descriptor?: { mode?: FsPermissionMode }): Promise<PermissionState>;
  }

  interface FileSystemDirectoryHandle {
    entries(): AsyncIterableIterator<[string, FileSystemHandle]>;
  }

  interface Window {
    showDirectoryPicker(options?: { id?: string; mode?: FsPermissionMode; startIn?: string }): Promise<FileSystemDirectoryHandle>;
  }
}
