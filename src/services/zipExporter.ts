import JSZip from 'jszip';
import { projectFiles, MANIFEST_SELF_CODE } from './projectFilesManifest';

export class ZipExporter {
  public static async downloadProjectZip(onProgress?: (msg: string) => void): Promise<boolean> {
    try {
      if (onProgress) onProgress('Initializing zip archive...');
      const zip = new JSZip();

      // Folder name inside zip
      const rootFolder = zip.folder('SerialTracker-React-Project');
      if (!rootFolder) throw new Error('Could not create root folder in ZIP archive.');

      let fileCount = 0;
      for (const [filePath, content] of Object.entries(projectFiles)) {
        // Strip leading slash from path so it places cleanly inside the folder
        const cleanPath = filePath.startsWith('/') ? filePath.slice(1) : filePath;
        rootFolder.file(cleanPath, content as string);
        fileCount++;
      }

      // Always write clean projectFilesManifest.ts with both exports into the ZIP
      rootFolder.file('src/services/projectFilesManifest.ts', MANIFEST_SELF_CODE);
      if (!projectFiles['/src/services/projectFilesManifest.ts'] && !projectFiles['src/services/projectFilesManifest.ts']) {
        fileCount++;
      }

      if (onProgress) onProgress(`Bundling ${fileCount} files into ZIP...`);

      // Generate zip Blob
      const contentBlob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 9 },
      });

      if (onProgress) onProgress('Triggering download...');

      // Trigger automatic browser download
      const downloadUrl = URL.createObjectURL(contentBlob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `SerialTracker-React-Vite-Project.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up blob url after a delay
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);

      return true;
    } catch (error) {
      console.error('Failed to generate zip:', error);
      return false;
    }
  }
}
