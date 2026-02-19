import { useState } from 'react';
import { router } from '@inertiajs/react';

interface ChunkedUploadOptions {
    chunkSize?: number; // Default 5MB
    onProgress?: (progress: number) => void;
    onSuccess?: (response: any) => void;
    onError?: (error: any) => void;
}

interface UploadState {
    uploading: boolean;
    progress: number;
    error: string | null;
}

export function useChunkedUpload() {
    const [state, setState] = useState<UploadState>({
        uploading: false,
        progress: 0,
        error: null,
    });

    const uploadFile = async (
        file: File,
        url: string,
        additionalData: Record<string, any> = {},
        options: ChunkedUploadOptions = {}
    ) => {
        const chunkSize = options.chunkSize || 2 * 1024 * 1024; // 2MB default for better compatibility
        const totalChunks = Math.ceil(file.size / chunkSize);
        const maxRetries = 3;

        setState({ uploading: true, progress: 0, error: null });

        try {
            // Generate a unique upload ID
            const uploadId = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

            for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
                const start = chunkIndex * chunkSize;
                const end = Math.min(start + chunkSize, file.size);
                const chunk = file.slice(start, end);

                let retries = 0;
                let success = false;
                
                while (!success && retries < maxRetries) {
                    try {
                        const formData = new FormData();
                        formData.append('chunk', chunk);
                        formData.append('chunkIndex', chunkIndex.toString());
                        formData.append('totalChunks', totalChunks.toString());
                        formData.append('uploadId', uploadId);
                        formData.append('fileName', file.name);
                        formData.append('fileSize', file.size.toString());

                        // Add additional data only on the last chunk
                        if (chunkIndex === totalChunks - 1) {
                            Object.entries(additionalData).forEach(([key, value]) => {
                                if (value !== null && value !== undefined) {
                                    if (value instanceof File) {
                                        formData.append(key, value);
                                    } else if (Array.isArray(value)) {
                                        value.forEach((item, index) => {
                                            formData.append(`${key}[${index}]`, item);
                                        });
                                    } else {
                                        formData.append(key, value.toString());
                                    }
                                }
                            });
                        }

                        // Upload chunk
                        console.log(`Uploading chunk ${chunkIndex + 1}/${totalChunks} (Attempt ${retries + 1}/${maxRetries})`, {
                            uploadId,
                            fileName: file.name,
                            chunkSize: chunk.size,
                        });

                        // Get CSRF token from meta tag or cookie
                        const metaToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
                        const cookieToken = document.cookie
                            .split('; ')
                            .find(row => row.startsWith('XSRF-TOKEN='))
                            ?.split('=')[1];

                        const csrfToken = metaToken || decodeURIComponent(cookieToken || '');

                        if (!csrfToken) {
                            console.error('CSRF token not found! Please refresh the page.');
                            throw new Error('CSRF token not found. Please refresh the page.');
                        }

                        const response = await fetch(url, {
                            method: 'POST',
                            body: formData,
                            headers: {
                                'X-CSRF-TOKEN': csrfToken,
                                'X-Requested-With': 'XMLHttpRequest',
                                'Accept': 'application/json',
                            },
                            credentials: 'same-origin', // Include cookies
                        });

                        console.log(`Chunk ${chunkIndex + 1} response:`, {
                            status: response.status,
                            statusText: response.statusText,
                            ok: response.ok,
                        });

                        if (!response.ok) {
                            let errorData: any = {};
                            const contentType = response.headers.get('content-type');

                            try {
                                if (contentType?.includes('application/json')) {
                                    errorData = await response.json();
                                } else {
                                    const text = await response.text();
                                    console.error('Error response (non-JSON):', text);
                                    errorData = { message: text.substring(0, 200) };
                                }
                            } catch (e) {
                                console.error('Failed to parse error response:', e);
                            }

                            const errorMessage = errorData.message ||
                                errorData.error ||
                                `Upload failed with status ${response.status}: ${response.statusText}`;

                            console.error('Upload error:', {
                                status: response.status,
                                statusText: response.statusText,
                                errorData,
                                errorMessage,
                            });

                            throw new Error(errorMessage);
                        }

                        // Update progress
                        const progress = Math.round(((chunkIndex + 1) / totalChunks) * 100);
                        setState((prev) => ({ ...prev, progress }));
                        options.onProgress?.(progress);

                        // If this is the last chunk, get the response
                        if (chunkIndex === totalChunks - 1) {
                            const result = await response.json();
                            console.log('Upload completed successfully:', result);
                            // Reset progress to 0 so UI can proceed
                            setState({ uploading: false, progress: 0, error: null });
                            options.onSuccess?.(result);
                            return result;
                        }
                        
                        success = true;
                    } catch (err) {
                        retries++;
                        console.warn(`Chunk upload failed, retrying... (${retries}/${maxRetries})`, err);
                        if (retries >= maxRetries) throw err;
                        // Wait before retrying
                        await new Promise(resolve => setTimeout(resolve, 1000 * retries));
                    }
                }
            }
        } catch (error: any) {
            const errorMessage = error.message || 'Upload failed';
            console.error('Chunk upload error:', error);
            setState({ uploading: false, progress: 0, error: errorMessage });
            options.onError?.(error);
            throw error;
        }
    };

    return {
        ...state,
        uploadFile,
    };
}
