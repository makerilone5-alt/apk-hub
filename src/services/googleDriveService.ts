export interface DriveFileItem {
  id: string;
  name: string;
  size?: string;
  mimeType: string;
  webViewLink?: string;
  webContentLink?: string;
  modifiedTime?: string;
}

export async function listDriveApkFiles(
  accessToken: string,
  searchQuery?: string,
): Promise<DriveFileItem[]> {
  const filters = ['trashed = false'];
  if (searchQuery && searchQuery.trim()) {
    const escaped = searchQuery.trim().replace(/'/g, "\\'");
    filters.push(`name contains '${escaped}'`);
  } else {
    filters.push("(name contains '.apk' or mimeType = 'application/vnd.android.package-archive')");
  }

  const params = new URLSearchParams({
    q: filters.join(' and '),
    fields: 'files(id,name,size,mimeType,webViewLink,webContentLink,modifiedTime)',
    orderBy: 'modifiedTime desc',
    pageSize: '25',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg = errBody?.error?.message || `Google Drive request failed (${res.status})`;
    throw new Error(msg);
  }

  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files || [];
}

export function uploadApkToDrive(
  accessToken: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<DriveFileItem> {
  return new Promise((resolve, reject) => {
    const metadata = {
      name: file.name,
      mimeType: file.type || 'application/vnd.android.package-archive',
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open(
      'POST',
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,mimeType,webViewLink,webContentLink,modifiedTime',
    );
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as DriveFileItem);
        } catch {
          reject(new Error('Invalid response from Google Drive upload.'));
        }
      } else {
        reject(new Error(`Google Drive upload failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading to Google Drive.'));
    xhr.send(form);
  });
}

export async function shareDriveFilePublicly(
  accessToken: string,
  fileId: string,
): Promise<void> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      role: 'reader',
      type: 'anyone',
    }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Failed to update Google Drive sharing permissions.');
  }
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Failed to delete file from Google Drive.');
  }
}

export async function downloadDriveApkFile(
  accessToken: string,
  fileId: string,
  fileName: string,
): Promise<File> {
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error?.error?.message || `Could not download the APK from Google Drive (${response.status}).`);
  }
  const blob = await response.blob();
  if (blob.size > 500 * 1024 * 1024) throw new Error('APK exceeds the website 500 MB upload limit.');
  return new File([blob], fileName, { type: 'application/vnd.android.package-archive' });
}
